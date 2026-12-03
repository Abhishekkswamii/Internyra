# Internyra / WeDecodes Creative Audit

## WeDecodes Design Strengths

WeDecodes presents as a premium digital studio. Key patterns:

1. **Varied section compositions** — no two sections share the same layout. Hero is typographic + stat strip, services use a horizontal swipe carousel (numbered 01–06), clients use a logo marquee, the manifesto is full-width editorial text, process uses swipeable cards with numbering (001//05).
2. **Media-led storytelling** — a rolling-card image gallery of 18 curated images breaks the page rhythm entirely. Photography is art-directed, not stock.
3. **Confident typography** — large, tight-tracked display headlines; small numbered labels (01, 02…); deliberate hierarchy between headings, body, and micro-labels.
4. **Horizontal rhythm** — services and process sections use horizontal swipe carousels instead of vertical stacking, adding spatial variety.
5. **Full-bleed sections** — alternating contained and edge-to-edge layouts create visual breathing room.
6. **Sparse, intentional interactivity** — "Swipe to Explore" and "Swipe card for next" are the primary interactions. No gratuitous parallax or particle effects.
7. **Team and geography** — real offices, real countries, real flag assets. Nothing fabricated.
8. **Contact integration** — contact form with guaranteed reply time sits as a natural page conclusion.

## Current Internyra Problems

| Problem | Where it appears |
|---------|-----------------|
| Every section uses the same layout: uppercase micro-label → heading → paragraph → border | Examines, Workflow, ClaimSeparation, ThreeSteps, FinalCta, FAQ |
| Three equal columns repeated | Workflow (3-col evidence track), ClaimSeparation (3-col grid), ThreeSteps (3 steps) |
| Glass panels used on nearly everything | Navbar, Hero overlay, Hero insight labels, GlassSurface component used liberally |
| Technical copy repeated across sections | "corroborated", "public sources", "evidence" appears in every section heading |
| Generic 3D lens decoration | EvidenceLensHero in ThreeSteps adds visual weight without narrative value |
| Static scroll experience | Only the ThreeSteps section has scroll-linked interaction; everything else is a simple vertical stack with fade-in reveals |
| Overly uniform content width | Every section constrained to max-w-[1260px] with identical padding |
| Excessive monospace micro-labels | `font-mono text-xs` appears on nearly every section's category labels |
| Same background alternation pattern | canvas → surface-0 → neutral-warm → canvas → dark navy → surface-0 — predictable |

## Patterns to Adopt from WeDecodes

- **Section variety**: Each section must have a distinct composition — no two should share grid patterns.
- **Horizontal storytelling**: At least one section should use a horizontal scrolling or sticky-pinned narrative.
- **Numbered progression**: Use numbered sequences (01, 02, 03) for process steps, but vary their layout.
- **Full-bleed media breaks**: Use edge-to-edge image or color bands to punctuate the page rhythm.
- **Spare typography**: Let large headlines breathe. Reduce explanatory paragraphs.
- **Swipe/horizontal carousels on mobile**: Convert complex desktop layouts into horizontal swipe patterns on touch devices.

## Patterns NOT to Copy

- WeDecodes' client logo marquee — Internyra has no client logos.
- Rolling card gallery — requires 18+ art-directed images Internyra doesn't have.
- Contact form as page conclusion — Internyra's CTA is the inspection input, which already lives in the hero.
- Team/geography section — Internyra is a solo product.
- Integrations logo wall — not applicable.

## New Art Direction: Cinematic Investigation Studio

**Concept**: Internyra is a digital investigation instrument. The bird represents observation from above. The iris/lens motif represents precise scrutiny. The report represents evidence.

**Visual pillars**:
- **Cinematic**: Dark, atmospheric full-bleed sections contrasting with clean bright reading surfaces.
- **Editorial**: Strong typographic hierarchy with oversized display headlines, restrained serif accents, and tight body copy.
- **Evidence-driven**: Visual language that shows the investigation process — layers, separation, scrutiny.
- **Tactile**: Surfaces feel real. Glass is used only for navigation and floating controls. Reading surfaces are crisp paper-white or deep slate.
- **Human**: The bird photography grounds the brand in nature. No synthetic illustrations.

## Proposed Page-by-Page Layouts

### Landing Page (/)

1. **Hero** — Keep existing bird photography + inspection input. Refine typography scale and spacing. Remove glass insight overlay (too decorative). Keep the form capsule.

2. **Section A: What Gets Examined** — Asymmetric 2-column editorial. One dominant visual on the left (the desk image, larger). Three signals on the right as a ruled ledger with generous spacing. Remove the monospace numbering. Use larger signal titles.

3. **Section B: Investigation Workflow** — Full-width dark section. Scroll-pinned on desktop: left side shows a large illustrative stage indicator that transforms as user scrolls; right side progresses through 5 investigation stages with text reveals. On mobile: vertical sequence with stage numbers.

4. **Section C: Evidence Model** — Horizontal strip of 5 evidence categories. Each category gets a distinct color dot + label + single-line explanation. No grid — a horizontal scrolling track on mobile, spaced row on desktop. Minimal, almost infographic.

5. **Section D: Three Steps** — Keep existing scroll-linked interaction but simplify visual. Remove 3D lens. Use typographic step indicators with the bird mark animating between states.

6. **Section E: Final CTA** — Full-bleed dark atmospheric section with the evidence-layer image as background. Large serif headline. Single CTA button. No repeated explanatory text.

7. **Section F: FAQ** — Clean accordion. Remove the left-column explainer (it repeats what other sections say). Just questions and answers.

8. **Footer** — Simplified. Logo, 4 links, copyright. One line.

### Student Dashboard (/app)
- Workspace header with welcome and prominent "New inspection" action
- Compact 4-metric summary strip (not oversized cards)
- Inspection history as a clean table/list with status, company, date
- Sidebar guidance panel (keep but simplify)

### Admin Console (/app/admin)
- Professional operations header
- Tabbed interface (keep existing structure)
- Dense, data-focused layouts with proper tables
- Health indicators as compact status rows, not oversized cards

## Animation Specifications

| Element | Animation | Trigger | Duration | Easing |
|---------|-----------|---------|----------|--------|
| Section headings | Fade up + slight translate | Intersection observer | 700ms | cubic-bezier(0.22, 1, 0.36, 1) |
| Images | Mask reveal (clip-path from bottom) | Intersection observer | 1000ms | cubic-bezier(0.22, 1, 0.36, 1) |
| Investigation stages | Opacity + translate tied to scroll | Scroll progress | Continuous | Linear with easing |
| Evidence categories | Staggered fade-in | Intersection observer | 500ms, 60ms stagger | ease-out |
| Navbar | Compress on scroll, blur intensify | Scroll position | 300ms | ease-out |
| Buttons | Scale 0.98 on press, slight magnetic pull on hover (desktop only) | Pointer events | 200ms | ease-out |
| Page transitions | Fade in content | Route change | 350ms | ease-out |

All animations respect `prefers-reduced-motion: reduce`.
