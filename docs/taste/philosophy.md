# Design philosophy

Only principles the owner has stated or repeatedly enforced. Each has its
source. Nothing here is invented to round the list out — if a principle isn't
backed by the owner's own words or a run of their corrections, it isn't here.

## 1. Designer-grade finish, matched exactly [Confirmed]

Details are reviewed to the pixel and the degree — gradient angles, 1px rims,
blur and opacity values, radii. "Good enough" gets sent back. When a reference
or design-system source is supplied, match its exact spec; don't approximate.
The bar is set by sites like tcosta.com.

## 2. One system, nothing moving that wasn't meant to [Confirmed, deck]

From a run of deck corrections ("the widget title and sizing are all over the
place", "all screens should be the same height", "the transition shifts the
title", "something is in the background", "the dates don't line up"): a deck —
and by extension any run of related views — reads as **one system**. Level the
rows, keep captions at one exact y, match neighbours' sizes, and nothing jumps
on a transition. A 1px drift is visible.

## 3. Reuse the system before drawing something new [Confirmed, trading UI]

"Your not using our memory, you changed the icons to be completely different."
The shared controls *are* the design system. A reference screenshot sets
position, spacing, scale and colour; the component library sets what the
control is. Re-tune a fill with a scoped selector; never redraw the glyph or
geometry, never edit the library to fit one screen.

## 4. The house face stays [Confirmed]

"Update the font" means size, weight and colour — not a new typeface. A new
family only when the owner names one. ("can you make sure you don't change the
font type", 2026-09-13.)

## 5. Restraint reads as premium [Confirmed, ticket UI]

The settled ticket came after the owner rejected, in turn, a neutral-mono
palette, a flat standalone look, a title bar and solid buttons. "Premium" =
a lifted neutral card + restrained colour. The bright reference red was
rejected as "too strong".

## 6. Motion is earned, discrete and settles [Confirmed]

- Animate only specific changes; animating every page "hurts my eyes — we need rules" (deck, 2026-12-02).
- Live data steps then holds; a smoothly crawling line is "freaky" (prototypes).
- A big number pops once; a ticking count-down read as "a weird shakiness … not smooth enough" (2026-12-08).
- Things settle in (a small rise + fade); nothing slides in from the side — that was "too different and not coherent".
- The source for curves and recipes is the Taste deck PDF (`motion.md`).

## 7. State, not surprise [Confirmed, deck]

A view arrives in the state it is about. Changes play on the presenter's click,
never on load. Going back lands on the overview (step 0), not the finished build.

## 8. Show the real thing [Confirmed]

Live components over screenshots: project cards on `/website` are live, and
deck slides replace baked PDF crops with the live prototype at the same
rectangle. Real device frames (`macbook.png`), never a hand-drawn monitor —
it "doesn't look like a proper mac frame".

## Reference priority [Confirmed]

When asked to "match this":

1. The owner's own files — a Figma/Claude-Design artboard, a dropped component.
   They set sizes, spacing, colour and material verbatim. Look for one first.
2. The sister prototype — `/work/alert-creation` for trading UI: header rows,
   icon set, tap motion.
3. A third-party screenshot — layout ideas and colours only; never its type
   scale, never its icons.

Any reference may change size, weight, colour, spacing, material and motion.
None may change the typeface or a shared control's geometry or glyphs.

Ambiguous nouns ("the icon", "blue like before") resolve to what is currently
rendered on the page.

## Inferred (not yet confirmed — ask before relying on these)

- **Dark-first.** Every world defaults to a near-black ground; light surfaces
  are used as contrast panels (fractional/Notive family). [Inferred]
- **Quiet chrome, loud content.** Labels are small caps at ~50% white across
  the deck and case studies; headlines are regular/medium weight, never bold. [Inferred]
