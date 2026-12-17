# Component inventory

Paths are under `src/components/` unless noted. **Reuse before you build**:
grep here, then `glasslab/GlassButton.tsx` and `glasslab/icons.tsx`, before
drawing any button, chip or icon. [Confirmed]

## Website

| Component | File | Use |
|---|---|---|
| Layout | `layouts/Website.astro` | tokens, fonts, 125% zoom, reveal pre-hide |
| Header | `website/SiteHeader.astro` | sticky; Contact copies the email + toast; `?me` owner links |
| Glass pill `.w-pill` | `layouts/Website.astro` | the site's button: owner's dark glass pill, 32px / 20px / 14px-500 on screen. Header Projects + Contact, homepage "See project →". Use for any link that should read as a button [Confirmed 2026-12-17] |
| ValentinaLLM button | `website/ValentinaLLM.tsx` + `valentina-llm.css` | header, before Projects: dark glass pill with a WebGL liquid-metal rim (the owner's MetalButton, dark set, no neighbour reflection; measured in page px with `--zoom` folded into the pixel ratio). Opens the chat via `ask-me:toggle`; shown only with `html.has-ask-me`, hidden ≤640px |
| Contact footer | `website/ContactFooter.astro` | `/website` only |
| Section reveal | `website/reveal.ts` | `[data-reveal]` groups, `[data-r]` parts — use for any new section |
| Live project cards | `website/ChainLoop.tsx` (Questrade), `FracFlowPhone`, `FracBanner` / `FracPill` (Fractional), `HoldingsLoop` (EdgeMobile) | look-only live components [Confirmed] |
| Hero dot field | `website/DotField.tsx` | homepage hero canvas |
| Iframe fit | `website/LiveFit` | fit a live prototype into a card |
| Case-study styles | `website/case-study.css` | `.cs-*` blocks, bento, panels, stats |
| Comments | `comments/` | pinned review comments (Worker + D1, owner passcode) |

## Trading UI — shared parts

| Component | File | Use |
|---|---|---|
| Mobile buttons + icons | `glasslab/GlassButton.tsx`, `glass-button.css`, `icons.tsx` | the ONE mobile icon-button set (back, watchlist, alert, search, fractional, close). Treatment changes go on `.btn--mobile.btn--icon`, never per icon [Confirmed] |
| Gallery piece wrapper | `glasslab/PieceShell.tsx` | |
| Ticket controls | `shared/TicketControls.tsx` | Swap, AutoHeight, Dropdown, StepperField, PriceField, `MENU_MOTION`, `MORPH` |
| Ticket theme | `shared/ticketUi.ts` | `TICKET_UI` (settled look), `DECK_NEW_UI`, `DECK_VEDA`, `TICKET_PAGE` |
| Widget chrome | `shared/WidgetShell.tsx`, `TickerPill.tsx` | card shell, symbol pill |
| Odometer | `shared/RollingNumber.tsx` | ladder + Notive only. Not on order entry [Confirmed] |
| Price clock | `alertscreen/priceHub.ts` | the shared tick. Every live number subscribes; no separate sims [Confirmed] |
| Chart helpers | `alertscreen/chart.ts` | `UP`, `DOWN`, deterministic `walk()` |
| Phone frame | `alertscreen/PhoneFrame.tsx` | iPhone PNG chrome + drawn status bar |
| Live charts | `labs/LiveCandleChart`, `LiveLineChart`, `LiveStats` | |
| Chain motion tokens | `optionchain/motion.ts` | durations, eases, springs (chain + ladder) |
| Workspace canvas | `workspace/WorkspaceShell` | ChainToTicket |
| Arrival beam | `beamring/BeamOnce.tsx`, `beam-once.css` | one lap of light round a card as it appears: out of a point, sine ease-in-out, closes to a point on the top-right corner, 4s. An overlay on the card's own edge (no layout change); follows the card if it grows. For a light that keeps running use `BeamRing` [Confirmed 2026-12-17] |

### Known hand-rolled duplicates ⚠

Don't copy these patterns; they're listed for future cleanup (`inconsistencies.md`).

- Phone geometry redrawn inline in `AlertCreationScreen.tsx`; own phone PNGs in `FractionalOrderFlow.tsx`, `OrderPlacedAnimation.tsx`.
- Separate price loops in `FractionalOrderFlow.tsx`, `TradingLadder.tsx`.
- Odometer re-implemented in `FractionalOrderFlow.tsx`; CSS roll keyframes in `alert-screen.css`.
- The same back-link SVG pasted into 17 pages in `pages/work/`.
- Toggle switch hand-rolled in `ticketvariations/extras.tsx`.
- The three OrderPlacement screens share a copied header.
- `MUTED #8e97ad` declared in 5 files.
- Slide 25's workspace skeletons (`WsSkel`, `.tv-skel*`) copied into `orderentrybeam/skeleton.tsx` + `order-entry-beam.css` (`.oeb-sk*`); TicketVariations keeps them local. Change one, check the other.

## Deck

| Part | File | Use |
|---|---|---|
| Deck engine + data | `website/deck/GustoDeck.astro` | slides, `VEDA_ORDER`, steps, transitions, eye paths, all deck CSS |
| Veda slide kinds | `website/deck/VedaSlide.astro` | cover, chapter, section, laptop, platforms, bars, impact, ps, plan, points… |
| Slide text | `data/gustoDeck.json` | notes + media slides |
| Edit mode | `website/deck/deckEdit.ts` | dev only, `?edit` |
| Device frame | `/public/website/case/questrade/macbook.png` | the only laptop frame [Confirmed] |

Deck slide kinds and the step/eye-path systems are described in `patterns.md`.

## Page status

### Current — linked from the site, gallery or deck

alert-creation · alert-prototype · beam-ring · chain-to-order · order-entry-beam ·
fractional-order-flow · fractional-shares-banner · holdings-empty-state ·
input-field-spec · legacy-order-entry · limit-order-error · micro-interactions ·
notive-quote · option-chain · options-strategy-builder · order-placed-animation ·
order-placement-boxed · stock-option-toggle · stock-order-entry ·
stock-order-entry-cycle (the deck's ticket) · stock-order-entry-review ·
stock-order-entry-variations · trading-ladder · typed-error

Presentation: `/` (homepage), `/presentation-explorations`, `/presentation-notes`.

### Superseded or study-only — kept, not linked

Mark these as superseded rather than deleting; ask before removing any.

| Page | Status |
|---|---|
| `work/order-placement` | original divider-row version; `-boxed` is current |
| `work/order-placement-boxed-prefix` | saved earlier take |
| `work/order-placement-boxed-single` | unreferenced |
| `work/stock-order-entry-switch` | reviewed variant; `-cycle` won |
| `work/stock-order-entry-bordered` | border study; LIGHTER chosen, merged into `EDGES` |
| `work/logo-lab`, `-v2`, `-3` | "LOCAL PROTOTYPE — not linked, not shipped" |
| `work/tap-lab`, `buttons-lab`, `glass-buttons`, `switch-icon`, `chart-lab`, `stats-lab` | labs; unlinked |
| `work/slide-32-lines` | deck line study |
| `/presentation-veda`, `/presentation-new` | older deck themes, unlinked previews |
| `/presentation-veda-v1` (`veda/VedaDeck.astro`) | legacy standalone deck |
| `/deck` (`deck2/`) | the owner's own new-deck WIP — don't touch unasked |
| `/website/presentation` | redirect to `/` |
