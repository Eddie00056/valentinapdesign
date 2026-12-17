<!-- 2026-12-17 -->
> **Type source: the owner's Taste deck PDF** (`~/Downloads/Wealthsimple-Taste-Why-Deck-with-Prompts-2026-12-01.pdf`, tokens p1, "01b Look and type"). [Confirmed — "go back to the pdf … based on that fix the multiple styles of font", 2026-12-17]
> - Sizes only from the scale: 12 / 14 / 16 / 18 / 20 / 24 / 32 (slide titles 46). Weights 400 / 500 / 700. Line-height tight 1.2, normal 1.5.
> - Hierarchy by role, not hex: one ink in steps — secondary 60% on dark, tertiary 45%, muted 30%; no other greys.
> - Display tracking tightens as it grows: letter-spacing = (size − 16px) × −0.05.
> - On this site, sizes are on-screen px (`calc(Npx / var(--zoom))`).
> Applied so far: the homepage project rows (label 16/500 at 60%, title 36/500/1.2/−1px, 24 on phones, button 14/500). Not yet: hero (40px, 50% grey), case-study type, quotes — open in inconsistencies.md.

# Typography and layout

## Universal rules (all)

- **Title → image gap is 6px**, measured from the title's baseline to the
  image's *visible* top edge (subtract transparent PNG air, e.g. macbook.png's
  128px above the lid). Never widen it. [Confirmed — "this should be a
  universal rule", 2026-10-16; 4px revised to 6px the same day]
  ⚠ The case-study hero (`case-study.css` `.cs-media` margin 40px × type) doesn't follow it.
- Trim line boxes when measuring: `text-box: trim-both cap alphabetic`. [Observed]
- Never change a typeface without being asked (`philosophy.md` §4). [Confirmed]

## Website

### The 125% desktop zoom [Confirmed]

`html.site-zoom { zoom: 1.25; --zoom: 1.25 }` at ≥1350px, `/website*` only
(`Website.astro`). The homepage deck at `/` is unzoomed.

- Fluid sizes are written in **cqw** against `body { container-type: inline-size }`. Not `vw` — vw isn't zoomed and broke line breaks.
- Anything sized off the window divides by `--zoom` (hero: `calc(100svh / var(--zoom) - 76px)`).
- Case studies multiply by `--type` (= 1/zoom); the homepage divides by `--zoom`. Same correction, two spellings. [Observed]
- The owner reviews at browser zoom 100%.

### Type scale [Observed]

| Role | Selector | Size | lh / tracking |
|---|---|---|---|
| Statement / contact title | `.statement`, `ContactFooter` | `clamp(1.75rem, 1.1rem + 2.6cqw, 2.5rem)` | 1.16 / −0.018em |
| Hero statement | `.hero .statement` | `clamp(1.75rem, 1.1rem + 2.6cqw, 2.5rem)` (the shared statement size), 500, −0.025em, max 25ch; opening clause in `--w-ink-mute` (`.hw-lead`), payoff white | since 2026-12-16; was 32px regular, one colour |
| Kicker | `.kicker` | 0.875rem caps | 1.1 / −0.03em |
| Project title | `.project-title` | `clamp(1.125rem, 1rem + .9cqw, 1.5rem)` / 500 | 1.3 / −0.01em |
| Project label | `.kicker` | 16px/500 on screen, ink 60%, normal case (PDF) | was 0.875rem caps |
| Project title | `.project-title` | 36px/500 on screen, 1.2, −1px; 24px/−0.4px ≤640; hyphens non-breaking | 36 is off the PDF scale on purpose: largest size that keeps 3 lines; owner: "slightly small" at 32 |
| Project row grouping | `.project-titles` / `.project-copy` | label→title 8, title→button 32 (on screen, PDF space scale); row columns 1fr / 1fr | was 10 / 30, 0.86 / 1.14 |
| "See project →" | `.w-pill.see` | the glass pill (14px/500 on screen) | since 2026-12-17; was a 1.25rem text link |
| Case-study title | `.cs-title` | `clamp(2.25rem, 1.3rem + 4.4cqw, 4.375rem)` / 400, centred | 1.1 / −0.04em |
| Case-study label | `.cs-label` | 0.9375rem caps | 1.4 / −0.02em |
| Case-study body | `.cs-body` | `clamp(1rem, .95rem + .3cqw, 1.125rem)`, `--w-ink-soft` | 1.7 |
| Impact heading | `.cs-impact h2` | `clamp(2rem, 1.4rem + 3cqw, 3.5rem)` | 1.1 |
| Stat number | `.n` | `clamp(2.25rem, 1.4rem + 3.2cqw, 3.25rem)` / 600 | |
| Header name | `SiteHeader` | 16px on screen, Inter 500 (a step over the pills' 14/500), −0.01em, sentence case | no email since 2026-12-16; was Elza 700 |
| Header pills (Projects, Contact) | `SiteHeader` `.pill` | dark glass pills, 32px tall (ValentinaLLM too), 20px padding, 14px/500, 10px apart — all on screen (÷ `--zoom`) | the owner's reference glass |

- level-2 uses a larger reading size (body `clamp(1.1875rem, …, 1.375rem)`). [Confirmed, page-specific, 2026-11-05]

### Layout [Observed]

- Container `.w-wrap`: max 1400px, gutter `clamp(1.25rem, 4.5cqw, 2.5rem)`.
- Case studies ≥760px: a 74cqw column, no side padding; overview copy capped at 44rem, left-aligned.
- Homepage project row: grid `0.86fr / 1.14fr`, gap `clamp(1.5rem, 1rem + 6cqw, 7rem)`, copy bottom-aligned to the media.
- Alignment: homepage and contact flush left; case-study title and impact centred.
- Header 76px tall (hard-coded in the hero calc and the page-transition clip).
- Bento: a 2-column grid of flex-stack columns (not a flat 6-card grid). Clips float at natural size, centred, never scaled to fill. [Confirmed]

## Trading UI [Confirmed unless marked]

- Mobile headers start from `AlertCreationScreen.tsx`'s rows (18/600), never from a reference app's type scale.
- Desktop widgets: DM Sans **12/400** everywhere. ⚠ `options-builder.css` now has seven 11px and three 600 rules.
- Control geometry: 20px tall, inset 6 from the containers' own padding ("never 8, never 4"), `min-width` (never fixed `width`) on chips whose label swaps, measured fixed widths where a live value changes.
- Dates `D MMM YYYY`. Disabled = .4 opacity, still rendered.

## Deck [Confirmed unless marked]

- Fixed 1920×1080 canvas; positions often stored as % (`x / 19.2`).
- Corner title at (56, 48); never animated; never restyled.
- Statements centred both ways, max 1500 (Figma sync 2026-11-04 superseded the old left-56 / top-200 anchor).
- `.vs-head--mid` 56px, max 900, `text-wrap: balance` allowed (two-line heads only).
- Captions sit 6px above the mockup's ink; one caption style per run.
- Across a run of slides: same phone size, same top edge, captions at one exact y.
- Thirds layout for impact figures: columns 640 wide, hairline rules at x 640 / 1280. [Observed, 2026-12-08]
