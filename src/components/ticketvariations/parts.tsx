import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Transition } from "motion/react";
import { StackIcon } from "../glasslab/icons";
import { Dropdown, PriceField, StepperField } from "../shared/TicketControls";
import { TickerPill } from "../shared/TickerPill";
import { WidgetShell } from "../shared/WidgetShell";
import "../optionsbuilder/options-builder.css";
import "../stockticket/stock-ticket.css";
import { Checked, submit } from "./errors";
import { INSTRUCTIONS, LEG_UNITS, money, SYMBOL, TIFS, TYPES, UNITS } from "./useTicket";
import type { Field, Leg, Ticket, Unit } from "./useTicket";

/* The tickets' own controls, wired to one order. A variation arranges
   these; none of them is drawn again. */

const SPRING: Transition = { type: "spring", stiffness: 460, damping: 40 };
export function usePress() {
  const reduce = useReducedMotion();
  return {
    reduce,
    spring: (reduce ? { duration: 0 } : SPRING) as Transition,
    tap: reduce ? undefined : { scale: 0.97 },
  };
}

const UNIT_MARK: Record<Unit, ReactNode> = {
  Shares: <StackIcon size={13} stroke={2.21} />,
  Dollars: <span className="ob-dd-mark">$</span>,
};

export function Pill({ t }: { t: Ticket }) {
  return <TickerPill symbol={SYMBOL} price={t.last} change={t.change} changePct={t.changePct} className="st-id" />;
}

/** Where a field's unit is picked: the live ticket's chip, which a click
    switches; a chevron at the end of its line; or one beside its label. */
export type UnitAt = "chip" | "line" | "label";

/** A unit's list, off a chevron. The trigger is the whole field, so the list
    opens as wide as any other, but only what it draws takes the pointer (the
    chevron, and by a label the label too): the rest is still the figure's. */
function UnitMenu<T extends string>({
  at,
  ...p
}: {
  at: "line" | "label";
  aria: string;
  value: T;
  options: readonly T[];
  onSelect: (v: T) => void;
}) {
  return (
    <Dropdown
      className={at === "line" ? "ob-field ob-field--switch" : "tv-unit"}
      ariaLabel={`${p.aria}: ${p.value}`}
      value={p.value}
      options={p.options}
      onSelect={p.onSelect}
    />
  );
}

/* What a price is set in, drawn with it: "$91.78", "5%". */
const LEG_MARKS = [
  { id: "Dollar amount", glyph: "$", label: "Dollar amount", place: "prefix" },
  { id: "Percentage", glyph: "%", label: "Percentage", place: "suffix" },
] as const;

export function QtyField({ t, unitAt = "chip" }: { t: Ticket; unitAt?: UnitAt }) {
  const chip = unitAt === "chip";
  const { reduce, spring } = usePress();
  const from = t.cycled.current;
  const unit = {
    prefix: t.unit,
    prefixLabel: UNIT_MARK[t.unit],
    prefixOptions: UNITS,
    onPrefixSelect: (v: string) => t.setUnit(v as Unit),
    prefixAria: "What the order is counted in",
  };
  const shared = { reduce, spring, steppable: false, prefixCycle: true, prefixRollIn: !!from, morphFrom: from, onStep() {} };
  const field = t.dollars ? (
    <PriceField
      {...shared}
      {...(chip ? unit : null)}
      ariaLabel="Amount"
      unitMorph={{ key: "Dollars", side: "prefix" }}
      value={t.amount}
      onCommit={t.setAmount}
    />
  ) : (
    <StepperField
      {...shared}
      {...(t.sized && chip ? unit : null)}
      ariaLabel="Quantity"
      unitMorph={{ key: "Shares", side: "suffix" }}
      value={String(t.qty)}
      onChange={(raw) => t.setQty(parseInt(raw.replace(/\D/g, ""), 10))}
    />
  );
  return (
    <Checked t={t} name="qty">
      {field}
      {/* after the figure, so Tab reaches it second */}
      {unitAt !== "chip" && t.sized && (
        <UnitMenu
          at={unitAt}
          aria="What the order is counted in"
          value={t.unit}
          options={UNITS}
          onSelect={t.setUnit}
        />
      )}
    </Checked>
  );
}

/** A price named in $ or as a whole % away. Switching keeps the price. */
function LegField({
  t,
  name,
  aria,
  leg,
  at,
  from,
  unitAt = "chip",
  onChange,
}: {
  t: Ticket;
  name: Field;
  aria: string;
  leg: Leg;
  /** Where it resolves now, and what its % is measured from. */
  at: number;
  from: number;
  unitAt?: "chip" | "label";
  onChange: (l: Leg) => void;
}) {
  const { reduce, spring } = usePress();
  const pct = leg.unit === "Percentage";
  const setIn = `What the ${aria.toLowerCase()} is set in`;
  const pick = (unit: string) => {
    if (unit === leg.unit) return;
    onChange(
      pct
        ? { ...leg, unit: "Dollar amount", price: at }
        : { ...leg, unit: "Percentage", pct: Math.min(99, Math.max(1, Math.round(Math.abs(at / from - 1) * 100))) },
    );
  };
  return (
    <Checked t={t} name={name}>
      <PriceField
        ariaLabel={aria}
        reduce={reduce}
        spring={spring}
        steppable={false}
        {...(unitAt === "chip"
          ? {
              prefixCycle: true,
              prefix: leg.unit,
              prefixLabel: pct ? "%" : "$",
              prefixOptions: LEG_UNITS,
              prefixAria: setIn,
              onPrefixSelect: pick,
              unitMorph: { key: leg.unit, side: pct ? ("suffix" as const) : ("prefix" as const) },
            }
          : {
              /* for its marks and how they come and go; the switch itself
                 is hidden (the css), the list beside the label picks */
              unitSwitch: { options: LEG_MARKS, value: leg.unit, onSelect: pick, ariaLabel: setIn, showMark: true },
            })}
        decimals={pct ? 0 : 2}
        value={pct ? leg.pct : leg.price}
        onStep={() => {}}
        onCommit={(v) =>
          onChange(
            pct
              ? { ...leg, pct: Math.min(99, Math.max(1, Math.round(v))) }
              : { ...leg, price: Math.min(9999.99, Math.max(0.01, v)) },
          )
        }
      />
      {unitAt === "label" && (
        <UnitMenu at="label" aria={setIn} value={leg.unit} options={LEG_UNITS} onSelect={pick} />
      )}
    </Checked>
  );
}

type LegProps = { t: Ticket; unitAt?: "chip" | "label" };
export const StopField = ({ t, unitAt }: LegProps) => (
  <LegField t={t} unitAt={unitAt} name="stop" aria="Stop price" leg={t.stop} at={t.stopAt()} from={t.last} onChange={t.setStop} />
);
export const LimitField = ({ t, unitAt }: LegProps) => (
  <LegField t={t} unitAt={unitAt} name="limit" aria="Limit price" leg={t.limit} at={t.limitAt()} from={t.limitFrom()} onChange={t.setLimit} />
);
export const ProfitField = ({ t, unitAt }: LegProps) => (
  <LegField t={t} unitAt={unitAt} name="take" aria="Take-profit price" leg={t.take} at={t.takeAt} from={t.px} onChange={t.setTake} />
);
export const LossField = ({ t, unitAt }: LegProps) => (
  <LegField t={t} unitAt={unitAt} name="loss" aria="Stop-loss price" leg={t.loss} at={t.lossAt} from={t.px} onChange={t.setLoss} />
);

/** What a bracket leg comes to if it fills. */
export const profitOf = (t: Ticket) => money((t.takeAt - t.px) * t.shares);
export const lossOf = (t: Ticket) => money((t.lossAt - t.px) * t.shares);

function Pick<T extends string>(p: { aria: string; value: T; options: readonly T[]; onSelect: (v: T) => void }) {
  return (
    <Dropdown
      className="ob-field ob-field--switch"
      ariaLabel={p.aria}
      value={p.value}
      options={p.options}
      onSelect={p.onSelect}
    />
  );
}
export const TypeField = ({ t }: { t: Ticket }) => (
  <Pick aria="Order type" value={t.type} options={TYPES} onSelect={t.setType} />
);
export const TifField = ({ t }: { t: Ticket }) => (
  <Pick aria="Duration" value={t.tif} options={TIFS} onSelect={t.setTif} />
);
export const ConditionField = ({ t }: { t: Ticket }) => (
  <Pick aria="Condition" value={t.instruction} options={INSTRUCTIONS} onSelect={t.setInstruction} />
);

/* ?sides=toggle (the deck's exploration slides, the user, 2026-12-03): the
   side picked on a toggle over the fields, the order sent with one generic
   Submit — StockTicket's sides="toggle", in these layouts */
export const SIDES_TOGGLE =
  typeof location !== "undefined" && new URLSearchParams(location.search).get("sides") === "toggle";

export function SideToggle({ t }: { t: Ticket }) {
  return (
    <div className="st-side" role="radiogroup" aria-label="Side">
      {(["buy", "sell"] as const).map((s) => (
        <button
          key={s}
          type="button"
          role="radio"
          aria-checked={t.side === s}
          className="st-side-seg"
          data-side={s}
          onClick={() => t.setSide(s)}
        >
          {s === "buy" ? "Buy" : "Sell"}
        </button>
      ))}
    </div>
  );
}

export function Actions({ t }: { t: Ticket }) {
  const { spring, tap } = usePress();
  if (SIDES_TOGGLE)
    return (
      <div className="ob-ctas">
        <motion.button
          type="button"
          className="ob-cta st-cta"
          data-side="submit"
          onClick={(e) => submit(t, t.side, e.currentTarget)}
          whileTap={tap}
          transition={spring}
        >
          <span className="ob-cta-label">
            <span>Submit</span>
          </span>
        </motion.button>
      </div>
    );
  return (
    <div className="ob-ctas">
      {(["sell", "buy"] as const).map((s) => (
        <motion.button
          key={s}
          type="button"
          className="ob-cta st-cta"
          data-side={s}
          onClick={(e) => submit(t, s, e.currentTarget)}
          whileTap={tap}
          transition={spring}
        >
          <span className="ob-cta-label">
            <span>{s === "buy" ? "Buy" : "Sell"}</span>
          </span>
        </motion.button>
      ))}
    </div>
  );
}

const MODAL_SPRING: Transition = { type: "spring", stiffness: 500, damping: 35, mass: 0.8 };
const MODAL_OUT: Transition = { duration: 0.14, ease: [0.22, 1, 0.36, 1] };

/** A card with its confirmation and its "order placed" message: the live
    ticket's, value for value. */
export function TicketStage({ t, kind, children }: { t: Ticket; kind: string; children: ReactNode }) {
  const { reduce, spring, tap } = usePress();
  const { confirming, setConfirming } = t;
  const panel = useRef<HTMLDivElement>(null);

  /* aria-modal, made true: focus moves in, stays in, and goes back. */
  useEffect(() => {
    if (!confirming) return;
    const opener = document.activeElement as HTMLElement | null;
    const stops = () => [...(panel.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? [])]
      .filter((el) => el.offsetParent !== null);
    const frame = requestAnimationFrame(() => (stops()[0] ?? panel.current)?.focus({ preventScroll: true }));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setConfirming(null);
      }
      if (e.key !== "Tab") return;
      const els = stops();
      const end = e.shiftKey ? els[0] : els[els.length - 1];
      if (document.activeElement !== end) return;
      e.preventDefault();
      (e.shiftKey ? els[els.length - 1] : els[0])?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
      opener?.focus?.({ preventScroll: true });
    };
  }, [confirming, setConfirming]);

  return (
    <div className={`ob-stage st-stage tv-${kind}`} data-variant="cycle">
      <div className="ob-deck">
        <WidgetShell title={`${SYMBOL} Common Stock`} className="ob-shell st-shell">
          <div className="ob-card">{children}</div>
        </WidgetShell>

        <AnimatePresence>
          {confirming && (
            <div key="modal" className="ob-modal-wrap">
              <motion.div
                ref={panel}
                className="ob-modal-card"
                role="dialog"
                aria-modal="true"
                aria-label="Order confirmation"
                tabIndex={-1}
                initial={reduce ? false : { opacity: 1, scale: 0.96, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={reduce ? { opacity: 0, transition: MODAL_OUT } : { opacity: 0, scale: 0.96, y: 6, transition: MODAL_OUT }}
                transition={reduce ? { duration: 0.12 } : MODAL_SPRING}
              >
                <WidgetShell title="Order confirmation" className="ob-shell ob-modal" onClose={() => setConfirming(null)}>
                  <div className="ob-card">
                    <div className="ob-conf-body">
                      <div className="ob-conf-lead">
                        <span className="ob-badge" data-side={confirming}>
                          {confirming === "buy" ? "Buy" : "Sell"}
                        </span>
                        <span className="ob-conf-order">{t.sentence}</span>
                      </div>
                      <div className="ob-conf-group">
                        <Line k="Account" v="TFSA · 12345678" />
                        <Line
                          k="Trade value"
                          v={`${t.dollars ? t.shares.toFixed(4) : t.qty} × ${money(t.px)} = ${money(t.cost)} USD`}
                        />
                        <Line k="Commission" v={`${money(t.commission)} USD`} />
                      </div>
                      <div className="ob-conf-group">
                        <Line
                          k="Change in buying power"
                          v={
                            confirming === "buy"
                              ? `−${money(t.cost + t.commission)} USD`
                              : `+${money(t.cost - t.commission)} USD`
                          }
                        />
                        <Line k="Change in maintenance excess" v="N/A" />
                      </div>
                      <div className="ob-conf-group ob-conf-fine">
                        <p>All values are estimates.</p>
                      </div>
                    </div>
                    <div className="ob-foot ob-conf-foot">
                      <div className="ob-ctas">
                        {(
                          [
                            ["sell", "Cancel order", () => setConfirming(null)],
                            ["buy", "Send order", t.send],
                          ] as const
                        ).map(([side, text, act]) => (
                          <motion.button
                            key={side}
                            type="button"
                            className="ob-cta st-cta"
                            data-side={side}
                            onClick={act}
                            whileTap={tap}
                            transition={spring}
                          >
                            <span className="ob-cta-label">
                              <span>{text}</span>
                            </span>
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  </div>
                </WidgetShell>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <div className="ob-toast-wrap">
          <AnimatePresence initial={false}>
            {t.placed && (
              <motion.div
                key={t.placed}
                className="ob-toast-item"
                role="status"
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 22, scale: 0.96, filter: "blur(6px)" }}
                animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                exit={
                  reduce
                    ? { opacity: 0 }
                    : { opacity: 0, x: 32, scale: 0.96, filter: "blur(5px)", transition: { duration: 0.18 } }
                }
                transition={{ type: "spring", stiffness: 420, damping: 34, mass: 0.75 }}
                drag={reduce ? false : "x"}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.18}
                onDragEnd={(_, info) => {
                  if (Math.abs(info.offset.x) > 72 || Math.abs(info.velocity.x) > 520) t.setPlaced(null);
                }}
              >
                <Placed />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {confirming && (
          <motion.button
            key="scrim"
            type="button"
            className="ob-scrim"
            aria-label="Close order confirmation"
            tabIndex={-1}
            onClick={() => setConfirming(null)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/** The check draws with CSS transitions, so it needs a frame undrawn. */
function Placed() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    let b = 0;
    const a = requestAnimationFrame(() => {
      b = requestAnimationFrame(() => setDone(true));
    });
    return () => {
      cancelAnimationFrame(a);
      cancelAnimationFrame(b);
    };
  }, []);
  return (
    <div className="ob-toast">
      <svg className={`ob-check${done ? " is-done" : ""}`} viewBox="0 0 52 52" width="16" height="16" aria-hidden="true">
        <circle className="ob-check-ring" cx="26" cy="26" r="24" pathLength={151} />
        <path className="ob-check-tick" d="M16 27l6.5 6.5L36 18.5" pathLength={28} />
      </svg>
      Your order has been placed
    </div>
  );
}

function Line({ k, v }: { k: string; v: string }) {
  return (
    <div className="ob-conf-row">
      <span className="ob-conf-k">{k}</span>
      <span className="ob-conf-v">{v}</span>
    </div>
  );
}
