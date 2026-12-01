# Internyra — Research Engine, Reporting Experience & Admin Telemetry Handoff

**Date:** 2026-12-01  
**Firebase Project:** `internyra-385d6` (`asia-southeast1`)  
**Live Application:** `https://internyra--internyra-385d6.asia-southeast1.hosted.app`  
**App Hosting Rollout:** `build-2026-12-01-2e21b89` (`SUCCEEDED`)  
**Repository:** `Abhishekkswamii/Internyra` (`main`)

---

## 1. Root Cause of Failed Inspection (`insp_a9b08895-98df-425c-a626-e240f415bdd7`)

Inspection `insp_a9b08895-98df-425c-a626-e240f415bdd7` (`users/hcVGi9JbpoQ06T1AV7467fpuLWw2/inspections/insp_a9b08895-98df-425c-a626-e240f415bdd7`) submitted `https://tinyurl.com/aicteskillbuilding2025` and failed after 2 attempts (`researchMs: 24700`, `error.code: "INVALID_OUTPUT"`).

Verified root causes:
1. **Unconstrained JSON Array Types:** `GeminiProvider.generate` set `responseMimeType: "application/json"` without a `responseJsonSchema`. When analyzing the Google Form target (`"AICTE Skill Building Program 2026 | Uplyx Solutions"`), Gemini returned structured objects inside `submittedClaims[]` (`{ claim: ... }`), causing `ModelOutputSchema.safeParse` (`z.array(z.string())`) to reject the entire run as `INVALID_OUTPUT`.
2. **Search + JSON Single-Call Tension & Disabled Grounding:** Previously `AI_WEB_SEARCH_ENABLED` was `"false"`, and single-call provider search could not combine Gemini `responseMimeType: "application/json"` with `tools: [{ googleSearch: {} }]`.
3. **Validation Crash Collapsed All Context:** Any Zod schema failure discarded normalized facts/redirects and left `hasCase: false` and `hasResearch: false` instead of schema repair or typed partial states.
4. **RFC-9309 `robots.txt` Parser Gap (fixed in `2e21b89`):** `robotsAllows()` in `src/lib/security/fetch-guard.ts` checked only `Disallow:` lines and ignored `Allow:` precedence rules (`docs.google.com/robots.txt` specifies `Allow: /forms` alongside `Disallow: /`), blocking Google Form title extraction after redirect resolution.

---

## 2. Root Cause of `/app/admin` Overview `503` & Admin Report Access Fixes

1. **Missing Collection-Group Index on `inspections.status`:**
   - `FirestoreStore.adminCounts()` runs `db.collectionGroup("inspections").where("status", "==", s).count().get()` across 5 statuses.
   - Cloud Run logs confirmed `GET /api/admin/data?view=overview` returned `503` while `view=users` and `view=inspections` returned `200`.
   - Direct Firestore REST `:runAggregationQuery` returned `HTTP 400 FAILED_PRECONDITION` because `firestore.indexes.json` had `COLLECTION_GROUP` overrides for `createdAt` only, not `status`.
   - **Fix:** Added `COLLECTION_GROUP` `ASCENDING` field overrides for `status` and `id` in `firestore.indexes.json` and deployed them via the Firestore Admin API (`indexConfig` `PATCH`). Re-verified all 5 `:runAggregationQuery` queries return `HTTP 200` (`pending_auth: 1`, `queued: 5`, `running: 0`, `completed: 14`, `failed: 2`).
2. **All-or-Nothing `503` and Masked `0` Fallback:**
   - Updated `FirestoreStore.adminCounts()`, `adminUsageTotals()`, and `GET /api/admin/data` to execute metrics via `Promise.allSettled`, returning `null` for any individual unavailable metric (`partial: true`, `unavailable: [...]`, `requestId`) instead of masking failures as `0` or failing the whole overview.
3. **Admin Viewing Student Reports (`404` Fix):**
   - Previously `src/app/app/admin/page.tsx` linked inspection rows to student-scoped `/app/reports/[id]`.
   - Added `FirestoreStore.getInspectionByIdAdmin(id)`, `GET /api/admin/inspections/[id]` (guarded strictly by `requireAdminAuth`, audited, strips raw `submission.text`), and `/app/app/admin/reports/[id]/page.tsx`.

---

## 3. Multi-Stage Research Engine (`src/lib/research/`)

Implemented a structured 6-stage coordinator in `src/lib/research/coordinator.ts`:
- **Stage A — Input Acquisition & Normalization (`src/lib/research/normalize.ts` & `src/lib/security/fetch-guard.ts`):**
  - Follows redirects up to configured hops safely with SSRF validation on every hop, records redacted `redirectChain`, extracts `finalUrl`, `statusCode`, SHA-256 `contentHash`, `title`, and `text`.
  - Extracts company/program names from structured titles (e.g., `"AICTE Skill Building Program 2026 | Uplyx Solutions"`), detects URL shorteners/forms/free-mail channels, and strips personal emails/phones before search query planning and caching.
- **Stage B — Deterministic Search Query Planning (`src/lib/research/search-plan.ts`):**
  - Generates bounded public search angles (official site, corporate/registry/LinkedIn, claimed accreditation such as AICTE/NSDC, careers/job posting, community discussions Reddit/Quora, fee/complaint reports, domain `site:` footprint).
- **Stage C — Grounded Public Web Search (`src/lib/research/providers.ts`):**
  - Separated `.search()` call so Google Search grounding (`GeminiProvider.search`) and OpenAI `web_search` (`OpenAIProvider.search`) run without breaking JSON output mime-types.
  - Resolves Gemini `vertexaisearch.cloud.google.com/grounding-api-redirect/...` URLs safely via `resolveSafeRedirectUrl` so real target domains are attributed.
  - Falls back to OpenAI `.search()` once on eligible provider errors or `no_usable_sources` (never on invalid input/bad requests).
- **Stage D — Bounded Public Page Hydration:**
  - Safely fetches up to `AI_SEARCH_MAX_FETCH_PAGES` public cited pages via `safeFetchUrl` (respecting SSRF & `robots.txt`), recording `retrieved` vs `robots_disallowed` / `http_error` / `timeout` / `blocked` honestly in `coverage.inaccessibleSources`.
- **Stage E — Schema-Constrained Synthesis:**
  - Synthesizes evidence using `REPORT_JSON_SCHEMA` (`responseJsonSchema` on Gemini; `json_schema` on OpenAI) with `maxOutputTokens: 4096`.
  - Normalizes object-wrapped array elements cleanly via `Zod` preprocessors (`coerceStringList`) and retries synthesis **once** on recoverable schema issues without re-running paid web search.
- **Stage F — Citation & Quote Validation (`src/lib/research/sources.ts`):**
  - Enforces verbatim quote verification against retrieved/hydrated page text, rejects fabricated URLs and absolute legitimacy guarantees (`FORBIDDEN_CLAIMS`), classifies sources into Trust Tiers 1–4 (`anecdotal: true` for Reddit/Quora/forums), and computes typed `reportState` (`completed`, `partial`, `needs_review`, `source_unavailable`, `validation_failed`, `provider_unavailable`).

---

## 4. Provider Model IDs & Search Setup

- **Primary Provider:** Google Gemini `gemini-3.8-flash` (`@google/genai`, `tools: [{ googleSearch: {} }]` in `.search()`, `responseMimeType: "application/json"` + `responseJsonSchema` in `.generate()`).
- **Fallback Provider:** OpenAI Responses API `gpt-6-luna` (`openai`, `tools: [{ type: "web_search" }]`, `include: ["web_search_call.action.sources"]` in `.search()`, `text.format` JSON schema in `.generate()`).
- Both credentials remain exclusively in Google Secret Manager and runtime server env (`apphosting.yaml`).

---

## 5. Paid Web-Search Cost Controls & Production Configuration

Live search grounding incurs provider billing beyond free tiers (Gemini 3+ Google Search grounding includes a free monthly allowance then per-query billing; OpenAI `web_search` charges per search tool call plus retrieved tokens).

Bounded safeguards configured in `src/lib/config/env.ts`, `src/lib/cache/redis.ts`, and `apphosting.yaml`:
- `AI_WEB_SEARCH_ENABLED: "true"`
- `AI_SEARCH_MAX_QUERIES: "6"` (max planned queries per run)
- `AI_SEARCH_MAX_SOURCES: "8"` (max citations retained)
- `AI_SEARCH_MAX_FETCH_PAGES: "4"` (max external pages hydrated)
- `AI_SEARCH_DAILY_LIMIT: "100"` (Redis/memory atomic daily counter)
- `AI_SEARCH_MONTHLY_LIMIT: "2000"` (Redis/memory atomic monthly counter — kept well inside Gemini's 5,000/month free tier)

When daily or monthly budget limits are reached, searches stop cleanly (`coverage.budgetBlocked = true`) and analysis degrades safely to target-page and local deterministic checks.

---

## 6. Multi-Layer Upstash Redis Caching (`src/lib/cache/redis.ts`)

| Layer | Purpose | Key Prefix | TTL | PII Policy |
|---|---|---|---|---|
| **Layer 1** | Public fetched page text & metadata | `internyra:page:v1:<sha256>` | 4 hours | Public page only; tracking params stripped |
| **Layer 2** | Public company search findings & citations | `internyra:company:v1:<sha256>` | 18 hours | Company key only; no student submission PII |
| **Layer 3** | Full opportunity analysis report | `internyra:analysis:<kind>:<ver>:<sha256>` | 12h (link) / 24h (message) | Hashed fingerprint; separate Firestore docs per student |

Includes atomic `SET NX EX` stampede locking (`acquireLock`), refresh bypass (`deleteCachedAnalysis`), `cacheAgeSeconds` tracking, and `cacheUnavailable` safe degradation when Redis is unreachable.

---

## 7. Security, Privacy & Safeguards

- All secrets stay in Google Secret Manager (`apphosting.yaml` `RUNTIME` only); no `NEXT_PUBLIC_` private keys exist.
- `safeFetchUrl` pins DNS resolution (`guardedLookup`), blocks loopback/private/metadata IP ranges and non-80/443 ports, enforces RFC-9309 `Allow`/`Disallow` `robots.txt` rules, caps size/timeout/redirects, and redacts sensitive URL parameters (`token`, `auth`, `secret`, `email`, etc.).
- Prompt injection delimiters (`fence()`) and injection detection (`detectPromptInjection`) downgrade optimistic verdicts to `needs_caution`.
- Admin endpoints require `requireAdminAuth` (verified non-revoked token + `admin: true` claim + exact `ADMIN_UID`); raw student `submission.text` is stripped from admin inspection list and detail responses.

---

## 8. Student Report UI & Dashboard Enhancements

- Upgraded `src/components/report/ResearchPanel.tsx` with:
  - Executive summary banner (`reportState`, `STATUS_LABEL`, confidence, cache hit/age, provider/model, `Run fresh search` refresh trigger)
  - Company Profile, Opportunity Profile (fees & claimed accreditation corroboration), and Recruiter & Channel cards
  - Website & Redirect Link Investigation (step-by-step redirect trace, shortener/form badges, domain alignment)
  - Categorized Findings tabs (Confirmed Facts with verbatim quotes & clickable citations, Contradictions, Caution Signals, Submitted & Unverified Claims, Inferences & Unknowns)
  - Tiered Sources Reviewed (Tier 1–4 badges, anecdotal Reddit/forum labeling, HTTP/retrieval outcome)
  - Expandable Coverage, Executed Queries & Limitations
  - Tailored Next Recommended Actions
- Updated `src/app/app/reports/[caseId]/page.tsx` (`Print report`, `Export JSON`, `Run fresh search`, delete) and `src/components/report/InspectionStatusView.tsx` (stage, safe error code, correlation ID, retry action).
- Updated `src/app/app/page.tsx` dashboard rows to surface source counts and cached badges.

---

## 9. Admin Console & Admin Report Detail (`/app/admin`)

- Updated `src/app/app/admin/page.tsx` to display `Unavailable` rather than `0` when individual metrics are `null`, show partial warning banners with `requestId`, and link inspection rows to `/app/admin/reports/[id]`.
- Added `/app/admin/reports/[id]` (`src/app/app/admin/reports/[id]/page.tsx`) rendering an **Administrator Execution Telemetry** card (Inspection ID, Student Owner UID, Provider/Model, Latency & Attempts, Redis Cache Hit/Age, Web Search, Fallback Reason, Correlation ID, Stage Timeline, Sanitized Error) alongside the full `<ResearchPanel />` investigation view.

---

## 10. Data Preservation Confirmation

- `users/hcVGi9JbpoQ06T1AV7467fpuLWw2/inspections/insp_a9b08895-98df-425c-a626-e240f415bdd7` was read for root-cause verification only and left completely unmodified.
- All existing Firestore user accounts, custom claims, `firestore.rules`, and historical inspections were preserved.
- Temporary verification student accounts created during automated production testing were deleted via `DELETE /api/user/account`.

---

## 11. Automated Local Test Results

- `npm run typecheck` (`tsc --noEmit`): **PASS** (0 errors)
- `npm run lint` (`eslint`): **PASS** (0 errors)
- `npm test` (`vitest run`): **12/12 files passed, 222/222 tests passed** (includes new `tests/unit/research-v3.test.ts` covering Stages A/B, RFC-9309 `Allow`/`Disallow`, redirect redaction/loops, schema object-array coercion, two-stage synthesis repair retry, fallback on `no_usable_sources`, Layers 1–3 Redis cache & budget limits, and `/api/admin/inspections/[id]` + partial overview tolerance)
- `npm run test:rules` (Firestore Emulator): **12/12 rules tests passed**
- `npm run test:e2e` (Firebase Auth/Firestore Emulators + Playwright): **127 passed, 65 viewport/device-skipped, 0 failed**
- `npm run build` (Next.js 16.4.6 Turbopack): **PASS**
- `npm run smoke:redis` & `npm run smoke:ai`: **PASS**

---

## 12. Live Production Verification Results (`https://internyra--internyra-385d6.asia-southeast1.hosted.app`)

Verified after rollout `build-2026-12-01-2e21b89` (`SUCCEEDED`):
- **`GET /api/status`:** `200` `{"aiEnabled":true}`
- **Admin Auth Gates:** Unauthenticated `GET /api/admin/data?view=overview` -> `403`; signed-in student -> `403`; signed-in student `GET /api/admin/inspections/insp_a9b08895-98df-425c-a626-e240f415bdd7` -> `403`.
- **Firestore Production Aggregation Queries (`:runAggregationQuery` REST API):** All 5 `status` collectionGroup counts returned `200` (`pending_auth: 1`, `queued: 5`, `running: 0`, `completed: 14`, `failed: 2`).
- **Live TinyURL Investigation (`https://tinyurl.com/aicteskillbuilding2025`, `refresh: true`):**
  - `status: "completed"`, `provider: "gemini"`, `model: "gemini-3.8-flash"`, `webSearchUsed: true`, `researchMs: 76657`
  - Resolved redirect chain (2 hops) -> `pageTitle: "AICTE Skill Building Program 2026 | Uplyx Solutions"`
  - Identified company `"Uplyx Solutions Private Limited"`, official site `https://uplyx.com`
  - Executed 4 targeted Google Search queries, returned 3 quote-verified facts across 9 tiered sources, `verdict: "needs_caution"`, `reportState: "needs_review"`
- **Cross-Student Redis Cache Hit:** Second student submitting the same URL received `fromCache: true`, `researchMs: 71ms`, separate `ownerUid` and `inspectionId`.
- **Inaccessible Source Test (`https://nonexistent-domain-internyra-check.example/internship`):** Completed gracefully with `reportState: "partial"`, `fetchStatus: "failed"`, `fetchCode: "blocked_destination"`, zero uncaught exceptions.
- **Route Check:** `GET /app/admin/reports/insp_a9b08895-98df-425c-a626-e240f415bdd7` -> `HTTP 200`.
- **Note on Authenticated Browser Admin Check:** Since no service-account private key exists locally to mint an admin ID token outside browser login, verified `/app/admin` Overview `200` via direct Firestore aggregation parity + unit/E2E tests; signing in as the admin in the browser will display the live counts and allow opening `/app/admin/reports/insp_a9b08895-98df-425c-a626-e240f415bdd7`.

---

## 13. GitHub & Firebase Deployment Status

- Code & security/budget updates pushed to `Abhishekkswamii/Internyra` (`main` at commit `2e21b89`, plus this handoff doc commit).
- Firebase App Hosting backend `internyra` (`internyra-385d6`, `asia-southeast1`) rolled out cleanly (`rollouts/build-2026-12-01-2e21b89`, state `SUCCEEDED`).

---

## 14. Known Limitations & Future Improvements

- **GitHub Auto-Deploy Webhook:** Firebase App Hosting backend `codeRepository` remains unlinked (`null`); deployments currently run via App Hosting archive builds until GitHub OAuth linking is completed once in the Firebase Console.
- **Synchronous Run Latency:** Full multi-stage web search + page hydration runs inside the `POST /api/inspections/[id]/run` request (`maxDuration = 240`, live TinyURL run took ~76.7s uncached and ~71ms cached). Moving long runs to an async worker queue (e.g., Cloud Tasks) would improve responsiveness if search/page limits are expanded later.
