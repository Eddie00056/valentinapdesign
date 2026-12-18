import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import "./beam-once.css";

/**
 * A beam that goes round a card ONCE, as the card arrives, and ends.
 *
 * BeamRing is a border with a light running round it for as long as it is
 * on; this is the arrival version, settled with the user on the order entry
 * beam piece (2026-12-17): the line draws out of a point, runs one lap on an
 * even ease-in-out ("starts too fast and then it finishes too slow" was the
 * ease-out), and closes back to a point as it slows ("it ends while the line
 * is thick"), coming to rest on the card's top-right corner ("it should
 * stop in the top right corner"). 4s ("lengthen the ending").
 *
 * It is an overlay, not a wrapper: drawn exactly over the card's own edge,
 * so it changes no layout and adds no second border. Put it inside a
 * positioned box; `target` picks the card in there to sit on (default: the
 * box itself), and its box and corner radius are measured from it.
 *
 * Plays on mount — mount it when the card appears (key it to replay).
 * Nothing at all under reduced motion.
 */
export function BeamOnce({
  target,
  delay = 0.15,
  run = 4,
  width = 1.5,
  color = "#49d495",
  core = "#e8f7ef",
  glow = 6,
  haloWidth,
  outset = 0,
}: {
  /** a selector, inside the positioned parent, for the card to go round */
  target?: string;
  /** seconds after mounting — let the card land first */
  delay?: number;
  /** seconds for the lap */
  run?: number;
  width?: number;
  color?: string;
  core?: string;
  /** the bloom's blur, px */
  glow?: number;
  /** the bloom ring's width before the blur, px (default: the line's) — wider
   *  for a broad, soft halo */
  haloWidth?: number;
  /** px outside the target's edge the ring sits (0: on the edge) */
  outset?: number;
}) {
  const el = useRef<HTMLSpanElement>(null);
  const [geo, setGeo] = useState<{
    l: number;
    t: number;
    w: number;
    h: number;
    r: string;
  } | null>(null);

  useLayoutEffect(() => {
    const me = el.current;
    const box = me?.parentElement;
    if (!me || !box) return;
    const card =
      (target ? box.querySelector<HTMLElement>(target) : null) ?? box;
    /* measured again whenever the card changes size: a card can grow while
       the light is going round it (on the homepage's chain loop, the second
       pick adds a leg to the ticket mid-lap) */
    const measure = () => {
      // the card's offset in the parent's own px: the on-screen difference,
      // scaled back by however the parent is scaled or zoomed on screen
      const bb = box.getBoundingClientRect();
      const cb = card.getBoundingClientRect();
      const k = bb.width ? box.offsetWidth / bb.width : 1;
      const l = (cb.left - bb.left) * k - box.clientLeft;
      const t = (cb.top - bb.top) * k - box.clientTop;
      const r = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0;
      setGeo({
        l: l - outset,
        t: t - outset,
        w: card.offsetWidth + outset * 2,
        h: card.offsetHeight + outset * 2,
        r: `${r + outset}px`,
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(card);
    return () => ro.disconnect();
  }, [target, outset]);

  /* Where the lap stops: the top-right corner. The arc's head sits at 92%
     of a turn (beam-once.css), and a conic gradient's angle is about the
     box's centre, from the top, clockwise — so the corner is atan(w / h)
     from the top, and the turn is one whole lap and on to it. */
  const end = geo
    ? 360 +
      (((((Math.atan2(geo.w, geo.h) * 180) / Math.PI - 0.92 * 360) % 360) +
        360) %
        360)
    : 0;

  const style = geo
    ? ({
        left: geo.l,
        top: geo.t,
        width: geo.w,
        height: geo.h,
        "--bo-r": geo.r,
        "--bo-w": `${width}px`,
        "--bo-end": `${end.toFixed(2)}deg`,
        "--bo-run": `${run}s`,
        "--bo-delay": `${delay}s`,
        "--bo-color": color,
        "--bo-core": core,
        "--bo-glow": `${glow}px`,
        "--bo-hw": `${haloWidth ?? width}px`,
      } as CSSProperties)
    : undefined;

  return (
    <span
      ref={el}
      className="beam-once"
      data-run={geo ? "" : undefined}
      style={style}
      aria-hidden="true"
    >
      {geo && (
        <>
          <span className="bo-halo">
            <span className="bo-ring">
              <span className="bo-arc" />
            </span>
          </span>
          <span className="bo-line">
            <span className="bo-ring">
              <span className="bo-arc" />
            </span>
          </span>
        </>
      )}
    </span>
  );
}
