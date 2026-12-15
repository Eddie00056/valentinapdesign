import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PX_OVERRIDE, SYM_OVERRIDE, withOverride } from "../shared/quoteOverride";
import { TICKET_UI } from "../shared/ticketUi";

/* The chain-to-order prototype (deck slide 51), playing itself on a loop:
   a drawn pointer crosses the chain (rows and prices light as it passes),
   clicks a price onto the ticket, a second one makes it a spread, then
   submits, confirms and places the order — and a fresh copy crossfades in
   and it runs again.

   It runs in a frame because the prototype is a whole 1440×900 workspace
   screen. The frame is drawn at that size and scaled down to the card, with
   a crop around the two widgets. The confirmation and the "order placed"
   toast are `position: fixed` against that screen, so they are re-pinned
   into the crop with CSS (the deck pins them by measuring; here the crop is
   a known box, so plain numbers do). */

type Quote = { sym: string; px: number };

const PAGE = "/work/chain-to-order?static&bare";
/* The page's own ?sym=&px= rides along (the presentation asks for HOOD)
   and wins; failing that, the `quote` the host gave. */
const srcFor = (quote?: Quote) =>
  quote && !SYM_OVERRIDE && PX_OVERRIDE == null
    ? `${PAGE}&sym=${quote.sym}&px=${quote.px}`
    : withOverride(PAGE);
/* The two calls the pointer picks: just out of the money, one strike apart
   — $180 / $185 on PLTR at ~$175; worked out again for another price (a
   $2.50 ladder under $100) */
type Strikes = { k1: number; k2: number };
const strikesFor = (quote?: Quote): Strikes => {
  const spot = PX_OVERRIDE ?? quote?.px ?? 174.62;
  const inc = spot < 100 ? 2.5 : 5;
  const k1 = Math.round((spot * 1.035) / inc) * inc;
  return { k1, k2: k1 + inc };
};
const SCREEN_W = 1440;
const SCREEN_H = 900;

/* What the deck's MacBook slide asks of the page this runs in, in its URL
   (?ticket-ui&chain-live). They were custom properties the deck injected
   as that page finished loading, and this reads them at about the same
   moment: now and then first, and the slide came up in the old look,
   playing itself (seen 2026-11-30, on the live site too). */
const asked = (flag: string) => new URLSearchParams(window.location.search).has(flag);

const px = (n: number) => `${Math.round(n)}px`;
type Geo = {
  x: number;
  y: number;
  w: number;
  h: number;
  css: string;
  /** its last word over the new ticket UI */
  ticketCss?: string;
};

/* the chain + ticket pair, in screen pixels, with the rail hidden */
const PAIR = { x: 122, y: 40, w: 877, h: 464 };
/* the crop hugs the pair; the card takes its shape from it */
const MARGIN_X = 40;
const MARGIN_Y = 32;
const CROP_W = PAIR.w + MARGIN_X * 2;
const CROP_H = PAIR.h + MARGIN_Y * 2;
/* The workspace canvas (top-left at 122, 40) clips everything inside it,
   the confirmation's dimmed backdrop included. Centred on the pair, the
   crop would start 40px left of it and 32px above, and the backdrop left
   an undimmed strip down that side and across the top. So the pair is
   moved into the canvas by that much and the crop starts on its corner. */
const CANVAS = { x: 122, y: 40 };
const SHIFT_X = Math.max(0, CANVAS.x - (PAIR.x + PAIR.w / 2 - CROP_W / 2));
const DROP = Math.max(0, CANVAS.y - (PAIR.y + PAIR.h / 2 - CROP_H / 2));
const CROP_X = PAIR.x + SHIFT_X + PAIR.w / 2 - CROP_W / 2;
const CROP_Y = PAIR.y + DROP + PAIR.h / 2 - CROP_H / 2;
/* the card's ground: a step lighter than the widgets so they stand off it.
   The frame is painted the same so the crop never shows a seam. */
const GROUND = "#0f0f0f";

const PAIR_CSS = `
.wsp-rail { visibility: hidden !important; }
.wsp, .wsp-stage, .wsp-screen, .wsp-canvas {
  background: none !important; box-shadow: none !important; border: none !important;
}
.ctt {
  min-height: 0 !important; padding: 0 !important; width: max-content !important;
  margin-top: ${px(DROP)} !important;
  margin-left: ${px(SHIFT_X)} !important;
}
.cmt-fab, .cmt-root, .oc-back, astro-dev-toolbar { display: none !important; }
/* the widgets are see-through in bare mode; they go solid, as
   on the deck slide */
html.is-bare .wshell.wshell { background: #010101 !important; }
/* the confirmation centres on the crop, not on the whole screen */
.ob-stage .ob-modal-wrap {
  inset: auto !important;
  left: ${px(CROP_X)} !important; top: ${px(CROP_Y)} !important;
  width: ${px(CROP_W)} !important; height: ${px(CROP_H)} !important;
}
/* the toast sits at the foot of the crop, centred on it */
.ob-stage .ob-toast-wrap {
  left: ${px(CROP_X)} !important; right: ${px(SCREEN_W - CROP_X - CROP_W)} !important;
  bottom: ${px(SCREEN_H - CROP_Y - CROP_H + 32)} !important;
}`;

/* In the new ticket UI the pair is 834 wide, not 877 (its ticket is
   narrower): moved over so it stays centred in the same crop — 61 each
   side, 33 above and below — and the card keeps its shape. That theme
   also paints the workspace's grounds; here the card's shows instead. */
const PAIR_TICKET_CSS = `
.wsp.wsp, .wsp-stage.wsp-stage, .wsp-screen.wsp-screen, .wsp-canvas.wsp-canvas {
  background: none !important;
}
.ctt.ctt {
  margin-top: ${px(DROP + 4)} !important;
  margin-left: ${px(SHIFT_X + 27)} !important;
}
/* its 22% green on #0d0d0d, made solid: here the toast lies over the
   chain, and the prices read through it */
.ob-stage .ob-toast.ob-toast { background: #1d2a1d !important; }
/* the two panels lifted off the card (the user, 2026-11-30: "add a
   shadow here"). Spread = −blur, so it falls below and never shows at the
   sides; it stops at 28, as the deck's 56 layer smudges on a flat ground
   ("bleeding"). The theme's lit top rim stays. The ticket's wrapper clips
   for its close, which the loop never plays, and cut the shadow off. */
html.is-bare .wsp.wsp .ctt .wshell.wshell.wshell.wshell:not(.ob-modal) {
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.09),
    0 2px 2px -2px rgba(0, 0, 0, 0.6),
    0 12px 12px -12px rgba(0, 0, 0, 0.8),
    0 28px 24px -24px rgba(0, 0, 0, 0.8) !important;
}
.ctt-ticket > div, .ctt-ticket > div > div { overflow: visible !important; }`;

const PAIR_GEO: Geo = {
  x: CROP_X,
  y: CROP_Y,
  w: CROP_W,
  h: CROP_H,
  css: PAIR_CSS,
  ticketCss: PAIR_TICKET_CSS,
};

/* "screen": the whole workspace — its left rail and all — as on a laptop
   display (the Questrade hero shows it inside a MacBook). The crop is the
   workspace screen (64, 40, 1312 × 820) grown to the MacBook's 1728:1116
   screen, and the page behind is painted the workspace's own ground so the
   extra rows read as more of the same screen. Nothing is re-pinned: the
   confirmation and the toast centre on the window, which is the crop. */
/* the laptop screen less the browser bar drawn above it (4% of its height) */
const SCREEN_RATIO = 1728 / (1116 * 0.96);
/* zoomed in on the widgets (1312 → 1020 wide, ~1.3× larger on the
   screen). In this layout the pair sits at x 144–1021, y 84–547 of the
   window: the crop leaves ~7% of its width at the left (the shell's rail
   is drawn there) and 4px above them, under the browser bar */
const SCR_W = 1020;
const SCR_H = SCR_W / SCREEN_RATIO;
const SCREEN_GEO: Geo = {
  x: 73,
  y: 80,
  w: SCR_W,
  h: SCR_H,
  css: `
.cmt-fab, .cmt-root, .oc-back, astro-dev-toolbar { display: none !important; }
/* the shell is drawn by the laptop's own background (GlobalShell empty
   state); the prototype's rail and grounds step aside, widgets only */
.wsp-rail { visibility: hidden !important; }
.wsp, .wsp-stage, .wsp-screen, .wsp-canvas {
  background: none !important; box-shadow: none !important; border: none !important;
}
html.is-bare .wshell.wshell { background: #010101 !important; }
/* the chain + ticket pair 19px left: the chain then sits as far off the
   shell's rail as off its top bar, ~3.5px (the user, 2026-12-15: "align
   the option chain to the left and top bars"; it was ~21px off the rail).
   A translate, so the crop, the rail and the pinned dialogs stay put */
.ctt { translate: -19px 0 !important; }
/* the window shows only the crop (x 73–1093, y 80–713 of 1440 × 900):
   the confirmation centres on it, the toast sits at its foot, centred.
   (Both are fixed against a container offset 12px right and 6px down of
   the window, hence 61 / 74 — measured on screen.) */
.ob-stage .ob-modal-wrap {
  inset: auto !important;
  left: 61px !important; width: 1020px !important;
  top: 74px !important; height: 633px !important;
}
.ob-stage .ob-toast-wrap {
  left: 61px !important; right: 359px !important;
  bottom: 191px !important;
}`,
};

/* The pointer: an arrow drawn inside the frame, so it scales with the
   prototype. `:hover` can't be set from a script, so the pointer marks
   whatever is under its tip with [data-hov] and these rules repeat the
   prototype's own hover styles for that mark (option-chain.css and the
   ticket's CTA rules). */
const POINTER_CSS = `
#cl-cursor {
  position: fixed; left: 0; top: 0; width: 0; height: 0;
  z-index: 2147483647; pointer-events: none; will-change: transform;
  transition-property: transform;
  transition-timing-function: cubic-bezier(0.5, 0, 0.25, 1);
}
#cl-cursor svg {
  display: block; width: 28px; height: 28px; margin: -3.5px 0 0 -7px;
  transform-origin: 7px 3.5px; transition: transform 90ms ease;
  filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.35));
}
#cl-cursor.is-down svg { transform: scale(0.84); }
#cl-cursor i {
  position: absolute; left: -16px; top: -16px; width: 32px; height: 32px;
  border-radius: 50%; border: 2px solid rgba(255, 255, 255, 0.75); opacity: 0;
}
#cl-cursor i.go { animation: cl-ripple 420ms ease-out; }
@keyframes cl-ripple {
  from { opacity: 0.9; transform: scale(0.3); }
  to { opacity: 0; transform: scale(1.15); }
}
.oc-row[data-hov] { background: #272e30; }
.oc-cell--pill[data-hov] .oc-pill { background: var(--pill-fg); color: #000000; }
.oc-cell--pill[data-hov] .oc-pill::before { opacity: 0; }
.ob-stage .ob-cta[data-side="buy"][data-hov] { background: #3baf7c; }
.ob-stage .ob-cta[data-side="sell"][data-hov] { background: #d9486a; }`;

/* …and the new ticket UI's, after it: its buttons brighten (its own
   `.ob-cta:hover`); its rows and prices need nothing more */
const POINTER_TICKET_UI = `
.ob-stage .ob-cta[data-hov] { filter: brightness(1.15); }`;

/* the system arrow: tip at (6, 3) in a 24 box */
const ARROW = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3v15.2l3.6-3.5 2.6 5.9 2.7-1.2-2.6-5.8h5.1z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg><i></i>`;

/* where the pointer waits: the empty corner right of the chain, under the
   ticket. A run starts and ends here, so the crossfade between copies
   doesn't move it. */
const restOf = (g: Geo) => ({ x: g.x + g.w - 110, y: g.y + g.h - 90 });

/* when the next copy starts loading (the toast has had its moment) */
const CYCLE = 9800;
const FADE = 500;

/**
 * One run: the pointer travels to each target — lighting the rows and the
 * prices it crosses — presses, and the target is clicked. Every wait is a
 * timer in `timers`, so clearing those stops the run where it stands.
 */
async function play(d: Document, timers: number[], g: Geo, { k1, k2 }: Strikes) {
  const REST = restOf(g);
  const w = d.defaultView;
  if (!w) return;
  const sleep = (ms: number) =>
    new Promise<void>((r) => timers.push(window.setTimeout(r, ms)));
  const q = (sel: string) => d.querySelector<HTMLElement>(sel);

  const cur = d.createElement("div");
  cur.id = "cl-cursor";
  cur.innerHTML = ARROW;
  d.body.append(cur);
  const ring = cur.querySelector("i")!;
  const place = (x: number, y: number, ms: number) => {
    cur.style.transitionDuration = `${ms}ms`;
    cur.style.transform = `translate(${x}px, ${y}px)`;
  };
  place(REST.x, REST.y, 0);

  /* what the tip is over, every frame — the frame's own rAF, so it stops
     when the copy is removed */
  let marked: Element[] = [];
  const track = () => {
    const r = cur.getBoundingClientRect();
    const el = d.elementFromPoint(r.left, r.top);
    const now = el
      ? [el.closest(".oc-row"), el.closest(".oc-cell--pill"), el.closest(".ob-cta")].filter(
          (m): m is Element => !!m,
        )
      : [];
    for (const m of marked) if (!now.includes(m)) m.removeAttribute("data-hov");
    for (const m of now) m.setAttribute("data-hov", "");
    marked = now;
    w.requestAnimationFrame(track);
  };
  w.requestAnimationFrame(track);

  const go = async (el: HTMLElement | null | undefined, ms: number) => {
    if (!el) return;
    const r = el.getBoundingClientRect();
    place(r.left + r.width * 0.55, r.top + r.height * 0.6, ms);
    await sleep(ms + 120);
  };
  const press = async (el: HTMLElement | null | undefined) => {
    cur.classList.add("is-down");
    ring.classList.remove("go");
    void ring.offsetWidth;
    ring.classList.add("go");
    await sleep(110);
    el?.click();
    cur.classList.remove("is-down");
  };

  await sleep(500);
  const buy = q(`[aria-label^="Buy ${k1} call"]`);
  await go(buy, 900);
  await press(buy);
  await sleep(500);
  const sell = q(`[aria-label^="Sell ${k2} call"]`);
  await go(sell, 650);
  await press(sell);
  await sleep(600);
  const submit = q(".ctt .ob-cta");
  await go(submit, 900);
  await press(submit);
  await sleep(900);
  const send = [...d.querySelectorAll<HTMLElement>(".ob-modal-wrap .ob-cta")].find((b) =>
    b.textContent?.includes("Send"),
  );
  await go(send, 800);
  await press(send);
  await sleep(500);
  place(REST.x, REST.y, 1000);
}

/* React has wired the chain once its pills carry props — before that a
   click lands on server markup and does nothing */
function wired(d: Document, { k1 }: Strikes) {
  const pill = d.querySelector(`[aria-label^="Buy ${k1} call"]`);
  return !!pill && Object.keys(pill).some((k) => k.startsWith("__reactProps"));
}

type Copy = { key: number; shown: boolean };

/* ?fakes on the host page (the deck's MacBook slide, the user 2026-12-15:
   "remind everyone about the idea of the workspace … add the fake widgets
   here"; then "use the same UI we did on slide 25 … the other widgets
   shouldn't be distracting"): the rest of the workspace as slide 25's
   faded skeletons (TicketVariations' WsSkel — its card and bar values
   copied here, not imported) — a table under the chain, a chart under the
   ticket's column, a watchlist down the right. Set off the crop's edges
   by the chain's own ~4px, and painted under the chain and the ticket, so
   the real ticket opens over them. */
const FAKE_GAP = 4;
/* slide 25's skeleton, then (the user, 2026-12-15: "more muted … their
   colour a bit more aligned with the colours of option chain and order
   entry") on the chain's own palette, a step quieter: its #101010 body,
   a rim a step under its #282828, its 6px corner, a header band where its
   #202020 bar is, and the bars and line about half slide 25's */
const SKEL_CSS = `
.cl-sk { position: absolute; box-sizing: border-box; overflow: hidden;
  border: 1px solid #1e1e1e; border-radius: 6px; background: #101010;
  display: flex; flex-direction: column; padding: 0 12px 10px; gap: 10px;
  --sk: rgba(255, 255, 255, 0.022);
  transition: left 0.5s var(--cl-land), top 0.5s var(--cl-land),
    width 0.5s var(--cl-land), height 0.5s var(--cl-land);
  --cl-land: cubic-bezier(0.22, 1, 0.36, 1); }
.cl-sk b, .cl-sk i { display: block; font-style: normal; }
.cl-sk-head { display: flex; justify-content: flex-end; align-items: center; flex: none;
  height: 28px; margin: 0 -12px; padding: 0 12px; background: #151515; }
.cl-sk-dots { display: flex; gap: 4px; }
.cl-sk-dots b { width: 4px; height: 4px; border-radius: 50%; background: rgba(255, 255, 255, 0.025); }
.cl-sk-list { display: flex; flex-direction: column; min-height: 0; overflow: hidden; }
.cl-sk-row { display: flex; align-items: center; gap: 8px; flex: none; height: 22px;
  border-top: 1px solid rgba(255, 255, 255, 0.018); }
.cl-sk-row.is-th { border-top: 0; height: 16px; }
.cl-sk-row b { height: 6px; border-radius: 3px; background: var(--sk); }
.cl-sk-row.is-th b { height: 5px; background: rgba(255, 255, 255, 0.018); }
.cl-sk-row > span { display: flex; align-items: center; gap: 6px; min-width: 0; }
.cl-sk-row > span + span { justify-content: flex-end; }
.cl-sk-logo { flex: none; width: 12px; height: 12px; border-radius: 50%; background: var(--sk); }
.cl-sk-plot { flex: 1; width: 100%; min-height: 0; }
.cl-sk-plot line { stroke: rgba(255, 255, 255, 0.018); stroke-width: 1; vector-effect: non-scaling-stroke; }
.cl-sk-plot polyline { fill: none; stroke: rgba(255, 255, 255, 0.05); stroke-width: 1.4;
  stroke-linejoin: round; vector-effect: non-scaling-stroke; }
.cl-sk-area { fill: rgba(255, 255, 255, 0.01); }
.cl-sk { transition-property: left, top, width, height, opacity; transition-duration: 0.5s;
  transition-timing-function: var(--cl-land); }
.cl-sk-news { display: flex; gap: 10px; align-items: center; padding: 7px 0; flex: none;
  border-top: 1px solid rgba(255, 255, 255, 0.018); }
.cl-sk-news:first-child { border-top: 0; padding-top: 0; }
.cl-sk-news > i { flex: none; width: 26px; height: 26px; border-radius: 5px; background: var(--sk); }
.cl-sk-news > span { flex: 1; display: flex; flex-direction: column; gap: 6px; }
.cl-sk-news b { height: 6px; border-radius: 3px; background: var(--sk); }
@media (prefers-reduced-motion: reduce) { .cl-sk { transition: none; } }
/* the title bars without their link-out and drag grip (the user,
   2026-12-15: "hide") — the chain's and the ticket's */
.wshell-linkout, .wshell-grip { display: none !important; }`;
const skRand = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
const SK_LINE = (() => {
  let y = 26;
  const pts: string[] = [];
  for (let k = 0; k <= 40; k++) {
    y = Math.max(6, Math.min(36, y + (skRand(k + 3) - 0.56) * 6));
    pts.push(`${(k * 2.5).toFixed(1)},${y.toFixed(1)}`);
  }
  return pts;
})();

function addFakes(d: Document, geo: Geo, timers: number[]) {
  const chain = d.querySelector<HTMLElement>(".ctt-chain .wshell");
  const ctt = chain?.closest(".ctt");
  if (!chain || !ctt || d.querySelector(".cl-fakes")) return;
  const r = chain.getBoundingClientRect();
  /* the workspace's own scale: the chain is 600 of its px wide */
  const k = r.width / chain.offsetWidth;
  /* everything in the workspace's px, from the chain's top-left */
  const right = (geo.x + geo.w - FAKE_GAP - r.left) / k;
  const bottom = (geo.y + geo.h - FAKE_GAP - r.top) / k;
  const H = r.height / k;
  const W = chain.offsetWidth;

  const style = d.createElement("style");
  style.textContent = SKEL_CSS;
  d.head.append(style);
  const layer = d.createElement("div");
  layer.className = "cl-fakes";
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:absolute;left:0;top:0;width:0;height:0;pointer-events:none";

  const place = (el: HTMLElement, x: number, y: number, w: number, h: number) =>
    Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
  const card = (x: number, y: number, w: number, h: number) => {
    const el = d.createElement("div");
    el.className = "cl-sk";
    place(el, x, y, w, h);
    el.innerHTML = `<span class="cl-sk-head"><span class="cl-sk-dots"><b></b><b></b><b></b></span></span>`;
    layer.append(el);
    return el;
  };
  const bar = (w: number, n: number) => `<b style="width:${Math.round(w * (0.55 + skRand(n) * 0.4) * 100)}%"></b>`;
  const table = (el: HTMLElement, cols: number[], logo: boolean, rows: number, seed: number) => {
    const cell = (c: number, inner: string) => `<span style="flex:${cols[c]}">${inner}</span>`;
    let h = `<span class="cl-sk-row is-th">${cols.map((_, c) => cell(c, `<b style="width:50%"></b>`)).join("")}</span>`;
    for (let rr = 0; rr < rows; rr++)
      h += `<span class="cl-sk-row">${cols
        .map((_, c) => cell(c, c === 0 && logo ? `<i class="cl-sk-logo"></i>${bar(0.75, seed + rr * 7 + c)}` : bar(0.8, seed + rr * 7 + c)))
        .join("")}</span>`;
    const list = d.createElement("span");
    list.className = "cl-sk-list";
    list.innerHTML = h;
    el.append(list);
  };

  /* a table under the chain — it stays put */
  const y2 = H + FAKE_GAP;
  table(card(0, y2, W, bottom - y2), [0.26, 0.14, 0.2, 0.2, 0.2], true, 8, 11);
  /* No empty slot (the user, 2026-12-15: "lets not have empty space. once
     the new widget appears it can push the other ones"): with the ticket
     closed, the watchlist fills the chain's row beside it and the chart
     the row under it; the ticket opening pushes the watchlist right (to
     full height) and the chart to the ticket's width on its own row,
     and closing gives the space back */
  const qx = W + FAKE_GAP;
  const watch = card(qx, 0, right - qx, H);
  table(watch, [0.5, 0.5], true, 28, 101);
  const chart = card(qx, y2, right - qx, bottom - y2);
  chart.insertAdjacentHTML(
    "beforeend",
    `<svg class="cl-sk-plot" viewBox="0 0 100 40" preserveAspectRatio="none">${[10, 20, 30]
      .map((y) => `<line x1="0" x2="100" y1="${y}" y2="${y}"/>`)
      .join("")}<polygon class="cl-sk-area" points="0,40 ${SK_LINE.join(" ")} 100,40"/><polyline points="${SK_LINE.join(" ")}"/></svg>`,
  );
  /* (the user, 2026-12-15: "i dont want the chart growing. maybe make two
     widgets there") — under the ticket the chart keeps its row, level
     with the table, and a news list takes whatever the ticket leaves
     above it (gone when there's no room) */
  const news = card(qx, H, 0, 0);
  news.style.opacity = "0";
  const feed = d.createElement("span");
  feed.className = "cl-sk-list";
  feed.innerHTML = Array.from({ length: 10 }, (_, n) => `<span class="cl-sk-news"><i></i><span>${bar(1, 300 + n * 3)}${bar(0.7, 301 + n * 3)}</span></span>`).join("");
  news.append(feed);
  const slot = d.querySelector<HTMLElement>(".ctt-ticket");
  let was = "";
  const follow = () => {
    const tk = slot?.firstElementChild as HTMLElement | null;
    const b = tk?.getBoundingClientRect();
    const open = !!b && b.height > 24;
    const tw = open ? b.width / k : 0;
    const th = open ? (b.bottom - r.top) / k : 0;
    const key = open ? `${Math.round(tw)}:${Math.round(th)}` : "shut";
    if (key !== was) {
      was = key;
      if (open) {
        const wx = qx + tw + FAKE_GAP;
        // the chart's row, unless a long ticket reaches into it
        const cy = Math.min(Math.max(y2, th + FAKE_GAP), bottom - 60);
        const ny = th + FAKE_GAP;
        const nh = cy - FAKE_GAP - ny;
        place(watch, wx, 0, right - wx, bottom);
        place(chart, qx, cy, tw, bottom - cy);
        if (nh >= 48) {
          place(news, qx, ny, tw, nh);
          news.style.opacity = "1";
        } else {
          place(news, qx, Math.max(ny, cy - FAKE_GAP), tw, 0);
          news.style.opacity = "0";
        }
      } else {
        place(watch, qx, 0, right - qx, H);
        place(chart, qx, y2, right - qx, bottom - y2);
        place(news, qx, H, right - qx, 0);
        news.style.opacity = "0";
      }
    }
    timers.push(window.setTimeout(follow, 60));
  };
  follow();

  /* first in the pair's own box (the workspace's grounds are opaque, so
     not under them): the chain and the ticket come after and paint over,
     and the ticket opens on top. Then set on the chain's corner. */
  ctt.prepend(layer);
  const at = layer.getBoundingClientRect();
  layer.style.left = `${(r.left - at.left) / k}px`;
  layer.style.top = `${(r.top - at.top) / k}px`;
}

/** `ground`: the card's colour, painted behind the frame and in it (the
    homepage card is the charcoal GROUND; the case study's is near-black) */
export function ChainLoop({
  ground = GROUND,
  mode = "pair",
  ticketUi = false,
  quote,
}: {
  ground?: string;
  /** "pair": the chain and ticket cropped close; "screen": the whole
      workspace, rail included, for a laptop mockup */
  mode?: "pair" | "screen";
  /** the new ticket UI (the presentation's), without its ?ticket-ui */
  ticketUi?: boolean;
  /** the instrument to quote, unless the page's URL asks for one */
  quote?: Quote;
} = {}) {
  const src = srcFor(quote);
  const strikes = strikesFor(quote);
  const geo = mode === "screen" ? SCREEN_GEO : PAIR_GEO;
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  /* no copy until hydrated: a frame in the server markup finishes loading
     before React has attached onLoad, and the run never starts */
  const [copies, setCopies] = useState<Copy[]>([]);
  useEffect(() => setCopies([{ key: 0, shown: false }]), []);
  const frames = useRef(new Map<number, HTMLIFrameElement>());
  const timersOf = useRef(new Map<number, number[]>());
  const visible = useRef(true);
  const reduce =
    typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* ?chain-live on the host page (the deck's MacBook slide, the user
     2026-11-19: "stop the auto animation and let me interact with the
     prototype and place the trade"): one copy, no script, no pointer of
     its own — the real pointer and keyboard drive it, same placement */
  const [live, setLive] = useState(false);
  useEffect(
    () => setLive(asked("chain-live")),
    [],
  );

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / geo.w));
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => (visible.current = e.isIntersecting));
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  /* a copy has loaded: dress it, wait for React, show it, run the script,
     and queue the next copy */
  const onLoad = (key: number) => {
    const f = frames.current.get(key);
    const d = f?.contentDocument;
    if (!f || !d) return;
    const dressed = ticketUi || asked("ticket-ui");
    const style = d.createElement("style");
    style.textContent =
      `html, body, html.is-bare, html.is-bare body { background: ${ground} !important; }` +
      geo.css +
      (live ? "" : POINTER_CSS) +
      /* the new ticket UI: where the host asks for it, or the deck's
         MacBook slide does (?ticket-ui) */
      (dressed ? TICKET_UI + (live ? "" : POINTER_TICKET_UI) + (geo.ticketCss ?? "") : "");
    d.head.append(style);
    /* No focus inside a copy. The confirmation focuses its first button on
       open and hands focus back on close, and focusing anything inside a
       frame makes the browser scroll the PAGE to bring it into view — the
       homepage jumped every time the toast came up, and the page lost the
       keyboard. The run clicks; it never needs focus. */
    const fw = f.contentWindow as (Window & typeof globalThis) | null;
    if (fw && !live) fw.HTMLElement.prototype.focus = function () {};
    /* live: the deck's arrows still turn the slide after a click in here —
       a key pressed outside a field is handed up to this page's window,
       where the deck listens */
    if (fw && live)
      fw.addEventListener("keydown", (e) => {
        const el = e.target as HTMLElement | null;
        if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
        window.dispatchEvent(new KeyboardEvent("keydown", { key: e.key, code: e.code, shiftKey: e.shiftKey, metaKey: e.metaKey, ctrlKey: e.ctrlKey, altKey: e.altKey, bubbles: true }));
      });

    const timers: number[] = [];
    timersOf.current.set(key, timers);
    const start = () => {
      if (mode === "screen" && asked("fakes")) addFakes(d, geo, timers);
      setCopies((cs) => cs.map((c) => (c.key === key ? { ...c, shown: true } : c)));
      /* the copy before this one goes once the fade has finished */
      timers.push(
        window.setTimeout(() => setCopies((cs) => cs.filter((c) => c.key >= key)), FADE + 50),
      );
      if (reduce || live) return;
      void play(d, timers, geo, strikes);
      const next = () => {
        /* off screen: hold here rather than load copies nobody sees */
        if (!visible.current) return void timers.push(window.setTimeout(next, 600));
        setCopies((cs) => [...cs, { key: key + 1, shown: false }]);
      };
      timers.push(window.setTimeout(next, CYCLE));
    };
    const wait = (tries = 0) => {
      if (wired(d, strikes) || tries > 60) start();
      else timers.push(window.setTimeout(() => wait(tries + 1), 100));
    };
    wait();
  };

  /* a removed copy's timers die with it */
  useEffect(() => {
    const live = new Set(copies.map((c) => c.key));
    for (const k of [...frames.current.keys()]) {
      if (live.has(k)) continue;
      timersOf.current.get(k)?.forEach((t) => window.clearTimeout(t));
      timersOf.current.delete(k);
      frames.current.delete(k);
    }
  }, [copies]);

  /* and all of them when the card goes */
  useEffect(
    () => () => timersOf.current.forEach((ts) => ts.forEach((t) => window.clearTimeout(t))),
    [],
  );

  return (
    <div
      ref={box}
      className="chain-loop"
      aria-hidden={live ? undefined : true}
      style={{
        position: "relative",
        width: "100%",
        overflow: "hidden",
        background: ground,
        aspectRatio: `${geo.w} / ${geo.h}`,
      }}
    >
      {copies.map((c) => (
        <iframe
          key={c.key}
          ref={(el) => {
            if (el) frames.current.set(c.key, el);
          }}
          /* the ticket waits for the first pick (?closed, as the deck's
             chain slide opens it): live, and in the new ticket UI's loop.
             Open from the start, HOOD's placeholder leg is the very call
             the loop picks first; the ticket prices a CHANGE of legs, saw
             none, and kept the placeholder's $2.81 over a $0.33 mid. */
          src={live || ticketUi ? `${src}&closed` : src}
          title="Option chain to order ticket"
          tabIndex={live ? 0 : -1}
          loading="eager"
          onLoad={() => onLoad(c.key)}
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: SCREEN_W,
            height: SCREEN_H,
            border: 0,
            transformOrigin: "0 0",
            transform: `scale(${scale}) translate(${-geo.x}px, ${-geo.y}px)`,
            opacity: c.shown && scale ? 1 : 0,
            transition: `opacity ${FADE}ms ease`,
            pointerEvents: live ? "auto" : "none",
          }}
        />
      ))}
    </div>
  );
}
