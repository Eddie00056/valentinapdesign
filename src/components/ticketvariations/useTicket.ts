import { useEffect, useRef, useState } from "react";
import { pxHub, PX_BASE } from "../alertscreen/priceHub";
import { rebase, symbolOr } from "../shared/quoteOverride";

/* The stock order behind every variation: what it is asked for, what it
   resolves to, what its confirmation says. No layout in here, so the
   variations differ only in how they ask.

   The rules are the live ticket's (StockTicket.tsx): dollars exist only on
   a market order, a price is named in $ or as a whole % away, and a bracket
   is one attachment with two legs. One thing is stricter: a % resolves by
   the side being confirmed. */

export const TYPES = ["Market", "Limit", "Stop", "Stop limit"] as const;
export type OrderType = (typeof TYPES)[number];
export const TIFS = ["Good for day", "Good till cancelled"] as const;
export const INSTRUCTIONS = ["All or none", "Fill or kill", "Immediate or cancel", "Extended hours"] as const;
export const UNITS = ["Shares", "Dollars"] as const;
export type Unit = (typeof UNITS)[number];
export const LEG_UNITS = ["Dollar amount", "Percentage"] as const;
export type Side = "buy" | "sell";
export type Attachment = "bracket" | "special";

export type Leg = { unit: (typeof LEG_UNITS)[number]; price: number; pct: number };

export const SYMBOL = symbolOr("DASH");
const PREV_CLOSE = rebase(192.91, 194.29);

/* What this account can do. 5,200 at HOOD's price is 59 shares and a half,
   so the count holds still while the price moves. */
const BUYING_POWER = 5200;
const POSITION = 40;
/** How far from the last close a limit may sit. */
const COLLAR = 0.1;

/** The fields that can be wrong, in the order they are met. */
export const FIELDS = ["qty", "stop", "limit", "take", "loss"] as const;
export type Field = (typeof FIELDS)[number];
/** `short` is the fix alone, for a field with no room for the sentence. */
export type Errors = Partial<Record<Field, { full: string; short: string }>>;

export type Treatment = "banner" | "field" | "icon";
/** An order to open on, and how its errors are shown. */
export type Start = { treatment: Treatment; type?: OrderType; qty?: number; limit?: number };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const cents = (v: number) => +Math.max(0.01, v).toFixed(2);

export const money = (x: number) =>
  `$${Math.abs(x).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const leg = (unit: Leg["unit"], price: number, pct: number): Leg => ({ unit, price: cents(price), pct });

/** A leg's price: the one it names, or its % above (up) or below `from`. */
const resolve = (l: Leg, up: boolean, from: number) =>
  l.unit === "Percentage" ? cents(from * (1 + ((up ? 1 : -1) * l.pct) / 100)) : l.price;

export function useTicket(start?: Start) {
  const [last, setLast] = useState(PX_BASE);
  useEffect(() => pxHub().subscribe((h) => setLast(h.price)), []);

  const [type, setType] = useState<OrderType>(start?.type ?? "Market");
  const [unit, setUnitState] = useState<Unit>("Shares");
  const [qty, setQtyState] = useState(start?.qty ?? 10);
  const [amount, setAmountState] = useState(500);
  const [tif, setTif] = useState<(typeof TIFS)[number]>(TIFS[0]);
  const [stop, setStop] = useState(() => leg("Percentage", PX_BASE * 0.99, 1));
  const [limitLeg, setLimitLeg] = useState(() => leg("Dollar amount", start?.limit ?? PX_BASE, 1));
  const [take, setTake] = useState(() => leg("Dollar amount", PX_BASE * 1.05, 5));
  const [loss, setLoss] = useState(() => leg("Dollar amount", PX_BASE * 0.95, 5));
  const [attached, setAttached] = useState<Attachment[]>([]);
  const [instruction, setInstruction] = useState<(typeof INSTRUCTIONS)[number]>(INSTRUCTIONS[0]);
  const [confirming, setConfirming] = useState<Side | null>(null);
  // the side, when it is picked on a toggle (?sides=toggle)
  const [side, setSide] = useState<Side>("buy");
  const [placed, setPlaced] = useState<number | null>(null);

  /* Set by a click on Quantity's unit, for the render that swaps the count
     field for the dollar one: the new field plays the old figure out. */
  const cycled = useRef<{ text: string; side: "prefix" | "suffix" } | undefined>(undefined);
  useEffect(() => {
    cycled.current = undefined;
  }, [unit]);

  const wantsStop = type === "Stop" || type === "Stop limit";
  const wantsLimit = type === "Limit" || type === "Stop limit";
  const dollars = unit === "Dollars" && type === "Market";

  /* A named limit follows the last until somebody edits it. */
  const limitEdited = useRef(start?.limit !== undefined);
  const limit: Leg =
    limitLeg.unit === "Dollar amount" && !limitEdited.current ? { ...limitLeg, price: cents(last) } : limitLeg;
  const setLimit = (l: Leg) => {
    limitEdited.current = true;
    setLimitLeg(l);
  };

  /* Until a button is pressed the order has no side; a price shown before
     then is the live ticket's reading: a stop below the last, a limit off
     the stop above it, a plain limit below the last. */
  const stopAt = (side: Side = "sell") => resolve(stop, side === "buy", last);
  const limitFrom = (side?: Side) => (type === "Stop limit" ? stopAt(side) : last);
  const limitAt = (side?: Side) =>
    resolve(limit, type === "Stop limit" ? side !== "sell" : side === "sell", limitFrom(side));

  /** What the order would be written at on that side. */
  const priceAt = (side?: Side) =>
    wantsLimit
      ? limitAt(side)
      : wantsStop
        ? stopAt(side)
        : side === "buy"
          ? cents(last + 0.01)
          : side === "sell"
            ? cents(last - 0.01)
            : last;

  const px = priceAt(confirming ?? undefined);
  const shares = dollars ? amount / px : qty;
  const cost = dollars ? amount : qty * px;
  const short = confirming === "sell";
  const takeAt = resolve(take, !short, px);
  const lossAt = resolve(loss, short, px);
  const has = (a: Attachment) => attached.includes(a);

  /* Which side the order is checked as: the last one pressed. With no
     treatment there is nothing to show an error in, so nothing is checked. */
  const [checked, setChecked] = useState<Side>("buy");
  const check = (side: Side): Errors => {
    if (!start) return {};
    const e: Errors = {};
    const buy = side === "buy";

    if (wantsStop && (buy ? stopAt(side) <= last : stopAt(side) >= last))
      e.stop = {
        full: `A ${side} stop has to be ${buy ? "above" : "below"} the market price.`,
        short: `${buy ? "Above" : "Below"} market`,
      };

    if (wantsLimit) {
      const bound = cents(PREV_CLOSE * (buy ? 1 + COLLAR : 1 - COLLAR));
      if (buy ? limitAt(side) > bound : limitAt(side) < bound)
        e.limit = {
          full: `Limit is too ${buy ? "high" : "low"}. Enter ${money(bound)} or ${buy ? "less" : "more"}.`,
          short: `${buy ? "Max" : "Min"} ${money(bound)}`,
        };
    }

    /* Measured at the market when the order's own price is the problem:
       one mistake, not a second one that follows from it. */
    const at = e.limit || e.stop ? last : priceAt(side);
    const most = Math.floor(BUYING_POWER / at);
    if (buy && dollars && amount > BUYING_POWER)
      e.qty = { full: `Your buying power is ${money(BUYING_POWER)}.`, short: `Max ${money(BUYING_POWER)}` };
    else if (buy && !dollars && qty > most)
      e.qty = { full: `Your buying power covers ${most} shares.`, short: `Max ${most} shares` };
    else if (!buy && (dollars ? amount / at : qty) > POSITION)
      e.qty = { full: `You have ${POSITION} shares to sell.`, short: `Max ${POSITION} shares` };

    if (has("bracket")) {
      const wrong = (p: number, above: boolean) => (above ? p <= at : p >= at);
      const say = (name: string, above: boolean) => ({
        full: `${name} has to be ${above ? "above" : "below"} the order price.`,
        short: `${above ? "Above" : "Below"} order price`,
      });
      if (take.unit === "Dollar amount" && wrong(take.price, buy)) e.take = say("Profit", buy);
      if (loss.unit === "Dollar amount" && wrong(loss.price, !buy)) e.loss = say("Loss", !buy);
    }
    return e;
  };
  const errors = check(checked);

  const priceClause =
    type === "Market"
      ? "at market"
      : [
          wantsStop && `stop ${money(stopAt(confirming ?? undefined))}`,
          wantsLimit && `limit ${money(limitAt(confirming ?? undefined))}`,
        ]
          .filter(Boolean)
          .join(", ");

  const placedT = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(placedT.current), []);

  return {
    side,
    setSide,
    last,
    change: last - PREV_CLOSE,
    changePct: (last - PREV_CLOSE) / PREV_CLOSE,
    type,
    setType,
    wantsStop,
    wantsLimit,
    unit,
    setUnit(next: Unit) {
      if (next === unit) return;
      cycled.current =
        next === "Dollars" ? { text: String(qty), side: "suffix" } : { text: amount.toFixed(2), side: "prefix" };
      setUnitState(next);
    },
    cycled,
    dollars,
    /** The unit is a choice only on a market order. */
    sized: type === "Market",
    qty,
    setQty: (v: number) => setQtyState(Number.isFinite(v) ? clamp(Math.round(v), 1, 9999) : 1),
    amount,
    setAmount: (v: number) => setAmountState(clamp(v, 1, 999999)),
    tif,
    setTif,
    stop,
    setStop,
    stopAt,
    limit,
    setLimit,
    limitAt,
    limitFrom,
    take,
    setTake,
    takeAt,
    loss,
    setLoss,
    lossAt,
    has,
    toggle: (a: Attachment) => setAttached((cur) => (cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a])),
    instruction,
    setInstruction,
    px,
    shares,
    cost,
    commission: clamp(shares * 0.01, 4.95, 9.95),
    sentence: [
      dollars ? `${money(amount)} of ${SYMBOL}` : `${qty} ${SYMBOL}`,
      priceClause,
      tif.toLowerCase(),
      has("bracket") && `bracket ${money(takeAt)} / ${money(lossAt)}`,
      has("special") && instruction.toLowerCase(),
    ]
      .filter(Boolean)
      .join(", "),
    treatment: start?.treatment,
    errors,
    /** Asks for a confirmation; false if something has to be fixed first. */
    submit(side: Side) {
      setChecked(side);
      if (Object.keys(check(side)).length) return false;
      setConfirming(side);
      return true;
    },
    confirming,
    setConfirming,
    placed,
    setPlaced,
    send() {
      setConfirming(null);
      setPlaced(Date.now());
      window.clearTimeout(placedT.current);
      placedT.current = window.setTimeout(() => setPlaced(null), 2600);
    },
  };
}

export type Ticket = ReturnType<typeof useTicket>;
