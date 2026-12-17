# Inconsistencies and opportunities

Each item is **documented only** — nothing here gets fixed without the owner's
go-ahead, one at a time (agreed 2026-12-11). When one is resolved, move it to
`decisions.md` and log it in `changelog.md`.

Status: **open** · **decided** · **won't fix**

## Conflicts (same role, different values)

| # | Issue | Where | Why it matters | Status |
|---|---|---|---|---|
| 1 | Settled ticket look exists only as `!important` runtime overrides; base sheets still carry the rejected teal | `shared/ticketUi.ts` vs `optionsbuilder/options-builder.css`, `optionchain/option-chain.css` | any page/embed without `TICKET_PAGE` shows the rejected teal; hover/lit/beam leftovers have recurred | open — biggest win, riskiest; do alone |
| 2 | Input field spec uses the rejected pink error + old green | `inputspec/input-field-spec.css` (`#48d597`, `#f55278`, `#ff557d`) | page claims to follow the ticket theme | open |
| 3 | Options-builder has 11px and 600 type | `options-builder.css` (7× 11px, 3× 600) | breaks the confirmed 12/400 rule | open — confirm intent first |
| 4 | Card corner radius 8 / 12 / 20 for the same card role | `website.astro`, `case-study.css` | homepage and case-study cards differ | open — owner to pick |
| 5 | Five near-black card fills | `#0f0f0f`, `#0e0e0e`, `#0c0c0c`, `#060e0f`, `#070f11` | barely visible, but drifts | open |
| 6 | Light panel `#f2f2f2` vs `#f4f4f2` | homepage frac cards vs case-study panels | | open |
| 7 | Same clip, different aspect ratio on homepage vs case study | e.g. fit-wide 19/10 vs 5/2 | | open — may be intentional |
| 8 | Hover direction: header links brighten, `.see` and contact links dim | `SiteHeader`, `website.astro`, `ContactFooter` | | open |
| 9 | Hover durations .14 / .15 / .18 / .25s | various | | open |
| 10 | Deck annotation default pops with a bounce; non-soft eye paths draw 1.6 | `GustoDeck.astro` `.gd-annot-pop`, `.gd-annot` | contradicts eye-path rule 8 if ever used without `soft` | open |
| 11 | `.is-rise` drops 16px from above | `GustoDeck.astro` | recipe is an 8–12px rise from below | open |
| 12 | Veda half fades every arrival; fractional half follows the three-case rule | `GustoDeck.astro` `gd-veda-in` vs `flowIn` | two transition philosophies in one deck | open — ask |
| 13 | Case-study hero gap 40px × type vs the universal 6px title → image | `case-study.css` `.cs-media` | | open — ask if the rule covers hero titles |
| 14 | `--w-ink-2` used but never defined (falls back to `#a6a6a6`) | `website/level-2.astro` | | open — trivial |
| 15 | Small-label style defined twice | `.gd-v .gd-corner` and `.vs-kicker` | risk of drift on a confirmed "never restyle" element | open |

## Duplication (clear payoff only)

| # | Opportunity | Payoff | Status |
|---|---|---|---|
| 16 | One home for trading-UI `UP` / `DOWN` / `MUTED` (`alertscreen/chart.ts`) | removes 5 copies | open |
| 17 | `BackLink.astro` partial for the 17 pasted back-link SVGs | one edit propagates | open |
| 18 | AlertCreationScreen uses `PhoneFrame` | one phone frame | open |
| 19 | FractionalOrderFlow on `priceHub` + `RollingNumber` | follows the confirmed "no separate sims" rule | open |
| 20 | Reduced-motion guard in 8 prototype files | follows the confirmed rule | open |
| 21 | Shared header for the three OrderPlacement screens, or retire `-prefix` / `-single` | less copied code | open |

## Dead weight

| # | Item | Status |
|---|---|---|
| 22 | Empty `src/components/gallery/` | open |
| 23 | Migha `@font-face` loaded on every Website-layout page; only the unlinked logo-lab pages use it | open |
| 24 | Unused tokens `--w-line`, `--w-rule`, `--w-cream` | open |
| 25 | Unused CSS: `.cs-gallery`, `.cs-media--cap`, `.cs-section`, `.cs-loop`, `.clip--banner`, `.clip--pill`, empty `.cs-bento .dark {}`, `.cs > #contact` | open |
| 26 | Stale "Elza" comments in `GustoDeck.astro`; stale "Inter for everything but the name (Migha)" comment | open |
| 27 | Superseded pages (see `components.md` → Page status) | marked; keep |

## Not recommended

- Splitting `GustoDeck.astro` (7,400 lines). It works and is actively edited; a
  split is a large, risky refactor with no visual payoff.
- Unifying the trading-UI families (mobile dark / ticket / light / ladder) —
  they are deliberate.

## Off the Taste-deck type rules (2026-12-17)

Still to bring onto the PDF's scale / ink steps, one at a time with the owner:
hero statement (40px page = 50 on screen, lead grey `--w-ink-mute` 50% — not a
PDF step), `--w-ink-soft` #969696 body copy, case-study labels/body sizes,
quotes, chat panel type.
