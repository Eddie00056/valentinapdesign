import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { portal, Unroll } from "../shared/TicketControls";
import { FIELDS } from "./useTicket";
import type { Field, Ticket } from "./useTicket";

/* Three ways of saying what is wrong, over the same checks (useTicket):
   - banner: one banner over Sell / Buy, a line for each problem
   - field:  a banner inside the field it is about
   - icon:   an icon in the field, the message on hover or focus
   When an error shows follows the input field spec: live while typing,
   there until it is corrected, and Sell / Buy never disabled. */

/** The fractional flow's error mark (FractionalOrderFlow). */
export function ErrorIcon({ size = 14 }: { size?: number }) {
  return (
    <svg className="tv-err-icon" width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.9" stroke="currentColor" strokeWidth="1.2" />
      <path d="M8 4.6v4.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="8" cy="11.2" r="0.85" fill="currentColor" />
    </svg>
  );
}

/** Puts the caret in a field: its input, or the figure that opens one. */
function edit(stage: Element | null | undefined, name?: Field) {
  const at = stage?.querySelector(name ? `[data-field="${name}"]` : "[data-err]");
  const figure = at?.querySelector<HTMLElement>("button.ob-stepper-num");
  if (figure) figure.click();
  else at?.querySelector<HTMLInputElement>("input")?.focus();
}

/** Sell or Buy, pressed: on to the confirmation, or to the first problem. */
export function submit(t: Ticket, side: "buy" | "sell", from: Element) {
  if (t.submit(side)) return;
  const stage = from.closest(".ob-stage");
  // once the side's own errors are drawn
  requestAnimationFrame(() => requestAnimationFrame(() => edit(stage)));
}

/** A field that can be wrong. Always in the tree, so an error arriving or
    clearing never takes the caret out of it. */
export function Checked({ t, name, children }: { t: Ticket; name: Field; children: ReactNode }) {
  const id = useId();
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const error = t.errors[name];
  const tips = t.treatment === "icon";

  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [at, setAt] = useState<{ left?: number; right?: number; bottom: number }>({ bottom: 0 });
  const open = tips && !!error && (hover || focus);

  useEffect(() => {
    if (!open) return;
    const place = () => {
      const r = box.current?.getBoundingClientRect();
      const card = box.current?.closest(".wshell")?.getBoundingClientRect();
      if (!r || !card) return;
      // a field in the card's right half ends with its message, so a
      // sentence longer than the field stays over the card
      const right = r.left > card.left + card.width / 3;
      const bottom = innerHeight - r.top + 6;
      setAt(right ? { right: document.documentElement.clientWidth - r.right, bottom } : { left: r.left, bottom });
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setHover(false);
      setFocus(false);
    };
    place();
    addEventListener("scroll", place, true);
    addEventListener("resize", place);
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("scroll", place, true);
      removeEventListener("resize", place);
      removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={box}
      className="tv-f"
      data-field={name}
      data-err={error ? t.treatment : undefined}
      role="group"
      aria-describedby={error ? id : undefined}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
    >
      <div className="tv-f-row">
        {children}
        {error && tips && (
          <span className="tv-f-icon">
            <ErrorIcon />
          </span>
        )}
      </div>

      <AnimatePresence initial={false}>
        {error && t.treatment === "field" && (
          <Unroll key="strip">
            <div className="tv-strip" id={id} role="status">
              <ErrorIcon size={12} />
              {/* the fix alone where the field is narrow (a container query) */}
              <span className="tv-strip-full">{error.full}</span>
              <span className="tv-strip-short">{error.short}</span>
            </div>
          </Unroll>
        )}
      </AnimatePresence>

      {error && t.treatment !== "field" && (
        <span className="tv-sr" id={id}>
          {error.full}
        </span>
      )}

      {portal(
        <AnimatePresence>
          {open && (
            <motion.span
              className="ob-tip tv-tip"
              aria-hidden="true"
              style={at}
              initial={{ opacity: 0, y: reduce ? 0 : 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduce ? 0 : 3 }}
              transition={{ duration: 0.14, ease: [0.33, 1, 0.68, 1] }}
            >
              {error?.full}
            </motion.span>
          )}
        </AnimatePresence>,
      )}
    </div>
  );
}

/** Every problem in one place, over the buttons that met them. A line goes
    to its field. */
export function ErrorBanner({ t }: { t: Ticket }) {
  const box = useRef<HTMLDivElement>(null);
  const wrong = t.treatment === "banner" ? FIELDS.filter((f) => t.errors[f]) : [];
  return (
    <AnimatePresence initial={false}>
      {wrong.length > 0 && (
        // the footer's own gap, folded with it
        <Unroll key="banner" gap={10}>
          <div className="tv-banner" role="status" ref={box}>
            <AnimatePresence initial={false}>
              {wrong.map((f) => (
                <Unroll key={f}>
                  <button type="button" onClick={() => edit(box.current?.closest(".ob-stage"), f)}>
                    <ErrorIcon />
                    {t.errors[f]?.full}
                  </button>
                </Unroll>
              ))}
            </AnimatePresence>
          </div>
        </Unroll>
      )}
    </AnimatePresence>
  );
}
