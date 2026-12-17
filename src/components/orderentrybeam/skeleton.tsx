/* Slide 25's faded workspace skeletons (TicketVariations.tsx, WsSkel and
   its tables), copied rather than imported: TicketVariations keeps them
   local, and the deck's file isn't this piece's to reshape. Class prefix
   oeb-sk-; styles in order-entry-beam.css, copied from ticket-variations.css
   (.tv-skel*). Change one, check the other. */
// a fixed walk, so every render draws the same skeleton
const wsRand = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
const WS_LINE = (() => {
  let y = 26;
  const pts: string[] = [];
  for (let k = 0; k <= 40; k++) {
    y = Math.max(6, Math.min(36, y + (wsRand(k + 3) - 0.56) * 6));
    pts.push(`${(k * 2.5).toFixed(1)},${y.toFixed(1)}`);
  }
  return pts;
})();
const WS_CANDLES = Array.from({ length: 28 }, (_, k) => {
  const mid = 20 - k * 0.35 + (wsRand(k + 9) - 0.5) * 8;
  const body = 2 + wsRand(k + 31) * 5;
  const up = wsRand(k + 57) > 0.42;
  return { x: k * 3.6 + 1, top: mid - body / 2, body, wick: body + 2 + wsRand(k + 71) * 4, up };
});
const WS_COLS: Record<string, number[]> = {
  watch: [0.34, 0.22, 0.2, 0.18],
  positions: [0.26, 0.14, 0.2, 0.2, 0.2],
  orders: [0.2, 0.12, 0.16, 0.16, 0.2],
  movers: [0.3, 0.24, 0.2],
};
export function WsSkel({ kind }: { kind: string }) {
  const rows = Array.from({ length: 14 }, (_, r) => r);
  const bar = (w: number, k: number) => <b style={{ width: `${Math.round(w * (0.55 + wsRand(k) * 0.4) * 100)}%` }} />;
  return (
    <span className={`oeb-sk is-${kind}`}>
      <span className="oeb-sk-head">
        {/* (2026-12-08: the titles off — the user; was <em>{WS_TITLE[kind]}</em>) */}
        <span />
        <span className="oeb-sk-dots"><b /><b /><b /></span>
      </span>
      {kind === "chart" && (
        <svg className="oeb-sk-plot" viewBox="0 0 100 40" preserveAspectRatio="none">
          {[10, 20, 30].map((y) => <line key={y} x1="0" x2="100" y1={y} y2={y} />)}
          <polygon className="oeb-sk-area" points={`0,40 ${WS_LINE.join(" ")} 100,40`} />
          <polyline points={WS_LINE.join(" ")} />
        </svg>
      )}
      {kind === "candles" && (
        <svg className="oeb-sk-plot" viewBox="0 0 100 40" preserveAspectRatio="none">
          {[10, 20, 30].map((y) => <line key={y} x1="0" x2="100" y1={y} y2={y} />)}
          {WS_CANDLES.map((c, k) => (
            <g key={k} className={c.up ? "is-up" : "is-dn"}>
              <rect x={c.x + 1.05} y={c.top + c.body / 2 - c.wick / 2} width="0.3" height={c.wick} />
              <rect x={c.x} y={c.top} width="2.4" height={c.body} rx="0.3" />
            </g>
          ))}
        </svg>
      )}
      {kind === "news" && (
        <span className="oeb-sk-list">
          {rows.map((r) => (
            <span key={r} className="oeb-sk-news">
              <i />
              <span>{bar(1, r * 3 + 1)}{bar(0.7, r * 3 + 2)}</span>
            </span>
          ))}
        </span>
      )}
      {kind === "chain" && (
        <span className="oeb-sk-list">
          <span className="oeb-sk-row is-th"><span><b style={{ width: "40%" }} /></span><span className="oeb-sk-strike" /><span><b style={{ width: "40%", marginLeft: "auto" }} /></span></span>
          {rows.map((r) => (
            <span key={r} className={`oeb-sk-row${r === 5 ? " is-atm" : ""}`}>
              <span>{bar(0.3, r * 5 + 1)}{bar(0.3, r * 5 + 2)}{bar(0.3, r * 5 + 3)}</span>
              <span className="oeb-sk-strike"><b /></span>
              <span>{bar(0.3, r * 5 + 4)}{bar(0.3, r * 5 + 5)}{bar(0.3, r * 5 + 6)}</span>
            </span>
          ))}
        </span>
      )}
      {WS_COLS[kind] && (
        <span className="oeb-sk-list">
          <span className="oeb-sk-row is-th is-table">{WS_COLS[kind].map((w, c) => <span key={c} style={{ flex: w }}><b style={{ width: "50%" }} /></span>)}</span>
          {rows.map((r) => (
            <span key={r} className="oeb-sk-row is-table">
              {WS_COLS[kind].map((w, c) => <span key={c} style={{ flex: w }}>{c === 0 && kind !== "orders" ? <><i className="oeb-sk-logo" />{bar(0.75, r * 7 + c)}</> : bar(0.8, r * 7 + c)}</span>)}
            </span>
          ))}
        </span>
      )}
    </span>
  );
}

