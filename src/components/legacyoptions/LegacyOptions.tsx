/* The legacy (Questrade Edge) options flow, rebuilt to be driven by hand:
   the Options window (a calls | strike | puts chain, one group per expiry)
   with the Order entry window floating over its puts, as the old app
   lays them out (the deck's "15 steps to place an options trade" video,
   iq-edge-option-order.mp4). Every dropdown opens its list and changes its
   value, a bid or ask writes the ticket, the windows drag by their title
   bars. Static quotes — the same mock chain as the new design's
   chain-to-order (buildChain around ANCHOR_SPOT), so a deck slide that
   pairs the two quotes the same contracts. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { buildChain, EXPIRIES, UNDERLYING } from "../optionchain/mock";
import { ANCHOR_SPOT } from "../optionchain/useChainState";
import type { ChainRow, Expiry, OptionQuote, OptionSide } from "../optionchain/types";
import "./legacy-options.css";

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dLabel = (e: Expiry) => {
  const [y, m, d] = e.date.split("-").map(Number);
  return `${String(d).padStart(2, "0")} ${MON[m - 1]} ${y}`;
};
const f2 = (v: number) => (v === 0 ? "--" : v.toFixed(2));
const sgn = (v: number) => (v > 0 ? `+${v.toFixed(2)}` : v.toFixed(2));
const cnt = (v: number) => v.toLocaleString("en-US");
const tone = (v: number) => (v > 0 ? "is-up" : v < 0 ? "is-dn" : "");

const COLW = [44, 46, 44, 44, 48, 58, 64];
const STRIKES_OPTS = ["4 Strikes", "6 Strikes", "8 Strikes", "12 Strikes", "16 Strikes", "All strikes"];
const ORDER_TYPES = ["Market", "Limit", "Stop", "Stop limit", "Trailing stop", "Trailing stop limit"];
const DURATIONS = ["DAY", "GTC", "GTD", "IOC", "FOK", "Extended day"];
const ROUTES = ["AUTO", "ARCA", "BATS", "CBOE", "ISE", "PHLX"];
const ACCOUNTS = ["27653680 - Margin", "27653681 - TFSA", "27653682 - RRSP"];

const FULL = new Map<string, ChainRow[]>();
const chainFor = (e: Expiry) => {
  if (!FULL.has(e.id)) FULL.set(e.id, buildChain(e, ANCHOR_SPOT, 41));
  return FULL.get(e.id)!;
};

/* ---------------------------------------------------------------- */
/* the legacy dropdown: a black field, a white caret, and a plain list */
/* ---------------------------------------------------------------- */
function Drop({
  value,
  options,
  onChange,
  w,
  disabled,
  cls,
}: {
  value: string;
  options: string[];
  onChange?: (v: string) => void;
  w: number;
  disabled?: boolean;
  cls?: string;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", off, true);
    document.addEventListener("keydown", esc);
    // the chosen item in view, as the old list opens on it
    const sel = list.current?.querySelector<HTMLElement>(".is-sel");
    if (sel && list.current) list.current.scrollTop = sel.offsetTop - list.current.clientHeight / 2 + sel.offsetHeight / 2;
    return () => {
      document.removeEventListener("pointerdown", off, true);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={root} className={`lo-drop ${cls || ""}`} style={{ width: w }} data-disabled={disabled || undefined}>
      <button type="button" className="lo-field lo-drop-btn" disabled={disabled} onClick={() => setOpen((o) => !o)}>
        <span>{value}</span>
        <i className="lo-caret" aria-hidden="true" />
      </button>
      {open && (
        <ul ref={list} className="lo-list" role="listbox">
          {options.map((o) => (
            <li
              key={o}
              role="option"
              aria-selected={o === value}
              className={o === value ? "is-sel" : undefined}
              onClick={() => {
                onChange?.(o);
                setOpen(false);
              }}
            >
              {o}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* a number field with the old stepper arrows */
function Spin({
  value,
  onChange,
  step,
  dp,
  w,
  disabled,
  prefix,
}: {
  value: string;
  onChange: (v: string) => void;
  step: number;
  dp: number;
  w: number;
  disabled?: boolean;
  prefix?: ReactNode;
}) {
  const bump = (d: number) => {
    const n = Math.max(0, (parseFloat(value) || 0) + d * step);
    onChange(n.toFixed(dp));
  };
  return (
    <div className="lo-spin-wrap" style={{ width: w }} data-disabled={disabled || undefined}>
      {prefix}
      <div className="lo-field lo-spin">
        <input
          value={disabled ? "" : value}
          disabled={disabled}
          inputMode="decimal"
          onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))}
        />
        <span className="lo-steps">
          <button type="button" tabIndex={-1} disabled={disabled} onClick={() => bump(1)} aria-label="Up" />
          <button type="button" tabIndex={-1} disabled={disabled} onClick={() => bump(-1)} aria-label="Down" />
        </span>
      </div>
    </div>
  );
}

function Check({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <label className="lo-check">
      <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} />
      <i aria-hidden="true" />
      {label}
    </label>
  );
}

/* the old window chrome: a grey title bar that drags the window */
function Win({
  title,
  cls,
  pos,
  setPos,
  onClose,
  children,
  z,
  onFocus,
}: {
  title: string;
  cls: string;
  pos: [number, number];
  setPos: (p: [number, number]) => void;
  onClose?: () => void;
  children: ReactNode;
  z: number;
  onFocus: () => void;
}) {
  const drag = useRef<{ x: number; y: number; p: [number, number] } | null>(null);
  return (
    <section className={`lo-win ${cls}`} style={{ left: pos[0], top: pos[1], zIndex: z }} onPointerDownCapture={onFocus}>
      <header
        className="lo-title"
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          drag.current = { x: e.clientX, y: e.clientY, p: pos };
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          // the page may be scaled (the deck): move in the window's own px
          const k = (e.currentTarget as HTMLElement).getBoundingClientRect().width / (e.currentTarget as HTMLElement).offsetWidth || 1;
          setPos([d.p[0] + (e.clientX - d.x) / k, d.p[1] + (e.clientY - d.y) / k]);
        }}
        onPointerUp={() => (drag.current = null)}
      >
        <svg className="lo-ico" viewBox="0 0 12 12" aria-hidden="true">
          <rect x="1.5" y="2" width="9" height="8" rx="1" fill="none" stroke="currentColor" />
          <path d="M3 4.5h6M3 6.5h4" stroke="currentColor" />
        </svg>
        <span className="lo-title-t">{title}</span>
        <span className="lo-title-btns">
          <button type="button" aria-label="Pop out">
            <svg viewBox="0 0 12 12"><path d="M5 2H2v8h8V7M7 2h3v3M10 2 5.5 6.5" fill="none" stroke="currentColor" /></svg>
          </button>
          <button type="button" aria-label="Maximize">
            <svg viewBox="0 0 12 12"><rect x="2" y="2.5" width="8" height="7" fill="none" stroke="currentColor" /><path d="M2 4h8" stroke="currentColor" /></svg>
          </button>
          <button type="button" aria-label="Close" onClick={onClose}>
            <svg viewBox="0 0 12 12"><path d="m3 3 6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.4" /></svg>
          </button>
        </span>
      </header>
      {children}
    </section>
  );
}

const ClockIco = () => (
  <svg className="lo-clock" viewBox="0 0 14 14" aria-hidden="true">
    <circle cx="7" cy="7" r="6" fill="#fff" />
    <path d="M7 3.5V7l2.4 1.6" stroke="#1a1a1a" strokeWidth="1.5" fill="none" strokeLinecap="round" />
  </svg>
);
const RightBtns = () => (
  <span className="lo-rbtns">
    <button type="button" className="lo-sq" aria-label="Menu">
      <i className="lo-caret" />
    </button>
    <button type="button" className="lo-sq" aria-label="Link">
      <svg viewBox="0 0 14 14"><rect x="1.5" y="4.5" width="6" height="5" rx="2.5" fill="none" stroke="currentColor" /><rect x="6.5" y="4.5" width="6" height="5" rx="2.5" fill="none" stroke="currentColor" /></svg>
    </button>
  </span>
);

/* the badge that switches the ticket: STK / OPT / STG, a menu of three
   (legacy/stock-menu.webp) */
type Mode = "stk" | "opt" | "stg";
const MODES: [Mode, string, string][] = [
  ["stk", "STK", "Stock"],
  ["opt", "OPT", "Option"],
  ["stg", "STG", "Strategy"],
];
function BadgeMenu({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", off, true);
    return () => document.removeEventListener("pointerdown", off, true);
  }, [open]);
  return (
    <span ref={root} className="lo-badge-wrap">
      <button type="button" className="lo-badge" data-open={open || undefined} onClick={() => setOpen((o) => !o)}>
        {MODES.find((m) => m[0] === mode)![1]}
      </button>
      {open && (
        <ul className="lo-menu" role="menu">
          {MODES.map(([m, b, l]) => (
            <li
              key={m}
              role="menuitem"
              className={m === mode ? "is-sel" : undefined}
              onClick={() => {
                onChange(m);
                setOpen(false);
              }}
            >
              <span className="lo-mini">{b}</span>
              {l}
            </li>
          ))}
        </ul>
      )}
    </span>
  );
}

type Leg = { id: number; action: "Buy" | "Sell"; qty: string; expiryId: string; strike: number; type: "Call" | "Put" | "Stock" };
const STRATS = ["Vertical call", "Vertical put", "Straddle", "Strangle", "Butterfly", "Iron condor", "Custom"];
const STEP = 2.5;
let legId = 1;
const leg = (action: Leg["action"], type: Leg["type"], expiryId: string, strike: number, qty = "1"): Leg => ({ id: legId++, action, qty, expiryId, strike, type });
/* a preset's legs, around the contract the ticket was on */
function buildStrat(name: string, ex: string, k: number): Leg[] {
  switch (name) {
    case "Vertical call":
      return [leg("Buy", "Call", ex, k), leg("Sell", "Call", ex, k + STEP)];
    case "Vertical put":
      return [leg("Buy", "Put", ex, k), leg("Sell", "Put", ex, k - STEP)];
    case "Straddle":
      return [leg("Buy", "Call", ex, k), leg("Buy", "Put", ex, k)];
    case "Strangle":
      return [leg("Buy", "Call", ex, k + STEP), leg("Buy", "Put", ex, k - STEP)];
    case "Butterfly":
      return [leg("Buy", "Call", ex, k - STEP), leg("Sell", "Call", ex, k, "2"), leg("Buy", "Call", ex, k + STEP)];
    case "Iron condor":
      return [leg("Buy", "Put", ex, k - 2 * STEP), leg("Sell", "Put", ex, k - STEP), leg("Sell", "Call", ex, k + STEP), leg("Buy", "Call", ex, k + 2 * STEP)];
    default:
      return [leg("Buy", "Call", ex, k), leg("Sell", "Call", ex, k + STEP)];
  }
}

type Pick = { expiryId: string; strike: number; side: OptionSide; price: number; action: "Buy" | "Sell" };

/* ---- the MacBook's other windows, as faded skeletons (the user,
   2026-12-15: "lets add the same concept to slide 35" — the deck's other
   MacBook, ChainLoop's ?fakes): the screen around the chain filled, a
   watchlist in the ticket's slot until Order entry opens and pushes it
   down under the ticket, a table and a chart on the row below. In the
   chain's own units (the page draws it at 1.2): the workspace runs to
   1425 × 824, windows 10 apart. Legacy in shape (square, a title band),
   muted far under the real windows. */
const SK_R = 1425;
const SK_B = 824;
const SK_GAP = 10;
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
  return pts.join(" ");
})();
function SkTable({ cols, rows, seed }: { cols: number[]; rows: number; seed: number }) {
  const bar = (w: number, n: number) => <b style={{ width: `${Math.round(w * (0.55 + skRand(n) * 0.4) * 100)}%` }} />;
  return (
    <span className="lo-sk-list">
      <span className="lo-sk-row is-th">{cols.map((f, c) => <span key={c} style={{ flex: f }}><b style={{ width: "50%" }} /></span>)}</span>
      {Array.from({ length: rows }, (_, r) => (
        <span key={r} className="lo-sk-row">
          {cols.map((f, c) => <span key={c} style={{ flex: f }}>{bar(c ? 0.8 : 0.75, seed + r * 7 + c)}</span>)}
        </span>
      ))}
    </span>
  );
}
function LegacySkels({ open, pos, chainW, chainH }: { open: boolean; pos: [number, number]; chainW: number; chainH: number }) {
  const [th, setTh] = useState(0);
  useEffect(() => {
    if (!open) return setTh(0);
    const el = document.querySelector<HTMLElement>(".lo.is-side .lo-ticket");
    if (!el) return;
    const ro = new ResizeObserver(() => setTh(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);
  const sx = chainW + SK_GAP;
  const y2 = chainH + SK_GAP;
  // pushed only while the ticket sits in its slot (it can be dragged away)
  const inSlot = open && th > 0 && Math.abs(pos[0] - sx) < 4 && pos[1] === 0;
  const ay = inSlot ? th + SK_GAP : 0;
  const ah = chainH - ay;
  const box = (x: number, y: number, w: number, h: number, o = 1) => ({ left: x, top: y, width: w, height: Math.max(0, h), opacity: o });
  return (
    <div className="lo-sks" aria-hidden="true">
      <i className="lo-sk" style={box(sx, ay, SK_R - sx, ah, ah < 60 ? 0 : 1)}>
        <span className="lo-sk-bar" />
        <SkTable cols={[0.3, 0.2, 0.2, 0.2]} rows={18} seed={101} />
      </i>
      <i className="lo-sk" style={box(0, y2, chainW, SK_B - y2)}>
        <span className="lo-sk-bar" />
        <SkTable cols={[0.26, 0.14, 0.2, 0.2, 0.2]} rows={12} seed={11} />
      </i>
      <i className="lo-sk" style={box(sx, y2, SK_R - sx, SK_B - y2)}>
        <span className="lo-sk-bar" />
        <svg className="lo-sk-plot" viewBox="0 0 100 40" preserveAspectRatio="none">
          {[10, 20, 30].map((y) => <line key={y} x1="0" x2="100" y1={y} y2={y} />)}
          <polygon className="lo-sk-area" points={`0,40 ${SK_LINE} 100,40`} />
          <polyline points={SK_LINE} />
        </svg>
      </i>
    </div>
  );
}

/* `side`: the two windows next to each other, not overlapping (the deck's
   MacBook, legacy-options-mac) — the chain at 0, the ticket 12 past it */
export function LegacyOptions({ layout = "float" }: { layout?: "float" | "side" }) {
  const sym = UNDERLYING.symbol;
  const name = (UNDERLYING.name || "").toUpperCase();
  const expiries = EXPIRIES.slice(0, 9);

  /* ---- the Options window ---- */
  const [chainPos, setChainPos] = useState<[number, number]>([0, 0]);
  const [view, setView] = useState("Calls/Puts");
  const [near, setNear] = useState("Near");
  /* (the user: "make the numbers less overwhelming"): one expiry open,
     six strikes, and the columns that aren't a price stepped back */
  const [strikesN, setStrikesN] = useState("6 Strikes");
  const [openEx, setOpenEx] = useState<Set<string>>(() => new Set([expiries[0].id]));
  const [chainSym, setChainSym] = useState(sym);

  /* ---- the Order entry window ---- */
  const first = chainFor(expiries[0]).find((r) => r.strike === ANCHOR_SPOT + 2.5) || chainFor(expiries[0])[20];
  const [pick, setPick] = useState<Pick>({ expiryId: expiries[0].id, strike: first.strike, side: "call", price: first.call.ask, action: "Buy" });
  /* on the MacBook the ticket waits for the toolbar's Order entry (the
     user: "hide the order entry by default and let me add it by clicking
     on order entry in the top menu") — the page sends "lo-order-entry" */
  const [ticketOpen, setTicketOpen] = useState(layout !== "side");
  const [ticketPos, setTicketPos] = useState<[number, number]>(layout === "side" ? [874, 0] : [568, 58]);
  const [qty, setQty] = useState("100");
  const [otype, setOtype] = useState("Limit");
  const [limit, setLimit] = useState(UNDERLYING.last.toFixed(2));
  const [dur, setDur] = useState("DAY");
  const [route, setRoute] = useState("AUTO");
  const [acct, setAcct] = useState(ACCOUNTS[0]);
  const [special, setSpecial] = useState(false);
  const [bracket, setBracket] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [top, setTop] = useState<"chain" | "ticket">("ticket");
  // the ticket opens on Stock (the user: "make the default option stocks")
  const [mode, setModeRaw] = useState<Mode>("stk");
  const [strat, setStrat] = useState("Vertical call");
  const [legs, setLegs] = useState<Leg[]>(() => buildStrat("Vertical call", expiries[0].id, first.strike));
  const exOf = (id: string) => expiries.find((e) => e.id === id) || expiries[0];
  const legQuote = (l: Leg) => {
    if (l.type === "Stock") return { bid: UNDERLYING.last - 0.01, ask: UNDERLYING.last + 0.01 };
    const r = chainFor(exOf(l.expiryId)).find((x) => x.strike === l.strike);
    return r ? r[l.type === "Call" ? "call" : "put"] : undefined;
  };
  /* the net: a debit to buy the package at the asks, the credit at the bids */
  const net = (ls: Leg[]) => {
    let b = 0, a = 0;
    for (const l of ls) {
      const q = legQuote(l);
      const n = parseFloat(l.qty) || 0;
      if (!q) continue;
      const m = l.type === "Stock" ? n / 100 : n;
      if (l.action === "Buy") { a += q.ask * m; b += q.bid * m; }
      else { a -= q.bid * m; b -= q.ask * m; }
    }
    return { bid: b, ask: a };
  };
  const putLegs = (ls: Leg[], name = strat) => {
    setLegs(ls);
    setStrat(name);
    setLimit(Math.abs(net(ls).ask).toFixed(2));
  };
  const editLeg = (id: number, p: Partial<Leg>) => putLegs(legs.map((l) => (l.id === id ? { ...l, ...p } : l)), "Custom");
  const setMode = (m: Mode) => {
    setModeRaw(m);
    setSent(null);
    if (m === "stk") {
      setQty("100");
      setLimit(UNDERLYING.last.toFixed(2));
    } else if (m === "opt") {
      setQty("1");
      setLimit((quoteOf(pick)?.ask ?? pick.price).toFixed(2));
    } else {
      putLegs(buildStrat(strat === "Custom" ? "Vertical call" : strat, pick.expiryId, pick.strike), strat === "Custom" ? "Vertical call" : strat);
    }
  };

  useEffect(() => {
    const open = () => {
      setTicketOpen(true);
      setTop("ticket");
    };
    window.addEventListener("lo-order-entry", open);
    return () => window.removeEventListener("lo-order-entry", open);
  }, []);

  const pickEx = expiries.find((e) => e.id === pick.expiryId) || expiries[0];
  const pickRows = chainFor(pickEx);
  const quoteOf = (p: Pick): OptionQuote | undefined => {
    const r = chainFor(expiries.find((e) => e.id === p.expiryId) || expiries[0]).find((x) => x.strike === p.strike);
    return r ? r[p.side] : undefined;
  };
  // a new contract picked in the ticket: its limit moves to that contract's ask
  const setContract = (p: Partial<Pick>) => {
    const next = { ...pick, ...p };
    const q = quoteOf(next);
    if (q) {
      next.price = q.ask;
      setLimit(q.ask.toFixed(2));
    }
    setPick(next);
  };

  const sliceN = strikesN === "All strikes" ? 99 : parseInt(strikesN, 10);
  const rowsFor = (e: Expiry) => {
    const all = chainFor(e);
    const atm = all.findIndex((r) => r.strike >= UNDERLYING.last);
    const half = Math.floor(sliceN / 2);
    const lo = Math.max(0, atm - half);
    return all.slice(lo, lo + sliceN);
  };

  const fromChain = (e: Expiry, r: ChainRow, side: OptionSide, which: "bid" | "ask") => {
    const q = r[side];
    setTicketOpen(true);
    setTop("ticket");
    setSent(null);
    // a strategy takes the contract as one more leg; a stock ticket turns to the option
    if (mode === "stg") {
      putLegs([...legs, leg(which === "ask" ? "Buy" : "Sell", side === "call" ? "Call" : "Put", e.id, r.strike)], "Custom");
      return;
    }
    if (mode === "stk") { setModeRaw("opt"); setQty("1"); }
    setPick({ expiryId: e.id, strike: r.strike, side, price: q[which], action: which === "ask" ? "Buy" : "Sell" });
    setLimit(q[which].toFixed(2));
    if (otype === "Market") setOtype("Limit");
    setTicketOpen(true);
    setTop("ticket");
    setSent(null);
  };

  const showCalls = view !== "Puts";
  const showPuts = view !== "Calls";
  const callCols = ["Last", "Chg", "Bid", "Ask", "Vol", "Open int", "Implied vol"];
  const putCols = ["Last", "Chg", "Bid", "Ask", "Vol", "Open int", "Implied vol"];
  const isSel = (e: Expiry, r: ChainRow, side: OptionSide, which: "bid" | "ask") =>
    ticketOpen && mode === "opt" && pick.expiryId === e.id && pick.strike === r.strike && pick.side === side && (which === "ask") === (pick.action === "Buy");

  const cells = (e: Expiry, r: ChainRow, side: OptionSide) => {
    const q = r[side];
    const itm = q.moneyness === "itm";
    const c = (k: string, v: ReactNode, extra = "") => (
      <td key={k} className={`${extra}${itm ? " is-itm" : ""}`}>
        {v}
      </td>
    );
    const bidAsk = (which: "bid" | "ask") => (
      <td key={which} className={`lo-px${itm ? " is-itm" : ""}${isSel(e, r, side, which) ? " is-pick" : ""}`} onClick={() => fromChain(e, r, side, which)}>
        {f2(q[which])}
      </td>
    );
    return [
      c("last", f2(q.last)),
      c("chg", q.change === 0 ? "0.00" : sgn(q.change), tone(q.change)),
      bidAsk("bid"),
      bidAsk("ask"),
      c("vol", cnt(q.volume)),
      c("oi", cnt(q.openInterest)),
      c("iv", `${(q.iv * 100).toFixed(2)}%`),
    ];
  };

  const dte = (e: Expiry) => `${e.dte} day${e.dte === 1 ? "" : "s"} to expiration`;
  const chg = UNDERLYING.change;

  return (
    <div className={`lo is-${layout}`}>
      {layout === "side" && <LegacySkels open={ticketOpen} pos={ticketPos} chainW={864} chainH={452} />}
      {/* ------------------------- Options ------------------------- */}
      <Win
        title={`Options: ${chainSym} - ${name} (NASDAQ)`}
        cls="lo-chain"
        pos={chainPos}
        setPos={setChainPos}
        z={top === "chain" ? 2 : 1}
        onFocus={() => setTop("chain")}
      >
        <div className="lo-bar">
          <input className="lo-field lo-sym" value={chainSym} onChange={(e) => setChainSym(e.target.value.toUpperCase())} />
          <Drop value={view} options={["Calls/Puts", "Calls", "Puts"]} onChange={setView} w={92} />
          <Drop value={near} options={["Near", "All", "Weeklys", "Monthlys", "Quarterlys", "LEAPS"]} onChange={setNear} w={82} />
          <Drop value={strikesN} options={STRIKES_OPTS} onChange={setStrikesN} w={82} />
          <ClockIco />
          <RightBtns />
        </div>
        <table className="lo-quote">
          <thead>
            <tr>
              <th className="is-l">Symbol</th>
              <th />
              <th>Last</th>
              <th>Chg</th>
              <th>Chg %</th>
              <th>Bid</th>
              <th>Ask</th>
              <th>High</th>
              <th>Low</th>
              <th>Vol</th>
              <th>Ex-date</th>
              <th>Earnings date</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="is-l">{chainSym}</td>
              <td className="lo-info">
                <svg viewBox="0 0 12 12"><circle cx="6" cy="6" r="5.5" fill="#fff" /><path d="M6 5.2v3.6M6 3.2v.8" stroke="#000" strokeWidth="1.3" /></svg>
              </td>
              <td>{UNDERLYING.last.toFixed(2)}</td>
              <td className={tone(chg)}>{sgn(chg)}</td>
              <td className={tone(chg)}>{sgn(UNDERLYING.changePct * 100)}%</td>
              <td className="is-q">{(UNDERLYING.last - 0.01).toFixed(2)}</td>
              <td className="is-q">{(UNDERLYING.last + 0.01).toFixed(2)}</td>
              <td>{(UNDERLYING.last * 1.012).toFixed(2)}</td>
              <td>{(UNDERLYING.last * 0.968).toFixed(2)}</td>
              <td>21.4M</td>
              <td>--</td>
              <td>(Est.) 04 Nov 2026</td>
            </tr>
          </tbody>
        </table>
        <div className="lo-grid-wrap">
          <table className="lo-grid">
            {/* the old column widths: Last, Chg, Bid, Ask, Vol, Open int, Implied vol */}
            <colgroup>
              {showCalls && COLW.map((w, i) => <col key={`c${i}`} style={{ width: w }} />)}
              <col style={{ width: 150 }} />
              {showPuts && COLW.map((w, i) => <col key={`p${i}`} style={{ width: w }} />)}
            </colgroup>
            <thead>
              <tr className="lo-band">
                {showCalls && <th colSpan={7}>Calls</th>}
                <th className="lo-strike-h" />
                {showPuts && <th colSpan={7}>Puts</th>}
              </tr>
              <tr className="lo-cols">
                {showCalls && callCols.map((c, i) => <th key={c}>{i === 0 ? <><span className="lo-plus">+</span>{c}</> : c}</th>)}
                <th className="lo-strike-h">Strike</th>
                {showPuts && putCols.map((c) => <th key={c}>{c}</th>)}
              </tr>
            </thead>
            {expiries.map((e) => {
              const open = openEx.has(e.id);
              return (
                <tbody key={e.id}>
                  <tr
                    className="lo-exp"
                    onClick={() =>
                      setOpenEx((s) => {
                        const n = new Set(s);
                        n.has(e.id) ? n.delete(e.id) : n.add(e.id);
                        return n;
                      })
                    }
                  >
                    <td colSpan={(showCalls ? 7 : 0) + 1 + (showPuts ? 7 : 0)}>
                      <span className="lo-exp-l">
                        <b>{open ? "–" : "+"}</b> {dLabel(e)}
                      </span>
                      <span className="lo-exp-r">{dte(e)}</span>
                    </td>
                  </tr>
                  {open &&
                    rowsFor(e).map((r) => (
                      <tr key={r.strike} className="lo-row">
                        {showCalls && cells(e, r, "call")}
                        <td className="lo-strike">{r.strike % 1 ? r.strike.toFixed(1) : r.strike}</td>
                        {showPuts && cells(e, r, "put")}
                      </tr>
                    ))}
                </tbody>
              );
            })}
          </table>
        </div>
      </Win>

      {/* ----------------------- Order entry ----------------------- */}
      {ticketOpen && (
        <Win
          title={
            mode === "opt"
              ? `Order entry: ${chainSym} ${dLabel(pickEx)} ${pick.strike.toFixed(2)} ${pick.side === "call" ? "Call" : "Put"} (OPRA)`
              : `Order entry: ${chainSym} - ${name}${mode === "stk" ? " (NASDAQ)" : ""}`
          }
          cls={`lo-ticket is-${mode}`}
          pos={ticketPos}
          setPos={setTicketPos}
          onClose={() => setTicketOpen(false)}
          z={top === "ticket" ? 2 : 1}
          onFocus={() => setTop("ticket")}
        >
          <div className="lo-bar">
            <span className="lo-symgrp">
              <input className="lo-field lo-sym" value={chainSym} onChange={(e) => setChainSym(e.target.value.toUpperCase())} />
              <BadgeMenu mode={mode} onChange={setMode} />
            </span>
            {mode === "opt" && (
              <>
                <Drop value={dLabel(pickEx)} options={expiries.map(dLabel)} onChange={(v) => setContract({ expiryId: expiries.find((e) => dLabel(e) === v)!.id })} w={120} />
                <Drop value={pick.strike.toFixed(2)} options={pickRows.map((r) => r.strike.toFixed(2))} onChange={(v) => setContract({ strike: parseFloat(v) })} w={82} />
                <Drop value={pick.side === "call" ? "Call" : "Put"} options={["Call", "Put"]} onChange={(v) => setContract({ side: v === "Call" ? "call" : "put" })} w={50} />
              </>
            )}
            {mode === "stg" && (
              <Drop value={strat} options={STRATS} onChange={(v) => putLegs(v === "Custom" ? legs : buildStrat(v, pick.expiryId, pick.strike), v)} w={104} />
            )}
            {mode === "stk" && (
              <svg className="lo-clock" viewBox="0 0 14 14" aria-hidden="true">
                <circle cx="7" cy="7" r="6" fill="#fff" />
                <path d="M2.5 7h9M7 1.5c-2 2-2 9 0 11M7 1.5c2 2 2 9 0 11" stroke="#1a1a1a" strokeWidth="1.1" fill="none" />
              </svg>
            )}
            <ClockIco />
            <RightBtns />
          </div>

          {mode === "stg" ? (
            <div className="lo-panel">
              <div className="lo-legs">
                <table>
                  <thead>
                    <tr>
                      <th>Action</th>
                      <th>Qty</th>
                      <th>Expiration</th>
                      <th>Strike</th>
                      <th>Type</th>
                      <th className="is-r">Bid</th>
                      <th className="is-r">Ask</th>
                      {strat === "Custom" && <th />}
                    </tr>
                  </thead>
                  <tbody>
                    {legs.map((l) => {
                      const q = legQuote(l);
                      const stock = l.type === "Stock";
                      return (
                        <tr key={l.id}>
                          <td><Drop value={l.action} options={["Buy", "Sell"]} onChange={(v) => editLeg(l.id, { action: v as Leg["action"] })} w={52} /></td>
                          <td><Spin value={l.qty} onChange={(v) => editLeg(l.id, { qty: v })} step={1} dp={0} w={50} /></td>
                          <td>
                            {stock ? <span className="lo-na" style={{ width: 106 }} /> : (
                              <Drop value={dLabel(exOf(l.expiryId))} options={expiries.map(dLabel)} onChange={(v) => editLeg(l.id, { expiryId: expiries.find((e) => dLabel(e) === v)!.id })} w={106} />
                            )}
                          </td>
                          <td>
                            {stock ? <span className="lo-na" style={{ width: 72 }} /> : (
                              <Drop value={l.strike.toFixed(2)} options={chainFor(exOf(l.expiryId)).map((r) => r.strike.toFixed(2))} onChange={(v) => editLeg(l.id, { strike: parseFloat(v) })} w={72} />
                            )}
                          </td>
                          <td><Drop value={l.type} options={["Call", "Put", "Stock"]} onChange={(v) => editLeg(l.id, { type: v as Leg["type"] })} w={58} /></td>
                          <td className="is-r">{q ? f2(q.bid) : "--"}</td>
                          <td className="is-r">{q ? f2(q.ask) : "--"}</td>
                          {strat === "Custom" && (
                            <td>
                              <button type="button" className="lo-x" aria-label="Remove leg" onClick={() => legs.length > 1 && putLegs(legs.filter((x) => x.id !== l.id), "Custom")}>
                                <svg viewBox="0 0 12 12"><path d="m3 3 6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.6" /></svg>
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                    <tr className="lo-net">
                      <td colSpan={5} />
                      <td className="is-r">{f2(net(legs).bid)}</td>
                      <td className="is-r">{f2(net(legs).ask)}</td>
                      {strat === "Custom" && <td />}
                    </tr>
                  </tbody>
                </table>
                <div className="lo-legs-foot">
                  {strat === "Custom" ? (
                    <>
                      <button type="button" className="lo-link" onClick={() => putLegs([...legs, leg("Buy", "Stock", pick.expiryId, pick.strike, "100")], "Custom")}>Add stock</button>
                      <button type="button" className="lo-link" onClick={() => putLegs([...legs, leg("Buy", "Call", pick.expiryId, pick.strike)], "Custom")}>Add call</button>
                      <button type="button" className="lo-link" onClick={() => putLegs([...legs, leg("Buy", "Put", pick.expiryId, pick.strike)], "Custom")}>Add put</button>
                    </>
                  ) : (
                    <button type="button" className="lo-link" onClick={() => setStrat("Custom")}>Customize</button>
                  )}
                </div>
              </div>
              <div className="lo-row2">
                <div className="lo-cell">
                  <span className="lo-lab">Order type</span>
                  <Drop value={otype} options={["Market", "Limit"]} onChange={setOtype} w={120} />
                </div>
                <div className="lo-cell">
                  <span className="lo-lab">Limit</span>
                  <Spin value={limit} onChange={setLimit} step={0.01} dp={2} w={180} disabled={otype === "Market"} prefix={<span className="lo-pre">|$|</span>} />
                </div>
                <span className="lo-ev">EV</span>
                <div className="lo-cell">
                  <span className="lo-lab">Duration</span>
                  <Drop value={dur} options={DURATIONS} onChange={setDur} w={100} />
                </div>
              </div>
              <div className="lo-row2">
                <div className="lo-cell">
                  <span className="lo-lab">Route</span>
                  <Drop value={route} options={ROUTES} onChange={setRoute} w={88} />
                </div>
                <div className="lo-cell">
                  <span className="lo-lab">Sub-route</span>
                  <Drop value="" options={[]} w={88} disabled />
                </div>
                <div className="lo-cell">
                  <span className="lo-lab">Account</span>
                  <Drop value={acct} options={ACCOUNTS} onChange={setAcct} w={180} />
                </div>
                <button
                  type="button"
                  className="lo-btn lo-buy lo-send"
                  onClick={() => setSent(`${strat}, ${legs.length} legs @ ${otype === "Market" ? "MKT" : limit} ${dur}`)}
                >
                  Send order
                </button>
              </div>
              <div className="lo-row3">
                <button type="button" className="lo-link">Add conditions</button>
              </div>
            </div>
          ) : (
            <div className="lo-panel">
              <div className="lo-row2">
                <div className="lo-cell">
                  <span className="lo-lab">Qty</span>
                  <Spin value={qty} onChange={setQty} step={1} dp={0} w={112} prefix={<span className="lo-pre lo-pre-ico"><svg viewBox="0 0 14 14"><path d="M3 2.5h6l2 2V12H3z M5 6h4M5 8h4M5 10h3" fill="none" stroke="currentColor" /></svg></span>} />
                </div>
                <div className="lo-cell">
                  <span className="lo-lab">Order type</span>
                  <Drop value={otype} options={ORDER_TYPES} onChange={setOtype} w={99} />
                </div>
                <div className="lo-cell">
                  <span className="lo-lab">Limit</span>
                  <Spin value={limit} onChange={setLimit} step={0.01} dp={2} w={147} disabled={otype === "Market" || otype === "Stop" || otype === "Trailing stop"} prefix={<span className="lo-pre">|$|</span>} />
                </div>
                <div className="lo-cell">
                  <span className="lo-lab">Duration</span>
                  <Drop value={dur} options={DURATIONS} onChange={setDur} w={82} />
                </div>
              </div>
              <div className="lo-row2">
                <div className="lo-cell">
                  <span className="lo-lab">Route</span>
                  <Drop value={route} options={ROUTES} onChange={setRoute} w={85} />
                </div>
                <div className="lo-cell">
                  <span className="lo-lab">Sub-route</span>
                  <Drop value="" options={[]} w={80} disabled />
                </div>
                <div className="lo-cell">
                  <span className="lo-lab">Account</span>
                  <Drop value={acct} options={ACCOUNTS} onChange={setAcct} w={221} />
                </div>
                {(["Buy", "Sell"] as const).map((a) => (
                  <button
                    key={a}
                    type="button"
                    className={`lo-btn ${a === "Buy" ? "lo-buy" : "lo-sell"}`}
                    onClick={() =>
                      setSent(
                        mode === "stk"
                          ? `${a} ${qty || 0} ${chainSym} @ ${otype === "Market" ? "MKT" : limit} ${dur}`
                          : `${a} ${qty || 0} ${chainSym} ${dLabel(pickEx)} ${pick.strike.toFixed(2)} ${pick.side === "call" ? "Call" : "Put"} @ ${otype === "Market" ? "MKT" : limit} ${dur}`,
                      )
                    }
                  >
                    {a}
                  </button>
                ))}
              </div>
              <div className="lo-row3">
                <Check label="Special instructions" on={special} set={setSpecial} />
                <Check label="Bracket order" on={bracket} set={setBracket} />
                <button type="button" className="lo-link">Add conditions</button>
              </div>
            </div>
          )}
          <div className="lo-foot">
            <button type="button" className="lo-snap">Snap quote</button>
            {sent && <span className="lo-sent">Order sent: {sent}</span>}
          </div>
        </Win>
      )}
    </div>
  );
}
