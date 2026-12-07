import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { MENU_MOTION, MENU_MOTION_REDUCED } from "../shared/TicketControls";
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

  // opened by the trigger (focus into the list) or on its own (no focus)
  const byHand = useRef(false);
  /* drawn inside the ticket, under the trigger (2026-12-06: portalled to
     the page it stayed put while the deck brought the ticket in — "it
     kinda just stays on the page instead of appearing with the rest of
     the widget"); offsets against the quote row, its positioned parent */
  const place = () => {
    const b = trigger.current;
    const row = b?.offsetParent as HTMLElement | null;
    if (!b || !row) return false;
    setAt({ top: b.offsetTop + b.offsetHeight + 4, right: row.clientWidth - (b.offsetLeft + b.offsetWidth) });
    return true;
  };
  const show = () => {
    if (place()) setOpen(true);
  };

  /* open on arrival (the user, 2026-12-06: "make this one open by
     default") — after the first layout, so it lands under the trigger;
     no focus, so the deck's arrow keys stay the deck's */
  useEffect(() => {
    const t = window.setTimeout(() => {
      byHand.current = false;
      show();
    }, 120);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      if (byHand.current) items()[0]?.focus({ preventScroll: true });
    });
    const away = (e: Event) => {
      const n = e.target as Node;
      if (!list.current?.contains(n) && !trigger.current?.contains(n)) setOpen(false);
    };
    // a resize (the deck scaling its frame) moves it with the trigger
    const gone = () => place();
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
        onClick={() => {
          byHand.current = true;
          if (open) setOpen(false);
          else show();
        }}
      >
        <MoreIcon />
      </button>
      {(
        <AnimatePresence>
          {open && (
            <motion.div
              ref={list}
              id={id}
              className="ob-dd-menu tv-more-menu is-inline"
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
        </AnimatePresence>
      )}
    </>
  );
}
