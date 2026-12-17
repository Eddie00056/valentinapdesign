import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { StockTicket } from "../stockticket/StockTicket";
import { BeamRing } from "../beamring/BeamRing";
import { WsSkel } from "./skeleton";
import "./order-entry-beam.css";

/**
 * The order entry arriving in the middle of the trader's workspace (the
 * user, 2026-12-17: "the order entry in the middle between all these
 * widgets and it has a border beam around when it appears").
 *
 * The workspace is slide 25's faded skeletons (TicketVariations' WsSkel,
 * copied — see skeleton.tsx); the ticket is the shipped StockTicket with the
 * side on a toggle, as on that slide. Sequence, on a loop:
 *   the widgets settle in, staggered → the ticket lands in the middle →
 *   the beam runs round it once and fades, leaving the plain rim → hold.
 * The one curve is the Taste deck's --land.
 */
const LAND = [0.2, 0.9, 0.3, 1] as const;

// left column, right column: two widgets each, top to bottom
const LEFT = [
  { kind: "news", h: "52%" },
  { kind: "chart", h: "48%" },
];
// the middle column: a widget over the ticket and one under it, so the
// ticket lands between them, in the middle of the workspace
const TOP = { kind: "watch" };
const BOTTOM = { kind: "orders" };
const RIGHT = [
  { kind: "positions", h: "56%" },
  { kind: "candles", h: "44%" },
];

const T_WIDGETS = 0; // the widgets start settling
const T_TICKET = 0.75; // the ticket lands
// The beam's one turn (the user, 2026-12-17: "only make one loop"), played
// once on an ease rather than BeamRing's endless linear spin: it leaves at
// speed, slows into the end of the lap and dissolves as it slows ("stops too
// abruptly in the end"). The turn and the fade are order-entry-beam.css's
// oeb-turn / oeb-beam keyframes; this is their length.
const BEAM_RUN_S = 4; // 3 until the user asked for a longer ending (2026-12-17)

/* Where the lap stops (the user, 2026-12-17: "it should stop in the top
   right corner"). The arc's head sits at 92% of a turn (order-entry-beam.css
   --oeb-head), so a whole turn would leave it just left of top centre; the
   turn runs on past one lap to the top-right corner instead. A conic
   gradient's angle is about the box's centre, from the top, clockwise, so
   the corner is atan(w / h) from the top — measured off the ticket, as its
   shape changes with the screen. */
const HEAD = 0.92 * 360;
const endTurn = (w: number, h: number) => {
  const corner = (Math.atan2(w, h) * 180) / Math.PI;
  // one whole lap, then on to the corner: 442° for the 357 × 268 ticket
  return 360 + ((((corner - HEAD) % 360) + 360) % 360);
};
const HOLD_S = 2.6; // after the beam has gone, before the scene leaves
const OUT_S = 0.5; // the scene fading out, so the loop never cuts to empty

export function OrderEntryBeam() {
  const reduce = useReducedMotion();
  // a new take each loop: everything is keyed on it, so it plays from the top
  const [take, setTake] = useState(0);
  const [beam, setBeam] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [endDeg, setEndDeg] = useState(endTurn(357, 268));
  const ticketRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduce) return;
    const on = window.setTimeout(() => {
      const t = ticketRef.current;
      if (t) setEndDeg(endTurn(t.offsetWidth, t.offsetHeight));
      setBeam(true);
    }, (T_TICKET + 0.15) * 1000);
    const off = window.setTimeout(() => setBeam(false), (T_TICKET + 0.15 + BEAM_RUN_S) * 1000);
    const endS = T_TICKET + 0.15 + BEAM_RUN_S + HOLD_S;
    const out = window.setTimeout(() => setLeaving(true), endS * 1000);
    const again = window.setTimeout(() => {
      setLeaving(false);
      setTake((t) => t + 1);
    }, (endS + OUT_S) * 1000);
    return () => {
      [on, off, out, again].forEach(clearTimeout);
    };
  }, [take, reduce]);

  const widget = (kind: string, h: string, i: number) => (
    <motion.i
      key={`${take}-${kind}`}
      className="oeb-w"
      style={{ height: h }}
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: LAND, delay: T_WIDGETS + i * 0.08 }}
    >
      <WsSkel kind={kind} />
    </motion.i>
  );

  return (
    <div className="oeb-stage">
      <div
        className="oeb-frame"
        // the frame stays; what is in it fades (order-entry-beam.css)
        data-leaving={leaving ? "" : undefined}
      >
        <div className="oeb-col">{LEFT.map((w, i) => widget(w.kind, w.h, i))}</div>

        <div className="oeb-mid">
          {widget(TOP.kind, "auto", 4)}
          <motion.div
            key={take}
            ref={ticketRef}
            className="oeb-ticket"
            data-beam={beam ? "on" : "off"}
            style={{ "--oeb-end": `${endDeg.toFixed(2)}deg` } as React.CSSProperties}
            initial={reduce ? false : { opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.8, ease: LAND, delay: T_TICKET }}
          >
            <BeamRing
              width={1.5}
              // the deck's ticket card is 8 round (ticketUi DECK_NEW_UI); the
              // ring sits 1.5px outside it, so its outer curve is 9.5
              radius={9.5}
              duration={BEAM_RUN_S}
              color="#49d495"
              core="#e8f7ef"
              track="#3a3d40"
              background="var(--oeb-face)"
              glow={6}
            >
              <StockTicket sides="toggle" />
            </BeamRing>
          </motion.div>
          {widget(BOTTOM.kind, "auto", 5)}
        </div>

        <div className="oeb-col">{RIGHT.map((w, i) => widget(w.kind, w.h, i + 2))}</div>
      </div>
    </div>
  );
}
