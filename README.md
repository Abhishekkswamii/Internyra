<div align="center">
  <br />
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/logo-full-dark.svg" />
    <img alt="Internyra logo" src="public/brand/logo-full.svg" width="220" />
  </picture>

  <h1>Internyra — Investigate Before You Apply.</h1>

  <p>
    <strong>An evidence-backed AI internship intelligence and verification platform</strong> powered by deterministic security heuristics, SSRF-hardened retrieval, bounded multi-source web research, and isolated persistence.
  </p>

  <p>
    <a href="https://internyra--internyra-385d6.asia-southeast1.hosted.app"><strong>Live App</strong></a>
    &nbsp;·&nbsp;
    <a href="#system-architecture"><strong>System Architecture</strong></a>
    &nbsp;·&nbsp;
    <a href="#request-lifecycle"><strong>Request Lifecycle</strong></a>
    &nbsp;·&nbsp;
    <a href="#research-pipeline"><strong>Research Pipeline</strong></a>
    &nbsp;·&nbsp;
    <a href="#caching--concurrency"><strong>Caching &amp; Locks</strong></a>
    &nbsp;·&nbsp;
    <a href="#data-model"><strong>Data Model</strong></a>
    &nbsp;·&nbsp;
    <a href="#quick-start"><strong>Quick Start</strong></a>
  </p>

  <p>
    <img alt="Next.js 16.4.6" src="https://img.shields.io/badge/Next.js-16.4.6-000000?style=flat-square&logo=nextdotjs&logoColor=white" />
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" />
    <img alt="Firebase App Hosting" src="https://img.shields.io/badge/Firebase-App%20Hosting-DD2C00?style=flat-square&logo=firebase&logoColor=white" />
    <img alt="Google Gemini" src="https://img.shields.io/badge/Gemini-3.8%20Flash-4285F4?style=flat-square&logo=googlegemini&logoColor=white" />
    <img alt="OpenAI Fallback" src="https://img.shields.io/badge/OpenAI-GPT--6%20Luna-412991?style=flat-square&logo=openai&logoColor=white" />
    <img alt="Upstash Redis" src="https://img.shields.io/badge/Upstash-Redis-00E9A3?style=flat-square&logo=redis&logoColor=000000" />
  </p>
  <br />
</div>

> **Verification Boundary:** Internyra performs bounded public-web research and deterministic heuristic analysis. It never scrapes private networks or behind login walls, rejects absolute safety claims (`FORBIDDEN_CLAIMS`), and ties every reported fact to a retrieved public source and verbatim excerpt.

---

## Overview & Product Evidence Model

Students routinely encounter shortened URLs (`tinyurl.com`, `forms.gle`), recruiter messages over WhatsApp or Telegram, and unverified internship portals requesting registration or training fees. General chatbots hallucinate company records, fail to safely inspect multi-hop shorteners, and conflate unverified recruiter claims with verified facts.

Internyra separates every investigation into **six non-overlapping evidence categories** (`REPORT_SCHEMA_VERSION = "3"`):

| Category | Meaning | Verification Rule |
|---|---|---|
| **Confirmed Facts** | Statements proven directly by retrieved public content | Requires URL match + verbatim quote match inside retrieved/hydrated source text |
| **Submitted Claims** | Assertions from the pasted message or submitted listing | Preserved explicitly as uncorroborated sender statements |
| **Contradictions** | Direct mismatches between sender claims and public records | Linked to the specific contradicting public observation |
| **Caution / Risk Indicators** | Deterministic or observed risk patterns (fees, shorteners, free webmail) | Tagged with severity (`low`, `moderate`, `high`) and observed basis |
| **Reasoned Inferences** | Analytical deductions from structural or identity signals | Labeled separately from direct source facts |
| **Unknowns & Coverage Gaps** | Unanswered checks (login walls, timeouts, `robots.txt` blocks) | Disclosed openly in Coverage & Limitations |

<details>
<summary><strong>Product Screenshots (Live Production Preview)</strong></summary>
<br />
<p align="center">
  <img src="docs/assets/screenshots/landing-page.png" alt="Internyra Public Landing Page" width="90%" />
</p>
<table>
  <tr>
    <td width="50%" valign="top">
      <strong>Student Desk (<code>/app</code>)</strong><br />
      <img src="docs/assets/screenshots/student-dashboard.png" alt="Student Verification Workspace" width="100%" />
    </td>
    <td width="50%" valign="top">
      <strong>Evidence Report (<code>/app/reports/[caseId]</code>)</strong><br />
      <img src="docs/assets/screenshots/investigation-report.png" alt="Investigation Report View" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>Redirect &amp; Quote Evidence</strong><br />
      <img src="docs/assets/screenshots/investigation-report-evidence.png" alt="Redirect Chain and Evidence Quotes" width="100%" />
    </td>
    <td width="50%" valign="top">
      <strong>New Inspection (<code>/app/verify</code>)</strong><br />
      <img src="docs/assets/screenshots/new-inspection.png" alt="New Inspection Form" width="100%" />
    </td>
  </tr>
</table>
</details>

---

## System Architecture

Internyra uses a **thin, untrusted client architecture** backed by an SSR/API boundary on **Firebase App Hosting (Cloud Run, `asia-southeast1`)**. Clients never write directly to Firestore and never hold provider secrets.

```mermaid
flowchart TB
    subgraph Client["Client & PWA Surface"]
        UI["Next.js App Router UI (/app, /app/admin, /login)"]
        SW["Static Service Worker (public/sw.js · Assets Only)"]
    end

    subgraph Runtime["Firebase App Hosting / Cloud Run (asia-southeast1)"]
        Guard["API Gatekeeper (Same-Origin, Rate Limits, Token & Claim Verification)"]
        Pipeline["Inspection Orchestrator (src/lib/pipeline/run-inspection.ts)"]
        Engine["Deterministic Local Engine (URL / Text Rules · src/lib/engine/)"]
        FetchGuard["SSRF & Network Guard (undici Pinned DNS · RFC-9309 robots.txt)"]
        Research["Bounded AI Research Coordinator (src/lib/research/coordinator.ts)"]
    end

    subgraph Platform["Managed Auth, Persistence, Cache & AI"]
        Auth["Firebase Auth (ID Tokens, Anon Upgrade, Custom Claims)"]
        Firestore["Cloud Firestore (Authoritative Store · Deny-by-Default Rules)"]
        Redis["Upstash Redis (3-Layer Cache, SET NX Locks, Quotas)"]
        Gemini["Google Gemini (gemini-3.8-flash · Primary Search + Synthesis)"]
        OpenAI["OpenAI Responses API (gpt-6-luna · Single Fallback)"]
        Secrets["Google Secret Manager (API Keys & Redis Credentials)"]
    end

    UI -->|Firebase ID Token + Same-Origin| Guard
    UI --- SW
    Guard --> Auth
    Guard --> Pipeline
    Pipeline --> Engine
    Pipeline --> FetchGuard
    Pipeline --> Research
    Research <--> Redis
    Research -->|Grounded Search + JSON Schema| Gemini
    Gemini -.->|Single Eligible Fallback| OpenAI
    FetchGuard -.->|External Public Web| Research
    Pipeline --> Firestore
    UI -->|Read Own Docs Only| Firestore
    Secrets -.->|Runtime Env Mount| Runtime
```

### Layer Responsibilities

| Layer | Key Modules | Architectural Responsibility |
|---|---|---|
| **Client & PWA** | `src/app/`, `src/components/`, `public/sw.js` | Renders editorial landing, student workspace, categorized report tabs, and admin console. Service worker (`internyra-static-v3`) caches immutable static assets and `/offline.html` only, purging caches on logout. |
| **API Gatekeeper** | `src/lib/server/guards.ts`, `src/lib/firebase/admin.ts` | Rejects foreign `Origin` mutations (`403 CROSS_ORIGIN`), checks sliding-window rate limits, verifies non-revoked Firebase ID tokens (`checkRevoked: true`), enforces admin dual gates, and strips internal lease fields. |
| **Inspection Coordinator** | `src/lib/pipeline/run-inspection.ts` | Acquires atomic Firestore run lease (`LEASE_MS = 3m`), resolves L3 cache or Redis stampede locks, runs deterministic + AI research pipelines, strips raw submitted message text, and records telemetry. |
| **Deterministic Engine** | `src/lib/engine/` | Executes instant zero-cost checks (IDN/Cyrillic homoglyphs, URL shorteners, non-standard ports, upfront fee pressure patterns, chat-only recruitment cues). |
| **Network Guard** | `src/lib/security/fetch-guard.ts` | Enforces `http`/`https` ports `80`/`443` only, blocks private/loopback/metadata IPs, pins validated DNS at TCP connect time via `undici` (`guardedLookup`), traces capped redirects, enforces `robots.txt`, 8s timeout, and 1 MB body cap. |
| **Research Core** | `src/lib/research/` | Runs Stages A–F: input normalization, PII-masked query planning, bounded web search + page hydration, Zod v4 schema synthesis, and verbatim quote matching. |
| **Persistence & Cache** | `src/lib/store/firestore-store.ts`, `src/lib/cache/redis.ts` | Cloud Firestore stores authoritative per-student reports, job metadata, usage events, and admin audits. Upstash Redis serves non-authoritative caching, distributed locks, rate-limit windows, and search budgets. |

---

## Request Lifecycle

Visitors can paste a link or message directly on `/` without pre-creating an account, yet **zero AI compute runs before verified sign-in**:

```mermaid
sequenceDiagram
    autonumber
    actor Visitor as Student / Visitor
    participant Browser as Client PWA
    participant Auth as Firebase Auth
    participant API as Next.js API Routes
    participant Redis as Upstash Redis
    participant Engine as Research Engine (A-F)
    participant DB as Cloud Firestore

    Visitor->>Browser: Paste internship URL or recruiter text on /
    Browser->>Auth: Ensure anonymous session (if signed out)
    Browser->>API: POST /api/inspections (Bearer ID Token)
    API->>DB: Save isolated record (status: pending_auth)
    API-->>Browser: 201 + signed X-Anonymous-Token proof
    Browser-->>Visitor: Open AuthDialog (Login / Google / Signup)

    Visitor->>Auth: Authenticate real student account
    Browser->>API: POST /api/inspections/claim (Bearer + X-Anonymous-Token)
    API->>DB: Verify proof & transfer ownership (status: queued)

    Browser->>API: POST /api/inspections/[id]/run (checkRevoked: true)
    API->>DB: Atomic lease beginRun() -> status: running (3m TTL)
    API->>Redis: Check L3 Analysis Cache (unless refresh: true)

    alt Cache Hit
        Redis-->>API: Validated ResearchReport + metadata
    else Cache Miss
        API->>Redis: Acquire stampede lock (SET NX EX 150s)
        API->>Engine: Run Local Heuristics + Stages A-F + Quote Verification
        Engine-->>API: Normalized ResearchReport
        API->>Redis: Populate L3 Cache & release lock (Lua token check)
    end

    API->>DB: Save report, purge raw submission.text, status: completed
    API-->>Browser: Streamed / fetched report UI (publicInspection)
```

---

## Research Pipeline

Every live execution (`POST /api/inspections/[id]/run`, `maxDuration = 240s`) runs a deterministic 6-stage coordinator in [coordinator.ts](src/lib/research/coordinator.ts):

```mermaid
flowchart LR
    A["Stage A: Normalize & Safe Redirect Trace"] --> B["Stage B: PII-Free Query Planning"]
    B --> C["Stage C: Grounded Search (Gemini -> OpenAI)"]
    C --> D["Stage D: Bounded Hydration (Max 4 Pages)"]
    D --> E["Stage E: Strict JSON Schema Synthesis"]
    E --> F["Stage F: Quote & Tier Verification (1-4)"]
```

1. **Stage A — Normalization & Redirect Resolution ([normalize.ts](src/lib/research/normalize.ts), [fetch-guard.ts](src/lib/security/fetch-guard.ts)):** Follows redirects safely hop-by-hop with SSRF DNS pinning, parses title/text/`contentHash`, masks emails/phones, and classifies contact channels (`corporate_domain`, `free_webmail`, `messaging_app`, `third_party_form`).
2. **Stage B — Deterministic Query Planning ([search-plan.ts](src/lib/research/search-plan.ts)):** Generates up to **6** targeted, PII-free queries covering corporate identity, claimed accreditations (e.g., AICTE/NSDC/UGC), listings, and community complaint discussions.
3. **Stage C — Bounded Search Grounding ([providers.ts](src/lib/research/providers.ts)):** Consumes global search budgets (`AI_SEARCH_DAILY_LIMIT`, `AI_SEARCH_MONTHLY_LIMIT`), checks Layer 2 company cache, calls Gemini (`gemini-3.8-flash` with `googleSearch`), and falls back **at most once** to OpenAI (`gpt-6-luna` with `web_search`) on eligible provider failures or empty citations.
4. **Stage D — Bounded Public Hydration:** Fetches up to **4** unique non-social citation pages (reusing Layer 1 Redis cache where warm) while honoring `robots.txt` rules and tracking outcomes (`retrieved`, `robots_disallowed`, `http_error`, `timeout`, `blocked`).
5. **Stage E — Schema-Constrained Synthesis:** Synthesizes `ResearchReportSchema` JSON (`maxOutputTokens: 4096`) with per-request prompt-injection fences (`fence()`), allowing **at most one** syntax repair retry without re-running paid web search.
6. **Stage F — Quote Verification & Trust Classification ([sources.ts](src/lib/research/sources.ts)):** Drops unsupported statements missing verbatim quotes in retrieved text (`droppedUnsupportedFacts`), blocks absolute safety phrases (`FORBIDDEN_CLAIMS`), assigns Source Trust Tiers `1–4` (`Official`, `Academic/Directory`, `Community/Anecdotal`, `Other`), applies injection safety downgrades (`detectPromptInjection`), and outputs `reportState` (`completed`, `partial`, `needs_review`, `source_unavailable`).

---

## Caching & Concurrency

Upstash Redis accelerates repeated lookups and coordinates concurrent requests while keeping **Cloud Firestore as the single permanent database**. Every Redis call degrades safely to pass-through execution or in-memory process fallbacks when Redis is unavailable.

```mermaid
flowchart TD
    Req["Incoming Run Request"] --> Refresh{"refresh === true?"}
    Refresh -->|Yes| Lock
    Refresh -->|No| L3{"L3 Analysis Cache Hit?"}
    L3 -->|Hit| Clone["Write Isolated Student Inspection (fromCache: true)"]
    L3 -->|Miss| Lock["Acquire Atomic Lock (SET NX EX 150s)"]
    Lock -->|Contended| Wait["Poll Cache Briefly to Deduplicate Paid Search"]
    Wait --> HitAfterWait{"Populated?"}
    HitAfterWait -->|Yes| Clone
    HitAfterWait -->|No| Run
    Lock -->|Acquired| L2{"L2 Company Cache & Search Budget Check"}
    L2 --> Run["Stages C-F + L1 Page Cache Lookup"]
    Run --> Write["Store in L3 Cache + Student Firestore Record"]
    Write --> Unlock["Lua Ownership Token Release (EVAL)"]
```

| Layer | Key Prefix & Normalization | TTL | Privacy & Isolation Boundary |
|---|---|---|---|
| **Layer 1: Page Cache** | `internyra:page:v1:<sha256>` (tracking params stripped) | `4 hours` | Public URL HTML-extracted text only |
| **Layer 2: Company Cache** | `internyra:company:v1:<sha256>` (lowercased entity key) | `18 hours` | Search notes, queries & public citations only; zero student message text |
| **Layer 3: Analysis Cache** | `internyra:analysis:<kind>:<verHash>:<contentHash>` | `12h` (link) / `24h` (message) | Keyed by parser/prompt/schema/strategy versions; reused results always write **separate** Firestore records per user |

- **Rate Limiting (`checkRateLimit`):** Redis `INCR` + `EXPIRE NX` pipeline counters per authenticated UID / IP bucket with local memory fallback.
- **Search Quotas (`checkAndConsumeSearchBudget`):** Atomic daily (`internyra:budget:search:day:YYYY-MM-DD`) and monthly (`internyra:budget:search:month:YYYY-MM`) counters prevent runaway provider search billing.

---

## Data Model

Firestore uses strict server-only ownership isolation (`asia-southeast1`) defined in [firestore.rules](firestore.rules) and [firestore.indexes.json](firestore.indexes.json):

```mermaid
erDiagram
    USERS {
        string uid PK
        string email
        string provider
        string createdAt
        string lastSeenAt
    }
    INSPECTIONS {
        string id PK
        string ownerUid FK
        string status "pending_auth | queued | running | completed | failed"
        string inputType "link | message"
        string leaseExpiresAt "3m server lease"
        object submission "raw text purged on finish"
        object research "Report v3 validated JSON"
    }
    INSPECTION_JOBS {
        string id PK
        string ownerUid FK
        string status
        number attempts
    }
    USAGE_EVENTS {
        string id PK
        string type "run | cache | provider | rate_limit"
        string createdAt
    }
    ADMIN_AUDIT_LOGS {
        string id PK
        string adminUid
        string action
        string targetId
        string createdAt
    }

    USERS ||--o{ INSPECTIONS : "owns (read-only client)"
    USERS ||--o{ INSPECTION_JOBS : "tracked by (server-only)"
```

- **State Machine:** `pending_auth` → `queued` → `running` (`LEASE_MS = 3m` takeover protection) → `completed` | `failed`.
- **Composite & Collection-Group Indexes:** `inspections (status ASC, createdAt ASC)` supports bounded 24h cleanup of abandoned `pending_auth` records; `inspections.createdAt` (`DESC`) supports cursor-paginated student history and admin inspection tables.

---

## Security & Trust Boundaries

| Trust Boundary | Enforcement Mechanism | Source |
|---|---|---|
| **Firestore Access Control** | Deny-by-default rules: **zero client writes anywhere**. Students can read only `users/{uid}/**`; `inspectionJobs`, `usageEvents`, and `adminAuditLogs` allow zero client access. | [firestore.rules](firestore.rules) |
| **Admin Dual Gate** | Requires non-revoked Firebase ID token + `admin === true` custom claim + exact server `uid === ADMIN_UID` match + non-anonymous session. All admin views log to `adminAuditLogs`. | [guards.ts](src/lib/server/guards.ts) |
| **SSRF & DNS Pinning** | Blocks private/loopback/link-local/metadata IPs on initial URL and every redirect; pins validated IP via `undici` `guardedLookup` to prevent DNS rebinding. | [fetch-guard.ts](src/lib/security/fetch-guard.ts) |
| **Prompt Injection Defense** | Untrusted pages and pasted outreach are wrapped in randomized per-request boundary delimiters (`fence()`), with heuristic escalation (`detectPromptInjection`) forcing caution states. | [prompts.ts](src/lib/research/prompts.ts) |
| **Data Minimization** | Raw submitted `submission.text` is discarded from Firestore immediately when an inspection finishes (preserving only length and truncated hash) and excluded from admin routes. Account deletion cascades across Firestore and Auth. | [run-inspection.ts](src/lib/pipeline/run-inspection.ts) |

---

## API Reference & Codebase Map

All API handlers return `Cache-Control: no-store`, `X-Request-Id`, and `{ error: { code, message, requestId } }` JSON on failure.

<details>
<summary><strong>API Endpoints (11 Route Handlers)</strong></summary>

| Group | Endpoint | Auth Level | Purpose |
|---|---|---|---|
| **Health** | `GET /api/status` | Public | Runtime AI availability flag (`{ aiEnabled }`) |
| **Intake** | `POST /api/inspections` | Firebase ID Token (`allowAnonymous`) | Validates URL/text; creates `pending_auth` (anon) or `queued` (student) |
| **History** | `GET /api/inspections` | Firebase ID Token (`allowAnonymous`) | Cursor-paginated inspections scoped to caller UID |
| **Claim** | `POST /api/inspections/claim` | Signed-in non-anon (`checkRevoked`) | Upgrades or transfers pending inspection (`X-Anonymous-Token` proof) |
| **Record** | `GET / DELETE /api/inspections/[id]` | Firebase ID Token (`allowAnonymous`) | Read/delete owner record (`publicInspection` strips lease internals) |
| **Pipeline** | `POST /api/inspections/[id]/run` | Signed-in non-anon (`checkRevoked`) | Acquires atomic lease, checks caches, executes local checks + Stages A–F |
| **Account** | `DELETE /api/user/account` | Signed-in non-anon (`checkRevoked`) | Deletes user profile, all inspections/jobs, and Auth identity |
| **Admin** | `GET /api/admin/data` | Verified Admin (Claim + `ADMIN_UID`) | Returns `?view=overview\|users\|inspections\|usage` (audited) |
| **Admin** | `GET /api/admin/inspections/[id]` | Verified Admin (Claim + `ADMIN_UID`) | Full sanitized inspection + telemetry (`submission.text` omitted; audited) |
| **Diagnostics** | `POST /api/admin/smoke` | Verified Admin (Claim + `ADMIN_UID`) | Live Gemini, OpenAI, Redis, and env-presence smoke probes inside Cloud Run |

</details>

<details>
<summary><strong>Architecture Directory Map</strong></summary>

```text
Internyra/
├── apphosting.yaml              # Cloud Run deployment config & Secret Manager env mounts
├── firebase.json                # Auth providers, Firestore rules/indexes & local emulators
├── firestore.rules              # Deny-by-default rules (zero client writes)
├── firestore.indexes.json       # Composite & collection-group cursor/cleanup indexes
├── next.config.ts               # Next.js 16 security headers & Cache Components config
├── public/
│   ├── brand/                   # Logo SVGs & standalone PWA icons
│   ├── images/                  # Curated photography & editorial product assets
│   ├── media/                   # Hero wildlife film (.webm / .mp4) & poster fallback
│   ├── manifest.json            # PWA manifest (display: standalone, start_url: /app)
│   ├── offline.html             # Safe offline fallback (never caches private reports)
│   └── sw.js                    # Static asset service worker + logout cache purge
├── src/
│   ├── app/                     # App Router pages, API handlers & Admin Console
│   ├── components/              # Editorial web sections, AppShell, Report panels & UI primitives
│   └── lib/
│       ├── cache/redis.ts       # Upstash Redis L1/L2/L3 caches, locks, limits & search budgets
│       ├── config/env.ts        # Strict Zod v4 client/server environment validation
│       ├── engine/              # Deterministic URL/text/file inspection rules
│       ├── firebase/            # Client SDK context & Admin SDK token/claim verification
│       ├── pipeline/            # Orchestration & atomic run-lease coordination
│       ├── research/            # Stages A-F modules (normalize, search-plan, providers, sources)
│       ├── security/            # SSRF guard, pinned DNS lookup & RFC-9309 robots.txt
│       └── store/               # Cloud Firestore repository & audit telemetry
└── tests/
    ├── unit/                    # Vitest suites (security, cache, pipeline, routes, research v3)
    ├── rules/                   # Firestore emulator security-rule isolation tests
    └── e2e/                     # Playwright accessibility (axe), security, PWA & UI flows
```

</details>

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework & UI** | Next.js `16.4.6` (App Router), React `19.3.0`, TypeScript `5`, Tailwind CSS v4, Lucide React `1.59.0` |
| **Validation & Network** | Zod `4.6.7`, `undici` `8.12.4` (DNS-pinned HTTP agent) |
| **Auth, DB & Hosting** | Firebase Auth (`13.2.0` / `firebase-admin` `14.5.0`), Cloud Firestore (`asia-southeast1`), Firebase App Hosting / Cloud Run, Google Secret Manager |
| **AI Providers** | Google Gemini (`@google/genai` `3.1.0`, `gemini-3.8-flash`) primary + OpenAI (`openai` `7.55.0`, `gpt-6-luna`) single fallback |
| **Caching & Testing** | Upstash Redis (`@upstash/redis` `1.41.0`), Vitest `5.0.5`, Playwright `1.64.1`, `@axe-core/playwright` `4.14.0`, `@firebase/rules-unit-testing` `6.0.0` |

---

## Quick Start

**Prerequisites:** Node.js `>= 20.9.0` (and Java if running Firebase Emulator tests).

```bash
git clone https://github.com/AbhishekkSwamii/Internyra.git
cd Internyra
npm install
cp .env.example .env.local   # Add your Firebase Web config & optional AI/Redis keys
npm run dev                  # http://localhost:3000
```

```bash
# Verification checks
npm run typecheck && npm run lint && npm test
npx next build --webpack     # Production build (use --webpack on Node 26+ if Turbopack exits)
npm run test:rules           # Firestore rules isolation tests (requires Emulator / Java)
npm run test:e2e             # Full Playwright suite against local Firebase Emulators
```

> For complete environment variables, Firebase Console provider setup, Secret Manager commands, and App Hosting deployment steps, see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## Known Boundaries & Authorship

- **Bounded Research Scope:** Each uncached run plans up to 6 searches, retains up to 8 citations, and hydrates up to 4 public pages (typically 30–90s uncached; cached matches return immediately via L3 cache). Login-walled portals (e.g., private ATS/LinkedIn pages) are reported honestly as unavailable.
- **License:** No `LICENSE` file is currently present in the repository.
- **Lead Developer:** Abhishek Swami ([`AbhishekkSwamii/Internyra`](https://github.com/AbhishekkSwamii/Internyra)) — contributor commits in Git history (`Kris54430`, `Sakshi Kumari`, `Satish kumar`).
