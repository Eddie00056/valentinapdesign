# Visual language and tokens

Values as of 2026-12-11. The **owner** column says where the value is defined;
change it there, not here. Conflicts are flagged ⚠ and tracked in
`inconsistencies.md`.

---

## Website (`/website`, case studies)

Owner: `src/layouts/Website.astro` (`:root` `--w-*`, `<style is:global>`).

### Colour [Observed — palette measured off the old Framer site]

| Token | Value | Use |
|---|---|---|
| `--w-bg` | `#030205` | page ground |
| `--w-surface` | `#0c0c0c` | quotes, lab card |
| `--w-ink` | `#fff` | headlines |
| `--w-ink-soft` | `#969696` | body copy, `.cs-body` |
| `--w-ink-mute` | `rgba(255,255,255,.5)` | header links at rest |
| `--w-ink-faint` | `#565656` | — |
| `--w-rule-line` | white 0 → .16 → 0 gradient | full-bleed section dividers |
| `--w-accent` | `#00ff9d` | `::selection`, lab tag only |
| `--w-line`, `--w-rule`, `--w-cream` | | defined, unused on these pages |

- Card rim: 1px mask-composite ring at `rgba(255,255,255,.08)` (`website.astro`, `case-study.css`). [Observed]
- Dark card fills: ⚠ five near-blacks for one role — `#0f0f0f`, `#0e0e0e`, `#0c0c0c`, `#060e0f`, `#070f11`.
- Light card fills: ⚠ `#f2f2f2` (homepage frac cards) vs `#f4f4f2` (case-study panels).
- Stat numbers: green gradient `#23752a → #74c75d → #d4dbc1` (`case-study.css` `.n`). [Observed]

### Type [Observed unless marked]

- Body face `--w-font` Inter — chosen 2026-11-23 over Elza (code comment).
- **Dark glass — the treatment for every dark container.** [Confirmed — "save this as the treatment for the dark containers … apply this to all the containers on this website … consistent across all pages", 2026-12-17] Defined once in `src/layouts/Website.astro` ("dark glass" block, a `:where()` selector list): lit like the header glass pills — their body gradient as a white overlay (`::before`, z 2: 5.4% at the top → ~0 by 20%, clear through the middle, 4.6% lift at the very bottom), an even 14% white 1px rim (`::after`, z 3, padding-box mask), drop shadow `0 12px 32px rgba(0,0,0,.45)`. Never tint the container's own ground: clips inside blend into it with `mix-blend-mode: lighten`. Light tiles don't take it. **A new dark container = add its selector to that list**; don't hand-roll a rim. Superseded: the flat 8% rim (homepage + `case-study.css`).
- **One face for all site text: Inter**, header included. [Confirmed — "the site now has too many fonts … align the rest of the website with the new logo", 2026-12-16] Elza (header) and Instrument Sans (`.see`, `.cs-label`) were retired then.
- `--w-font-alt` (Instrument Sans) is still defined, used only inside illustrations (the EdgeMobile chart's range labels) and the owner-only lab page. Product mockups keep their own faces (Open Sans, DM Sans, Roboto Slab digits).
- Weights: 400 headlines, 500 project titles, 600 stat numbers. No bold headlines.

### Radius ⚠

8px (homepage frac cards, quotes, gallery thumbs) · 12px (all case-study cards,
video, toast) · 20px (homepage edge cards, lab card) · 999px (pills).

### Shadow

Essentially none — depth comes from the rim and fill step. [Observed]

---

## Gallery (`/prototypes`, `/404`)

Owner: `src/styles/global.css` (`--paper`, `--ink*`, `--line`, `--radius 10px`),
`src/pages/prototypes.astro`. Fraunces (name) + mono links on `#000`; card rim is
a 336.4° gradient `rgba(62,63,64,.5/.15)`. [Observed]

- Card shapes vary — "i dont like how everything is in rows". [Confirmed]
- Inside a card, a button/toggle/icon takes 18–30% of the card width; a
  widget/table/phone 60–75%. Start small. [Confirmed, 2026-09-13]
- Thumbnail grounds are grey `#e4–#ec`, never white, for light pieces. [Confirmed]

---

## Trading UI (`/work/*`)

Three families. Pick by what you're building; don't mix within one screen.

### A. Mobile dark — reference: `/work/alert-creation` [Confirmed]

"Follow the same colours from …/work/alert-creation." Owner:
`components/alertscreen/` (`chart.ts`, `alert-screen.css`, `AlertCreationScreen.tsx`).

- Face Open Sans. Header 18/600; price 18/600 + change 14/400.
- Up `#48d597` / down `#ff557d` (`chart.ts` `UP`/`DOWN`).
- Text `#f2f2f8`, muted `#8e97ad` ⚠ (`MUTED` redeclared in 5 files).
- Buttons/icons: the glasslab mobile set only (`glasslab/GlassButton.tsx`, `icons.tsx`).
- Chips and pills: full pill radius, glass rim + fill from `glass-button.css`. [Confirmed]

### B. Desktop ticket — the settled "new ticket UI" [Confirmed, shipped 2026-11-12]

Owner: `src/components/shared/ticketUi.ts` (`FIELD_STATES`, `EDGES`, `GRAD`,
`TICKET_UI`). ⚠ These are `!important` override strings layered over the older
teal values in `options-builder.css` / `option-chain.css`; see `inconsistencies.md` #1.

- Card: `#141414 → #0d0d0d`, inset top rim .09, 6% outline, radius 6.
- Fields: `#242424`, hover `#383838`, press `#434343`, selected `#1e2920`; radius 4.
- Edges ("LIGHTER", chosen 2026-11-30): fields white 6% / hover 10%; toggle chip 9% / 13%.
- Up `#7ed68c` / down `#e5837a`. Sell label `#f07161`. Reference red `#e22b18` rejected.
- CTAs: tinted dark glass (rim/body recipe in `TICKET_UI`), 30px tall, 13/500, 4px corner; Cancel/Send match Sell/Buy.
- Face DM Sans; controls 20px, 12/400, inset 6 (see `order-entry-control-specs` in owner memory).
- No title bar. Labels at 60%.

### C. Light — reference: `/work/notive-quote` [Confirmed]

Owner: `notive/NotiveQuoteScreen.tsx` (`BG #f2f2f8`, `INK #262d33`,
`MUTED #5e6d83`), fractional `GLASS` object in `glasslab/FractionalSharesBanner.tsx`
(blue `#305FAA`, slab `#DFE5F5 → #D0DBF2`). Open Sans. Up `#389b3c` / down `#b3261e`.

### Deliberate outliers [Observed]

- `tradingladder/` — Robinhood-referenced: Inter, `#5ac53b` / `#ff5000`, glass panels.
- `labs/LiveCandleChart.tsx` defaults `#00C805` / `#FF5A00` — always overridden by props in house screens.

---

## Deck

Owner: `GustoDeck.astro` (`.gd-v` theme vars, `EYE_*` constants) and `VedaSlide.astro`.

- Canvas 1920×1080, scaled to fit. [Confirmed]
- Ground `--veda-ground`: radial `#141414 → #0c0c0c → #070707`; `--veda-mid #131313`. [Confirmed — "widgets blended into the black", lifted 2026-11-04; later lightened]
- Face Geist (`--gd-font`) for the presentation only; embedded widgets keep theirs. [Confirmed, 2026-11-30]
- Corner title: 16px / 400 / caps / 0.1em / white 50%, at (56, 48). Never restyle it. [Confirmed — "don't change the styling ever"]
- Captions over a mockup: 14px caps, 0.02em, white 50%. [Observed — current; supersedes the 21/500 rule]
- Statements: 72 / 500 / −0.025em / lh 1.15, centred, max-width 1500, no `text-wrap: balance` at that width. [Confirmed]
- Sections 112, chapter 160 (same weight). [Confirmed]
- Eye paths: blue `#4D8DF7` (`EYE_BLUE`), line 1.1, disc `#1D283B` r 11.6, digit 13.7. [Confirmed — full rules in `patterns.md`]
- Big numbers: 180px / 400 / −6.5px, white → `#8c8c8c` gradient; all white, no green. [Confirmed — "i actually liked the white", 2026-12-08]
- Accent `--accent #00e88f` and accent figure gradient: [Observed only].
- Card shadow `--veda-card-shadow` and the ticket's 4-layer shadow (~70%): lightened 2026-11-19. [Observed]

---

## The greens, side by side ⚠

| Value | World | Role |
|---|---|---|
| `#00ff9d` | Website | accent (selection only) |
| stat gradient `#23752a→#74c75d→#d4dbc1` | Website | case-study numbers |
| `#48d597` | Trading UI A, comments | up / positive |
| `#7ed68c` | Trading UI B, deck | up / positive |
| `#389b3c` | Trading UI C | up on light |
| `#5ac53b` | ladder, level-2 page | up (Robinhood ref) |
| `#4de796` | `website/EdgeChart.tsx` | chart line |
| `#00e88f` | deck | accent figures |

A–C are deliberate per family. The website and deck values have no recorded decision.
