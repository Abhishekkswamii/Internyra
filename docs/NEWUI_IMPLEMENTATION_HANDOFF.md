# Internyra — NewUI Implementation Handoff (`newui`)

## 1. Branch & Git Baseline
- **Branch**: `newui` (branched cleanly from `origin/main`)
- **Starting Commit**: `b9ccf52` (`feat(ui): redesign student and admin experience with light and dark themes`)
- **Commit / Push Policy**: Uncommitted local redesign on `newui` pending owner visual approval before committing/merging/deploying.

---

## 2. Pages & Experiences Refined
1. **Public Landing Page (`/`)**:
   - Misty sky daylight (`#F4F8FA`) and deep midnight ocean (`#081725`) theme tokens across 7 distinct editorial bands.
   - **Detached Layered Specular Glass Navigation** (`src/components/web/Navbar.tsx`) centered below viewport top (`max-w-[1200px]`, `rounded-full`, `.glass-capsule` with directional linear gradient, top/bottom specular inset rim, scroll compaction `.glass-capsule-scrolled`, desktop mouse-only `--gx`/`--gy`/`--glint` light shimmer, compact `lg:hidden` tablet/mobile toggle + `.glass-popover` drawer, `scroll-padding-top: 112px` + `scroll-mt-28` anchor clearance).
   - **Full-Bleed Wildlife Film Hero** (`src/components/web/Hero.tsx`, `BirdHeroMedia.tsx`) using an original 1920×1080 daylight/twilight wildlife scene (`public/images/brand/internyra-hero-scene.webp`, plus `900×1200` mobile crop `internyra-hero-scene-mobile.webp`) flowing edge-to-edge beneath the floating glass navbar on desktop (`lg+`) with directional left/top/bottom legibility veils — **"Look closer *before* you leap."**, `540px` glass input capsule with Link/Message switch, and restrained right-anchored glass scope strip.
   - Varied 7-band progression across `#examines` (opening statement + stone desk photograph + 3-row specimen ledger), `#workflow` (`21:9` macro layered glass strip + horizontal 3-column forensic sequence), `ClaimSeparationBand` (full-width 5-row typographic matrix separating verified facts, claims, contradictions, inferences, and unknowns), `#steps` (Geist display + desktop 3D lens & mobile list), `FinalCta` (full-bleed midnight atmospheric strip), `#faq` (two-column quiet index), and architectural `Footer`.
2. **Authentication (`/login`, `/signup`, `/auth`, `AuthDialog`)**:
   - Frosted rim modal container framing high-contrast interior form controls, harmonized `#091521` desktop left panel, preserving pending inspection handoff and `"signing up for."`.
3. **Student Workspace, Verify & Settings (`/app`, `/app/verify`, `/app/settings`)**:
   - `AppShell.tsx` upgraded with a detached floating glass topbar capsule, translucent desktop rail, and floating translucent mobile bottom dock (`bottom-nav`, safe-area padding).
   - Investigation desk (`/app`) with ruled horizontal metrics summary strip, single-line history controls, quiet right verification scope rail, and iris-mark `EmptyState`.
   - Calm submission lens (`/app/verify`) with pill segmented mode switch, collapsible optional context disclosure, and scanning `InternyraMark`.
   - Settings (`/app/settings`) with rounded pill `ThemeToggle`, UID Copy button, PWA install card, and account deletion flow.
4. **Investigation Reports (`/app/reports/[caseId]`)**:
   - Editorial reading brief (`ResearchPanel.tsx`) with executive masthead, open ruled 5-point takeaways, unified 3-column entity ledger, redirect trace, readable quotes, tiered sources, and collapsed diagnostics.
5. **Admin Operations Console (`/app/admin`, `/app/admin/reports/[id]`)**:
   - Harmonized operations palette, rounded pill tabs, ruled operational telemetry summary strip, live runtime diagnostics trigger, honest `Configured` vs live states, responsive inspection tables/cards, and elevated report brief view.
6. **Legal Pages (`/privacy`, `/terms`)**: Updated floating capsule clearance (`pt-28 sm:pt-32`) and dark-mode contrast.

---

## 3. Components Created & Reused
- **New**:
  - `src/components/brand/InternyraMark.tsx` (canonical `InternyraMark` / `IrisMark` geometry + `static`, `scanning`, `attention`, `idle` states)
  - `src/components/ui/GlassSurface.tsx` (restrained frosted container with reduced-transparency fallback)
  - `src/components/ui/ObservationStatus.tsx` (status badge pairing `InternyraMark` + accessible label)
  - `src/components/web/BirdHeroMedia.tsx` (video-ready hero container with poster & reduced-motion fallback)
  - `src/components/web/ClaimSeparationBand.tsx` (5-row typographic evidence-separation band)
- **Updated / Reused**:
  - `src/components/theme/ThemeProvider.tsx`, `src/components/theme/ThemeToggle.tsx`, `src/components/brand/Logo.tsx`
  - `src/components/web/{Navbar,Hero,Examines,VerificationWorkflow,ThreeSteps,FinalCta,FaqSection,Footer}.tsx`
  - `src/components/app/AppShell.tsx`, `src/components/auth/{AuthDialog,AuthForm}.tsx`, `src/components/report/{ResearchPanel,InspectionStatusView}.tsx`
  - `src/components/ui/{EmptyState,ConfirmDialog,MobileDataCard,AppPageHeader,AdminHealthIndicator}.tsx`, `src/components/pwa/InstallCard.tsx`, `src/lib/media.ts`, `src/lib/design-tokens.ts`

---

## 4. Frozen Areas Intentionally Untouched
Zero changes were made to:
- `src/lib/research/*`, `src/lib/store/*`, `src/lib/cache/*`, `src/lib/security/*`, `src/lib/engine/*`
- `src/app/api/*` routes, authentication handoff contracts, admin claim verification
- `firestore.rules`, `firestore.indexes.json`, `apphosting.yaml`, `firebase.json`, `.env*`, `scripts/*`
- `public/manifest.json`, `public/sw.js`

---

## 5. Quality Gates & Visual QA Summary
- **Automated Verification (all passing after final source edits)**:
  - `npm run typecheck` — 0 TypeScript errors
  - `npm run lint` — 0 ESLint errors or warnings
  - `npm test` — 13/13 Vitest files, 225/225 unit tests passed
  - `npx next build --webpack` — 21/21 routes built cleanly (`npm run build` Turbopack encountered an internal PostCSS worker exit panic on Node 26 `v26.13.1`; `--webpack` verified production build cleanly)
  - `npm run test:rules` — 12/12 Firestore security rules tests passed
  - `npm run test:e2e` — 135 passed (including automated floating glass anchor-scroll overlap checks), 65 skipped (live external/deploy-only specs), 0 failed
- **Visual QA Findings Resolved**:
  1. Upgraded the hero scene to a continuous edge-to-edge wildlife forest-mist film photograph (`internyra-hero-scene.webp` 1920×1080 & `internyra-hero-scene-mobile.webp` 900×1200) passing directly beneath the detached glass capsule on desktop (`lg+`), unified to a single accessible `<BirdHeroMedia>` instance for Light/Dark and all viewports.
  2. Upgraded `.glass-capsule` and `.glass-popover` to multi-stop translucent refractive glass (`blur(28px) saturate(185%)`) with specular top/bottom inset highlights, scroll compaction, mouse-only `--gx`/`--gy` shimmer, `lg:hidden` tablet drawer breakpoint (`768px` clean without nav overflow), and solid `prefers-reduced-transparency` fallback.
  3. Varied landing rhythm into 7 distinct bands (`ClaimSeparationBand`, `21:9` panoramic workflow + 3-column horizontal track, ruled specimen ledger, full-bleed dark `FinalCta`) and aligned Admin/Student typography legibility (`AdminHealthIndicator`, `MobileDataCard`, `ResearchPanel`).
- **Visual QA Screenshot Artifacts** (Playwright desktop `1440×900` & `1280×800`, tablet `768×1024`, mobile `390×844` & `360×800`, Light & Dark):
  - Before refinement contact sheet: `/Users/abhishek/.gemini/antigravity/brain/a031ba48-f263-4439-85c6-95dc7ba7ada7/screenshots-newui/contact-sheet-before.png`
  - After refinement contact sheet: `/Users/abhishek/.gemini/antigravity/brain/a031ba48-f263-4439-85c6-95dc7ba7ada7/screenshots-newui/contact-sheet.png`
  - Screenshot folder (Desktop, Tablet, Mobile PNGs + contact sheets): `/Users/abhishek/.gemini/antigravity/brain/a031ba48-f263-4439-85c6-95dc7ba7ada7/screenshots-newui/`

---

## 6. Missing Owner-Provided Assets & Next Step
- **Missing**: Final animated bird hero video files (`public/media/internyra-bird-hero.webm` and `.mp4`) to be produced separately by the owner in Google Flow and wired via `HERO_BIRD_MEDIA` in `src/lib/media.ts` (see `docs/NEWUI_HERO_VIDEO_ASSET_GUIDE.md`; `internyra-hero-scene.webp` / `internyra-hero-scene-mobile.webp` posters are active cleanly in the meantime).
- **Known Limitations**: Visual checks on mobile (`320x700`..`430x932`) and desktop viewports (`1024x768`..`1920x1080`) use Playwright Chromium emulation rather than physical iOS/Android hardware. Live AI/Redis provider execution on local emulator routes remains disabled unless real environment secrets are supplied on production deployment.
