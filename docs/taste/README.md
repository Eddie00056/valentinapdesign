# Design taste system

The living record of how this site looks, moves and is decided. Read it before
building or changing anything visual; update it when a decision is confirmed.

Started 2026-12-11 from a full audit of the repo, the rendered pages (1440 /
1024 / 390 wide) and the owner's corrections across past sessions.

## Files

| File | What it answers |
|---|---|
| [philosophy.md](philosophy.md) | Why things look the way they do — only principles the owner stated |
| [tokens.md](tokens.md) | Colour, type, radius, shadow values per world, and where each is defined |
| [typography-layout.md](typography-layout.md) | Type scales, containers, grids, spacing, the 125% zoom |
| [motion.md](motion.md) | Curves, durations, recipes, and where the code deviates |
| [components.md](components.md) | What exists, where, when to reuse it; known duplicates; page status |
| [patterns.md](patterns.md) | Reusable page / section / slide patterns |
| [responsive.md](responsive.md) | Breakpoints and what changes at each |
| [decisions.md](decisions.md) | Dated decision log |
| [rejected.md](rejected.md) | Things tried and turned down — don't reintroduce |
| [inconsistencies.md](inconsistencies.md) | Known conflicts + opportunities, each awaiting the owner's call |
| [changelog.md](changelog.md) | Changes to this system |

## The four worlds

The site is four design worlds. Rules are scoped to one unless marked *all*.

| World | Where | Face | Entry point for values |
|---|---|---|---|
| **Website** | `/website`, `/website/*` case studies | Inter (+ Instrument Sans labels, Elza header name) | `src/layouts/Website.astro` `--w-*`, `src/components/website/case-study.css` |
| **Gallery** | `/prototypes`, `/404` | Fraunces + mono | `src/layouts/Base.astro`, `src/styles/global.css` |
| **Trading UI** | `/work/*` prototypes, and every widget embedded elsewhere | Open Sans (mobile), DM Sans (desktop widgets) | `alertscreen/`, `shared/ticketUi.ts`, `optionsbuilder/options-builder.css` |
| **Deck** | `/` (homepage), `/presentation-explorations`, `/presentation-notes` | Geist | `src/components/website/deck/GustoDeck.astro`, `VedaSlide.astro` |

A prototype embedded in another world keeps its own face and palette (owner,
2026-11-30: "only the font in the presentation not the font in the prototype").

## Evidence tags

Every rule carries one:

- **[Confirmed]** — the owner said it or approved it. Quote + date where we have them.
- **[Observed]** — consistent in the code/render, never confirmed. Safe to follow, open to change.
- **[Inferred]** — a reading of several decisions together. Ask before leaning on it for something new.

Values live in code. These docs name the **file + selector/constant** that owns a
value (more durable than line numbers) and quote the value only where it helps
recognition. If code and doc disagree, the code is current unless the doc says
the code is the bug — then it's listed in `inconsistencies.md`.

## Process: when the owner gives design feedback (Phase 4)

1. **Classify** it: general preference · reusable pattern · page-specific
   correction · technical issue.
2. **Look it up**: grep these docs (and `rejected.md`) for an existing rule.
   - Rule exists and was broken → fix the work; no doc change (maybe note the miss).
   - Rule exists and the feedback changes it → change it only on an explicit
     ask; log the old rule in `decisions.md` as superseded.
3. **Record** only what is confirmed:
   - General preference / reusable pattern → the relevant file, tagged [Confirmed], dated, quoted.
   - Page-specific correction → nothing here unless it repeats on a second page;
     then promote it (tag [Observed] until the owner confirms it generalises).
   - Something rejected → `rejected.md` with the reason in the owner's words.
   - Technical issue → not a taste rule; note in `components.md` only if it's a trap others will hit.
4. **Ask** when feedback could mean two things (e.g. "align the colours" = make
   them match each other, or match an earlier state?). Pick the reading that
   refers to something currently rendered if asking isn't possible, say which,
   and keep it one-line reversible.
5. **Don't generalise** a single correction into a universal rule unless the
   owner says so ("this should be a universal rule", "everywhere", "always").
6. Add a line to `changelog.md` for every doc change.

## Process: before building something new (Phase 5)

1. Read the world's section in `tokens.md`, `patterns.md`, `components.md`, and skim `rejected.md`.
2. List the existing components/patterns that cover the need — reuse them.
3. List the **new visual decisions** the work needs. Those are the owner's to
   make: propose, don't silently invent. Small ones (a gap value already
   implied by a rule) can proceed and be reported.
4. Build.
5. Inspect the real render (headless Chrome on a spare port; never the owner's
   Chrome) at 1440 / 1024 / 390, plus the deck at 1920×1080.
6. Check against the rules touched (gaps, type, colours, motion recipe).
7. If a new pattern was confirmed, update the docs + `changelog.md`.

## Working constraints (all) [Confirmed]

- Push to live only on an explicit "push live".
- Don't redesign; don't refactor working code without a reason the owner agrees with.
- Match references exactly; see `philosophy.md` → reference priority.
