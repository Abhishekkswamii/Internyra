# Internyra — Final Creative Direction

## Identity

Internyra is a **cinematic investigation instrument**. The bird observes. The iris scrutinises. The report presents evidence.

The visual language is warm, editorial, and deliberately composed — a premium research studio, not a SaaS template.

## Colour system

### Light theme — Warm Parchment

| Token | Hex | Usage |
|-------|-----|-------|
| `--canvas` | `#FDFBF7` | Page background, warm ivory |
| `--canvas-subtle` | `#F5F1E9` | Alternate section bg, parchment |
| `--surface-0` | `#FFFFFF` | Card/panel surfaces |
| `--surface-1` | `#FAF7F2` | Recessed inputs, inset surfaces |
| `--surface-2` | `#F0ECE4` | Deeper inset, tabs bg |
| `--ink-primary` | `#141518` | Headlines, primary text (warm black) |
| `--ink-secondary` | `#4A4A4F` | Body text, descriptions |
| `--ink-muted` | `#8A8A8F` | Captions, metadata |
| `--brand-primary` | `#2B6090` | Internyra blue — bird, iris, primary actions |
| `--brand-ink` | `#2B6090` | Blue used for brand recognition selectively |
| `--warm-accent` | `#C4956A` | Warm interaction accent (hover, links) |
| `--border-light` | `rgba(20, 21, 24, 0.10)` | Subtle borders |

### Dark theme — Warm Charcoal

| Token | Hex | Usage |
|-------|-----|-------|
| `--canvas` | `#141518` | Page background, warm near-black |
| `--canvas-subtle` | `#1A1B1F` | Alternate section bg |
| `--surface-0` | `#1E1F24` | Card surfaces |
| `--surface-1` | `#252630` | Recessed inputs |
| `--surface-2` | `#2A2B36` | Deeper inset |
| `--ink-primary` | `#F0EDE8` | Warm white text |
| `--ink-secondary` | `#A09E98` | Secondary text |
| `--ink-muted` | `#6B6966` | Muted text |
| `--brand-primary` | `#5A9CC8` | Lighter blue for dark |
| `--warm-accent` | `#D4A87A` | Warm accent, more luminous |
| `--border-light` | `rgba(240, 237, 232, 0.12)` | Subtle borders |

### Accent colours (unchanged)

Internyra blue is preserved for brand identity (bird, iris, primary CTA).
Red/amber remain for genuine risk/caution signals — never decorative.
Warm accent (`--warm-accent`) replaces the cold blue for interactive highlights: link hovers, active states, subtle focus rings.

## Typography

| Role | Face | Weight | Tracking | Usage |
|------|------|--------|----------|-------|
| Display | Bricolage Grotesque | 700–800 | -0.035em | Hero, section headlines |
| Serif accent | Instrument Serif Italic | 400 | -0.01em | Selective emphasis within display text |
| Body | Geist Sans | 400–500 | normal | Paragraphs, UI text |
| Mono | Geist Mono | 400 | 0.02em | Indices, metadata |
| Labels | Geist Sans | 500 | 0.18em | ALL-CAPS section eyebrows |

Display headlines: confident scale with `clamp()`, tight leading (0.94–0.98), deliberate line breaks.
Serif: used only on 1–3 accent words per section — never full headings.
Wide-tracked uppercase: section eyebrows and category labels get `tracking-[0.18em]` minimum.

## Layout

- Editorial width: `max-width: 1320px` with `clamp(20px, 5vw, 48px)` padding
- Section padding: `clamp(96px, 12vw, 160px)` vertical — generous breathing room
- Each section has a **distinct composition** — no two share the same grid
- Asymmetric layouts where appropriate (5/7, 4/8 column splits)
- Full-bleed dark bands to punctuate rhythm

## Motion system

### Scroll reveals
- `opacity: 0` → `1` with `translateY(24px)` on intersection
- Staggered delays via `--reveal-delay`
- Split-line typography: words reveal sequentially
- Image mask reveals: `clip-path: inset()` transitions

### Interactive effects
- **Mouse spotlight**: radial gradient follows cursor on hero and dark sections
  - `radial-gradient(600px circle at var(--mouse-x) var(--mouse-y), rgba(43,96,144,0.06), transparent 60%)`
- **Card hover choreography**: `-translate-y-1` + shadow expansion + border brightening
- **Wide-tracked label hover**: tracking widens slightly on hover
- **Image hover zoom**: `scale(1.03)` with `duration-700`
- **Button magnetic effect**: subtle position shift towards cursor on desktop

### Marquee
- Horizontal scrolling strip for evidence categories
- `animate-marquee` with `paused` on hover
- Touch: manual horizontal scroll

### Video architecture
- Two-stage: `internyra-hero-intro.webm` plays once → crossfade to `internyra-hero-loop.webm`
- Poster fallback until videos are supplied
- `filter: contrast(1.04) brightness(0.97)` cinematic grading
- Mobile: static poster with art-directed crop
- `prefers-reduced-motion`: static poster only

### Glow orbs
- Large `radial-gradient` circles (`blur-3xl`) positioned behind key sections
- Internyra blue glow on dark sections: `rgba(43, 96, 144, 0.08)`
- Warm accent glow: `rgba(196, 149, 106, 0.06)`

## Page compositions

### Hero
- Full-viewport cinematic bird film (poster until video supplied)
- Gradient overlay tuned for text legibility in both themes
- Bricolage Grotesque headline at `clamp(3rem, 7vw, 6rem)`
- Instrument Serif italic on accent word ("before")
- Glass inspection input capsule
- Eyebrow with wide tracking: "EVIDENCE-BASED VERIFICATION"
- Mouse spotlight on desktop

### What it examines
- Asymmetric 5/7 grid on desktop
- Sticky dominant image (left) with heading overlay
- Right: three signal demonstrations with serif numbering
- Each signal has a visual demo (URL, message, records)

### Investigation workflow
- Scroll-pinned on desktop: panoramic image left, stages right
- Five stages with numbered progression
- InternyraMark animates between stages
- Mobile: vertical timeline with connecting line

### Evidence categories
- Dark band with warm-black background
- Horizontal marquee of 5 categories
- Colour dots + labels + single-line explanations
- Mobile: manual horizontal scroll

### How it works
- Scroll-linked three-step progression
- Progress bar fills as user scrolls
- 5/7 column split with step details right, visual left

### Final CTA
- Full-bleed warm-black background
- Large serif headline
- Single white CTA button
- Minimal copy

### FAQ
- Single column, centered
- Clean accordion with serif "Questions" heading
- Staggered reveal entries

### Footer
- Single row: logo + links left, copyright right
- Minimal, editorial

### Authentication (login/signup)
- Split-screen: cinematic left panel (desktop), form right
- Left: bird/lens photography with warm gradient overlay
- Display typography: "Know what you're *signing up for.*"
- Right: clean form with refined spacing
- Glass material on form card in dark theme
- Mobile: form only, clean and focused

### Student dashboard
- Warm welcome with display typography
- Compact metric strip (not oversized cards)
- Recent reports in ruled list (not card grid)
- Prominent "New inspection" action
- Empty state with editorial treatment

### Admin console
- Distinct operations product feel
- Warm dark header on overview
- Status indicators with colour dots
- Tables with refined typography and hover states

## Assets

### Existing
- `internyra-hero-scene.webp` — bird poster (1920×1080)
- `internyra-hero-scene-mobile.webp` — mobile crop
- `internship-review-desk.webp` — desk scene for auth panel
- `evidence-layer-detail.webp` — glass layers for workflow visual

### Awaiting owner
- `public/media/internyra-hero-intro.webm` — opening film (5–8s)
- `public/media/internyra-hero-loop.webm` — continuous loop
- Optional: additional wildlife/investigation macro photography

## Implementation notes

- Bricolage Grotesque via `next/font/google` replacing Syne
- No new animation libraries — CSS transitions + IntersectionObserver + rAF
- Mouse spotlight via CSS custom properties + lightweight JS listener
- Glass reserved for navigation, popovers, floating controls
- Reading surfaces: crisp, opaque backgrounds
- `prefers-reduced-motion` respected throughout
- `prefers-reduced-transparency` fallback for glass
