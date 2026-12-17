# Page, section and slide patterns

## Website

### Project row (`website.astro` `.project`) [Observed; live media Confirmed]

Kicker (caps) → title (2–3 lines) → "See project →". Media on the right in a
near-black rimmed card holding a **live** component. Copy bottom-aligned to the
media. Stacks below 1080px with the media first. Rows separated by a full-bleed
`--w-rule-line` hairline.

### Case study (`website/*.astro` + `case-study.css`) [Observed]

1. Centred title (`.cs-title`), often a "1 X. 2 Y. $Z" claim.
2. Hero media card.
3. Hairline.
4. Overview: label/body pairs — Project overview · What I led · My role · Timeline. Left, 44rem.
5. Hairline.
6. Impact: centred heading + three stat columns (green gradient numbers, grey captions); optional award line.
7. Bento / panels: light and dark cards in two flex-stack columns; each clip floats at natural size. [Confirmed: never scaled to fill]
8. Before/after pairs where relevant.

### Contact (`ContactFooter.astro`) [Observed]

Statement-size line + email · phone · LinkedIn separated by grey dots.

## Gallery cards [Confirmed]

Varied card shapes. Each card isolates one component on a flat ground — no
border, no extra frame. Scale rule: controls 18–30% of card width, widgets
60–75%. Posters are a settled frame from ⅓ into the loop. Video: x264, never
Apple hardware H.264.

## Trading UI

- **Mobile screen**: PhoneFrame + alert-creation header rows (18/600) + glasslab buttons + priceHub-driven numbers. [Confirmed]
- **Desktop widget**: WidgetShell + TicketControls on the `TICKET_UI` look; no title bar. [Confirmed]
- **Direction is the act**: Buy/Sell is the CTA, not a toggle setting. [Confirmed]
- **Grow sideways**: the horizontal ticket grows horizontally as fields join; only bracket / special instructions open below. [Confirmed, 2026-12-01]
- **Live = tick then hold** (see `motion.md`).

## Deck

### Slide anatomy [Confirmed]

Corner title (56, 48) · one caption style above each mockup, 6px above its ink ·
live prototypes at the PDF's rectangle · nothing static under a live tile.

### Slide kinds [Observed]

- `gustoDeck.json`: `media`, `ownership`, `statement`.
- Veda (`VedaSlide.astro`): `cover`, `chapter`, `section`, `laptop`, `platforms`, `bars`, `impact`, `ps`, `plan`, `points` (+ `chart`, `quote`, `journey`, `dots`, `peek` in the type).
- GustoDeck templates: metrics, cover, divider, titlecard, statement/quote, numbered, checklist, figures, journey, twocol, role, cards, goals, media, ownership.

### Steps [Observed mechanism, Confirmed behaviour]

`data-steps` on a slide; `[data-s="N"]` parts get `.is-on`; CSS keys off it
(`:has(> .marker.is-on)` for multi-part reveals). A slide arrives in the state
it is about; changes play on the click; back lands on step 0.

### Eye paths — numbered stops and lines [Confirmed, 2026-12-01]

Apply to every annotated slide without being asked:

1. Blue `#4D8DF7` (`EYE_BLUE`) for lines, boxes, leaders. Never the old red.
2. Disc = the blue at low opacity; digit = the line blue.
3. Over a picture, the disc is solid (`EYE_DISC #1D283B`).
4. Lines stop at the disc's edge (`trim()`).
5. One size in canvas px: line 1.1, corners 2px, disc 23.2, digit 13.7. Inside a scaled picture, divide by its scale. "Match" = match the bigger one.
6. Stops outside a widget sit 23.7px left of its visible edge.
7. Notes beside lines use the caption style (Geist 14 / 400 / caps / .02em / lh 1.5 / 50%).
8. Motion: line draws .35s, stop fades .2s, no pop. One stop per click.

Use the `soft` flag (as on slides 30–32); non-soft paths still render the old 1.6 / bounce defaults ⚠.

### Impact figures [Confirmed, 2026-12-08]

Old value → arrow → new value, same size; the old one settles left, the new one
pops once. Further figures each arrive on their own click, in thirds, all white.

### Device frames [Confirmed]

`macbook.png` only; phones are live frames. No hand-drawn monitors.

## Dark glass containers (Website, all pages)

Every dark card, frame, figure and panel on `/website` and the case studies
wears one treatment — see `tokens.md` "Dark glass". The light source is the
header glass pills': top-lit, even rim. [Confirmed 2026-12-17]
