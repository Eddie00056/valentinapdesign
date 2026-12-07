import { Fragment, useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plus, Unroll } from "../shared/TicketControls";
import { Close } from "../shared/WidgetShell";
import { ErrorBanner, ErrorIcon } from "./errors";
import { EXTRAS, MoreMenu, ToggleLine } from "./extras";
import type { ExtrasAt } from "./extras";
import { SHOW_EST, StockTicket } from "../stockticket/StockTicket";
import {
  Actions,
  ConditionField,
  LimitField,
  LossField,
  lossOf,
  Pill,
  ProfitField,
  profitOf,
  QtyField,
  SideToggle,
  SIDES_TOGGLE,
  StopField,
  TicketStage,
  TifField,
  TypeField,
  usePress,
} from "./parts";
import { money, useTicket } from "./useTicket";
import type { Attachment, Field, Start, Ticket } from "./useTicket";
import "./ticket-variations.css";

/* Variations on slide 32's stock ticket (the user, 2026-12-01). One order,
   one set of controls, a few ways of laying them out
   (3, live prices, 4, size first, and 5, a one-line bar, were turned down
   the same day), each then repeated with its errors showing (errors.tsx),
   on ?errors only.
   Local study: nothing here is used by the live ticket or the deck. */

/** The attachments. Added or from the menu, each is a section that can be
    closed; as toggles, its line stays and its fields open under it. */
function Extras({
  t,
  as: Cell,
  at,
  bracket,
}: {
  t: Ticket;
  as: typeof TopCell;
  at: ExtrasAt;
  bracket: ReactNode;
}) {
  const { tap, spring, reduce } = usePress();
  const fields = (id: Attachment) => (
    <div className="ob-params">
      {id === "special" ? (
        <Cell label="Condition">
          <ConditionField t={t} />
        </Cell>
      ) : (
        bracket
      )}
    </div>
  );

  if (at === "toggles")
    return (
      <div className="tv-toggles">
        {EXTRAS.map((e) => (
          <div key={e.id}>
            <ToggleLine t={t} extra={e} />
            <AnimatePresence initial={false}>
              {t.has(e.id) && (
                <Unroll key="fields">
                  <div className="ob-attach tv-toggle-fields">{fields(e.id)}</div>
                </Unroll>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    );

  const left = at === "add" ? EXTRAS.filter((e) => !t.has(e.id)) : [];
  return (
    <div className="st-attach-stack" data-at={at}>
      <AnimatePresence initial={false}>
        {EXTRAS.filter((e) => t.has(e.id)).map((e, i) => (
          <Unroll key={e.id} className="st-unroll" gap={i === 0 ? 1 : 0}>
            <div className="ob-attach" data-attach={e.id}>
              <div className="ob-attach-head">
                <span className="ob-attach-title" data-tone="neutral">
                  {e.title}
                </span>
                <motion.button
                  type="button"
                  className="ob-attach-x"
                  aria-label={`Remove ${e.title.toLowerCase()}`}
                  onClick={() => t.toggle(e.id)}
                  whileTap={tap}
                  transition={spring}
                >
                  <Close size={12} />
                </motion.button>
              </div>
              {fields(e.id)}
            </div>
          </Unroll>
        ))}
        {left.length > 0 && (
          <Unroll key="add" className="st-unroll">
            <div className="ob-add">
              <AnimatePresence initial={false} mode="popLayout">
                {left.map((e) => (
                  <motion.button
                    key={e.id}
                    type="button"
                    layout="position"
                    onClick={() => t.toggle(e.id)}
                    initial={reduce ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.12 } }}
                    whileTap={tap}
                    transition={spring}
                  >
                    <Plus size={14} />
                    {e.title}
                  </motion.button>
                ))}
              </AnimatePresence>
            </div>
          </Unroll>
        )}
      </AnimatePresence>
    </div>
  );
}

/** A field that takes its place sideways: its width opens, nothing scales. */
function Slide({ children }: { children: ReactNode }) {
  const { reduce } = usePress();
  const shut = { flexGrow: 0.0001, opacity: 0 };
  return (
    <motion.div
      className="tv-slide"
      initial={shut}
      animate={{ flexGrow: 1, opacity: 1 }}
      exit={shut}
      transition={
        reduce
          ? { duration: 0 }
          : { default: { type: "spring", stiffness: 500, damping: 45 }, opacity: { duration: 0.14, ease: "easeOut" } }
      }
    >
      <div className="tv-slide-in">{children}</div>
    </motion.div>
  );
}

/* ---- 1 and 6. a label with its field, not across from it ---- */

type CellProps = {
  label: string;
  /** What a bracket leg comes to, and which way. */
  est?: string;
  tone?: "up" | "down";
  /** A reading under the label, where there is room for one. */
  sub?: ReactNode;
  children: ReactNode;
};

const signed = (est: string, tone?: "up" | "down") => `${tone === "down" ? "−" : "+"}${est}`;

function TopCell({ label, est, tone, children }: CellProps) {
  return (
    // --label: the unit's trigger draws the label itself, where it has one
    <div className="tv-cell" style={{ "--label": JSON.stringify(label) } as CSSProperties}>
      <span className="tv-cell-k" aria-hidden="true">
        <span className="tv-cell-name">{label}</span>
        {SHOW_EST && est && <span data-tone={tone}>{signed(est, tone)}</span>}
      </span>
      {children}
    </div>
  );
}

/** The live ticket's line, for its copy with errors. */
function SideCell({ label, est, tone, sub, children }: CellProps) {
  const under = est ? (SHOW_EST ? <Reading k={`Est. ${label.toLowerCase()}`} v={est} /> : null) : sub;
  return (
    <div className="ob-line">
      <span className="ob-line-k">
        <span className="ob-line-label" data-tone={tone}>
          {label}
        </span>
        {under && <span className="ob-line-sub">{under}</span>}
      </span>
      {children}
    </div>
  );
}

const Reading = ({ k, v }: { k: string; v: string }) => (
  <span className="ob-sub">
    <span className="ob-sub-k">{k}</span>
    <span className="ob-sub-v">{v}</span>
  </span>
);

/** 1, 6 and the live ticket's copy: one ticket, its labels inside the
    fields, on top of them or beside them, in two columns or one. */
function Labelled({
  labels,
  columns = 2,
  start,
  extras = "add",
}: {
  labels: "inside" | "top" | "side";
  columns?: 1 | 2;
  start?: Start;
  extras?: ExtrasAt;
}) {
  const t = useTicket(start);
  const Cell = labels === "side" ? SideCell : TopCell;
  const unitAt = labels === "inside" ? "label" : "chip";
  // inside, the label's line is its unit's list alone (the user, 2026-12-01)
  const est = (v: string) => (labels === "inside" ? undefined : v);
  // the rows' own gap, which an arriving row opens with it
  const gap = labels === "top" ? 12 : 6;
  const stop = (
    <Cell label="Stop price">
      <StopField t={t} unitAt={unitAt} />
    </Cell>
  );
  const limit = (
    <Cell
      label="Limit price"
      sub={
        <>
          <Reading k="Bid" v={money(t.last - 0.01)} />
          <Reading k="Ask" v={money(t.last + 0.01)} />
        </>
      }
    >
      <LimitField t={t} unitAt={unitAt} />
    </Cell>
  );
  return (
    <TicketStage t={t} kind={labels}>
      <div className="st-body" data-columns={columns}>
        <div className="st-quote">
          <Pill t={t} />
          {extras === "more" && <MoreMenu t={t} />}
        </div>
        {SIDES_TOGGLE && <SideToggle t={t} />}
        <div className="ob-params">
          <div className="tv-pair">
            <Cell label={t.dollars ? "Amount" : "Quantity"}>
              <QtyField t={t} unitAt={unitAt} />
            </Cell>
            <Cell label="Order type">
              <TypeField t={t} />
            </Cell>
          </div>
          {columns === 1 ? (
            <AnimatePresence initial={false}>
              {t.wantsStop && (
                <Unroll key="stop" gap={gap}>
                  {stop}
                </Unroll>
              )}
              {t.wantsLimit && (
                <Unroll key="limit" gap={gap}>
                  {limit}
                </Unroll>
              )}
            </AnimatePresence>
          ) : (
            <AnimatePresence initial={false}>
              {t.type !== "Market" && (
                <Unroll key="px" gap={gap}>
                  <div className="tv-slides">
                    <AnimatePresence initial={false}>
                      {t.wantsStop && <Slide key="stop">{stop}</Slide>}
                      {t.wantsLimit && <Slide key="limit">{limit}</Slide>}
                    </AnimatePresence>
                  </div>
                </Unroll>
              )}
            </AnimatePresence>
          )}
          <Cell label="Duration">
            <TifField t={t} />
          </Cell>
        </div>
        <Extras
          t={t}
          as={Cell}
          at={extras}
          bracket={
            <div className="tv-pair">
              <Cell label="Profit" est={est(profitOf(t))} tone="up">
                <ProfitField t={t} unitAt={unitAt} />
              </Cell>
              <Cell label="Loss" est={est(lossOf(t))} tone="down">
                <LossField t={t} unitAt={unitAt} />
              </Cell>
            </div>
          }
        />
      </div>
      <div className="ob-foot">
        <ErrorBanner t={t} />
        <Actions t={t} />
      </div>
    </TicketStage>
  );
}

/* ---- horizontal: one row, its labels on top ---- */

/** One of a row's fields, coming and going in its own column. */
function Fade({ column, children }: { column: number; children: ReactNode }) {
  const { reduce } = usePress();
  return (
    <motion.div
      style={{ gridColumn: column, minWidth: 0 }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduce ? 0 : 0.14, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

/* Every field one length (the user, 2026-12-01): 148, the least that holds
   "Immediate or cancel" on one line. A price brings the gap before it. */
const PRICE_W = 148 + 6;

/** A price joining the row. Only its width moves: the card is as wide as
    what is in it, so it widens by the same amount on the same spring. */
function Join({ children }: { children: ReactNode }) {
  const { reduce } = usePress();
  const shut = { width: 0, opacity: 0 };
  return (
    <motion.div
      className="tv-join"
      initial={shut}
      animate={{ width: PRICE_W, opacity: 1 }}
      exit={shut}
      transition={
        reduce
          ? { duration: 0 }
          : { default: { type: "spring", stiffness: 500, damping: 45 }, opacity: { duration: 0.14, ease: "easeOut" } }
      }
    >
      <div style={{ width: PRICE_W, paddingLeft: 6 }}>{children}</div>
    </motion.div>
  );
}

/** One row that a price makes longer; only the bracket and the special
    instructions open under it (the user, 2026-12-01: "grow horizontally
    rather than vertically unless its a bracket or special instructions").
    With no room to the side, the prices open under it too. */
function Horizontal() {
  const t = useTicket();
  // the longest row (914) and the page's 24s; the css turns at the same width
  const room = useResize(() => innerWidth >= 962);
  const stop = (
    <TopCell label="Stop price">
      <StopField t={t} />
    </TopCell>
  );
  const limit = (
    <TopCell label="Limit price">
      <LimitField t={t} />
    </TopCell>
  );
  const { reduce, tap, spring } = usePress();
  return (
    <TicketStage t={t} kind="top tv-wide">
      <div className="st-body">
        <div className="st-quote">
          <Pill t={t} />
          <div className="tv-wide-add">
            {EXTRAS.map((e) => {
              const on = t.has(e.id);
              return (
                <motion.button
                  key={e.id}
                  type="button"
                  aria-expanded={on}
                  onClick={() => t.toggle(e.id)}
                  whileTap={tap}
                  transition={spring}
                >
                  <motion.span
                    initial={false}
                    animate={{ rotate: on ? 45 : 0 }}
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 34 }}
                  >
                    <Plus size={14} />
                  </motion.span>
                  {e.title}
                </motion.button>
              );
            })}
          </div>
        </div>
        <div className="tv-wide-row">
          <div className="tv-wide-cols tv-wide-line">
            {/* the horizontal one's toggle: small, first on the fields' line
                (the user, 2026-12-03: "a small toggle before quantity and
                keep them on the same line") — a label's room kept over it,
                empty, so it sits on the fields' line */}
            {SIDES_TOGGLE && (
              <div className="tv-cell tv-side-cell">
                <span className="tv-cell-k" aria-hidden="true">
                  <span className="tv-cell-name">{"\u00a0"}</span>
                </span>
                <SideToggle t={t} />
              </div>
            )}
            <TopCell label={t.dollars ? "Amount" : "Quantity"}>
              <QtyField t={t} />
            </TopCell>
            <TopCell label="Order type">
              <TypeField t={t} />
            </TopCell>
            <AnimatePresence initial={false}>
              {room && t.wantsStop && <Join key="stop">{stop}</Join>}
              {room && t.wantsLimit && <Join key="limit">{limit}</Join>}
            </AnimatePresence>
            <TopCell label="Duration">
              <TifField t={t} />
            </TopCell>
          </div>
          <Actions t={t} />
        </div>
        <AnimatePresence initial={false}>
          {!room && t.type !== "Market" && (
            <Unroll key="prices">
              <div className="tv-wide-cols tv-wide-more">
                <AnimatePresence initial={false}>
                  {t.wantsStop && (
                    <Fade key="stop" column={1}>
                      {stop}
                    </Fade>
                  )}
                  {t.wantsLimit && (
                    <Fade key="limit" column={2}>
                      {limit}
                    </Fade>
                  )}
                </AnimatePresence>
              </div>
            </Unroll>
          )}
          {(t.has("bracket") || t.has("special")) && (
            <Unroll key="extras">
              <div className="tv-wide-cols tv-wide-more">
                <AnimatePresence initial={false}>
                  {t.has("bracket") && (
                    <Fade key="take" column={1}>
                      <TopCell label="Profit">
                        <ProfitField t={t} />
                      </TopCell>
                    </Fade>
                  )}
                  {t.has("bracket") && (
                    <Fade key="loss" column={2}>
                      <TopCell label="Loss">
                        <LossField t={t} />
                      </TopCell>
                    </Fade>
                  )}
                  {t.has("special") && (
                    <Fade key="special" column={3}>
                      <TopCell label="Condition">
                        <ConditionField t={t} />
                      </TopCell>
                    </Fade>
                  )}
                </AnimatePresence>
              </div>
            </Unroll>
          )}
        </AnimatePresence>
      </div>
    </TicketStage>
  );
}

/* ---- 2. ledger: no boxes, every line is the control ---- */

/** `t` and `name` for a line that can be wrong: its icon sits by the label,
    so the values keep their one right edge. */
function Band({
  label,
  est,
  tone,
  t,
  name,
  children,
}: Omit<CellProps, "sub"> & { t?: Ticket; name?: Field }) {
  return (
    // --label: a unit switch drawn off the label (UnitMenu at="label")
    <div className="tv-band" style={{ "--label": JSON.stringify(label) } as CSSProperties}>
      <span className="tv-band-k" aria-hidden="true">
        <span className="tv-band-name">{label}</span>
        {SHOW_EST && est && <span data-tone={tone}>{signed(est, tone)}</span>}
        {name && t?.treatment === "icon" && t.errors[name] && <ErrorIcon />}
      </span>
      {children}
    </div>
  );
}

function Ledger({ start }: { start?: Start }) {
  const t = useTicket(start);
  const { reduce } = usePress();
  return (
    <TicketStage t={t} kind="ledger">
      <div className="st-quote">
        <Pill t={t} />
      </div>
      <Band t={t} name="qty" label={t.dollars ? "Amount" : "Quantity"}>
        {/* the unit off the label, a chevron beside it — not a switch at
            the right edge (the user, 2026-12-02) */}
        <QtyField t={t} unitAt="label" />
      </Band>
      <Band label="Order type">
        <TypeField t={t} />
      </Band>
      <AnimatePresence initial={false}>
        {t.wantsStop && (
          <Unroll key="stop">
            <Band t={t} name="stop" label="Stop price">
              <StopField t={t} unitAt="label" />
            </Band>
          </Unroll>
        )}
        {t.wantsLimit && (
          <Unroll key="limit">
            <Band t={t} name="limit" label="Limit price">
              <LimitField t={t} unitAt="label" />
            </Band>
          </Unroll>
        )}
      </AnimatePresence>
      <Band label="Duration">
        <TifField t={t} />
      </Band>
      {EXTRAS.map((e) => {
        const on = t.has(e.id);
        return (
          <div key={e.id}>
            {/* one line either way: its plus turns into the X that closes it */}
            <button type="button" className="tv-band tv-band-add" aria-expanded={on} onClick={() => t.toggle(e.id)}>
              {e.title}
              <motion.span
                className="tv-band-mark"
                initial={false}
                animate={{ rotate: on ? 45 : 0 }}
                transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 34 }}
              >
                <Plus size={14} />
              </motion.span>
            </button>
            <AnimatePresence initial={false}>
              {on && (
                <Unroll key="open">
                  {e.id === "special" ? (
                    <Band label="Condition">
                      <ConditionField t={t} />
                    </Band>
                  ) : (
                    <>
                      <Band t={t} name="take" label="Profit" est={profitOf(t)} tone="up">
                        <ProfitField t={t} />
                      </Band>
                      <Band t={t} name="loss" label="Loss" est={lossOf(t)} tone="down">
                        <LossField t={t} />
                      </Band>
                    </>
                  )}
                </Unroll>
              )}
            </AnimatePresence>
          </div>
        );
      })}
      <div className="ob-foot">
        <ErrorBanner t={t} />
        <Actions t={t} />
      </div>
    </TicketStage>
  );
}

/* ---- the page ---- */

/** The live ticket's layout, for what the live ticket itself does not do. */
const NowCopy = (p: { start?: Start; extras?: ExtrasAt }) => <Labelled labels="side" columns={1} {...p} />;

type Shown = { id: string; name: string; view: () => ReactNode };
type Step = { name: string; tickets: Shown[] };

/* How the design got to where it is (the user, 2026-12-01: "show the way
   the design changed"; "vertical vs horizontal first, then input field
   styling and then bracket order and special instructions"), a decision at
   a time, each ending on Now and the next one made on what it kept.
   Off the page: labels on top (<Labelled labels="top" />, with columns={1}
   for one column). */
const STEPS: Step[] = [
  {
    name: "1. Vertical vs horizontal",
    tickets: [
      { id: "wide", name: "Horizontal", view: () => <Horizontal /> },
      { id: "vertical", name: "Vertical (Now)", view: () => <StockTicket variant="cycle" /> },
    ],
  },
  {
    name: "2. Input field styling",
    tickets: [
      /* one column, as the other two (the user, 2026-12-02): the slide
         compares the fields themselves, so the layout is held equal */
      { id: "1", name: "Labels inside", view: () => <Labelled labels="inside" columns={1} /> },
      /* the final's fields, labels on the left, every chevron and icon taken
         out so only the label's place differs (the user, 2026-12-02) */
      { id: "plain", name: "Horizontal labels", view: () => <StockTicket variant="cycle" /> },
    ],
  },
  {
    name: "3. Bracket order and special instructions",
    tickets: [
      { id: "now-toggles", name: "Toggles", view: () => <NowCopy extras="toggles" /> },
      { id: "now-more", name: "More menu", view: () => <NowCopy extras="more" /> },
      { id: "now-add", name: "Now", view: () => <StockTicket variant="cycle" /> },
    ],
  },
  /* 2, second half (the user, 2026-12-02: "first slide … stacked versus
     table rows … label on top versus left aligned; then next slide its the
     table versus final") — kept last so step 3 keeps its number */
  {
    name: "2b. Input field styling",
    tickets: [
      /* (then back: the final's fields with a control taken outside — the
         user, 2026-12-02: "bring back the version that has the input fields
         but the controls outside") — the dropdowns inside, the unit's
         switch a chevron by the label (ticket-variations.css, "out") */
      { id: "out", name: "Split controls", view: () => <StockTicket variant="cycle" /> },
      { id: "now", name: "Now", view: () => <StockTicket variant="cycle" /> },
    ],
  },
  /* 5: the Buy and Sell buttons (the user, 2026-12-03: "the red is a
     variation where buy and sell are a toggle on top of the input fields
     and the CTA is a generic green submit"; green the final) — after 32,
     the bracket order */
  {
    name: "5. Buy and sell buttons",
    tickets: [
      { id: "side-toggle", name: "Side toggle", view: () => <StockTicket variant="cycle" sides="toggle" /> },
      { id: "now-sides", name: "Now", view: () => <StockTicket variant="cycle" sides="buttons" /> },
    ],
  },
];

/* One error is the same market order with too many shares; the second
   needs a price to be wrong, so two are a limit order. */
const ONE = { qty: 500 };
const TWO = { ...ONE, type: "Limit", limit: 120 } as const;

const withErrors = (id: string, name: string, start: Start): Step => ({
  name,
  tickets: [
    { id: `1-${id}`, name: "Labels inside", view: () => <Labelled labels="inside" start={start} /> },
    { id: `2-${id}`, name: "Ledger", view: () => <Ledger start={start} /> },
    { id: `now-${id}`, name: "Now", view: () => <NowCopy start={start} /> },
  ],
});

const ERROR_STEPS: Step[] = [
  withErrors("banner", "Banner", { treatment: "banner", ...ONE }),
  withErrors("banner2", "Banner, two errors", { treatment: "banner", ...TWO }),
  withErrors("field", "Banner inside the field", { treatment: "field", ...ONE }),
  withErrors("field2", "Banner inside the field, two errors", { treatment: "field", ...TWO }),
  withErrors("icon", "Icon inside, error on hover", { treatment: "icon", ...ONE }),
  withErrors("icon2", "Icon inside, error on hover, two errors", { treatment: "icon", ...TWO }),
];

/* The errors are put away for now (the user, 2026-12-01): ?errors brings
   them back. */
const SHOWN = new URLSearchParams(location.search).has("errors") ? [...STEPS, ...ERROR_STEPS] : STEPS;
const ALL = SHOWN.flatMap((s) => s.tickets);

/** The one ticket ?only= asks for. */
const read = () => {
  const only = new URLSearchParams(location.search).get("only");
  return ALL.find((x) => x.id === only);
};
const hrefFor = (id?: string) => {
  const q = new URLSearchParams(location.search);
  q.delete("frame");
  if (id) q.set("only", id);
  else q.delete("only");
  return `?${q}`;
};

/* Slide 32 draws its 304 card 414.5 wide, 307 down a 1920 × 1080 slide.
   One ticket at that size is a frame scaled up, not a zoomed ticket: Motion
   measures the height it opens a row to off the page, so under a zoom it
   overshoots by exactly that zoom, then snaps back. Inside a frame nothing
   is scaled. */
const slideScale = (w: Window) => Math.max(1, Math.min(w.innerWidth / 1920, w.innerHeight / 1080) * (414.5 / 304));
const slideTop = (w: Window) => Math.min(w.innerHeight * 0.2846, 307);

function useResize<T>(read: () => T) {
  const [value, setValue] = useState(read);
  useEffect(() => {
    const on = () => setValue(read());
    addEventListener("resize", on);
    return () => removeEventListener("resize", on);
  }, []);
  return value;
}

/** ← → as a step, unless the key is doing something in the ticket. */
function useArrows(onStep: (step: number) => void) {
  const latest = useRef(onStep);
  latest.current = onStep;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step || e.metaKey || e.altKey || e.defaultPrevented) return;
      if ((e.target as Element).closest?.("input, textarea, [role=dialog]")) return;
      latest.current(step);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
}

const STEP = "tv-step";

/* Each step in one row (the user, 2026-12-01: "side by side… make them
   smaller if needed"). The longest is step 1 with Horizontal at its full
   914: 914 + 24 + 304, the page's 24s and room for a scrollbar.
   A narrower window shows the board scaled to fit, in a frame (see
   slideScale); under 1024 its type would be too small, so the cards wrap. */
const BOARD = 1306;
const boardScale = () => (innerWidth < 1024 ? 1 : Math.min(1, innerWidth / BOARD));

const GO = "tv-go";

/** Every ticket. Inside its frame, a name opens on the page around it. */
function Board() {
  return (
    <main
      className="tv tv-all"
      onClick={(e) => {
        const a = (e.target as Element).closest<HTMLAnchorElement>("a[data-go]");
        if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        parent.dispatchEvent(new CustomEvent(GO, { detail: a.dataset.go }));
      }}
    >
      {SHOWN.map((step) => (
        <section key={step.name} className="tv-row">
          <h2>{step.name}</h2>
          <div className="tv-grid">
            {step.tickets.map((x) => (
              <div key={x.id} className="tv-one" data-id={x.id}>
                <h3>
                  <a data-go={x.id} href={hrefFor(x.id)} target="_top">
                    {x.name}
                  </a>
                </h3>
                {x.view()}
              </div>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}

/** A page of this study at another size, with nothing inside it scaled. */
function Scaled({ src, title, scale }: { src: string; title: string; scale: number }) {
  return (
    <div className="tv-stage">
      <iframe
        key={src}
        title={title}
        src={src}
        style={{ width: `${100 / scale}%`, height: `${100 / scale}%`, transform: `scale(${scale})` }}
      />
    </div>
  );
}

/** One step as a slide of the presentation shows it (?step=1…3): its tickets
    at slide 32's scale, under the deck's captions. The deck draws the title
    and the shadows. */
/* the design that shipped, in each step (the user, 2026-12-01: "i want the
   people seeing this to quickly understand which design won … NOW is the
   design that i went with") */
const CHOSEN = new Set(["vertical", "now", "now-add", "now-sides"]);
/* why each design set aside didn't work, in the chip beside its name — a
   few words someone reading the deck alone can follow (the user,
   2026-12-02; the reasons are the user's own, from the walkthrough) */
const WHY: Record<string, string> = {
  wide: "Too wide for the workspace",
  /* 28's reasons arrive with its two tests instead (FIELDS_TEST below) */
  // slide 30, in the user's words (2026-12-02)
  "now-toggles": "Increases widget height",
  "now-more": "Requires additional clicks",
};

/* Storytelling on the slides (the user, 2026-12-01: "reduce some of the
   information … make it easier for the viewers to understand the decisions
   behind the structures"): the quote holds still, the repeated values sit
   back, and on each slide everything but the part being decided fades —
   26 the shape, 27 the input fields, 28 bracket order + special
   instructions. ticket-variations.css, [data-focus]. */
/* Slide 26 as workspaces (the user, 2026-12-02): each design sits in a
   workspace of other widgets, drawn as plain boxes (Bar.png: #49D495, 30%
   fill, solid 1px rim). Focusing one pushes the other off the slide and the
   focused one takes the row; the boxes are placed off the live ticket's
   size, so as it grows (an order type, the bracket) the widgets next to it
   move — the adjacent-widget behaviour of the workspace flows. Page px:
   the box's inner area is the row (1318) less its padding. */
const WS_P = 22 / 1.3636;
const WS_W = 1318 - 2 * WS_P;
const WS_H = 498 - 2 * WS_P;
const WS_G = 12;
type R = [number, number, number, number];
function wsLayout(kind: string, tw: number, th: number): R[] {
  const W = WS_W, g = WS_G;
  /* the same eight widgets in both, so switching designs moves each one
     from its place to its new one (k ↔ k); rows run on below the box —
     the workspace scrolls */
  if (kind === "wide") {
    /* horizontal: one widget beside the ticket on its row (squeezed as the
       ticket widens), every row under it pushed down as it grows */
    const c = (W - 2 * g) / 3;
    /* the widget beside it, once the ticket leaves it too little room (Stop
       limit), wraps to the next line instead of squeezing — and every row
       under it moves down to make room (the user, 2026-12-02) */
    const room = W - tw - g;
    const wrap = room < 400;
    const y0 = th + g;
    const y1 = wrap ? y0 + 200 + g : th + g;
    const y2 = y1 + 300 + g, y3 = y2 + 260 + g;
    const half = (W - g) / 2;
    return [
      wrap ? [0, y0, half, 200] : [tw + g, 0, room, th],
      [0, y1, c * 1.3, 300],
      [c * 1.3 + g, y1, c * 0.9, 300],
      [c * 2.2 + 2 * g, y1, W - c * 2.2 - 2 * g, 300],
      [0, y2, half, 260],
      [half + g, y2, half, 260],
      [0, y3, W * 0.35, 260],
      [W * 0.35 + g, y3, W * 0.65 - g, 260],
    ];
  }
  /* vertical: the ticket keeps a column — the two columns beside it never
     move; only what is under it is pushed down as it grows */
  const x = tw + g;
  const R = W - x;
  const a = (R - g) * 0.55;
  const b = R - a - g;
  return [
    [x, 0, a, 210],
    [0, th + g, tw, 300],
    [x, 210 + g, a, 300],
    [x + a + g, 0, b, 290],
    [0, th + g + 300 + g, tw, 260],
    [x + a + g, 290 + g, b, 300],
    [x, 210 + g + 300 + g, a, 260],
    [x + a + g, 290 + g + 300 + g, b, 260],
  ];
}
/* the focused workspace's widgets, for the other design to start from when
   the deck switches between them in place */
const wsLast: { kind: string; rects: R[] } = { kind: "", rects: [] };
function WsBoxes({ kind, on, ver = "" }: { kind: string; on: boolean; ver?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const own = useRef<R[]>([]);
  const [rects, setRects] = useState<R[]>([]);
  const [still, setStill] = useState(false);
  useEffect(() => {
    const box = ref.current?.parentElement;
    const tk = box?.firstElementChild as HTMLElement | null;
    if (!box || !tk) return;
    const run = () => {
      box.style.setProperty("--tw", `${tk.offsetWidth}px`);
      own.current = wsLayout(kind, tk.offsetWidth, tk.offsetHeight);
      setRects(own.current);
    };
    const ro = new ResizeObserver(run);
    ro.observe(tk);
    run();
    return () => ro.disconnect();
    // `ver`: the ticket was swapped for another (errors, a reset) — watch it
  }, [kind, ver]);
  // focused after the other design: start on its places, then move
  useEffect(() => {
    // every focus, and every return to the row, starts at the top
    const box = ref.current?.parentElement;
    if (box) box.scrollTop = 0;
    if (!on) return;
    if (wsLast.kind && wsLast.kind !== kind && wsLast.rects.length) {
      setStill(true);
      setRects(wsLast.rects);
      let f2 = 0;
      const f1 = requestAnimationFrame(() => {
        f2 = requestAnimationFrame(() => {
          setStill(false);
          setRects(own.current);
        });
      });
      return () => {
        cancelAnimationFrame(f1);
        cancelAnimationFrame(f2);
      };
    }
  }, [on, kind]);
  useEffect(() => {
    if (on && !still) {
      wsLast.kind = kind;
      wsLast.rects = rects;
    }
  }, [on, still, rects, kind]);
  return (
    <div ref={ref} className={`tv-ws${still ? " is-still" : ""}`} aria-hidden="true">
      {rects.map((r, i) => (
        <i
          key={i}
          style={{ left: WS_P + r[0], top: WS_P + r[1], width: r[2], height: r[3], opacity: r[2] < 48 ? 0 : undefined, ["--i" as any]: i }}
        />
      ))}
    </div>
  );
}

/* where each box sits in the row before a click (page px; the row is 1318,
   its boxes 18 apart): 26's two, 27's three */
const WS_BASE: Record<string, [number, number]> = {
  wide: [0, 964],
  vertical: [982, 336],
  "1": [0, 427.33],
  "2": [445.33, 427.33],
  now: [890.67, 427.33],
};

/* Slide 27's story (the user, 2026-12-02): on arrival the three designs;
   its one click takes all three from Market to Stop limit at the same time
   ("let them all switch to stop limit at the same time"). No bracket, no
   focus on one. Driven on the live tickets' own controls, the order
   type menu kept out of sight: each menu opens and is picked from in a
   few ms (it lives on the body, one at a time), so the three change within
   ~0.15s — as one. */
/* click 1 changes all three; then each brought forward in turn, to talk
   about it (the user, 2026-12-02: "once change i will briefly talk about
   each version so lets go back to highlighting each one at a time") */
/* 28 as two tests (the user, 2026-12-02: "there was no design system …
   compactness … then the fields themselves: multiple component types,
   what's the most coherent way of showing them"): click 1 measures each
   widget (compact), click 2 names its control types (coherent), click 3
   takes all three to Stop limit (it scales). No box brought forward. */
/* the units a hidden switch moves between (StockTicket's UNITS, LEG_UNITS) */
const UNIT_SETS = [["Shares", "Dollars"], ["Dollar amount", "Percentage"]] as const;
const CHECK_SVG = '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2 5 8.6 9.5 3.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
let unitMenuOff: (() => void) | null = null;
function closeUnitMenu() {
  document.querySelectorAll(".tv-unit-menu").forEach((m) => m.remove());
  unitMenuOff?.();
  unitMenuOff = null;
}
const FIELDS_PICK = [-1, -1, -1];
/* the names a reader can follow, and each one's verdict with its test */
const FIELDS_NAME: Record<string, string> = { "1": "Stacked fields", "2": "Table rows", out: "Split controls", now: "Final" };
// 2a compares where the label sits (the user, 2026-12-02: "top or horizontal")
const FIELDS_NAME_A: Record<string, string> = { "1": "Top labels", plain: "Horizontal labels" };
/* 28's headers in place of chips (the user, 2026-12-02): the design's
   status, its name, what it prioritized — [eyebrow, title, line, chosen] */
const FIELDS_HEAD: Record<number, Record<string, [string, string, string, boolean]>> = {
  1: {
    "1": ["Exploration 01", "Vertical labels", "Prioritizing individual field clarity", false],
    plain: ["Selected direction", "Horizontal labels", "Prioritizing rapid scanning and information density", true],
  },
  // 26 and 31 the same (the user, 2026-12-02; the wording drafted from
  // the reasons the user gave)
  0: {
    wide: ["", "Horizontal layout", "Spans the full width, pushing other widgets aside.", false],
    vertical: ["", "Vertical layout", "Fits a single column of the workspace.", true],
  },
  // 31: a verdict line between the chip and its description (the user,
  // 2026-12-02) — [verdict, name, description, chosen]
  2: {
    // (the short lines only, as 28/29's — the user, 2026-12-02)
    "now-toggles": ["", "Inline toggles", "High visibility, limited scalability", false],
    "now-more": ["", "Overflow menu", "Compact, less discoverable", false],
    "now-add": ["", "Progressive disclosure", "Visible, accessible and adaptable", true],
  },
  // the Buy and Sell slide (the user's wording, 2026-12-03)
  4: {
    "side-toggle": ["", "Embedded selection", "Defining trade intent before execution", false],
    "now-sides": ["", "Dedicated actions", "Defining trade intent at execution", true],
  },
  // 29 the same (the user, 2026-12-02)
  3: {
    out: ["", "Distributed controls", "Actions are separated from the values they modify.", false],
    now: ["", "Integrated controls", "A consistent interaction pattern across input types.", true],
  },
};
// per slide: 2a (index 1) the compact test, 2b (index 3) the coherent one
const FIELDS_TEST: Record<number, Record<string, [number, string]>> = {
  // static from arrival (the user, 2026-12-02: "keep the chip static")
  1: { "1": [0, "Too tall for a compact widget"] },
  // static, plain words (the user, 2026-12-02)
  /* the user's point (2026-12-02): in Table rows a control sits by the label
     sometimes (the unit chevrons), by the value other times (order type);
     in Final every one lives inside its field */
  // framed as fields-as-controls (the user, 2026-12-02)
  3: { out: [0, "Controls sit around the field"], now: [0, "The field is the control"] },
};
/* click 1 and 2's marks on one ticket: its height (a measure beside it)
   and its controls (each one's real edge, dashed) — read off the live
   ticket, kept in step as it grows */
function FieldMarks({ measure, tags }: { measure: boolean; tags: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [m, setM] = useState<{ x: number; top: number; h: number; tags: { x: number; y: number; w: number; h: number }[] } | null>(null);
  useEffect(() => {
    const box = ref.current?.parentElement;
    const tk = box?.firstElementChild as HTMLElement | null;
    if (!box || !tk) return;
    const run = () => {
      const b = box.getBoundingClientRect();
      const r = tk.getBoundingClientRect();
      /* coherent: every control's real edge, dashed — where the design
         already draws one it lands on it; where it doesn't (Table rows),
         it shows what you couldn't see. The outermost fields only. */
      const ctls = [...tk.querySelectorAll<HTMLElement>(".ob-field, button.ob-field, input")].filter(
        (e) => !e.parentElement?.closest(".ob-field") && e.getBoundingClientRect().width > 20,
      );
      const out = ctls.map((e) => {
        const cr = e.getBoundingClientRect();
        return { x: cr.left - b.left, y: cr.top - b.top, w: cr.width, h: cr.height };
      });
      setM({ x: r.right - b.left + 10, top: r.top - b.top, h: r.height, tags: out });
    };
    const ro = new ResizeObserver(run);
    ro.observe(tk);
    run();
    const t = window.setTimeout(run, 400);
    return () => {
      ro.disconnect();
      clearTimeout(t);
    };
  }, []);
  return (
    <div ref={ref} className="tv-marks" aria-hidden="true">
      {m && (
        <>
          <div className={`tv-measure${measure ? " is-on" : ""}`} style={{ left: m.x, top: m.top, height: m.h }}>
            <span>{Math.round(m.h)} px</span>
          </div>
          {m.tags.map((g, k) => (
            <i key={k} className={`tv-ctl${tags ? " is-on" : ""}`} style={{ left: g.x, top: g.y, width: g.w, height: g.h, ["--d" as any]: k }} />
          ))}
        </>
      )}
    </div>
  );
}
/* a click back, which starts the tickets over, stops a sequence still
   running — `fieldsGen` moves on */
let fieldsGen = 0;
function driveFields(main: HTMLElement | null) {
  if (!main) return;
  const g = fieldsGen;
  const secs = [...main.querySelectorAll<HTMLElement>(".tv-one")];
  const root = document.documentElement;
  root.classList.add("tv-quiet");
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  (async () => {
    // a beat after the click, so the deck's own step has landed first
    await wait(350);
    for (const sec of secs) {
      if (g !== fieldsGen) break;
      const b = [...sec.querySelectorAll<HTMLElement>("button")].find((e) => e.textContent?.trim() === "Market");
      if (!b) continue;
      /* the field keeps its resting look while its menu is worked — no
         flash of the open (selected) state; only the new rows growing in
         show (the user, 2026-12-02: "that animation is distracting") */
      const chev = b.querySelector<HTMLElement>(".ob-chevron");
      const rest = getComputedStyle(b).background;
      const cs = chev && getComputedStyle(chev);
      b.style.setProperty("background", rest, "important");
      if (chev && cs) {
        chev.style.setProperty("opacity", cs.opacity, "important");
        chev.style.setProperty("color", cs.color, "important");
      }
      b.click();
      await wait(30);
      const m = [...document.querySelectorAll(".ob-dd-menu")].pop();
      [...(m?.querySelectorAll<HTMLElement>("[role=option]") ?? [])].find((e) => e.textContent?.trim() === "Stop limit")?.click();
      b.blur();
      await wait(10);
      window.setTimeout(() => {
        b.style.removeProperty("background");
        chev?.style.removeProperty("opacity");
        chev?.style.removeProperty("color");
      }, 300);
    }
    await wait(400);
    root.classList.remove("tv-quiet");
  })();
}

/* Slide 27 by keyboard (the user, 2026-12-03): six clicks — the horizontal
   design brought forward, then Market → Limit → Stop limit on it; then the
   vertical one, and the same three on it. Each change is made on the live
   ticket, so it grows as it would and the workspace around it moves. */
const WS_PICK = (f: number) => (f <= 0 ? -1 : f <= 3 ? 0 : 1);
const WS_TYPE = ["Market", "Limit", "Stop limit"] as const;
const ORDER_TYPES = ["Market", "Limit", "Stop", "Stop limit"];
/** Set one ticket's order type by working its own menu, out of sight. */
async function setTypeOn(sec: Element | undefined, to: string) {
  if (!sec) return;
  const b = [...sec.querySelectorAll<HTMLElement>("button")].find((e) => ORDER_TYPES.includes(e.textContent?.trim() ?? ""));
  if (!b || b.textContent?.trim() === to) return;
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const root = document.documentElement;
  root.classList.add("tv-quiet");
  // the field keeps its resting look while its menu is worked (driveFields)
  const chev = b.querySelector<HTMLElement>(".ob-chevron");
  const rest = getComputedStyle(b).background;
  const cs = chev && getComputedStyle(chev);
  b.style.setProperty("background", rest, "important");
  if (chev && cs) {
    chev.style.setProperty("opacity", cs.opacity, "important");
    chev.style.setProperty("color", cs.color, "important");
  }
  b.click();
  await wait(30);
  const m = [...document.querySelectorAll(".ob-dd-menu")].pop();
  [...(m?.querySelectorAll<HTMLElement>("[role=option]") ?? [])].find((e) => e.textContent?.trim() === to)?.click();
  b.blur();
  await wait(300);
  b.style.removeProperty("background");
  chev?.style.removeProperty("opacity");
  chev?.style.removeProperty("color");
  root.classList.remove("tv-quiet");
}

function DeckStep({ step }: { step: Step }) {
  const idx = STEPS.indexOf(step);
  // 26 only: 27 keeps its single widgets (the user, 2026-12-02)
  const ws = idx === 0;
  // the price stops walking: one timer for the page (priceHub), cleared
  useEffect(() => {
    const stop = () => {
      const hub = (window as any).__pxHub;
      if (hub) clearInterval(hub.timer);
    };
    stop();
    const t = [200, 800, 2000].map((ms) => window.setTimeout(stop, ms));
    return () => t.forEach(clearTimeout);
  }, []);
  /* 0: every box; 1…n: that box brought forward, the rest back — the deck
     says which ("deck-build"), as on the micro-interactions slide */
  const [focus, setFocus] = useState(0);
  // the click it came from, so a switch between designs happens in place
  const [from, setFrom] = useState(0);
  /* slide 27: in a switch between the two designs (data-swap) — set when
     the design changes in place, kept while the clicks stay on it (an
     order type), so its widgets don't replay their way in */
  const [wsSwap, setWsSwap] = useState(false);
  useEffect(() => {
    const on = (e: Event) =>
      setFocus((f) => {
        const n = (e as CustomEvent<number>).detail || 0;
        if (n !== f) setFrom(f);
        if (!f || !n) setWsSwap(false);
        else if (WS_PICK(f) !== WS_PICK(n)) setWsSwap(true);
        return n;
      });
    window.addEventListener("deck-build", on);
    return () => window.removeEventListener("deck-build", on);
  }, []);
  // the box a click brings forward (27: none on 4 and 5 — all three act)
  // (30, step index 3, now brings each design forward in turn, as 32 —
  // the user, 2026-12-03: "show both but then allow me to focus on one at
  // a time"; its Stop limit click dropped)
  const fields = idx === 1;
  const pick = !focus ? -1 : fields ? FIELDS_PICK[focus - 1] ?? -1 : ws ? WS_PICK(focus) : focus - 1;
  const swap = ws && wsSwap;
  /* 27: how far the tickets have been taken (0 as they are, 1 Stop limit,
     2 + bracket); a click back below that starts them over (remount) and
     takes them to where the click is */
  const want = 0;
  const have = useRef(0);
  const [rk, setRk] = useState(0);
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (idx !== 3) return;
    if (want < have.current) {
      // stop whatever is still playing, start the tickets over
      fieldsGen++;
      document.documentElement.classList.remove("tv-quiet");
      have.current = 0;
      setRk((k) => k + 1);
      return;
    }
    if (want > have.current) {
      have.current = want;
      driveFields(mainRef.current);
    }
  }, [want, rk]);
  /* 29's "Split controls": its unit chevron by the label is live — a click
     on the label works the field's own (hidden) unit switch (the user,
     2026-12-02: "make them interactive") */
  useEffect(() => {
    if (idx !== 3) return;
    const offs: (() => void)[] = [];
    const wire = () => {
      offs.splice(0).forEach((f) => f());
      mainRef.current?.querySelectorAll<HTMLElement>('.tv-one[data-id="out"] .ob-line').forEach((line) => {
        const chip = line.querySelector<HTMLElement>(".ob-cycle-chip");
        const label = line.querySelector<HTMLElement>(".ob-line-label");
        if (!chip || !label) return;
        /* a dropdown, not a switch (the user, 2026-12-03: "clicking on the
           quantity chevron should trigger a dropdown") — the shared menu's
           look (.ob-dd-menu), under the label; picking the other unit
           works the field's own (hidden) switch */
        const go = (ev: Event) => {
          ev.stopPropagation();
          if (document.querySelector(".tv-unit-menu")) return closeUnitMenu();
          const now = /: (.+)\. Click to switch$/.exec(chip.getAttribute("aria-label") ?? "")?.[1] ?? "";
          const opts = (UNIT_SETS.find((u) => u.includes(now)) ?? [now]) as readonly string[];
          const r = label.getBoundingClientRect();
          const m = document.createElement("div");
          m.className = "ob-dd-menu tv-unit-menu";
          m.setAttribute("role", "listbox");
          m.style.left = `${r.left - 10}px`;
          m.style.top = `${r.bottom + 6}px`;
          for (const o of opts) {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "ob-dd-item";
            b.setAttribute("role", "option");
            b.setAttribute("aria-selected", String(o === now));
            b.innerHTML = `<span>${o}</span>${o === now ? CHECK_SVG : ""}`;
            b.addEventListener("click", () => {
              closeUnitMenu();
              if (o !== now) chip.click();
            });
            m.appendChild(b);
          }
          document.body.appendChild(m);
          label.setAttribute("data-menu", "");
          const away = (e: Event) => {
            if (!m.contains(e.target as Node) && e.target !== label) closeUnitMenu();
          };
          const key = (e: KeyboardEvent) => e.key === "Escape" && closeUnitMenu();
          document.addEventListener("pointerdown", away, true);
          document.addEventListener("keydown", key, true);
          unitMenuOff = () => {
            document.removeEventListener("pointerdown", away, true);
            document.removeEventListener("keydown", key, true);
            label.removeAttribute("data-menu");
          };
        };
        label.style.cursor = "pointer";
        label.addEventListener("click", go);
        offs.push(() => label.removeEventListener("click", go));
      });
    };
    const t = [300, 1200].map((ms) => window.setTimeout(wire, ms));
    // the lines change as the ticket does (a unit's field swaps): re-wire
    const mo = new MutationObserver(() => wire());
    const out = mainRef.current?.querySelector('.tv-one[data-id="out"]');
    if (out) mo.observe(out, { childList: true, subtree: true });
    return () => {
      t.forEach(clearTimeout);
      mo.disconnect();
      offs.forEach((f) => f());
      closeUnitMenu();
    };
  }, [idx, rk]);
  // slide 27: each click's order type on the design in front (all back to
  // Market with none in front)
  useEffect(() => {
    if (!ws) return;
    const secs = [...(mainRef.current?.querySelectorAll(".tv-one") ?? [])];
    if (!focus) {
      secs.forEach((sec) => void setTypeOn(sec, "Market"));
      return;
    }
    // a beat after the click, so the deck's own step has landed first
    const t = window.setTimeout(() => void setTypeOn(secs[WS_PICK(focus)], WS_TYPE[(focus - 1) % 3]), 350);
    return () => clearTimeout(t);
  }, [focus, ws]);
  return (
    <main ref={mainRef} className="tv tv-deck" data-focus={idx + 1} data-ws={ws ? "" : undefined} data-swap={swap ? "" : undefined}>
      {/* one row, every box the size of the largest (the user, 2026-12-01:
          "the sizes of the containers are all over the place") */}
      <div className="tv-row">
      {step.tickets.map((x, i) => {
        // 2a: horizontal labels win the compact test — its chip green
        const won = CHOSEN.has(x.id) || (idx === 1 && x.id === "plain");
        const base = WS_BASE[x.id];
        return (
          /* the chip outside, above its box: the icon and the design's name
             (the user, 2026-12-01: "within the chip will be ICON + label") */
          <section
            key={x.id}
            className="tv-one"
            data-id={x.id}
            data-pick={focus && pick >= 0 ? (i === pick ? "on" : "off") : undefined}
            data-side={focus && i !== pick ? (i < pick ? "before" : "after") : undefined}
            style={ws && base ? ({ "--l": `${base[0]}px`, "--w": `${base[1]}px` } as CSSProperties) : undefined}
          >
            {FIELDS_HEAD[idx]?.[x.id] ? (
              <header className={`tv-head${FIELDS_HEAD[idx][x.id][3] ? " is-won" : ""}`}>
                {/* the status as the explorations' chip (the user: "use the chips though") */}
                <p className={`tv-chip ${FIELDS_HEAD[idx][x.id][3] ? "is-won" : "is-lost"}`}>
                  <svg viewBox="0 0 12 12" aria-hidden="true">
                    {FIELDS_HEAD[idx][x.id][3] ? <path d="M2.2 6.4 4.9 9 9.8 3.4" /> : <path d="M3 3l6 6M9 3 3 9" />}
                  </svg>
                  {/* the name alone (the user, 2026-12-02: the status words removed) */}
                  {FIELDS_HEAD[idx][x.id][1]}
                </p>
                {/* 31's verdict, bold, when it has one */}
                {idx === 2 && FIELDS_HEAD[idx][x.id][0] && <h3 className="tv-head-t">{FIELDS_HEAD[idx][x.id][0]}</h3>}
                <p className="tv-head-d">{FIELDS_HEAD[idx][x.id][2]}</p>
              </header>
            ) : (
            <h2 className={`tv-chip ${won ? "is-won" : "is-lost"}`}>
              <svg viewBox="0 0 12 12" aria-label={won ? "Chosen" : "Not chosen"} role="img">
                {won ? <path d="M2.2 6.4 4.9 9 9.8 3.4" /> : <path d="M3 3l6 6M9 3 3 9" />}
              </svg>
              {/* the chosen design's chip says Final (the user, 2026-12-02:
                  "everywhere we have now as a chip lets change to final") */}
              {fields ? (idx === 1 ? FIELDS_NAME_A[x.id] : FIELDS_NAME[x.id]) ?? x.name : x.name.replace(/\s*\(Now\)$/, "").replace(/^Now$/, "Final")}
              {fields
                ? FIELDS_TEST[idx][x.id] && focus >= FIELDS_TEST[idx][x.id][0] && <span className="tv-chip-why">{FIELDS_TEST[idx][x.id][1]}</span>
                : WHY[x.id] && <span className="tv-chip-why">{WHY[x.id]}</span>}
            </h2>
            )}
            <div className="tv-box">
              <Fragment key={rk}>{x.view()}</Fragment>
              {ws && <WsBoxes kind={x.id} on={i === pick} />}
              {/* (28's height measure removed — the user, 2026-12-02: "i dont
                  need this treatment"; its click now only gives the verdict) */}
              {/* (29's outlines and Stop limit click removed: static now) */}
            </div>
          </section>
        );
      })}
      </div>
    </main>
  );
}

/** What the frame holds: the ticket alone, at its own size. */
function Framed({ view, id }: { view: ReactNode; id: string }) {
  const top = useResize(() => slideTop(parent) / slideScale(parent));
  useArrows((step) => parent.dispatchEvent(new CustomEvent(STEP, { detail: step })));
  return (
    <main className="tv tv-framed" style={{ paddingTop: top }}>
      <div className="tv-one" data-id={id}>
        {view}
      </div>
    </main>
  );
}

function Single({ ticket }: { ticket: Shown }) {
  const scale = useResize(() => slideScale(window));
  const step = SHOWN.find((s) => s.tickets.includes(ticket)) ?? SHOWN[0];
  return (
    <main className="tv-single">
      <Scaled src={`${hrefFor(ticket.id)}&frame`} title={`${step.name}, ${ticket.name}`} scale={scale} />
      <nav className="tv-nav" aria-label="Variations">
        {/* the steps, then what this one tried */}
        <div>
          <a data-go="" href={hrefFor()}>
            All
          </a>
          {SHOWN.map((s) => {
            const first = s.tickets[0].id;
            return (
              <a key={first} data-go={first} href={hrefFor(first)} aria-current={s === step ? "step" : undefined}>
                {s.name}
              </a>
            );
          })}
        </div>
        <div>
          {step.tickets.map((x) => (
            <a key={x.id} data-go={x.id} href={hrefFor(x.id)} aria-current={x === ticket ? "page" : undefined}>
              {x.name}
            </a>
          ))}
        </div>
      </nav>
    </main>
  );
}

function Pages() {
  const [one, setOne] = useState(read);

  const go = (id?: string) => {
    history.pushState(null, "", hrefFor(id));
    setOne(read());
  };
  /* through the steps, in order */
  const step = (by: number) => {
    const now = read();
    if (now) go(ALL[(ALL.indexOf(now) + by + ALL.length) % ALL.length].id);
  };
  useArrows(step);
  const board = useResize(boardScale);

  useEffect(() => {
    const onPop = () => setOne(read());
    const onGo = (e: Event) => go((e as CustomEvent<string>).detail);
    const onStep = (e: Event) => step((e as CustomEvent<number>).detail);
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>("a[data-go]");
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      go(a.dataset.go || undefined);
    };
    addEventListener("popstate", onPop);
    addEventListener(GO, onGo);
    addEventListener(STEP, onStep);
    addEventListener("click", onClick);
    return () => {
      removeEventListener("popstate", onPop);
      removeEventListener(GO, onGo);
      removeEventListener(STEP, onStep);
      removeEventListener("click", onClick);
    };
  }, []);

  if (one) return <Single ticket={one} />;
  return (
    <main className="tv-single">
      <Scaled src={`${hrefFor()}&frame`} title="All variations" scale={board} />
    </main>
  );
}

export function TicketVariations() {
  const step = STEPS[Number(new URLSearchParams(location.search).get("step")) - 1];
  if (step) return <DeckStep step={step} />;
  if (!new URLSearchParams(location.search).has("frame")) return <Pages />;
  const one = read();
  return one ? <Framed id={one.id} view={one.view()} /> : <Board />;
}
