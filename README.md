<div align="center">
  <br />
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/logo-full-dark.svg" />
    <img alt="Internyra logo" src="public/brand/logo-full.svg" width="220" />
  </picture>

  <h1>Internyra — Investigate Before You Apply.</h1>

  <p>
    <strong>A bounded, multi-source AI internship intelligence and verification platform</strong> that investigates internship links, recruiter messages, company claims, and application funnels through evidence-backed public web research.
  </p>

  <p>
    <a href="https://internyra--internyra-385d6.asia-southeast1.hosted.app"><strong>Live Application</strong></a>
    &nbsp;·&nbsp;
    <a href="#system-architecture"><strong>Architecture</strong></a>
    &nbsp;·&nbsp;
    <a href="#research-pipeline"><strong>Research Pipeline</strong></a>
    &nbsp;·&nbsp;
    <a href="#local-installation"><strong>Installation</strong></a>
    &nbsp;·&nbsp;
    <a href="#api-documentation"><strong>API Reference</strong></a>
  </p>

  <p>
    <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16.4.6-000000?style=flat-square&logo=nextdotjs&logoColor=white" />
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" />
    <img alt="Firebase App Hosting" src="https://img.shields.io/badge/Firebase-App%20Hosting-DD2C00?style=flat-square&logo=firebase&logoColor=white" />
    <img alt="Google Gemini" src="https://img.shields.io/badge/Gemini-3.8%20Flash-4285F4?style=flat-square&logo=googlegemini&logoColor=white" />
    <img alt="OpenAI Fallback" src="https://img.shields.io/badge/OpenAI-GPT--6%20Luna-412991?style=flat-square&logo=openai&logoColor=white" />
    <img alt="Upstash Redis" src="https://img.shields.io/badge/Upstash-Redis%20Cache-00E9A3?style=flat-square&logo=redis&logoColor=000000" />
  </p>
  <br />
</div>

> **Important Investigation Boundary:** Internyra performs bounded public-web research and deterministic heuristic checks. It does not scrape the entire internet or private networks, and it never issues a certification that an offer is "guaranteed safe" or "100% legitimate." Every confirmed fact is tied directly to a retrieved public source.

---

## Table of Contents

- [Visual Application Showcase](#visual-application-showcase)
- [What Is Internyra?](#what-is-internyra)
- [Key Features](#key-features)
- [Investigation Report Showcase](#investigation-report-showcase)
- [System Architecture](#system-architecture)
- [Research Pipeline (Stages A–F)](#research-pipeline)
- [Tech Stack & Languages](#tech-stack)
- [Redis Caching Architecture](#redis-caching-architecture)
- [Project Structure](#project-structure)
- [Local Installation](#local-installation)
- [Firebase Setup](#firebase-setup)
- [AI Provider Configuration](#ai-provider-configuration)
- [Testing](#testing)
- [Deployment](#deployment)
- [API Documentation](#api-documentation)
- [Security, Privacy & Safeguards](#security-and-privacy)
- [PWA & Mobile Experience](#pwa-and-mobile)
- [Administration Console](#administration)
- [Live Application Walkthrough](#live-application-walkthrough)
- [Known Limitations](#known-limitations)
- [Contribution & Licensing](#contribution)
- [Author & Acknowledgement](#author-and-acknowledgement)

---

## Visual Application Showcase

All desktop and mobile views below were captured directly from the live production deployment at [`internyra--internyra-385d6.asia-southeast1.hosted.app`](https://internyra--internyra-385d6.asia-southeast1.hosted.app).

### Public Landing Page & Immediate Link/Message Entry

Visitors can paste any internship link or recruiter message directly from the hero. Submissions are staged securely behind a short-lived anonymous Firebase identity until account upgrade or sign-in, ensuring no unauthenticated AI usage occurs.

<p align="center">
  <img src="docs/assets/screenshots/landing-page.png" alt="Internyra Public Landing Page" width="92%" />
</p>

### Student Workspace, Submission Flow & Mobile PWA

<table>
  <tr>
    <td width="50%" valign="top">
      <p><strong>Student Dashboard (<code>/app</code>)</strong><br /><sub>Private Firestore-backed inspection history, status indicators, source counts, and cache markers.</sub></p>
      <img src="docs/assets/screenshots/student-dashboard.png" alt="Student Verification Workspace" width="100%" />
    </td>
    <td width="50%" valign="top">
      <p><strong>New Inspection (<code>/app/verify</code>)</strong><br /><sub>Dual URL and message submission flow with confidentiality warnings and optional entity context.</sub></p>
      <img src="docs/assets/screenshots/new-inspection.png" alt="New Internship Inspection Form" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <p><strong>Mobile Landing Experience (390×844)</strong><br /><sub>Responsive typography, touch-friendly target entry, and drawer navigation.</sub></p>
      <img src="docs/assets/screenshots/mobile-landing.png" alt="Mobile Landing Page" width="60%" />
    </td>
    <td width="50%" valign="top">
      <p><strong>Mobile App Shell & Bottom Bar (390×844)</strong><br /><sub>Installable PWA shell with dedicated bottom navigation for Dashboard, Verify, and Settings.</sub></p>
      <img src="docs/assets/screenshots/mobile-dashboard.png" alt="Mobile Student Workspace PWA" width="60%" />
    </td>
  </tr>
</table>

---

## What Is Internyra?

### The Problem

Students frequently receive unsolicited internship opportunities through shortened links (`tinyurl.com`, `forms.gle`), WhatsApp and Telegram messages, unbranded Google Forms, and look-alike training-program portals claiming affiliations with academic bodies or major technology companies. Many hide registration fees, training upsells, or personal data collection behind fake urgency.

### Why a Single AI Answer Is Not Enough

Asking a general chatbot "Is this internship real?" fails for three engineering reasons:
1. Unconstrained models **hallucinate corporate details, URLs, and dates** when no public record exists.
2. Submitting a URL shortener without safe redirect resolution leaves the model **guessing at an opaque link** instead of inspecting the destination form or portal.
3. Unverified claims and community rumors get **blended together** with factual evidence, creating false confidence or vague refusals.

### How Internyra Approaches Verification

Internyra combines deterministic local verification heuristics, SSRF-hardened target fetching, bounded public-web search grounding, external source hydration, strict Zod schema normalization, and verbatim quote validation before saving any finding:

- **Evidence-linked findings:** Facts require a retrieved public source and a matching quote from retrieved text.
- **Explicit claim separation:** Distinguishes **Confirmed Facts**, **Submitted Claims**, **Contradictions**, **Caution/Risk Indicators**, **Inferences**, and **Open Unknowns**.
- **Safe redirect inspection:** Traces multi-hop shorteners while validating every hop against DNS rebinding and private IP ranges.
- **Per-student history & multi-layer caching:** Upstash Redis reuses bounded research safely across students while writing separate, private Firestore records per student.
- **Role-separated admin visibility:** Authenticated administrators inspect system telemetry, provider health, usage events, and full investigation reports without viewing unredacted personal student messages.

---

## Key Features

### For Students
- **Authentication:** Email/password registration, Google sign-in, password reset, and secure upgrade/transfer of pre-login visitor submissions (`X-Anonymous-Token` proof-of-possession).
- **Flexible Intake:** Submit internship/job application URLs or paste WhatsApp, Telegram, email, or offer-letter text.
- **Company & Opportunity Investigation:** Extracts candidate company names, official website domains, corporate signals, advertised roles, stipend vs. fee disclosures, and accreditation claims (e.g., AICTE/NSDC).
- **Recruiter & Channel Analysis:** Identifies corporate-domain contacts vs. free webmail, messaging-app handles, or third-party intake forms.
- **Source-Backed Reports:** Interactive categorized tabs (`Confirmed facts`, `Contradictions`, `Caution signals`, `Submitted & unverified claims`, `Inferences & unknowns`), tiered sources, expandable coverage/queries log, Print Report, Export JSON, and on-demand **Run fresh search**.
- **Responsive PWA:** Installable progressive web app with bottom mobile navigation and static asset offline fallback (`/offline.html`).

### AI Research Engine
- **Primary + Fallback Providers:** Google Gemini (`gemini-3.8-flash`) primary with single-retry fallback to OpenAI Responses API (`gpt-6-luna`) on provider errors or `no_usable_sources`.
- **Two-Stage Architecture:** Separates grounded web search (`googleSearch` / `web_search`) from strict JSON-schema structured synthesis (`REPORT_JSON_SCHEMA`).
- **Deterministic Query Planning:** Generates targeted searches across official websites, corporate/registry footprints, claimed accreditation portals, community discussions (Reddit/Quora), and fee/complaint reports.
- **Evidence Guardrails:** Drops unquoted statements, rejects absolute legitimacy claims (`FORBIDDEN_CLAIMS`), detects embedded prompt-injection patterns, and classifies output states (`completed`, `partial`, `needs_review`, `source_unavailable`).
- **Search Cost Budgets:** Active daily (`100`) and monthly (`2000`) search caps plus per-run query (`6`), source (`8`), and page-fetch (`4`) bounds.

### For Administrators
- **Verified Admin Access:** Enforced server-side via Firebase non-revoked ID token verification + `admin: true` custom claim + exact `ADMIN_UID` match.
- **Operations Overview:** Real-time Firestore counts (resilient partial degradation showing `"Unavailable"` rather than synthetic zeroes), Redis/AI switch health, and usage totals.
- **Full Report Telemetry (`/app/admin/reports/[id]`):** Click any inspection row to view stage-by-stage timelines, executed queries, cache hit/age, latency, fallback reasons, rejected fact counts, and the same student report panels (with pasted `submission.text` stripped for privacy).
- **Live Infrastructure Diagnostics (`/api/admin/smoke`):** On-demand live probes of Gemini, OpenAI, and Upstash Redis directly from Cloud Run.

### Infrastructure (Verified Live Configuration)
- **Authentication:** Firebase Authentication (Email/Password, Google OAuth, Anonymous temporary visitor upgrade)
- **Database:** Cloud Firestore (`asia-southeast1`) with deny-by-default security rules
- **Hosting & Runtime:** Firebase App Hosting (`internyra`) running managed Cloud Run (`asia-southeast1`)
- **Caching & Locks:** Upstash Redis (3-layer cache, atomic `SET NX EX` locks, rate limiting, search budget counters)
- **Secrets:** Google Secret Manager (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`)

---

## Investigation Report Showcase

Every completed inspection renders an evidence-structured report (`REPORT_SCHEMA_VERSION = "3"`) built around clarity and source accountability. Below is a live production investigation of `https://tinyurl.com/aicteskillbuilding2025`:

<p align="center">
  <img src="docs/assets/screenshots/investigation-report.png" alt="Completed Investigation Report — Executive Summary, Company, Opportunity & Recruiter Cards" width="92%" />
</p>

<p align="center">
  <img src="docs/assets/screenshots/investigation-report-evidence.png" alt="Completed Investigation Report — Redirect Chain & Quote-Verified Facts" width="92%" />
</p>

### How Evidence Categories Are Separated

| Category | Meaning | Trust Requirement |
|---|---|---|
| **Confirmed Facts** | Statements supported directly by retrieved source text | Requires exact URL match + verbatim quote from retrieved/hydrated content |
| **Submitted Claims** | Assertions made inside the user-submitted link/form/message | Preserved for review without treating sender claims as proven facts |
| **Contradictions** | Direct conflicts between submitted claims and retrieved evidence | Linked to conflicting source observation |
| **Caution / Risk Indicators** | Observed fraud/risk patterns (upfront fees, URL shorteners, off-platform chat) | Tagged with severity (`low`, `moderate`, `high`) and basis |
| **Reasoned Inferences** | Analytical conclusions drawn from multiple signals | Paired explicitly with observed basis |
| **Unverified Claims & Unknowns** | Material gaps (e.g., uncorroborated accreditation, missing corporate registry) | Listed openly in Coverage & Limitations |

### Report Sections Included
1. **Executive Summary Banner:** Verdict pill (`STATUS_LABEL`), `reportState`, confidence rating, web-search source count, provider/model tag, cache freshness badge, and `Run fresh search` trigger.
2. **Company Profile Card:** Entity name, website presence status, official URL, location/sector, and registration/corporate signals if corroborated.
3. **Opportunity Profile Card:** Program/role title, channel, compensation/fee mentions, and accreditation corroboration status.
4. **Recruiter & Communication Analysis:** Contact channel classification (`corporate_domain`, `free_webmail`, `messaging_app`, `third_party_form`) and corroboration status.
5. **Website & Redirect Investigation:** Original URL, step-by-step HTTP redirect hops (`301`/`302`), final resolved destination, and domain alignment.
6. **Categorized Findings & Evidence Tabs:** Interactive filterable view across Facts, Contradictions, Cautions, Claims, and Inferences.
7. **Tiered Sources Reviewed:** Tier 1 (`Official / Primary`), Tier 2 (`Directory / Academic / Job Board`), Tier 3 (`Community / Anecdotal` badge), Tier 4 (`Submitted / Other`), HTTP status, and excerpt.
8. **Expandable Coverage & Limitations:** Search execution status, executed queries, retrieved vs. blocked/robots-disallowed URLs, and unchecked areas.
9. **Recommended Next Actions:** Practical verification steps tailored to the findings.

---

## System Architecture

```mermaid
flowchart TD
    Student["Student / Visitor Browser (PWA)"] --> NextApp["Next.js 16 App Router (Firebase App Hosting / Cloud Run)"]
    NextApp --> Auth["Firebase Authentication (ID Tokens & Custom Claims)"]
    NextApp --> ApiRoutes["Next.js API Routes (Same-Origin, Rate Limits & Server Guards)"]

    ApiRoutes --> Pipeline["Inspection Pipeline & Coordinator"]

    Pipeline --> FetchGuard["URL Retrieval & Redirect Trace (SSRF / DNS Pinning / RFC-9309 robots.txt)"]
    Pipeline --> SearchEngine["Bounded Search & Synthesis (Gemini 3.8 Flash / OpenAI GPT-6 Luna)"]
    Pipeline --> RedisCache["Upstash Redis (3-Layer Cache, Locks, Rate Limits & Budget Guard)"]

    FetchGuard --> Validator["Evidence & Quote Validation (Zod v4 Schema + Tiered Sources)"]
    SearchEngine --> Validator
    RedisCache --> Validator

    Validator --> Firestore["Cloud Firestore (asia-southeast1 · Source of Truth)"]
    Firestore --> StudentUI["Student Core (/app, /app/verify, /app/reports)"]
    Firestore --> AdminUI["Admin Console (/app/admin, /app/admin/reports)"]
```

### Layer Responsibilities
- **Client / PWA (`src/app/`, `src/components/`):** Renders public landing pages, authenticated student workspace, investigation reports, and admin UI. Communicates with API routes using Firebase ID tokens; never stores private secrets.
- **API Gatekeeper (`src/lib/server/guards.ts`, `src/lib/firebase/admin.ts`):** Verifies same-origin headers, validates non-revoked Firebase ID tokens, enforces rate limits (`checkRateLimit`), and strips server-only lease fields via `publicInspection`.
- **Research & Security Core (`src/lib/research/`, `src/lib/security/`, `src/lib/engine/`):** Combines deterministic local rule checks (`runVerification`), SSRF-hardened retrieval (`safeFetchUrl`), and two-stage search + synthesis (`runResearch`).
- **Persistence (`src/lib/store/firestore-store.ts`):** Manages atomic inspection leases (`beginRun`), ownership transfers (`transferPending`), student records (`users/{uid}/inspections/{id}`), job pointers (`inspectionJobs/{id}`), `usageEvents`, and `adminAuditLogs`.

---

## Research Pipeline

All inspection runs (`POST /api/inspections/[id]/run`, `maxDuration = 240`) follow an atomic lease-protected flow coordinated by [coordinator.ts](src/lib/research/coordinator.ts):

```mermaid
flowchart LR
    A["Stage A: Input Normalization & Redirect Trace"] --> B["Stage B: Query Planning (Max 6 Queries)"]
    B --> C["Stage C: Grounded Web Search (Gemini -> OpenAI Fallback)"]
    C --> D["Stage D: Bounded Page Hydration (Max 4 Public Pages)"]
    D --> E["Stage E: Strict JSON Schema Synthesis"]
    E --> F["Stage F: Verbatim Quote & Source Tier Validation"]
```

1. **Stage A — Input Acquisition & Normalization ([normalize.ts](src/lib/research/normalize.ts), [fetch-guard.ts](src/lib/security/fetch-guard.ts)):**
   Safely follows HTTP redirects, validates every hop for SSRF, enforces RFC-9309 `Allow`/`Disallow` `robots.txt` rules, extracts `finalUrl`, `title`, text, and `contentHash`, parses company/program titles, detects URL shorteners/forms/free-mail channels, and masks personal emails/phones before downstream search.
2. **Stage B — Search Query Planning ([search-plan.ts](src/lib/research/search-plan.ts)):**
   Generates deterministic, PII-free queries targeting official company domains, LinkedIn/corporate records, claimed accreditations (e.g., AICTE/NSDC/UGC), student reviews (Reddit/Quora), and fee complaints.
3. **Stage C — Grounded Public Web Search ([providers.ts](src/lib/research/providers.ts)):**
   Checks Layer 2 Redis company cache and `checkAndConsumeSearchBudget`. Calls Gemini `googleSearch` (or falls back once to OpenAI `web_search` on eligible errors or empty citations) and unwraps grounding redirect URLs safely via `resolveSafeRedirectUrl`.
4. **Stage D — Bounded Public Page Hydration:**
   Fetches up to `AI_SEARCH_MAX_FETCH_PAGES` unique non-social public citations (checking Layer 1 cache first), recording retrieval outcomes (`retrieved`, `robots_disallowed`, `http_error`, `timeout`, `blocked`).
5. **Stage E — Structured Synthesis:**
   Executes schema-guided JSON generation (`REPORT_JSON_SCHEMA`, `maxOutputTokens: 4096`) with Zod array preprocessors (`coerceStringList`). Performs **at most one** JSON repair retry if validation fails, without re-running paid web search.
6. **Stage F — Evidence & Citation Validation ([sources.ts](src/lib/research/sources.ts)):**
   Matches fact quotes verbatim against retrieved page/hydrated text, drops unsupported statements (`droppedUnsupportedFacts`), classifies source Trust Tiers `1–4`, applies prompt-injection downgrades, and computes `reportState` (`completed`, `partial`, `needs_review`, `source_unavailable`).

---

## Tech Stack

### Application & Infrastructure Stack

| Category | Verified Technology | Notes |
|---|---|---|
| **Framework** | Next.js `16.4.6` | App Router, Cache Components, `partialPrefetching` |
| **UI Library** | React `19.3.0`, Lucide React `1.59.0`, Three.js `0.186.1` | Interactive 3D Evidence Lens hero + icon system |
| **Styling** | Tailwind CSS v4 (`@tailwindcss/turbopack`) | Configured in `next.config.ts` and `src/app/globals.css` |
| **Validation** | Zod `4.6.7` | Environment, API payload, and LLM output schemas |
| **Authentication** | Firebase Authentication (`firebase` `13.2.0`, `firebase-admin` `14.5.0`) | Email/password, Google OAuth, anonymous upgrade, admin custom claims |
| **Database** | Cloud Firestore (`asia-southeast1`) | Server-managed records, collection-group indexes, deny-by-default rules |
| **Hosting & Runtime** | Firebase App Hosting & Cloud Run | Managed Next.js SSR/API container (`cpu: 1`, `memoryMiB: 512`) |
| **Primary AI** | Google Gemini (`gemini-3.8-flash` via `@google/genai` `3.1.0`) | Google Search grounding + `responseJsonSchema` synthesis |
| **Fallback AI** | OpenAI Responses API (`gpt-6-luna` via `openai` `7.55.0`) | `web_search` tool + structured JSON schema synthesis |
| **Cache & Coordination** | Upstash Redis (`@upstash/redis` `1.41.0`) | HTTP REST cache, atomic locks, rate limits, search budgets |
| **HTTP Fetching** | `undici` `8.12.4` | Custom `Agent` pinned DNS lookup (`guardedLookup`) for SSRF safety |
| **Secrets** | Google Secret Manager | Mounted to Cloud Run runtime via `apphosting.yaml` |
| **Testing** | Vitest `5.0.5`, Playwright `1.64.1`, `@axe-core/playwright` `4.14.0`, `@firebase/rules-unit-testing` `6.0.0` | Unit/integration, security rules, E2E, and WCAG accessibility |

### Repository Languages

Based on direct file audit across `src/` and `scripts/` (configuration formats and markup/stylesheets kept separate from programming languages):

- **Programming Languages:** TypeScript (`src/`, `scripts/`, `tests/`, `vitest.config.mts`, `playwright.config.ts`), JavaScript (`public/sw.js`, `eslint.config.mjs`)
- **Markup & Stylesheets:** CSS (`src/app/globals.css`), HTML (`public/offline.html`), SVG (`public/brand/*.svg`)
- **Configuration & Policy:** JSON (`package.json`, `firestore.indexes.json`, `firebase.json`, `public/manifest.json`), YAML (`apphosting.yaml`), Firestore Rules (`firestore.rules`)

### Development Tools
- **Version Control:** Git, GitHub
- **Runtime / Package Manager:** Node.js (`>=20.9.0`), npm
- **CLIs & Build:** Firebase CLI (`firebase`), Google Cloud SDK (`gcloud`), Google Cloud Build, `tsx` (`4.23.15`)

---

## Redis Caching Architecture

Upstash Redis acts strictly as a low-latency cache, lock, rate-limiter, and search-budget layer. **Cloud Firestore remains the authoritative permanent database.** All features degrade safely if Redis is unconfigured or temporarily unreachable.

```mermaid
flowchart TD
    Req["Inspection Request (URL or Message)"] --> Norm["Normalize URL & Strip Tracking Params"]
    Norm --> L3{"Layer 3 Cache Hit? (Analysis 12h/24h)"}
    L3 -->|Yes| Clone["Write New Isolated Record to Student's Firestore Tree (fromCache: true)"]
    L3 -->|No| Lock["Acquire Atomic Lock (SET NX EX 150s)"]
    Lock -->|Contended| Wait["Poll Cache Briefly to Avoid Duplicate Paid Work"]
    Lock -->|Acquired| L2{"Layer 2 Company Cache? (18h) / Budget Check"}
    L2 --> SearchRun["Execute Grounded Search + Layer 1 Page Cache (4h) + Synthesis"]
    SearchRun --> Save["Write Report to Redis Cache + Student Firestore Record"]
    Save --> Unlock["Release Ownership Lock"]
```

| Layer | Purpose | Key Pattern | TTL | Privacy Rule |
|---|---|---|---|---|
| **Layer 1: Page Cache** | Public retrieved web pages & HTTP metadata | `internyra:page:v1:<sha256>` | 4 hours | Public URL content only; tracking params stripped |
| **Layer 2: Company Search Cache** | Company search summaries, executed queries & citations | `internyra:company:v1:<sha256>` | 18 hours | Normalized company name only; zero student message PII |
| **Layer 3: Opportunity Analysis Cache** | Reusable validated `ResearchReport` keyed by content, parser/prompt/schema versions & provider strategy | `internyra:analysis:<kind>:<verHash>:<contentHash>` | 12h (`link`) / 24h (`message`) | Reused across students as **separate** Firestore records; bypassed via `{ refresh: true }` |

Additional Redis controls:
- **Atomic Stampede Locks:** `acquireLock` uses `SET <key> <token> NX EX 150`; `releaseLock` compares ownership tokens via Lua `EVAL` before deleting.
- **Sliding Window Rate Limits:** `checkRateLimit` uses Redis `INCR` + `EXPIRE NX` pipeline with per-instance memory fallback.
- **Search Budget Counters:** `checkAndConsumeSearchBudget` increments `internyra:budget:search:day:YYYY-MM-DD` and `internyra:budget:search:month:YYYY-MM` against configurable ceilings.

---

## Project Structure

```text
Internyra/
├── apphosting.yaml                      # Firebase App Hosting Cloud Run config, public env & Secret Manager bindings
├── firebase.json                        # Auth providers, Firestore rules/indexes, emulator ports, App Hosting ignore list
├── firestore.rules                      # Deny-by-default security rules (client read own tree only; zero client writes)
├── firestore.indexes.json               # Composite + collection-group indexes (createdAt, status, id)
├── next.config.ts                       # Next.js 16 configuration, strict HTTP security headers, Turbopack CSS loader
├── package.json                         # Dependencies and npm scripts
├── .env.example                         # Safe environment variable template
├── public/
│   ├── brand/                           # Official SVGs (logo-full, logo-full-dark, logo-icon, favicon) & PWA PNG icons
│   ├── images/internyra/                # Curated product photography WebP/JPG assets
│   ├── manifest.json                    # Web App Manifest (standalone PWA config)
│   ├── offline.html                     # Safe offline navigation fallback (never caches private reports)
│   └── sw.js                            # Service worker (caches immutable static assets only; clears caches on logout)
├── scripts/
│   ├── set-admin-claim.ts               # Provision single verified admin custom claim & print ADMIN_UID
│   ├── smoke-ai.ts                      # Opt-in live check for Gemini and OpenAI API access
│   └── smoke-redis.ts                   # Opt-in live PING, TTL & SET NX lock check against Upstash Redis
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── admin/
│   │   │   │   ├── data/route.ts        # GET admin overview, users, inspections & usage telemetry
│   │   │   │   ├── inspections/[id]/route.ts # GET full sanitized inspection report & telemetry (admin only)
│   │   │   │   └── smoke/route.ts       # POST live Gemini/OpenAI/Redis diagnostics from Cloud Run
│   │   │   ├── inspections/
│   │   │   │   ├── route.ts             # POST create inspection / GET paginated student list
│   │   │   │   ├── claim/route.ts       # POST upgrade/transfer anonymous pending inspection
│   │   │   │   └── [id]/
│   │   │   │       ├── route.ts         # GET / DELETE owner-scoped inspection
│   │   │       │       └── run/route.ts     # POST atomic lease execution of local + AI pipeline
│   │   │   ├── status/route.ts          # GET dynamic AI availability status
│   │   │   └── user/account/route.ts    # DELETE account & cascade delete Firestore records
│   │   ├── app/
│   │   │   ├── page.tsx                 # Student workspace dashboard
│   │   │   ├── verify/page.tsx          # New inspection submission form
│   │   │   ├── reports/[caseId]/page.tsx# Investigation report & deterministic verification view
│   │   │   ├── settings/page.tsx        # Profile, PWA install trigger, data retention & account deletion
│   │   │   └── admin/
│   │   │       ├── page.tsx             # Protected Admin Intelligence Console
│   │   │       └── reports/[id]/page.tsx# Admin telemetry + full report inspection page
│   │   ├── auth/ login/ signup/         # Authentication routes
│   │   ├── privacy/ terms/              # Policy pages
│   │   └── page.tsx                     # Public editorial landing page & visitor checker
│   ├── components/                      # Auth dialogs, 3D Lens, PWA install, report panels, admin/student UI
│   ├── lib/
│   │   ├── cache/redis.ts               # Upstash Redis multi-layer cache, locks, rate limits & budgets
│   │   ├── config/                      # Client/server Zod environment schemas
│   │   ├── engine/                      # Deterministic URL/text/file rule verification engine
│   │   ├── firebase/                    # Client SDK, auth context & Admin SDK token verification
│   │   ├── pipeline/run-inspection.ts   # End-to-end inspection orchestrator
│   │   ├── research/                    # normalize, search-plan, providers, sources, coordinator, prompts, types
│   │   ├── security/fetch-guard.ts      # SSRF guard, DNS pinning, redirect resolver, RFC-9309 robots.txt
│   │   ├── server/                      # Guards, HTTP helpers, same-origin checks
│   │   └── store/firestore-store.ts     # Cloud Firestore repository implementation
│   └── types/verification.ts            # Core local engine interfaces
├── tests/
│   ├── unit/                            # Vitest unit, security, cache, pipeline & route suites
│   ├── rules/                           # Firestore security rules emulator tests
│   └── e2e/                             # Playwright accessibility, security, PWA, student & admin flows
└── docs/
    ├── assets/screenshots/              # Live production screenshots rendered in this README
    ├── ARCHITECTURE.md                  # Data model & trust boundary documentation
    ├── DEPLOYMENT.md                    # Firebase setup, Secret Manager & rollout checklist
    └── INTERNYRA_RESEARCH_ENGINE_AND_REPORTING_HANDOFF.md
```

---

## Local Installation

### Prerequisites
- **Node.js:** `>= 20.9.0` (verified on Node v26 locally; matches `package.json` `engines`)
- **npm:** Included with Node.js
- **Java:** Required only when running Firebase Auth/Firestore emulators (`npm run test:rules`, `npm run test:e2e`)

### 1. Clone & Install

```bash
git clone https://github.com/AbhishekkSwamii/Internyra.git
cd Internyra
npm install
```

### 2. Configure Environment (`.env.local`)

Copy `.env.example` into `.env.local` and fill in safe local values. **Never commit `.env`, `.env.local`, or place server secrets under `NEXT_PUBLIC_`.**

```bash
cp .env.example .env.local
```

| Variable | Scope | Purpose | Default / Safe Dev Value |
|---|---|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Public client | Firebase Web API key | Project Firebase Web key |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Public client | Firebase Auth domain | `<project>.firebaseapp.com` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Public client | Firebase Project ID | `<project-id>` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Public client | Firebase Web App ID | `<app-id>` |
| `FIREBASE_PROJECT_ID` | Server only | Admin SDK project target | `<project-id>` |
| `FIREBASE_CLIENT_EMAIL` | Server optional | Local service account email (optional with ADC) | Leave blank if using `gcloud` ADC |
| `FIREBASE_PRIVATE_KEY` | Private secret | Local service account key (optional with ADC) | Never commit or expose |
| `GEMINI_API_KEY` | Private secret | Google Gemini API key | Keep local only |
| `GEMINI_MODEL` | Server config | Primary Gemini model ID | `gemini-3.8-flash` |
| `OPENAI_API_KEY` | Private secret | OpenAI Responses API key | Keep local only |
| `OPENAI_MODEL` | Server config | Fallback OpenAI model ID | `gpt-6-luna` |
| `AI_PROVIDER_ORDER` | Server config | Provider evaluation order | `gemini,openai` |
| `AI_INSPECTIONS_ENABLED` | Server config | Master AI execution kill switch | `false` (set `true` once keys tested) |
| `AI_WEB_SEARCH_ENABLED` | Server config | Enables live Stage C search grounding | `false` (enable with budgets configured) |
| `AI_TIMEOUT_MS` | Server config | Provider HTTP timeout (`5000`–`120000`) | `60000` |
| `AI_SEARCH_MAX_QUERIES` | Server config | Max planned queries per run (`1`–`10`) | `6` |
| `AI_SEARCH_MAX_SOURCES` | Server config | Max search citations retained (`1`–`15`) | `8` |
| `AI_SEARCH_MAX_FETCH_PAGES` | Server config | Max external pages hydrated (`0`–`8`) | `4` |
| `AI_SEARCH_DAILY_LIMIT` | Server config | Daily live search cap (`1`–`50000`) | `100` |
| `AI_SEARCH_MONTHLY_LIMIT` | Server config | Monthly live search cap (`1`–`200000`) | `2000` |
| `UPSTASH_REDIS_REST_URL` | Private secret | Upstash Redis REST endpoint | Optional locally |
| `UPSTASH_REDIS_REST_TOKEN` | Private secret | Upstash Redis bearer token | Optional locally |
| `ADMIN_UID` | Server config | Single verified admin Firebase UID | Set from `npm run admin:claim` |
| `APP_BASE_URL` | Server config | Local/production origin check base | `http://localhost:3000` |

### 3. Start Local Development

```bash
npm run dev
```

Open **`http://localhost:3000`**.

---

## Firebase Setup

1. **Create / Select Firebase Project:** Provision Firestore in your target region (e.g., `asia-southeast1`) and copy web configuration values into `.env.local` and `apphosting.yaml`.
2. **Authentication Providers (`firebase.json`):** Enable Anonymous, Email/Password, and Google Sign-In. In **Firebase Console → Authentication → Settings → Authorized domains**, add your App Hosting domain (`internyra--internyra-385d6.asia-southeast1.hosted.app` or your custom domain) so Google Sign-In popups succeed.
3. **API Key Restrictions:** Restrict `NEXT_PUBLIC_FIREBASE_API_KEY` in Google Cloud Console to your authorized site domains and Identity Toolkit / Firebase APIs.
4. **Deploy Security Rules & Indexes:**
   ```bash
   firebase deploy --only firestore --project <your-project-id>
   ```
   Ensure `firestore.indexes.json` includes `COLLECTION_GROUP` `ASCENDING` field overrides on `inspections.status` and `inspections.id`, plus `COLLECTION_GROUP` `DESCENDING` on `inspections.createdAt`.
5. **Provision Single Administrator Account:** Sign up with a verified non-anonymous email in the app, authenticate `gcloud auth application-default login`, then run:
   ```bash
   ADMIN_EMAIL=you@example.com FIREBASE_PROJECT_ID=<your-project-id> npm run admin:claim
   ```
   Place the printed UID into `ADMIN_UID` in `apphosting.yaml` (never store passwords in code).
6. **Secret Manager Setup:** Store all 4 private secrets in Google Secret Manager without putting values in command history:
   ```bash
   firebase apphosting:secrets:set internyra-gemini-api-key
   firebase apphosting:secrets:set internyra-openai-api-key
   firebase apphosting:secrets:set internyra-upstash-rest-url
   firebase apphosting:secrets:set internyra-upstash-rest-token
   ```
   Grant runtime service-account access with `firebase apphosting:secrets:grantaccess ... --backend internyra`.

---

## AI Provider Configuration

- **Primary Provider (`gemini-3.8-flash`):** Handles Stage C Google Search grounding (`tools: [{ googleSearch: {} }]`) and Stage E structured synthesis (`responseMimeType: "application/json"` with `responseJsonSchema`).
- **Fallback Provider (`gpt-6-luna`):** Invoked via OpenAI Responses API (`tools: [{ type: "web_search" }]`) **at most once** when Gemini experiences an eligible provider failure (`transient`, `quota`, `auth`, `config`) or returns `no_usable_sources`. Never falls back on invalid client input or unrecoverable policy/validation rejection.
- **Cost Consideration & Budget Protection:** Live web search grounding (`googleSearch` / `web_search`) invokes external search calls that carry per-query billing beyond provider free tiers (Gemini 3+ offers a monthly free search quota before per-query fees; OpenAI bills per `web_search` tool call plus content tokens). To avoid surprise bills, Internyra enforces `AI_SEARCH_DAILY_LIMIT=100`, `AI_SEARCH_MONTHLY_LIMIT=2000`, `AI_SEARCH_MAX_QUERIES=6`, `AI_SEARCH_MAX_FETCH_PAGES=4`, and Upstash Redis multi-layer caching. If budgets are hit or `AI_INSPECTIONS_ENABLED=false`, AI search halts gracefully without crashing submissions.

---

## Testing

| Command | Scope | Latest Verified Result |
|---|---|---|
| `npm run typecheck` | TypeScript strict type checking (`tsc --noEmit`) | **PASS** (0 errors) |
| `npm run lint` | ESLint (`eslint-config-next` 16.4.6) | **PASS** (0 errors) |
| `npm test` | Vitest unit, security, cache, research v3 & route tests (`tests/unit/`) | **PASS** — `12/12` files, `222/222` tests |
| `npm run test:rules` | Firestore Security Rules isolation & write-denial tests (`Firebase Emulator`) | **PASS** — `12/12` rules tests |
| `npm run test:e2e` | Playwright browser suite (`Auth + Firestore Emulators`, axe-core a11y, security, PWA) | **PASS** — `127` passed, `65` skipped, `0` failed |
| `npm run build` | Production Next.js Turbopack build (`21/21` routes) | **PASS** (also verified via Cloud Build `2e21b89`) |
| `npm run smoke:redis` | Opt-in live Upstash Redis `PING`, TTL, and `SET NX` lock check | **PASS** |
| `npm run smoke:ai` | Opt-in live Gemini & OpenAI minimal health check | **PASS** |

> **Emulator & Viewport Note:** The 65 skipped E2E tests reflect project/viewport conditionals in Playwright specs (desktop-only vs. mobile-only layout tests across `Pixel 7` and `Desktop Chrome`, plus emulator service-worker conditions). Emulator E2E runs verify browser behavior locally against emulated Auth/Firestore rather than every physical hardware model.

---

## Deployment

Internyra deploys **exclusively to Firebase App Hosting** (managed Cloud Run runtime in `asia-southeast1`; **no Vercel is used**):

- **Firebase Project:** `internyra-385d6`
- **Backend ID:** `internyra`
- **Region:** `asia-southeast1`

### Commands

```bash
# Deploy Firestore security rules and collection-group indexes
firebase deploy --only firestore --project internyra-385d6

# Deploy Next.js app & runtime config (apphosting.yaml; .env* excluded by firebase.json ignore)
firebase deploy --only apphosting --project internyra-385d6
```

- Local `.env.local` files are **never uploaded** (`firebase.json` `ignore` list blocks `.env*`). All production keys live in Google Secret Manager and are bound in [apphosting.yaml](apphosting.yaml).
- **CI/CD Status:** Native GitHub App Hosting auto-rollouts (`codeRepository` binding) remain optional and unlinked until connected once in Firebase Console (`App Hosting → internyra → Settings → Deployment → Connect to GitHub`); current deployments roll out from clean source archives via Firebase App Hosting / Cloud Build (`build-2026-12-01-2e21b89`).

---

## API Documentation

All API routes return `Cache-Control: no-store`, `X-Request-Id`, and structured `{ error: { code, message, requestId } }` JSON on error. Cross-origin mutating requests are rejected (`403 CROSS_ORIGIN`).

| Group | Method & Path | Auth Required | Purpose & Behavior | Error Codes |
|---|---|---|---|---|
| **Health** | `GET /api/status` | Public | Dynamic per-request flag `{ aiEnabled }` | `200` |
| **Inspections** | `POST /api/inspections` | Firebase ID token (`allowAnonymous: true`) | Validates URL/text input; saves `pending_auth` (anon) or `queued` (student). No AI runs here. | `401`, `403`, `422`, `429`, `503` |
| **Inspections** | `GET /api/inspections` | Firebase ID token (`allowAnonymous: true`) | Cursor-paginated inspections owned by verified `uid` (`limit` 1–50). | `401`, `429`, `503` |
| **Auth Claim** | `POST /api/inspections/claim` | Signed-in non-anon ID token (`checkRevoked: true`) | Upgrades/transfers `pending_auth` record (`X-Anonymous-Token` verified when claiming across UIDs). | `401`, `403`, `404`, `422`, `429`, `503` |
| **Reports** | `GET /api/inspections/[id]` | Firebase ID token (`allowAnonymous: true`) | Returns owner-scoped full inspection & report (strips server `leaseExpiresAt`). | `401`, `404`, `429`, `503` |
| **Reports** | `DELETE /api/inspections/[id]` | Firebase ID token (`allowAnonymous: true`) | Permanently deletes inspection record and `inspectionJobs` pointer for owner. | `401`, `403`, `404`, `429`, `503` |
| **Research** | `POST /api/inspections/[id]/run` | Signed-in non-anon ID token (`checkRevoked: true`) | Acquires atomic lease, checks Redis caches, executes local checks + Stages A–F (`refresh?: boolean`), persists report. | `401`, `403`, `404`, `409` (`ALREADY_RUNNING`, `NOT_RUNNABLE`), `429`, `503` (`AI_DISABLED`) |
| **Account** | `DELETE /api/user/account` | Firebase ID token (`checkRevoked: true`) | Deletes caller's Firestore profile, all inspections/jobs, and Auth account. | `401`, `429`, `503` |
| **Admin** | `GET /api/admin/data` | Verified Admin (`admin: true` claim + `uid === ADMIN_UID`) | `?view=overview\|users\|inspections\|usage`. Overview reports resilient partial counts + Redis/AI status. Audited. | `403`, `422`, `429`, `503` |
| **Admin** | `GET /api/admin/inspections/[id]` | Verified Admin | Full sanitized `InspectionRecord` + execution telemetry (`submission.text` stripped). Audited. | `403`, `404`, `429`, `503` |
| **Admin** | `POST /api/admin/smoke` | Verified Admin | Runs live Gemini, OpenAI, Redis & env-presence smoke diagnostics inside Cloud Run. Audited. | `403`, `429` |

---

## Security and Privacy

Implemented protections verified in source code:
- **Server-Verified Authentication & Admin Gate:** Clients never choose `ownerUid`, `status`, or admin roles; ID tokens are checked against revocation (`checkRevoked: true`). Admin access demands both `admin === true` custom claim and `uid === ADMIN_UID`.
- **Deny-by-Default Firestore Rules ([firestore.rules](firestore.rules)):** Zero client writes anywhere; students can read only `users/{uid}/**`; `inspectionJobs`, `usageEvents`, and `adminAuditLogs` allow zero direct client access.
- **SSRF & URL Retrieval Protection ([fetch-guard.ts](src/lib/security/fetch-guard.ts)):** HTTP/HTTPS only, ports `80`/`443` only, private/loopback/link-local/metadata IP blocking, connection-time DNS pinning (`guardedLookup`), loop detection, capped redirects (`<= 3` default / `<= 5` explicit), 1 MB response cap, 8s timeout, sensitive URL param redaction, and RFC-9309 `Allow`/`Disallow` `robots.txt` compliance.
- **Prompt Injection Defense ([prompts.ts](src/lib/research/prompts.ts)):** Untrusted pages and pasted messages are fenced in randomized per-request delimiters (`fence()`), with heuristic detection (`detectPromptInjection`) forcing `needs_caution` and logging a high risk indicator.
- **Data Minimization:** Raw pasted message `submission.text` is discarded from Firestore once analysis completes (leaving only length and truncated SHA-256 hash) and is never exposed in `/api/admin/data` or `/api/admin/inspections/[id]`. Abandoned anonymous `pending_auth` records are cleaned up opportunistically after 24 hours.

### Responsible Use & Investigation Disclaimer

Users must **never submit** passwords, OTPs, bank credentials, payment card numbers, government identity numbers, or unrelated private personal information.

> *Internyra provides AI-assisted investigative findings based on available evidence. Reports are not legal advice, a guarantee of legitimacy, or a definitive determination of fraud.*

---

## PWA and Mobile

Implemented in [manifest.json](public/manifest.json), [sw.js](public/sw.js), and [InstallCard.tsx](src/components/pwa/InstallCard.tsx):
- **Installability & Standalone App:** Configured with `display: "standalone"`, `start_url: "/app"`, and maskable/standard icons (`/brand/icon-192.png`, `/brand/icon-512.png`, `/brand/icon-maskable-512.png`).
- **Safe Static-Asset Service Worker (`internyra-static-v3`):** Caches only `/_next/static/`, `/brand/`, `/images/`, and `/offline.html`. **Never caches HTML shells, API JSON responses, or private reports offline**—on logout, the client posts `CLEAR_CACHES` to purge all service-worker caches.
- **Responsive Navigation:** Desktop uses a structured workspace sidebar; mobile viewports (`< 768px`) present an app-style bottom bar for Dashboard, Verify, and Settings. Responsive behavior is tested across mobile and desktop viewports in Playwright (`tests/e2e/pwa-mobile.spec.ts`), while physical-device installation prompts depend on browser support (`InstallCard` guides browsers without `beforeinstallprompt`).

---

## Administration

Verified administrators access `/app/admin` (guarded by `requireAdminAuth` and client claim checks) to monitor:
- **Operations Overview:** Registered student count, total/status inspection counts, partial unavailability indicators (never fake zeroes), Upstash Redis reachability, AI kill-switch status, and provider event totals.
- **Students & Inspections Tables:** Paginated, searchable lists with company/target extraction and status/finding badges.
- **Full Admin Report & Telemetry View (`/app/admin/reports/[id]`):** Displays Student Owner UID, Correlation ID, stage execution timeline, latency (`researchMs`), cache hit/age, fallback reason, rejected unverified fact count, sanitized error stage/code, and the complete investigation report panels.
- **System Health & Usage Audit:** Live smoke diagnostics (`POST /api/admin/smoke`) and audited usage logs (`adminAuditLogs`).

> *Missing Admin Screenshots Note:* To avoid fabricating mock admin data or charts, static Admin Overview and Admin Full-Report screenshots are omitted here until captured by the signed-in project administrator in production (`docs/assets/screenshots/admin-overview.png`, `docs/assets/screenshots/admin-report.png`).

---

## Live Application Walkthrough

**Live URL:** **[`https://internyra--internyra-385d6.asia-southeast1.hosted.app`](https://internyra--internyra-385d6.asia-southeast1.hosted.app)**

### Guided Walkthrough
1. Open the live site and optionally paste an internship URL or recruiter message in the hero bar.
2. Create a student account via Email/Password or Google Sign-In (`AuthDialog`).
3. Wait for the bounded investigation pipeline (Stages A–F) to run, or submit another link from `/app/verify`.
4. Explore the **Executive Summary**, **Company / Opportunity / Recruiter Cards**, **Redirect Trace**, **Categorized Findings Tabs**, **Tiered Sources Reviewed**, and **Expandable Coverage & Limitations**.
5. Re-open saved reports from `/app` anytime, export JSON, print, or run a fresh uncached search.

---

## Known Limitations

- **Bounded Public Scope:** Searches are capped at up to 6 planned queries, 8 retained citations, and 4 hydrated public pages per run to maintain speed and cost predictability.
- **Login Walls & Bot Controls:** Pages behind sign-in walls (such as LinkedIn job details or private portals), CAPTCHAs, or sites with restrictive `robots.txt` / firewall blocks cannot be hydrated automatically (`robots_disallowed` / `http_error` reported openly).
- **Anecdotal Discussions:** Community threads on Reddit, Quora, or review forums (`Tier 3`) are clearly labeled as anecdotal rather than verified corporate facts.
- **Absence Is Not Proof:** Failing to find fraud complaints or finding an active domain does not guarantee legitimacy.
- **Synchronous Run Latency & Quotas:** Uncached live investigations with multi-page hydration typically take ~30–90 seconds (`maxDuration = 240`), whereas repeated queries hit Redis in milliseconds. Live search is subject to daily/monthly budget caps (`100/day`, `2000/month`) and upstream API quotas.
- **Manual App Hosting Deploy Trigger:** Automatic push-to-deploy requires linking the repository once via Firebase Console OAuth.

---

## Contribution

Contributions aligned with Internyra's evidence-integrity and security standards are welcome:
1. Fork the repository and create a feature branch from `main`.
2. Make focused, well-tested changes without committing `.env*`, credentials, or private keys.
3. Verify locally before opening a pull request:
   ```bash
   npm run typecheck && npm run lint && npm test
   ```
4. Include emulator tests (`npm run test:rules`, `npm run test:e2e`) when modifying Firestore rules, auth flows, or UI routes.

### License Status
No `LICENSE` file is currently present in the repository. Reuse, distribution, and external contribution terms are therefore not yet specified; an explicit open-source or academic licence should be added before inviting broad third-party distribution.

---

## Author and Acknowledgement

- **Project:** Internyra
- **Lead Developer:** Abhishek Swami ([`Abhishekkswamii/Internyra`](https://github.com/AbhishekkSwamii/Internyra)) — see Git history for contributor commits (`Kris54430`, `Sakshi Kumari`, `Satish kumar`).

> *Built to help students investigate internship opportunities before sharing information, paying fees, or committing to an offer.*
