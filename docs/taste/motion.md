# Motion

## Source of truth (all) [Confirmed]

The owner's motion principles are the **Wealthsimple Taste deck PDF**
(`~/Downloads/Wealthsimple-Taste-Why-Deck-with-Prompts-2026-12-01.pdf`, prompts
p28–31, cheat sheet p31). "The principles" / "the pdf I gave you" means this file.

### Recipes from it

| Recipe | Value |
|---|---|
| Arrive and settle (`--land`) | `cubic-bezier(.2,.9,.3,1)`, .5–.9s |
| Entrance | .55s `cubic-bezier(.2,.8,.2,1)`, 8–12px rise + fade, ~60–70ms stagger |
| Labels / dots | .25–.3s ease-out |
| Payoff number | pops once: opacity .12s + scale .55→1 from 50% 80%, .45s `cubic-bezier(.3,1.5,.5,1)` — the slide's only bounce |
| Line swap | old goes at once, new fades in; no overlap |
| Triggers | key off a step class, never a timer |
| Reduced motion | everything lands at once |

## Rules [Confirmed]

- **Deck transitions** animate in three cases only; everything else is a cut
  ("animating every page hurts my eyes — we need rules", 2026-12-02):
  1. **Build** — what stays holds still; only the new part settles (8px rise + fade, .55s, 70ms stagger). When one element grows, only the added part animates.
  2. **Text-only page** — its text settles in.
  3. **Hand-made carry** — the same phone really travels (`--land` .7s). Prefer a build.
  The corner title never animates. A changed ground just fades (.45s).
  ⚠ The Veda half of the deck still fades every arrival (.45s); the rule was set on the fractional half. Ask before extending either way.
- **Nothing slides in from the side.**
- **Big numbers pop once — no counting tickers** at display sizes (2026-12-08).
- **Eye-path lines** draw out .35s `cubic-bezier(.33,1,.68,1)`, then the stop fades in .2s with no scale pop. One stop per click.
- **Back resets** a slide to step 0 (the overview) in the explorations deck.
- **Prototypes: tick, then hold.** A `setInterval` bumps state; Motion springs to it and holds. No continuous crawl ("the lines moving, its freaky").
- **Prototypes use `motion`** (`motion/react`), and respect reduced motion.
- **No scroll-snap / scroll-settle** on the website (felt "stuck", "odd going slow", read as a bounce).

## What the code uses today [Observed]

### Website

| Where | Value |
|---|---|
| Section reveal `reveal.ts` | opacity 0→1, blur 8→0, y 28→0, .9s `[0.22,1,0.36,1]`, stagger .09, inView −15% |
| Hero words (`website.astro`) | blur 10, y .28em, .9s same curve, stagger .045 from .2s |
| Page transition (`page-transition.css`) | new page rises 800ms `cubic-bezier(.76,0,.24,1)`; header clipped so it never moves; reduced-motion 160ms fade |
| Hover | .18s (links) — ⚠ .14 / .15 / .25 elsewhere |

### Trading UI

- Springs: 500/45 (critically damped, cross-widget arrivals), 460/40 (segmented / `layoutId`), 300/30 (rolling digits); ~22 pairs overall.
- Eases: `[0.4,0,0.2,1]` most common, `[0.22,1,0.36,1]`, `[0.33,1,0.68,1]`.
- `MENU_MOTION` (`shared/TicketControls.tsx`): `[0.22,1.6,0.36,1]`, .2s in / .1s out, rotateX fold.
- Press: `.btn--mobile:active` scale .97, opacity .92, .14s.
- Price tick: ~420ms colour flash per change; ticks from `alertscreen/priceHub.ts` (2200ms).
- `optionchain/motion.ts` is the only motion-token module (ported, not owner-confirmed).

### Deck — follows the recipes

`--land`; the 8px / .55s settle; the 15→6 impact pop (`VedaSlide.astro` `.vs-what-*`);
soft eye paths.

### Deck — deviates ⚠

- `.gd-annot-pop` default: scale .4 with a bounce — breaks the eye-path rule for non-`soft` paths.
- `.is-rise` drops 16px from above instead of rising.
- Generic `.gd-fade` steps: .5s `ease`.
- `vs-draw` 1.8s, `vs-peek-in` .9s, FLIP moves 750–900ms on other curves.

## Technical traps (not taste, but they cost time)

- Never animate opacity on `.gd-media` — it isolates the group and `mix-blend-mode: lighten` pictures print their black (deck ground flash).
- Never `scale` a container whose children carry `layout`.
- A `layoutId` target is measured once, on mount.
- Hidden automation tabs freeze Motion; verify motion in a visible/headless capture, not a background tab.
