import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { StackIcon } from "../glasslab/icons";
import { PriceCell } from "../optionchain/ChainTable";
import "../optionchain/option-chain.css";
import { Dropdown, Pace } from "../shared/TicketControls";
import { StockTicket } from "../stockticket/StockTicket";
import "./micro-interactions.css";

/* The order entry micro-interactions, one per tile (the deck's slide after
   "Design system: input field"; the five are the user's own crops,
   2026-11-30). Every tile is the REAL part — the whole ticket, or a
   close-up of one of its controls — so the board can't drift from the
   widgets.

   On arrival all five play; then each click of the deck brings one part
   of the story forward — the ticket, then the two controls, then the two
   signals (the user, 2026-11-30: "show these two together") — and the last
   click brings all five back. What's forward starts from its beginning;
   the others blur, dim and stop, since anything moving would still take
   the eye.

   They play by themselves, each on its own loop, with no pointer (the
   user, 2026-11-30: "make all animations play automatically"). They run at
   once, so a loop only ever clicks its own tile and never sends a press:
   an open dropdown closes on any press in the page. */

/** Left alone this long after a press, a tile goes back to its loop. */
const IDLE = 8000;

/** How much larger the dropdown is drawn (micro-interactions.css reads it
    as --close): 252 slide px for its 140 field, at the page's --k — by
    the snackbar's scale (1.8 against its 1.7; the user, 2026-11-30). */
const CLOSE = 252 / 140 / 1.7;

/**
 * A tile that plays itself: `turn` makes the next move and says how long
 * to wait before the one after. A real press on the tile (or on a menu it
 * opened — React bubbles a portal's events here too) stops the loop so it
 * can't move under you; left alone, the tile is put back as it opened and
 * starts again.
 */
function Auto({
  playing,
  focus,
  after,
  turn,
  rest: settle,
  children,
}: {
  playing: boolean;
  /** The click the slide is on; each one starts the tile over. */
  focus: number;
  /** Before the first move: the tile's place in the story (startsAt). */
  after: number;
  turn: (box: HTMLElement) => number;
  /** Puts the tile back to rest, in its own motion. */
  rest?: (box: HTMLElement) => void;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const next = useRef(turn);
  next.current = turn;
  const idle = useRef(0);
  const [held, setHeld] = useState(false);
  const [fresh, setFresh] = useState(0);

  useEffect(() => {
    if (!playing || held) return;
    let t = 0;
    /* A move is a click, and React can run this effect's cleanup inside
       it: without the flag, the timer set after it would outlive the loop. */
    let stopped = false;
    const go = () => {
      if (stopped || !box.current) return;
      const wait = next.current(box.current);
      if (!stopped) t = window.setTimeout(go, wait);
    };
    /* its turn in the story is for arriving: put back after being used,
       it just starts */
    t = window.setTimeout(go, fresh && !focus ? FIRST : after);
    return () => {
      stopped = true;
      window.clearTimeout(t);
    };
  }, [playing, held, after, fresh, focus]);

  /* A click on: back to rest, or as it opened if it had been used. (A list
     left open would stay sharp over the blur — it is out at the body.) */
  const was = useRef(focus);
  const again = useRef(0);
  useEffect(() => {
    if (was.current === focus) return;
    was.current = focus;
    if (held) {
      window.clearTimeout(idle.current);
      setFresh((n) => n + 1);
      setHeld(false);
      return;
    }
    const toRest = () => {
      if (box.current) settle?.(box.current);
    };
    toRest();
    /* …and once more. The old loop's timer can fire after the tile has
       gone back but before this effect: its click runs the effect first
       (nothing open yet), then opens the list, which stayed there, sharp
       over the blur. Well before anything brought forward starts. */
    window.clearTimeout(again.current);
    again.current = window.setTimeout(toRest, 120);
  }, [focus, held, settle]);
  useEffect(() => () => window.clearTimeout(again.current), []);

  useEffect(() => () => window.clearTimeout(idle.current), []);

  const rest = () => {
    window.clearTimeout(idle.current);
    idle.current = window.setTimeout(() => {
      setFresh((n) => n + 1);
      setHeld(false);
    }, IDLE);
  };

  return (
    <div
      ref={box}
      className="mi-fill"
      onPointerDownCapture={(e) => {
        if (!e.nativeEvent.isTrusted) return;
        setHeld(true);
        rest();
      }}
      onPointerMoveCapture={held ? rest : undefined}
      onKeyDownCapture={held ? rest : undefined}
    >
      <div className="mi-fill" key={fresh}>
        {children}
      </div>
    </div>
  );
}

/* ---- the dropdown -------------------------------------------------- */

const TYPES = ["Market", "Limit", "Stop", "Stop limit"] as const;
const FIELD = '[aria-label="Order type"]';

function OrderType() {
  const [type, setType] = useState<(typeof TYPES)[number]>("Market");
  return (
    <div className="ob-stage">
      <Dropdown
        className="ob-field ob-field--switch"
        ariaLabel="Order type"
        value={type}
        options={TYPES}
        onSelect={setType}
        zoom={CLOSE}
      />
    </div>
  );
}

/* Open, the row it will pick lights, picked: Limit, then back to Market.
   The list is out at the body; it is this field's if it hangs from it. */
function turnType(box: HTMLElement) {
  const field = box.querySelector<HTMLElement>(FIELD);
  if (!field) return 500;
  if (field.getAttribute("aria-expanded") !== "true") {
    field.click();
    return 1300;
  }
  const at = field.getBoundingClientRect();
  const list = Array.from(document.querySelectorAll<HTMLElement>(".ob-dd-menu")).find(
    (m) => Math.abs(m.getBoundingClientRect().left - at.left) < 20,
  );
  const want = field.textContent?.trim() === "Market" ? "Limit" : "Market";
  const row = Array.from(list?.querySelectorAll<HTMLElement>("[role=option]") ?? []).find(
    (o) => o.textContent?.trim() === want,
  );
  if (!row) return 300;
  if (!row.hasAttribute("data-next")) {
    row.setAttribute("data-next", "");
    return 500;
  }
  row.click();
  return 1500;
}

function restType(box: HTMLElement) {
  const field = box.querySelector<HTMLElement>(FIELD);
  if (field?.getAttribute("aria-expanded") === "true") field.click();
}

/* ---- the unit plate -------------------------------------------------- */

/* By itself (the user, 2026-11-30: "have this as a standalone thing. i
   dont need the entire input field"): the ticket's own plate and marks. In
   the ticket the mark swaps instantly, its answer being the number beside
   it (the user, 2026-11-19); alone it has none, so here the mark itself
   moves: one shrinks out as the next springs up in its place, the plate
   giving and lighting as it's pressed. No roll, no blur — both were tried
   in the ticket and read as delayed. */
const MARK_IN = { type: "spring", stiffness: 520, damping: 26, mass: 0.7 } as const;
const MARK_OUT = { duration: 0.12, ease: "easeIn" } as const;
const PRESSED_FOR = 120;

function UnitPlate() {
  const reduce = useReducedMotion();
  const [dollars, setDollars] = useState(false);
  /* Off the click, not the pointer (whileTap), so the loop's click presses
     the plate too */
  const [down, setDown] = useState(false);
  useEffect(() => {
    if (!down) return;
    const t = window.setTimeout(() => setDown(false), PRESSED_FOR);
    return () => window.clearTimeout(t);
  }, [down]);
  return (
    <div className="ob-stage">
      <motion.button
        type="button"
        className="ob-field-k ob-cycle-chip"
        data-down={down || undefined}
        aria-label={`Order in: ${dollars ? "Dollars" : "Shares"}. Click to switch`}
        onClick={() => {
          setDown(true);
          setDollars((d) => !d);
        }}
        initial={false}
        animate={{ scale: down && !reduce ? 0.92 : 1 }}
        transition={{ type: "spring", stiffness: 500, damping: 28 }}
      >
        <span className="ob-cycle-mark">
          <AnimatePresence initial={false}>
            <motion.span
              key={dollars ? "dollars" : "shares"}
              className="ob-cycle-mark-in"
              initial={reduce ? false : { scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1, transition: { scale: MARK_IN, opacity: { duration: 0.1 } } }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { scale: 0.4, opacity: 0, transition: MARK_OUT }}
            >
              {dollars ? <span className="ob-dd-mark">$</span> : <StackIcon size={13} stroke={2.21} />}
            </motion.span>
          </AnimatePresence>
        </span>
      </motion.button>
    </div>
  );
}

function turnUnit(box: HTMLElement) {
  box.querySelector<HTMLElement>(".ob-cycle-chip")?.click();
  return 1700;
}

/* ---- the ticket and its bracket -------------------------------------- */

const OPEN_FOR = 2600;
const SHUT_FOR = 1800;
/** Its motion this many times slower than the ticket's own (the user,
    2026-11-30: "slightly slow down the animation"). */
const SLOWER = 1.9;

function Bracket() {
  return (
    <>
      <Pace.Provider value={SLOWER}>
        <StockTicket variant="cycle" />
      </Pace.Provider>
      <div className="mi-blur" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
    </>
  );
}

/* its own "+ Bracket order" and X */
function turnBracket(box: HTMLElement) {
  const x = box.querySelector<HTMLElement>('[aria-label="Remove bracket order"]');
  const add = Array.from(box.querySelectorAll<HTMLElement>(".ob-add button")).find(
    (b) => b.textContent?.trim() === "Bracket order",
  );
  (x ?? add)?.click();
  return x ? SHUT_FOR : OPEN_FOR;
}

function restBracket(box: HTMLElement) {
  box.querySelector<HTMLElement>('[aria-label="Remove bracket order"]')?.click();
}

/* ---- the snackbar ---------------------------------------------------- */

/* The ticket's own, off a ticket whose every other part is hidden: Buy,
   then Send, pressed for it. Both before the next frame — the confirmation
   would take the focus on it, and with it the deck's arrows. 2.6s up (the
   ticket's own), then a beat before the next. */
function turnPlaced(box: HTMLElement) {
  const q = (sel: string) => box.querySelector<HTMLElement>(sel);
  void (async () => {
    q('.wshell:not(.ob-modal) .ob-cta[data-side="buy"]')?.click();
    for (let n = 0; n < 10 && !q(".ob-modal"); n++) await Promise.resolve();
    q('.ob-modal .ob-cta[data-side="buy"]')?.click();
  })();
  return 3600;
}

/* ---- the light -------------------------------------------------------- */

/* The chain's price while its leg is hovered on the ticket. Picked from
   the start; the light comes on in its turn and goes round until another
   tile is brought forward. */
function Light({ playing, after }: { playing: boolean; after: number }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!playing) return setOn(false);
    const t = window.setTimeout(() => setOn(true), after);
    return () => window.clearTimeout(t);
  }, [playing, after]);
  return (
    <div className="oc-root">
      <div className="oc-row">
        <PriceCell tone="ask" value="$1.14" picked beamed={on} label="" />
      </div>
    </div>
  );
}

/* ---- the board ------------------------------------------------------- */

/* In the order the slide tells it (the user, 2026-11-30): how the widget
   grows in the workspace; then inside it, opening the dropdown and
   switching the unit; then motion that identifies the trade; then the
   order confirmed. It reads that way (the tall tile, then the four by
   rows), and on arrival the tiles start that way too, a beat apart —
   all but the order placed, which has nothing to show until it starts:
   it comes in with the slide (the user: "when i first land on this page
   the order placed animation is too slow"). The clicks tell the story. */
const FIRST = 600;
/* (900 left the last tile, the order placed, empty for 4.5s: the user,
   2026-11-30, "make the order placed animation appear faster") */
const BEAT = 300;
const startsAt = (place: number) => FIRST + BEAT * place;
/** Brought forward, the ticket and the dropdown wait for the blur (0.5s)
    and their own fold (0.4s). The light and the order placed have nothing
    to put away, so they come straight in (each tile's `lead`). */
const FORWARD = 700;
/** The click that brings all five back, and how closely they follow each
    other there: together, not the arrival's build-up again. */
const ALL = 4;
const TOGETHER = 200;

/* `click`: the one that brings the tile forward (1 to ALL − 1); `lead`:
   how long after it the tile starts, the second of a pair after the first */
type Tile = { id: string; title: string; click: number; lead: number; onArrival?: number } & (
  | { scene: ReactNode; turn: (box: HTMLElement) => number; rest?: (box: HTMLElement) => void }
  | { scene: typeof Light }
);

const TILES: Tile[] = [
  { id: "bracket", click: 1, lead: FORWARD, title: "Bracket order opens and folds in place", scene: <Bracket />, turn: turnBracket, rest: restBracket },
  { id: "type", click: 2, lead: FORWARD, title: "Dropdown opens, arrow responds", scene: <OrderType />, turn: turnType, rest: restType },
  { id: "unit", click: 2, lead: FORWARD + 900, title: "Switch units in one tap", scene: <UnitPlate />, turn: turnUnit },
  { id: "beam", click: 3, lead: 100, title: "Light traces the selected price", scene: Light },
  { id: "placed", click: 3, lead: 300, onArrival: 0, title: "Order placed", scene: <StockTicket variant="cycle" />, turn: turnPlaced },
];

export function MicroInteractions() {
  const [playing, setPlaying] = useState(false);
  /* 0: all of them; 1–3: one part; ALL: all of them again. The deck says
     which ("deck-build"). */
  const [focus, setFocus] = useState(0);

  useEffect(() => {
    const on = (e: Event) => {
      setFocus((e as CustomEvent<number>).detail || 0);
      /* only the slide on screen is told its click, the first time as you
         land: the start, ~0.3s before the deck's "mi-play" */
      setPlaying(true);
    };
    window.addEventListener("deck-build", on);
    return () => window.removeEventListener("deck-build", on);
  }, []);

  /* In the deck, plays when you land on the slide: its `arrive` hook sends
     "mi-play". (Being on screen can't tell — the deck loads its neighbours
     early and they count as visible — so the board was mid-loop on arrival.
     Leaving reloads the frame, so every visit starts over.) On its own
     page it just plays. */
  useEffect(() => {
    if (window.self === window.top) {
      setPlaying(true);
      return;
    }
    const play = () => setPlaying(true);
    window.addEventListener("mi-play", play);
    return () => window.removeEventListener("mi-play", play);
  }, []);

  return (
    <div className="mi" style={{ "--close": CLOSE } as CSSProperties}>
      {TILES.map((t, place) => {
        const apart = focus > 0 && focus < ALL;
        const forward = focus === t.click;
        /* (a click can come before the arrival's own start) */
        const plays = focus ? !apart || forward : playing;
        const after = !focus
          ? (t.onArrival ?? startsAt(place))
          : apart
            ? t.lead
            : Math.min(t.lead, FORWARD + TOGETHER * place);
        return (
          <section
            className="mi-cell"
            data-tile={t.id}
            data-focus={apart ? (forward ? "on" : "off") : undefined}
            key={t.id}
          >
            <h2 className="mi-title">{t.title}</h2>
            <div className="mi-tile">
              <div className="mi-scene">
                {"turn" in t ? (
                  <Auto playing={plays} focus={focus} after={after} turn={t.turn} rest={t.rest}>
                    {t.scene}
                  </Auto>
                ) : (
                  <t.scene playing={plays} after={after} />
                )}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
