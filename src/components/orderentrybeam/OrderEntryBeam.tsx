import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { StockTicket } from "../stockticket/StockTicket";
import { BeamRing } from "../beamring/BeamRing";
import { BeamOnce } from "../beamring/BeamOnce";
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
// The beam: one lap as the ticket lands — the shared BeamOnce (its notes
// carry the user's calls on it, all made on this piece). This is its length.
const BEAM_RUN_S = 4; // 3 until the user asked for a longer ending (2026-12-17)
const HOLD_S = 2.6; // after the beam has gone, before the scene leaves
const OUT_S = 0.5; // the scene fading out, so the loop never cuts to empty

export function OrderEntryBeam() {
  const reduce = useReducedMotion();
  // a new take each loop: everything is keyed on it, so it plays from the top
  const [take, setTake] = useState(0);
  const [beam, setBeam] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (reduce) return;
    const on = window.setTimeout(() => setBeam(true), (T_TICKET + 0.15) * 1000);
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
            className="oeb-ticket"
            initial={reduce ? false : { opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.8, ease: LAND, delay: T_TICKET }}
          >
            {/* the rim only: the light is BeamOnce's, over it */}
            <BeamRing
              running={false}
              width={1.5}
              // the deck's ticket card is 8 round (ticketUi DECK_NEW_UI); the
              // ring sits 1.5px outside it, so its outer curve is 9.5
              radius={9.5}
              color="#49d495"
              core="#e8f7ef"
              track="#3a3d40"
              background="var(--oeb-face)"
              glow={6}
            >
              <StockTicket sides="toggle" />
            </BeamRing>
            {/* the Submit button's green (ticketUi: its rim #64b46e, its
                label #7ed68c as the head — the user, 2026-12-17: "keep it
                green align it with the color of the submit button"), with
                the broad soft bloom of their reference; the lap unchanged */}
            {beam && (
              <BeamOnce
                target=".beam"
                delay={0}
                run={BEAM_RUN_S}
                color="#64b46e"
                core="#7ed68c"
                glow={12}
                haloWidth={5}
              />
            )}
          </motion.div>
          {widget(BOTTOM.kind, "auto", 5)}
        </div>

        <div className="oeb-col">{RIGHT.map((w, i) => widget(w.kind, w.h, i + 2))}</div>
      </div>
    </div>
  );
}
