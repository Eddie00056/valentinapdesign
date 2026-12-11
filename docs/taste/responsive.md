# Responsive behaviour

Checked at 1440, 1024 and 390 wide on 2026-12-11 (headless Chrome, local build).

## Principles

- **Scale with the page, not the window** on `/website*`: cqw units against the
  body container, so the 125% zoom and line breaks stay in step. [Confirmed]
- **The deck doesn't reflow**: a fixed 1920×1080 canvas scaled to fit. [Observed]
- **Prototypes are fixed-size artefacts** shown inside cards; they scale, they
  don't reflow. Exception: the horizontal ticket drops its prices below the row
  under 710px of window. [Observed]

## Website breakpoints [Observed]

| Width | Change |
|---|---|
| ≥ 1350px | `site-zoom` 1.25 on `/website*`; header photo gap 8px on screen |
| ≤ 1080px | project rows stack to one column, max 640px centred, media above copy (moved from 820 so columns weren't cramped) |
| ≤ 820px | quotes one column; header name 0.8125rem |
| ≥ 760px | case studies switch to the 74cqw column |
| ≤ 760px | stats, before/after, panels, bento → one column |
| ≥ 700px | hero statement max-width 55rem |
| ≤ 480px | header email hidden; link gap 1.1rem |

Gallery: ≤ 768px → 2-column grid, 16px padding.

## Observed at 390

- Header keeps name + Projects + Contact on one line; email hidden.
- Hero statement wraps to six lines; the dot field stays.
- Project rows stack with the live card above the copy.
- Contact line wraps "LinkedIn" to its own line after a leading dot. [Observed — possibly unintended; not raised]

## Gaps

- No tablet-specific rules between 760 and 1080 beyond the stack.
- The lab page uses `vw` in a clamp, against the cqw rule (`lab/market-chart.astro`).
