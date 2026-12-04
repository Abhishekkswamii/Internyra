import "server-only";
import { getServerConfig } from "@/lib/config/env";
import { logEvent } from "@/lib/server/http";
import {
  resolveSafeRedirectUrl,
  safeFetchUrl,
  validateSafeDestination,
  type RedirectHop,
  type SafeFetchResult,
} from "@/lib/security/fetch-guard";
import { normalizeInspectionInput } from "./normalize";
import {
  buildSearchPrompt,
  buildUserPrompt,
  detectPromptInjection,
  LIMITS,
  REPORT_JSON_SCHEMA,
  SEARCH_SYSTEM_PROMPT,
  SYSTEM_PROMPT,
  type SourceMaterial,
} from "./prompts";
import { buildSearchPlan } from "./search-plan";
import { buildReport, type FetchedPage, type HydratedPageResult } from "./sources";
import {
  ProviderError,
  ResearchError,
  type Citation,
  type ProviderClient,
  type ProviderId,
  type ResearchInput,
  type ResearchReport,
} from "./types";

export interface ResearchOutcome {
  report: ResearchReport;
  provider: ProviderId;
  model: string;
  fallbackOccurred: boolean;
  fallbackReason?: string;
  webSearchUsed: boolean;
}

export interface HydratedPageCacheValue {
  finalUrl: string;
  title?: string;
  text: string;
  statusCode?: number;
  contentHash?: string;
}

export interface CompanySearchCacheValue {
  notes: string;
  queriesExecuted: string[];
  citations: Citation[];
  model?: string;
}

export interface Deps {
  providers: ProviderClient[];
  geminiConfigured: boolean;
  webSearch: boolean;
  timeoutMs: number;
  fetchPage?: (url: string) => Promise<SafeFetchResult>;
  resolveRedirect?: (url: string) => Promise<{ ok: boolean; finalUrl?: string; redirectChain?: RedirectHop[] }>;
  consumeSearchBudget?: (provider: ProviderId) => Promise<{ allowed: boolean; reason?: string }>;
  maxQueries?: number;
  maxSources?: number;
  maxFetchPages?: number;
  onStage?: (stage: string, detail?: string) => void;
  hydratedPageCacheGet?: (url: string) => Promise<HydratedPageCacheValue | null>;
  hydratedPageCacheSet?: (url: string, val: HydratedPageCacheValue) => Promise<void>;
  companySearchCacheGet?: (companyKey: string) => Promise<CompanySearchCacheValue | null>;
  companySearchCacheSet?: (companyKey: string, val: CompanySearchCacheValue) => Promise<void>;
}

/** Explicit, auditable provider selection strategy. */
export function strategyFor(providers: ProviderClient[], geminiConfigured: boolean): string {
  if (providers.length === 0) return "none";
  if (!geminiConfigured) return "openai_temporary_gemini_not_configured";
  return providers.some((p) => p.id === "openai") ? "gemini_primary_openai_fallback" : "gemini_only";
}

export function strategyId(providers: ProviderClient[], webSearch: boolean): string {
  const chain = providers.map((p) => `${p.id}:${p.model}`).join(">") || "none";
  return `${chain}:search=${webSearch}`;
}

function isGroundingRedirect(url: string): boolean {
  return url.includes("vertexaisearch.cloud.google.com/grounding-api-redirect");
}

function isFetchableExternal(url: string, alreadyUrl?: string): boolean {
  try {
    const u = new URL(url);
    if (!["http:", "https:"].includes(u.protocol)) return false;
    if (alreadyUrl && new URL(alreadyUrl).origin === u.origin && new URL(alreadyUrl).pathname === u.pathname) return false;
    const h = u.hostname.toLowerCase();
    // Skip gated social networks or shorteners during background hydration (still keep citation URLs).
    if (/^(www\.)?(linkedin\.com|instagram\.com|facebook\.com|t\.me|wa\.me|youtube\.com)$/i.test(h)) return false;
    return true;
  } catch {
    return false;
  }
}

async function resolveCitations(
  citations: Citation[],
  resolveRedirect: (url: string) => Promise<{ ok: boolean; finalUrl?: string }>,
  maxSources: number
): Promise<Citation[]> {
  const capped = citations.slice(0, maxSources);
  const resolved = await Promise.all(
    capped.map(async (c) => {
      if (!isGroundingRedirect(c.url)) return c;
      const r = await resolveRedirect(c.url).catch(() => ({ ok: false, finalUrl: undefined }));
      if (r.ok && r.finalUrl && /^https?:\/\//i.test(r.finalUrl)) {
        const dest = await validateSafeDestination(r.finalUrl).catch(() => ({ safe: false }));
        if (dest.safe) return { ...c, url: r.finalUrl };
      }
      return c;
    })
  );
  // Deduplicate post-resolution URLs cleanly.
  const out: Citation[] = [];
  const seen = new Set<string>();
  for (const c of resolved) {
    if (!/^https?:\/\//i.test(c.url)) continue;
    const key = c.url.replace(/\/$/, "");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(c);
  }
  return out;
}

export async function runResearch(input: ResearchInput, deps: Deps): Promise<ResearchOutcome> {
  if (deps.providers.length === 0) throw new ResearchError("NO_PROVIDER", "No AI provider is configured.", false, "provider");
  const cfg = getServerConfig();
  const maxQueries = deps.maxQueries ?? cfg.AI_SEARCH_MAX_QUERIES;
  const maxSources = deps.maxSources ?? cfg.AI_SEARCH_MAX_SOURCES;
  const maxFetchPages = deps.maxFetchPages ?? cfg.AI_SEARCH_MAX_FETCH_PAGES;

  const fetchImpl = deps.fetchPage ?? ((u: string) => safeFetchUrl(u, { maxRedirects: 5 }));
  const resolveImpl = deps.resolveRedirect ?? ((u: string) => resolveSafeRedirectUrl(u));

  // Stage A.1: Fetch submitted target link safely
  let fetchedTarget: SafeFetchResult | undefined;
  let retrievedPage: FetchedPage | undefined;
  if (input.kind === "link" && input.url) {
    deps.onStage?.("fetch_target", input.url);
    fetchedTarget = await fetchImpl(input.url);
    if (fetchedTarget.ok && fetchedTarget.text) {
      retrievedPage = {
        url: fetchedTarget.finalUrl ?? input.url,
        title: fetchedTarget.title,
        text: fetchedTarget.text,
        statusCode: fetchedTarget.statusCode,
        contentHash: fetchedTarget.contentHash,
      };
    }
  }

  // Stage A.2: Normalize entity/claims/channel metadata + prompt injection scan
  deps.onStage?.("normalization");
  const normalized = normalizeInspectionInput(input, fetchedTarget);
  const promptInjectionDetected = detectPromptInjection([input.text, retrievedPage?.text].filter(Boolean).join("\n"));

  // Stage B: Plan targeted search queries
  deps.onStage?.("search_plan");
  const planned = buildSearchPlan(normalized, maxQueries);

  // Decide two-stage (search + synthesis) vs legacy single-call mode (used when mock providers don't implement .search).
  const supportsTwoStage = deps.providers.some((p) => typeof p.search === "function");

  let searchNotes: string | undefined;
  let searchCitations: Citation[] = [];
  let queriesExecuted: string[] = [];
  let webSearchUsed = false;
  let searchProviderIndex = 0;
  let fallbackOccurred = false;
  let fallbackReason: string | undefined;
  let budgetBlocked = false;
  let budgetReason: string | undefined;

  if (supportsTwoStage && deps.webSearch && planned.length > 0) {
    deps.onStage?.("web_search");
    const companyKey = normalized.companyName ? normalized.companyName.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 60) : null;
    const cachedCompany = companyKey && deps.companySearchCacheGet
      ? await deps.companySearchCacheGet(companyKey).catch(() => null)
      : null;

    if (cachedCompany) {
      searchNotes = cachedCompany.notes;
      queriesExecuted = cachedCompany.queriesExecuted;
      searchCitations = cachedCompany.citations;
      webSearchUsed = true;
    } else {
      const searchPrompt = buildSearchPrompt(normalized, planned);
      let lastSearchErr: ProviderError | null = null;

      for (let i = 0; i < deps.providers.length; i++) {
        const p = deps.providers[i];
        if (typeof p.search !== "function") continue;

        if (deps.consumeSearchBudget) {
          const budget = await deps.consumeSearchBudget(p.id).catch(() => ({ allowed: true }));
          if (!budget.allowed) {
            budgetBlocked = true;
            budgetReason = "reason" in budget ? budget.reason : "Daily or monthly search budget reached.";
            break;
          }
        }

        try {
          const sr = await p.search({
            system: SEARCH_SYSTEM_PROMPT,
            user: searchPrompt,
            plannedQueries: planned.map((q) => q.query),
            timeoutMs: deps.timeoutMs,
            maxOutputTokens: 1_800,
            normalized,
          });
          const resolved = await resolveCitations(sr.citations, resolveImpl, maxSources);
          // Retry with fallback provider if primary search yielded zero usable citations or empty notes.
          const hasNext = i + 1 < deps.providers.length && typeof deps.providers[i + 1].search === "function";
          if (resolved.length === 0 && !sr.notes.trim() && hasNext) {
            fallbackOccurred = true;
            fallbackReason = `${p.id}:no_usable_sources`;
            continue;
          }
          searchNotes = sr.notes;
          queriesExecuted = sr.queriesExecuted;
          searchCitations = resolved;
          webSearchUsed = sr.webSearchUsed || resolved.length > 0;
          searchProviderIndex = i;

          if (companyKey && deps.companySearchCacheSet && (resolved.length > 0 || sr.notes.trim().length > 40)) {
            await deps.companySearchCacheSet(companyKey, {
              notes: sr.notes,
              queriesExecuted: sr.queriesExecuted,
              citations: resolved,
              model: sr.model,
            }).catch(() => {});
          }
          break;
        } catch (err) {
          if (err instanceof ProviderError) {
            lastSearchErr = err;
            logEvent("research.provider_error", { provider: err.provider, kind: err.kind, status: err.status ?? "unknown", stage: "web_search" });
            if (err.fallbackEligible && i + 1 < deps.providers.length) {
              fallbackOccurred = true;
              fallbackReason = `${p.id}:search_${err.kind}`;
              continue;
            }
          }
          // Search failure shouldn't crash report generation if synthesis can still run on submitted content/page, unless no fallback left & not bad_request? Wait: let synthesis run with search unavailable notice!
          fallbackReason = lastSearchErr ? `${p.id}:search_${lastSearchErr.kind}` : undefined;
          break;
        }
      }
    }
  }

  // Stage D: Hydrate top discovered external public pages safely (bounded + robots + SSRF)
  const hydratedPages: HydratedPageResult[] = [];
  const externalMaterials: SourceMaterial[] = [];
  const inaccessibleSources: { url: string; reason: string }[] = [];

  if (searchCitations.length > 0 && maxFetchPages > 0) {
    deps.onStage?.("source_hydration");
    const candidates = searchCitations
      .filter((c) => isFetchableExternal(c.url, retrievedPage?.url))
      .slice(0, maxFetchPages);

    const fetched = await Promise.all(
      candidates.map(async (c): Promise<HydratedPageResult> => {
        if (deps.hydratedPageCacheGet) {
          const cached = await deps.hydratedPageCacheGet(c.url).catch(() => null);
          if (cached?.text) {
            return {
              requestedUrl: c.url,
              finalUrl: cached.finalUrl || c.url,
              title: cached.title || c.title,
              text: cached.text,
              statusCode: cached.statusCode ?? 200,
              contentHash: cached.contentHash,
              outcome: "retrieved",
              query: c.query,
            };
          }
        }
        const r: SafeFetchResult = await fetchImpl(c.url).catch((): SafeFetchResult => ({
          ok: false,
          code: "network",
          error: "Network request failed.",
        }));
        if (r.ok && r.text) {
          const finalUrl = r.finalUrl ?? c.url;
          if (deps.hydratedPageCacheSet) {
            await deps.hydratedPageCacheSet(c.url, {
              finalUrl,
              title: r.title,
              text: r.text.slice(0, LIMITS.hydratedSource * 2),
              statusCode: r.statusCode,
              contentHash: r.contentHash,
            }).catch(() => {});
          }
          return {
            requestedUrl: c.url,
            finalUrl,
            title: r.title || c.title,
            text: r.text,
            statusCode: r.statusCode,
            contentHash: r.contentHash,
            outcome: "retrieved",
            query: c.query,
          };
        }
        const outcome: HydratedPageResult["outcome"] =
          r.code === "robots_disallowed" ? "robots_disallowed" :
          r.code === "blocked_destination" ? "blocked" :
          r.code === "timeout" ? "timeout" :
          r.code === "http_error" ? "http_error" : "network";
        return {
          requestedUrl: c.url,
          finalUrl: r.finalUrl ?? c.url,
          title: c.title,
          statusCode: r.statusCode,
          outcome,
          reason: r.error || outcome,
          query: c.query,
        };
      })
    );

    for (const h of fetched) {
      hydratedPages.push(h);
      if (h.outcome === "retrieved" && h.text) {
        externalMaterials.push({
          url: h.finalUrl,
          title: h.title || h.finalUrl,
          text: h.text,
          origin: "provider_search",
        });
      } else {
        inaccessibleSources.push({ url: h.requestedUrl, reason: h.reason || h.outcome });
      }
    }
  }

  // Stage E: Structured synthesis (strict JSON schema + retry once on validation issue ONLY in two-stage mode)
  deps.onStage?.("synthesis");
  const userPrompt = buildUserPrompt(
    input,
    retrievedPage,
    supportsTwoStage
      ? {
          normalized,
          searchNotes,
          hydratedSources: externalMaterials,
          queriesExecuted,
        }
      : undefined
  );

  // Order synthesis providers starting from searchProviderIndex (or 0 if search wasn't run).
  const orderedProviders = [
    ...deps.providers.slice(searchProviderIndex),
    ...deps.providers.slice(0, searchProviderIndex),
  ];

  let lastError: ProviderError | null = null;
  for (let i = 0; i < orderedProviders.length; i++) {
    const p = orderedProviders[i];
    const useLegacyWebSearch = !supportsTwoStage && deps.webSearch;
    try {
      const res = await p.generate({
        system: SYSTEM_PROMPT,
        user: userPrompt,
        webSearch: useLegacyWebSearch,
        timeoutMs: deps.timeoutMs,
        maxOutputTokens: 4_096,
        jsonSchema: useLegacyWebSearch ? undefined : REPORT_JSON_SCHEMA,
      });

      const mergedCitations = [...searchCitations, ...res.citations];
      const finalWebSearchUsed = webSearchUsed || res.webSearchUsed;
      const allQueries = Array.from(new Set([...queriesExecuted, ...(res.searchQueries ?? [])]));

      try {
        const report = buildReport({
          rawText: res.text,
          provider: p.id,
          model: res.model,
          webSearchUsed: finalWebSearchUsed,
          citations: mergedCitations,
          retrievedPage,
          hydratedPages,
          normalized,
          coverage: {
            queriesPlanned: planned.map((q) => q.query),
            queriesExecuted: allQueries,
            pagesAttempted: (input.kind === "link" && input.url ? 1 : 0) + hydratedPages.length,
            pagesRetrieved: (retrievedPage ? 1 : 0) + hydratedPages.filter((h) => h.outcome === "retrieved").length,
            inaccessibleSources,
            webSearchExecuted: finalWebSearchUsed,
            budgetBlocked,
            budgetReason,
            fallbackUsed: fallbackOccurred,
            fallbackReason,
          },
          promptInjectionDetected,
        });
        return {
          report,
          provider: report.provider,
          model: report.model,
          fallbackOccurred,
          fallbackReason,
          webSearchUsed: report.webSearchUsed,
        };
      } catch (validationErr) {
        // In two-stage real-provider runs, retry synthesis ONCE with explicit JSON repair note without re-running search!
        if (validationErr instanceof ResearchError && validationErr.code === "INVALID_OUTPUT" && typeof p.search === "function") {
          const repaired = await p.generate({
            system: SYSTEM_PROMPT,
            user: `${userPrompt}\n\nIMPORTANT CORRECTION: Your previous reply failed schema validation (${validationErr.message}). Return ONLY one valid JSON object where submittedClaims, unknowns, feeOrPaymentRequests, missingEvidence, and nextSteps are arrays of plain strings (never objects). Keep prose concise.`,
            webSearch: false,
            timeoutMs: deps.timeoutMs,
            maxOutputTokens: 4_096,
            jsonSchema: REPORT_JSON_SCHEMA,
          });
          const report = buildReport({
            rawText: repaired.text,
            provider: p.id,
            model: repaired.model,
            webSearchUsed: finalWebSearchUsed,
            citations: mergedCitations,
            retrievedPage,
            hydratedPages,
            normalized,
            coverage: {
              queriesPlanned: planned.map((q) => q.query),
              queriesExecuted: allQueries,
              pagesAttempted: (input.kind === "link" && input.url ? 1 : 0) + hydratedPages.length,
              pagesRetrieved: (retrievedPage ? 1 : 0) + hydratedPages.filter((h) => h.outcome === "retrieved").length,
              inaccessibleSources,
              webSearchExecuted: finalWebSearchUsed,
              budgetBlocked,
              budgetReason,
              fallbackUsed: fallbackOccurred,
              fallbackReason,
            },
            promptInjectionDetected,
            schemaRepairApplied: true,
          });
          return {
            report,
            provider: report.provider,
            model: report.model,
            fallbackOccurred,
            fallbackReason,
            webSearchUsed: report.webSearchUsed,
          };
        }
        throw validationErr;
      }
    } catch (err) {
      if (err instanceof ResearchError) throw err; // validation failure: no fallback
      if (err instanceof ProviderError) {
        lastError = err;
        logEvent("research.provider_error", { provider: err.provider, kind: err.kind, status: err.status ?? "unknown", stage: "synthesis" });
        if (err.fallbackEligible && i + 1 < orderedProviders.length) {
          fallbackOccurred = true;
          fallbackReason = fallbackReason ?? `${p.id}:${err.kind}`;
          continue;
        }
        if (!err.fallbackEligible) throw new ResearchError("BAD_REQUEST", "The research request was rejected.", false, "synthesis");
      } else {
        logEvent("research.provider_error", { provider: p.id, kind: "unclassified", name: err instanceof Error ? err.name : typeof err, stage: "synthesis" });
      }
      throw new ResearchError("PROVIDER_FAILED", "The research provider failed.", true, "synthesis");
    }
  }

  if (lastError) {
    logEvent("research.provider_exhausted", { provider: lastError.provider, kind: lastError.kind, status: lastError.status ?? "unknown" });
  }
  throw new ResearchError(
    "PROVIDER_FAILED",
    lastError ? "The research providers are temporarily unavailable." : "The research provider failed.",
    true,
    "provider"
  );
}
