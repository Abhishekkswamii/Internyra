# Internyra New Creative System

## Typography

### Font Stack
| Role | Family | Weight | Tracking | Usage |
|------|--------|--------|----------|-------|
| Display | Syne | 700 | -0.04em | Hero headlines, section titles, page headers |
| Body heading | Geist Sans | 600 | -0.02em | Card titles, subsection heads, navigation |
| Body | Geist Sans | 400 | 0 | Paragraphs, descriptions, form labels |
| Serif accent | Instrument Serif | 400 italic | -0.01em | Single emphasized words in display text |
| Mono | Geist Mono | 400 | 0 | Technical identifiers, URLs, diagnostics |

### Type Scale
| Token | Size | Line height | Usage |
|-------|------|-------------|-------|
| display-xl | clamp(3rem, 6vw, 5.5rem) | 0.95 | Hero headline |
| display-lg | clamp(2.25rem, 4vw, 3.5rem) | 1.02 | Section headlines |
| display-md | clamp(1.75rem, 3vw, 2.5rem) | 1.08 | Subsection headlines |
| heading | 1.25rem | 1.3 | Card/component titles |
| body-lg | 1.125rem | 1.65 | Lead paragraphs |
| body | 0.9375rem (15px) | 1.6 | Standard body text |
| body-sm | 0.8125rem (13px) | 1.5 | Captions, metadata |
| micro | 0.6875rem (11px) | 1.4 | Badges, timestamps |

## Layout Grid

### Principles
- **Max content width**: 1320px (wider than current 1260px for more breathing room)
- **Horizontal padding**: 16px mobile, 24px tablet, 40px desktop
- **Column system**: 12-column CSS grid on desktop, collapsing to 4-col on mobile
- **Asymmetric compositions**: Prefer 5/7, 4/8, or 3/9 column splits over 6/6
- **Full-bleed breaks**: At least 2 sections per page should break out of the content container

### Spacing Scale
| Token | Value | Usage |
|-------|-------|-------|
| section-gap | 120px desktop, 80px mobile | Between major page sections |
| block-gap | 48px desktop, 32px mobile | Between content blocks within a section |
| element-gap | 24px | Between related elements |
| tight | 12px | Between tightly coupled items |

## Color & Material System

### Light Theme
| Token | Value | Purpose |
|-------|-------|---------|
| --canvas | #F5F7F9 | Page background (slightly warmer) |
| --surface-0 | #FFFFFF | Cards, panels |
| --surface-1 | #F8FAFB | Subtle raised surfaces |
| --surface-2 | #EFF3F5 | Inset/recessed surfaces |
| --ink-primary | #111B27 | Headlines, primary text (darker for contrast) |
| --ink-secondary | #3D5468 | Body text |
| --ink-muted | #6B8299 | Captions, metadata |
| --brand-primary | #2B6090 | Primary actions, links |
| --brand-dark | #1A3D5C | Hover states |
| --warm-signal | #B2745F | Caution accents |

### Dark Theme
| Token | Value | Purpose |
|-------|-------|---------|
| --canvas | #070F1A | Deep ocean background |
| --surface-0 | #0E1E2E | Cards, panels |
| --surface-1 | #132B40 | Raised surfaces |
| --ink-primary | #F0F4F7 | Headlines |
| --ink-secondary | #C0D0DC | Body text |
| --brand-primary | #3B7AB8 | Primary actions |
| --brand-bright | #5FA8DE | Bright accents |

### Material Usage Rules
| Surface | Glass? | Background | Usage |
|---------|--------|------------|-------|
| Navigation bar | Yes | backdrop-blur + gradient | Floating nav capsule only |
| Mobile bottom dock | Yes | backdrop-blur + gradient | Mobile nav only |
| Popovers/menus | Yes | backdrop-blur + gradient | Dropdown menus, tooltips |
| Reading surfaces | No | Solid --surface-0 | Reports, tables, forms, cards |
| Data tables | No | Solid --surface-0 | Admin tables, inspection lists |
| Hero overlays | Minimal | Very subtle blur only on hero annotation | Single small overlay |
| Section backgrounds | No | Solid colors | All content sections |

## Motion Principles

1. **Purposeful**: Every animation communicates state change or guides attention. No decoration.
2. **Progressive**: Content appears in reading order. Headlines first, then supporting text, then details.
3. **Responsive to scroll**: Desktop sections use scroll-linked progress for storytelling. Mobile uses simpler reveals.
4. **Restrained**: Maximum 2 animated elements visible simultaneously. Never compete for attention.
5. **Accessible**: All motion respects `prefers-reduced-motion`. Content is always reachable without animation.

### Easing Tokens
| Token | Value | Usage |
|-------|-------|-------|
| --ease-out | cubic-bezier(0.22, 1, 0.36, 1) | Most transitions |
| --ease-spring | cubic-bezier(0.34, 1.56, 0.64, 1) | Bouncy micro-interactions |
| --ease-smooth | cubic-bezier(0.4, 0, 0.2, 1) | Scroll-linked progress |

### Animation Library
Use native CSS animations and Intersection Observer (existing `Reveal` component). No additional animation libraries needed. The existing approach is clean and performant.

For scroll-pinned sections, use native CSS `position: sticky` with scroll-linked JavaScript (existing pattern in ThreeSteps).

## Image Treatment

### Photography
- Bird hero: existing assets, edge-to-edge on desktop, framed on mobile
- Desk scene: large editorial crop in Examines section
- Evidence layers: atmospheric background in dark sections

### Image Reveals
- Primary images use `clip-path: inset()` mask reveal on scroll
- Secondary images use opacity + translateY fade
- All images lazy-loaded below the fold

## Navigation

### Floating Capsule (Public)
- Detached from edges, centered, pill-shaped
- Glass material with specular highlight on pointer
- Compress height slightly on scroll
- Active section indicator
- Mobile: hamburger → dropdown panel

### Sidebar Rail (Authenticated)
- Glass panel sidebar on desktop
- Bottom dock on mobile (existing pattern)
- Active page indicator
- User session at bottom

## Component Rules

### Cards
- Solid backgrounds, never glass
- 1px border with subtle shadow
- 12px border radius
- Hover: subtle background shift, no scale

### Buttons
- Primary: solid fill, pill shape, 200ms hover transition
- Secondary: border only, pill shape
- Press: scale(0.985) for tactile feedback
- No magnetic pointer effect (keeping it simple and performant)

### Status Indicators
- Dot + label pattern (existing)
- Color-coded: green (safe), amber (caution), red (risk), blue (neutral)
- Compact, never oversized

### Tables (Admin)
- Solid backgrounds
- Subtle row hover
- Compact cell padding
- Monospace for IDs and timestamps
- Responsive: card layout on mobile
