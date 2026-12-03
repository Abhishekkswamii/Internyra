# Internyra — NewUI Design System (`newui`)

## 1. Visual Principles
- **Editorial restraint over SaaS tropes:** Calm pale-blue misty light canvas (`#F4F8FA`), deep ocean-slate night theme (`#081725`), clean alignment and hairline rules (`rgba(35, 67, 91, 0.14)` / `rgba(205, 229, 240, 0.15)`), zero neon card glows or decorative AI sparkles.
- **Bird & Watchful-Eye Identity:** Realistic calm avian presence paired with concentric optical lens / reticle geometry (`InternyraMark` / `IrisMark`) denoting careful evidence review — never human surveillance or unverified claims.
- **Honest Evidence Hierarchy:** Visual treatments distinguish confirmed facts tied to retrieved sources, sender claims, contradictions, caution signals, reasoned inferences, and unestablished unknowns without fabricating numeric trust scores.

---

## 2. Color Tokens (WCAG AA Calibrated)

### Light Theme (`:root`) — Default Expression
| Token | Hex / Value | Role |
| --- | --- | --- |
| `--canvas` | `#F4F8FA` | Primary misty sky canvas |
| `--surface-0` | `#FFFFFF` | High-contrast content surface (reports, tables, forms) |
| `--surface-1` | `#F8FBFD` | Quiet inset / form field surface |
| `--surface-blue` | `#E8F2F6` | Soft pale-blue structural panels |
| `--neutral-warm` | `#E9EEF0` | Calm editorial neutral contrast band |
| `--surface-glass` | `rgba(255, 255, 255, 0.72)` | Translucent hero/topbar overlay surfaces |
| `--ink-primary` | `#14283B` | Deep slate-navy headings and primary copy |
| `--ink-secondary` | `#364D62` | Body and supporting prose |
| `--ink-muted` | `#50677A` | Captions and metadata (AA ≥ 5.0:1 against canvas) |
| `--brand-primary` | `#326A9B` | Primary button fill (`≥ 5.8:1` with white text) |
| `--brand-hover` | `#244F77` | Primary button hover fill |
| `--brand-pale` | `#B9D8E8` | Calm ice-blue highlight tint |
| `--brand-bright` | `#3799E0` | Interactive focus highlight and reticle detail |
| `--warm-signal` | `#B2745F` | Warm terracotta caution signal accent |
| `--border-light` | `rgba(35, 67, 91, 0.14)` | Structural card & divider hairlines |

### Dark Theme (`html.dark`)
| Token | Hex / Value | Role |
| --- | --- | --- |
| `--canvas` | `#081725` | Deep midnight-ocean primary background |
| `--surface-0` | `#102538` | Elevated report & table content surface |
| `--surface-1` | `#142C42` | Quiet inset field & row hover surface |
| `--surface-2` | `#173349` | Raised pill & chip surfaces |
| `--surface-glass` | `rgba(16, 37, 56, 0.74)` | Translucent dark header / overlay surface |
| `--ink-primary` | `#F1F6F8` | Crisp ivory primary headings |
| `--ink-secondary` | `#CBD9E3` | Secondary reading copy |
| `--ink-muted` | `#B5C7D3` | Secondary labels (`≥ 6.5:1` on `--surface-0`) |
| `--brand-primary` | `#2E649E` | Solid CTA background preserving `≥ 5.5:1` white label contrast |
| `--brand-hover` | `#245488` | Hover fill preserving contrast |
| `--brand-ink` | `#8DBDD6` | High-contrast link & accent text on dark surfaces |
| `--brand-secondary` | `#8DBDD6` | Secondary dark accent |
| `--brand-bright` | `#69B7EA` | Active indicator & optical focus highlight |
| `--warm-signal` | `#D79A83` | Warm muted caution highlight |
| `--border-light` | `rgba(205, 229, 240, 0.15)` | Dark hairline borders |

---

## 3. Typography & Glass Surfaces
- **Display Serif / Sans Pairing**: `Geist` (`--font-geist-sans`) paired with italicized `Instrument Serif` (`--font-serif`) selectively on editorial display phrases (`.display` + `.serif`).
- **Monospace Restraint**: `Geist Mono` (`--font-geist-mono`) reserved strictly for technical IDs, URLs, redirect chains, and rule identifiers — never global uppercase headers.
- **Glass Rules (`.glass-capsule` / `.glass-popover` / `GlassSurface`)**: Used strictly for detached navigation capsules, mobile popover sheets, restrained hero overlays, and modal shells. Directional multi-stop backdrop-filtered glass (`blur(28px) saturate(185%)` light / `saturate(175%)` dark) with top/bottom specular inset hairlines, scroll compaction (`.glass-capsule-scrolled`), mouse-only desktop pointer light shimmer (`--gx`/`--gy`/`--glint`), and solid `var(--surface-0)` fallback when `backdrop-filter` is unsupported or `prefers-reduced-transparency: reduce` is active. Long-form evidence, tables, and forms always sit on solid high-contrast `--surface-0`.

---

## 4. Brand Motif (`InternyraMark` / `IrisMark`) & Observation States
- Location: `src/components/brand/InternyraMark.tsx`, `src/components/ui/ObservationStatus.tsx`.
- Clean sizes supported: `16px`, `20px`, `24px`, `32px`, and scalable hero proportions.
- **States**:
  - `static` — Completed/verified inspection (`No major red flags found`).
  - `scanning` — Active running or form-submitting check (rotates counter-arc gently; disabled under `prefers-reduced-motion: reduce`).
  - `attention` — Caution, suspicious indicators, or failure (paired always with explicit text labels and `--warm-signal` / `--status-risk-*`).
  - `idle` — Queued, pending auth, or insufficient evidence.

---

## 5. Responsive Breakpoints & Safe Areas
- Validated target widths: `320px`, `360px`, `390px`, `412px`, `430px`, `768px`, `1024px`, `1280px`, `1440px`, `1920px`.
- Desktop (`lg+` / `1024px+`): Full horizontal links in the detached glass capsule header, edge-to-edge wildlife hero canvas under the capsule, sticky workspace navigation rail (`w-60`), and interactive 3D Lens showcase (`ThreeSteps`).
- Tablet (`640px–1023px`, including `768px`) & Mobile (`< 640px`): Detached capsule header uses compact menu drawer (`lg:hidden`) without horizontal wrapping/overflow, portrait 3:4 (`390px`) / 16:10 (`768px`) wildlife hero frame below the hero controls, fixed safe-area bottom dock (`data-testid="bottom-nav"`) with 44px+ touch targets (`touch-target`) and `env(safe-area-inset-bottom)` clearance, and sans-serif `MobileDataCard` stacks.
