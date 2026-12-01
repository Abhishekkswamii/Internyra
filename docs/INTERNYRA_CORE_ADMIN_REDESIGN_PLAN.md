# Internyra — Core & Admin Product Redesign Plan

**Date:** 2026-12-01  
**Baseline Commit:** `eb25373` (`main`)  
**Baseline Quality Checks:** `typecheck` pass, `lint` pass, `vitest` (`12/12` files, `222/222` tests), `test:rules` (`12/12`), `test:e2e` (`127` passed, `65` skipped, `0` failed)

---

## 1. Scope & Freeze Compliance

### Routes In Scope
- **Authentication:** `/login`, `/signup`, `/auth`, and shared `AuthDialog` / `AuthForm` / `AuthExperience`.
- **Student Workspace:** `/app`, `/app/verify`, `/app/reports/[caseId]`, `/app/settings`.
- **Admin Operations Console:** `/app/admin`, `/app/admin/reports/[id]`.
- **Shared Authenticated Shell & Design System:** `AppShell`, `ThemeProvider`, `ThemeToggle`, shared UI primitives under `src/components/ui/` and `src/components/report/`.

### Explicitly Out of Scope (Unmodified)
- Public landing page (`/` and `src/components/web/*`, `src/components/3d/*`).
- All backend APIs (`src/app/api/**`), AI research coordinator/providers/prompts (`src/lib/research/**`), Redis cache (`src/lib/cache/**`), Firestore store/rules/indexes (`src/lib/store/**`, `firestore.*`), `apphosting.yaml`, `firebase.json`, `public/sw.js`, and `public/manifest.json`.

---

## 2. Design System & Dual-Theme Architecture

### Light Theme (Warm Porcelain Editorial)
- `--canvas`: `#F7F6F2` | `--surface-0`: `#FFFFFF` | `--surface-1`: `#FBFBF9` | `--surface-2`: `#EFECE4`
- `--ink-primary`: `#121722` | `--ink-secondary`: `#3E4656` | `--ink-muted`: `#636C7E`
- `--brand-primary`: `#2F54EB` | `--brand-secondary`: `#1D3FD1` | `--surface-accent`: `#EEF2FF`
- `--border-light`: `#E4E2DA` | `--border-subtle`: `#EDEBE4`

### Dark Theme (Slate Graphite Craft — No Neon / Pure Black)
- `--canvas`: `#0B0F17` | `--surface-0`: `#121824` | `--surface-1`: `#171F2E` | `--surface-2`: `#1E293B`
- `--ink-primary`: `#F1F5F9` | `--ink-secondary`: `#CBD5E1` | `--ink-muted`: `#94A3B8`
- `--brand-primary`: `#5B7FFF` | `--brand-secondary`: `#7C9BFF` | `--surface-accent`: `rgba(91, 127, 255, 0.14)`
- `--border-light`: `rgba(148, 163, 184, 0.16)` | `--border-subtle`: `rgba(148, 163, 184, 0.1)`
- Adjusted status tokens (`--status-safe-*`, `--status-review-*`, `--status-risk-*`, `--status-insufficient-*`) calibrated for AA contrast on `#121824` and `#0B0F17`.

### Theme Behavior
- Persists `light | dark | system` under `localStorage["internyra-theme"]` (no server schema changes).
- `beforeInteractive` inline script in `src/app/layout.tsx` prevents initial flash of wrong theme on `/app/**` and auth routes while keeping `/` untouched in its light identity.
- Accessible segmented **Light / Dark / System** control inside the `AppShell` sidebar/header and `/app/settings`.

---

## 3. Typography & Information Hierarchy

- Switch form labels, section titles, table headers, and metadata descriptions from repeated all-caps monospace to clean **Geist Sans** sentence case.
- Apply `tabular-nums` on all counters, source counts, latencies, and tables.
- Reserve **Geist Mono** strictly for technical strings (domains, URLs, CIN/IDs, timestamps, model names, HTTP codes).
- **Student Report Reading Order (Five-Point First):**
  1. Compact Verdict Banner (Title, status badge, 2–3 sentence verdict summary, primary action).
  2. **Five-Point Executive Summary** (Company, Opportunity, Recruiter/Channel, Key Risk Signals, Next Action — synthesized cleanly from real fields only, showing fewer when unsupported).
  3. Structured Entity Grid (Company, Opportunity, Recruiter) + Website Redirect Trace.
  4. Evidence & Claims Tabs (Confirmed Facts with quotes/citations, Contradictions, Caution Signals, Claims, Inferences & Unknowns).
  5. Sources Reviewed (Tiered 1–4) + **Expandable Technical Diagnostics & Coverage** (queries executed, pages fetched, cache age, provider/model, report ID).
- **Admin Operations Console:** Clear `Operations` identity, honest partial metrics (`Unavailable` instead of `0`), structured tables on desktop + clean stacked cards on mobile, and **Admin Report Detail** (`/app/admin/reports/[id]`) pairing the readable executive summary cleanly alongside a collapsible/separated internal diagnostics panel.
