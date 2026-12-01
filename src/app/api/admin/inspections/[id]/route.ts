import { checkRateLimit } from "@/lib/cache/redis";
import { requireAdminAuth } from "@/lib/firebase/admin";
import { publicInspection } from "@/lib/server/guards";
import { errorResponse, INSPECTION_ID, isSameOrigin, jsonResponse, newRequestId } from "@/lib/server/http";
import { getStore } from "@/lib/store";

type Params = { params: Promise<{ id: string }> };

/**
 * Full inspection report & operational telemetry for verified administrators only.
 * Never returns unredacted pasted message text or private credentials.
 */
export async function GET(req: Request, { params }: Params): Promise<Response> {
  const requestId = newRequestId();
  if (!isSameOrigin(req)) return errorResponse(403, "CROSS_ORIGIN", "Cross-origin requests are not allowed.", requestId);
  const admin = await requireAdminAuth(req);
  if (!admin) return errorResponse(403, "FORBIDDEN", "Administrator access required.", requestId);

  const rl = await checkRateLimit(`admin-detail:${admin.uid}`, 240, 3600);
  if (!rl.allowed) return errorResponse(429, "RATE_LIMITED", "Too many requests.", requestId, { "Retry-After": String(rl.retryAfterSeconds) });

  const { id } = await params;
  if (!INSPECTION_ID.test(id)) return errorResponse(404, "NOT_FOUND", "Inspection not found.", requestId);

  const store = getStore();
  try {
    const rec = await store.getInspectionByIdAdmin(id);
    if (!rec) return errorResponse(404, "NOT_FOUND", "Inspection not found.", requestId);
    await store.recordAudit({ adminUid: admin.uid, action: "admin.read.inspection", targetUid: rec.ownerUid, detail: id }, new Date().toISOString());
    return jsonResponse({ inspection: publicInspection(rec), requestId }, 200, requestId);
  } catch (err) {
    const code = err instanceof Error && err.name ? err.name : "STORAGE_UNAVAILABLE";
    return errorResponse(503, "STORAGE_UNAVAILABLE", `Could not load inspection detail (${code}).`, requestId);
  }
}
