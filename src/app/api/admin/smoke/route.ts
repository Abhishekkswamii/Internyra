import { randomUUID } from "crypto";
import { acquireLock, checkRateLimit, getRedisClient, releaseLock } from "@/lib/cache/redis";
import { getServerConfig } from "@/lib/config/env";
import { requireAdminAuth } from "@/lib/firebase/admin";
import { configuredProviders } from "@/lib/research/providers";
import { extractJson } from "@/lib/research/sources";
import { ProviderError, ResearchError, type ProviderClient } from "@/lib/research/types";
import { errorResponse, isSameOrigin, jsonResponse, logEvent, newRequestId } from "@/lib/server/http";
import { getStore } from "@/lib/store";

export const maxDuration = 60;

interface ProviderSmoke {
  configured: boolean;
  ok: boolean;
  model: string;
  validJson: boolean;
  errorKind?: string;
  httpStatus?: number;
  durationMs: number;
}

async function testProvider(client: ProviderClient | undefined, model: string): Promise<ProviderSmoke> {
  if (!client) {
    return { configured: false, ok: false, model, validJson: false, errorKind: "not_configured", durationMs: 0 };
  }
  const t0 = Date.now();
  try {
    const res = await client.generate({
      system: 'Respond with one compact JSON object only: {"status":"READY"}',
      user: 'Return {"status":"READY"} only.',
      webSearch: false,
      timeoutMs: 20_000,
      maxOutputTokens: 64,
    });
    const parsed = extractJson(res.text) as { status?: unknown };
    const validJson = typeof parsed === "object" && parsed !== null && String(parsed.status).toUpperCase() === "READY";
    return { configured: true, ok: validJson, model: res.model, validJson, durationMs: Date.now() - t0 };
  } catch (err) {
    if (err instanceof ProviderError) {
      return { configured: true, ok: false, model, validJson: false, errorKind: err.kind, httpStatus: err.status, durationMs: Date.now() - t0 };
    }
    if (err instanceof ResearchError) {
      return { configured: true, ok: false, model, validJson: false, errorKind: err.code, durationMs: Date.now() - t0 };
    }
    return { configured: true, ok: false, model, validJson: false, errorKind: "unknown", durationMs: Date.now() - t0 };
  }
}

async function testRedis() {
  const redis = getRedisClient();
  if (!redis) {
    return { configured: false, ok: false, ping: false, setGetTtl: false, lockAcquire: false, lockConflict: false, lockRelease: false, cleanup: false };
  }
  const id = randomUUID();
  const key = `internyra:smoke:${id}`;
  const lockName = `smoke-${id}`;
  let ping = false;
  let setGetTtl = false;
  let lockAcquire = false;
  let lockConflict = false;
  let lockRelease = false;
  let cleanup = false;
  try {
    ping = (await redis.ping()) === "PONG";
    await redis.set(key, "ok", { ex: 15 });
    const val = await redis.get<string>(key);
    const ttl = await redis.ttl(key);
    setGetTtl = val === "ok" && ttl > 0 && ttl <= 15;

    const l1 = await acquireLock(lockName, 15);
    lockAcquire = Boolean(l1 && l1.scope === "redis");
    const l2 = await acquireLock(lockName, 15);
    lockConflict = l2 === null;
    if (l1) {
      await releaseLock(l1);
      const l3 = await acquireLock(lockName, 15);
      lockRelease = Boolean(l3 && l3.scope === "redis");
      if (l3) await releaseLock(l3);
    }
  } catch {
    // Outcomes stay false when any Redis operation fails.
  } finally {
    try {
      await redis.del(key, `internyra:lock:${lockName}`);
      cleanup = (await redis.get(key)) === null;
    } catch {
      cleanup = false;
    }
  }
  const ok = ping && setGetTtl && lockAcquire && lockConflict && lockRelease && cleanup;
  return { configured: true, ok, ping, setGetTtl, lockAcquire, lockConflict, lockRelease, cleanup };
}

/**
 * Admin-only runtime smoke test. Verifies that the deployed Cloud Run runtime can read Secret Manager
 * credentials and authenticate against Gemini, OpenAI, and Upstash Redis without exposing values.
 */
export async function POST(req: Request): Promise<Response> {
  const requestId = newRequestId();
  if (!isSameOrigin(req)) return errorResponse(403, "CROSS_ORIGIN", "Cross-origin requests are not allowed.", requestId);
  const admin = await requireAdminAuth(req);
  if (!admin) return errorResponse(403, "FORBIDDEN", "Administrator access required.", requestId);

  const rl = await checkRateLimit(`admin-smoke:${admin.uid}`, 30, 3600);
  if (!rl.allowed) return errorResponse(429, "RATE_LIMITED", "Too many requests.", requestId, { "Retry-After": String(rl.retryAfterSeconds) });

  const cfg = getServerConfig();
  const { providers } = configuredProviders();
  const geminiClient = providers.find((p) => p.id === "gemini");
  const openaiClient = providers.find((p) => p.id === "openai");

  await getStore().recordAudit({ adminUid: admin.uid, action: "admin.smoke" }, new Date().toISOString()).catch(() => {});

  const [gemini, openai, redis] = await Promise.all([
    testProvider(geminiClient, cfg.GEMINI_MODEL),
    testProvider(openaiClient, cfg.OPENAI_MODEL),
    testRedis(),
  ]);

  const envPresence = {
    geminiApiKey: Boolean(cfg.GEMINI_API_KEY),
    openaiApiKey: Boolean(cfg.OPENAI_API_KEY),
    upstashRestUrl: Boolean(cfg.UPSTASH_REDIS_REST_URL),
    upstashRestToken: Boolean(cfg.UPSTASH_REDIS_REST_TOKEN),
    aiInspectionsEnabled: cfg.AI_INSPECTIONS_ENABLED,
  };

  const ok = (gemini.ok || openai.ok) && redis.ok;
  logEvent("admin.smoke", { requestId, geminiOk: gemini.ok, openaiOk: openai.ok, redisOk: redis.ok });
  return jsonResponse({ ok, checkedAt: new Date().toISOString(), envPresence, gemini, openai, redis }, 200, requestId);
}
