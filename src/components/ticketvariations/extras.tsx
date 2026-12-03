import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { MENU_MOTION, MENU_MOTION_REDUCED, portal } from "../shared/TicketControls";
import type { Attachment, Ticket } from "./useTicket";

/* Where the bracket and the special instructions are turned on:
   - add:     the live ticket's two "+" buttons
   - toggles: a line each, with a toggle
   - more:    toggles in a menu, off a more icon beside the symbol */
export type ExtrasAt = "add" | "toggles" | "more";

export const EXTRAS: { id: Attachment; title: string }[] = [
  { id: "bracket", title: "Bracket order" },
  { id: "special", title: "Special instructions" },
];

/** The toggle's drawing. What it sits in is the control. */
function Toggle({ on }: { on: boolean }) {
  const reduce = useReducedMotion();
  return (
    <span className="tv-toggle" data-on={on || undefined} aria-hidden="true">
      <motion.span
        initial={false}
        animate={{ x: on ? 12 : 0 }}
        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 600, damping: 38 }}
      />
    </span>
  );
}

/** One extra, its whole line the control. */
export function ToggleLine({ t, extra }: { t: Ticket; extra: (typeof EXTRAS)[number] }) {
  const on = t.has(extra.id);
  return (
    <button type="button" role="switch" aria-checked={on} className="tv-toggle-line" onClick={() => t.toggle(extra.id)}>
      {extra.title}
      <Toggle on={on} />
    </button>
  );
}

/** The trading ladder's more icon (TradingLadder, MoreIcon). */
function MoreIcon() {
  return (
    <svg width={14} height={14} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable={false}>
      <circle cx="8" cy="3.5" r="1.35" />
      <circle cx="8" cy="8" r="1.35" />
      <circle cx="8" cy="12.5" r="1.35" />
    </svg>
  );
}

/** Both extras in a menu. The tickets' own list, panel and motion, but it
    stays open on a pick: there are two to set. */
export function MoreMenu({ t }: { t: Ticket }) {
  const reduce = useReducedMotion();
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState({ top: 0, right: 0 });

  const items = () => [...(list.current?.querySelectorAll<HTMLButtonElement>("button") ?? [])];

  const show = () => {
    const r = trigger.current?.getBoundingClientRect();
    if (!r) return;
    setAt({ top: r.bottom + 4, right: document.documentElement.clientWidth - r.right });
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => items()[0]?.focus({ preventScroll: true }));
    const away = (e: Event) => {
      const n = e.target as Node;
      if (!list.current?.contains(n) && !trigger.current?.contains(n)) setOpen(false);
    };
    const gone = () => setOpen(false);
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("wheel", away, { capture: true, passive: true });
    addEventListener("resize", gone);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("wheel", away, true);
      removeEventListener("resize", gone);
    };
  }, [open]);

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="tv-more"
        aria-label="More order options"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => (open ? setOpen(false) : show())}
      >
        <MoreIcon />
      </button>
      {portal(
        <AnimatePresence>
          {open && (
            <motion.div
              ref={list}
              id={id}
              className="ob-dd-menu tv-more-menu"
              role="menu"
              aria-label="More order options"
              style={{ ...at, transformOrigin: "top right", transformPerspective: 800 }}
              onKeyDown={(e) => {
                const all = items();
                const i = all.indexOf(document.activeElement as HTMLButtonElement);
                const to = {
                  ArrowDown: (i + 1) % all.length,
                  ArrowUp: (i - 1 + all.length) % all.length,
                  Home: 0,
                  End: all.length - 1,
                }[e.key];
                if (to !== undefined) {
                  e.preventDefault();
                  all[to]?.focus();
                } else if (e.key === "Escape" || e.key === "Tab") {
                  e.preventDefault();
                  setOpen(false);
                  trigger.current?.focus();
                }
              }}
              {...(reduce ? MENU_MOTION_REDUCED : MENU_MOTION)}
            >
              {EXTRAS.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={t.has(e.id)}
                  className="ob-dd-item"
                  onClick={() => t.toggle(e.id)}
                >
                  {e.title}
                  <Toggle on={t.has(e.id)} />
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>,
      )}
    </>
  );
}
