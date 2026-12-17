import { useEffect, useLayoutEffect, useRef, useState } from "react";

/* The homepage's Questrade Pro card (the user, 2026-12-17: "completely
   replace the entire animation and have this one"): /work/order-entry-beam
   playing itself — the workspace's widgets settle, the order ticket lands in
   the middle and the beam goes round it once — in place of the chain-to-order
   loop (ChainLoop, which the case study still plays).

   A frame, as ChainLoop is: the piece is laid out for a screen, so it is
   drawn at a fixed size and scaled to the card. The page is opened
   VIEW_W wide so its workspace comes out about the card's old shape (the
   chain loop's ~1.8:1) — the side columns are fluid, the ticket is not —
   and the crop is the workspace frame exactly. The frame's own ground and
   rim go: the card's dark glass is the frame here. */

const SRC = "/work/order-entry-beam?embed&sym=HOOD&px=87.41";
/* the page's stage: 48 of padding round the frame (order-entry-beam.css) */
const PAD = 48;
const VIEW_W = 1218;
const FRAME_H = 620;
const VIEW_H = FRAME_H + PAD * 2;
const CROP = { x: PAD, y: PAD, w: VIEW_W - PAD * 2, h: FRAME_H };

const DRESS = `
html, body, html[data-embed], html[data-embed] body { background: transparent !important; }
.oeb-stage { min-height: 0 !important; }
.oeb-frame { background: none !important; box-shadow: none !important; }`;

export function OrderBeamLoop() {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [shown, setShown] = useState(false);
  /* no frame until hydrated: one in the server markup finishes loading
     before React attaches onLoad, and is never dressed or shown (the same
     trap ChainLoop notes) */
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setScale(e.contentRect.width / CROP.w),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={box}
      className="order-beam-loop"
      aria-hidden="true"
      style={{
        position: "relative",
        width: "100%",
        overflow: "hidden",
        aspectRatio: `${CROP.w} / ${CROP.h}`,
      }}
    >
      {mounted && (
        <iframe
          src={SRC}
          title="Order entry arriving in the workspace"
          tabIndex={-1}
          loading="eager"
          onLoad={(e) => {
            const d = e.currentTarget.contentDocument;
            if (d) {
              const s = d.createElement("style");
              s.textContent = DRESS;
              d.head.append(s);
            }
            setShown(true);
          }}
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: VIEW_W,
            height: VIEW_H,
            border: 0,
            background: "transparent",
            colorScheme: "normal",
            transformOrigin: "0 0",
            transform: `scale(${scale}) translate(${-CROP.x}px, ${-CROP.y}px)`,
            opacity: shown && scale ? 1 : 0,
            transition: "opacity 400ms ease",
            pointerEvents: "none",
          }}
        />
      )}
    </div>
  );
}
