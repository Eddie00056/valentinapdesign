// A small pixel-art Santa ice skating through the chat panel's empty space,
// just above the question bar (the user, 2026-12-17: first skiing from their
// own sprite sheet, then "change Santa from skiing to ice skating").
//
// The sprite: public/chat/santa-skate.png, 13 poses of 84×71 art px, one art
// px per on-screen px. His top half (hat, head, beard, coat, sack, gloves) is
// the owner's sheet snapped to a true pixel grid in its own palette; the
// legs, boots and skates are drawn in that palette and outline. A skater,
// not a walker (the user, 2026-12-17: "it looks like Santa is walking"):
// knees bent, both skates on the ice the whole time, no lifting and no bounce.
// A stroke pushes one skate diagonally out and back along the ice (its blade
// turns out and foreshortens, toward us for the left, away for the right),
// holds, and slides it back alongside; then a long glide on both.

// The run: in from the left edge, along the ice with a few small turns, out
// through the right, a pause, again. His place on the run is driven by a
// speed that surges through each push and coasts down through each glide,
// apart from the strokes, so he glides rather than walks.
//
// One canvas, in on-screen px, over the panel's empty strip and never over
// the question bar (its bottom follows the form's height); the panel clips
// it, it takes no clicks, it fades when the conversation reaches it, and
// nothing runs with reduced motion.

import { useEffect, useRef } from "react";

const SRC = "/chat/santa-skate.png";
const FW = 84; // one frame, art px = on-screen px
const FH = 71;
const AX = 50; // the gliding blade's contact point in a frame
const AY = 70;
// drawn at 80% (the user, 2026-12-17: "make the santa 20% smaller"): 57px
// tall on screen; a fractional scale, so the sprite is smoothed rather than
// nearest-neighbour, which would make its pixels uneven
const SCALE = 0.8;
const PAUSE = 1.6; // s between runs
// The poses (santa-skate.png, left to right): 0 glide, skates side by side;
// 1–6 the left skate further and further out and back along the ice; 7–12
// the right. The pushing blade's x in each pose, for the ice chips.
const STEPS = 6;
const BLADE_X = [0, 50.7, 49.3, 47, 44.7, 42.3, 40, 44.8, 43.7, 41.5, 39.3, 37.2, 35];
// A stroke on one side, then a long glide on both, then the other side (the
// user, 2026-12-17: "long, flowing skating strides … reduce the frequency
// of leg pushes", then "too fast and isn't moving his legs enough"). The
// push eases out over 0.42s, holds a beat, and the skate eases back
// alongside over 0.44s; then 0.5s of glide. The skate's
// extension is a smooth curve, read out as one of 6 poses, so it flows.
const OUT = 0.42;
const HOLD = 0.08;
const BACK = 0.44;
const STROKE = OUT + HOLD + BACK;
// 0.5, not 1.2: the legs at work more often at the same pace (the user,
// 2026-12-17: "show the legs moving more often but dont make the animation
// faster"); the speed curve averages the same whatever the glide's length
const GLIDE = 0.5;
const HALF = STROKE + GLIDE;
const CYCLE = HALF * 2;
const ease = (t: number) => t * t * (3 - 2 * t);
const poseAt = (t: number) => {
  const x = t % CYCLE;
  const side = x < HALF ? 0 : 1; // left stroke, then right
  const u = x % HALF;
  let ext = 0;
  if (u < OUT) ext = ease(u / OUT);
  else if (u < OUT + HOLD) ext = 1;
  else if (u < STROKE) ext = 1 - ease((u - OUT - HOLD) / BACK);
  const k = Math.round(ext * STEPS);
  return { n: k ? side * STEPS + k : 0, kick: u < OUT + HOLD && k > 1 };
};

type Pt = { x: number; y: number; s: number };

// The run, in on-screen px for a strip w × h: in from the left edge, out
// through the right, along the ice with a few small turns — a gentle wave a
// few px deep, never a loop or a spin (the user, 2026-12-17: "not going in
// circles only in a direct line … no spins, just small turns").
function track(w: number, yb: number): Pt[] {
  const amp = 7; // px either side of the line
  const len = Math.max(220, w * 0.62); // one turn and back
  const pts: Pt[] = [];
  for (let x = -FW; x <= w + FW; x += 3) {
    const y = yb - amp - amp * Math.sin((2 * Math.PI * (x + FW)) / len);
    const p = pts[pts.length - 1];
    pts.push({ x, y, s: p ? p.s + Math.hypot(x - p.x, y - p.y) : 0 });
  }
  return pts;
}

export default function SantaSkate() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const panel = cv.closest(".am-panel") as HTMLElement | null;
    const form = panel?.querySelector(".am-form") as HTMLElement | null;
    const log = panel?.querySelector(".am-log") as HTMLElement | null;
    const ctx = cv.getContext("2d");
    if (!panel || !form || !log || !ctx) return;

    const img = new Image();
    img.src = SRC;

    let w = 0;
    let h = 0;
    let yb = 0; // the ice line
    let pts: Pt[] = [];
    let total = 0;
    // The floor: a slab of frosted ice (the user, 2026-12-17: "skate on
    // frosted glass", "more fluid", "better spread", then "still feels too
    // pixelated rather than frosty" — so smooth, soft and milky, not pixel
    // blocks). `frost` is its texture, drawn once; `mk` holds the skate marks
    // — empty when a run starts ("no one has skated on top of it"), cut in
    // as he skates, kept for the run, melted away in the pause.
    let frost: HTMLCanvasElement | null = null;
    let mk: HTMLCanvasElement | null = null;
    let mkx: CanvasRenderingContext2D | null = null;
    let markAlpha = 1;
    const size = () => {
      cv.style.bottom = `${form.offsetHeight}px`;
      const r = cv.getBoundingClientRect(); // on-screen px (the page is zoomed)
      const dpr = window.devicePixelRatio || 1;
      w = r.width;
      h = r.height;
      yb = h - 14;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pts = track(w, yb);
      total = pts[pts.length - 1].s;
      const layer = () => {
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(w * dpr));
        c.height = Math.max(1, Math.round(h * dpr));
        const x = c.getContext("2d");
        x?.scale(dpr, dpr);
        return [c, x] as const;
      };
      // the frost: soft milky patches and a very fine grain, over the whole
      // strip; the ice's shape clips it each frame
      const [fc, fx] = layer();
      frost = fc;
      if (fx) {
        let seed = 11;
        const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        for (let i = 0; i < Math.round(w / 9); i++) {
          const x = rnd() * w;
          const y = yb - 40 + rnd() * 52;
          const r = 8 + rnd() * 22;
          const g = fx.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, `rgba(235, 244, 255, ${0.03 + rnd() * 0.04})`);
          g.addColorStop(1, "rgba(235, 244, 255, 0)");
          fx.fillStyle = g;
          fx.fillRect(x - r, y - r, r * 2, r * 2);
        }
        for (let i = 0; i < (w * 60) / 70; i++) {
          fx.fillStyle = `rgba(240, 246, 255, ${0.015 + rnd() * 0.03})`;
          fx.fillRect(rnd() * w, yb - 45 + rnd() * 60, 0.5, 0.5);
        }
      }
      const [mc, mx] = layer();
      mk = mc;
      mkx = mx;
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(panel);
    ro.observe(form);

    let seg = 0;
    const at = (s: number) => {
      while (seg < pts.length - 2 && pts[seg + 1].s < s) seg++;
      while (seg > 0 && pts[seg].s > s) seg--;
      const p = pts[seg];
      const q = pts[seg + 1];
      const f = q.s > p.s ? (s - p.s) / (q.s - p.s) : 0;
      return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, ang: Math.atan2(q.y - p.y, q.x - p.x) };
    };

    let s = 0;
    let lean = 0;
    let wait = 0;
    let clock = 0;
    let lastMark = -Infinity;
    let chips: { x: number; y: number; vx: number; vy: number; t: number }[] = [];
    let chipAt = 0;
    const flakes = Array.from({ length: 5 }, (_, i) => ({
      x: Math.random() * 420,
      y: Math.random() * 160,
      v: 6 + i * 2.2,
      p: i * 1.3,
      z: i % 2 ? 1 : 2,
    }));
    let hidden = false;
    let raf = 0;
    let last = 0;

    const reset = () => {
      // a fresh run on clean ice
      if (mkx) mkx.clearRect(0, 0, w, h);
      markAlpha = 1;
      s = 0;
      seg = 0;
      lean = 0;
      lastMark = -Infinity;
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      clock += dt;
      ctx.clearRect(0, 0, w, h);
      if (!pts.length || !img.complete || !img.naturalWidth) return;

      // The ice. Its front lip follows the run's small turns plus a gentle
      // ripple; its back edge rolls about 30px behind on a slower, wider
      // wave; both drift slowly, like poured glass. His skates stay on it
      // (the lip runs ≥1.8px below the run). A milky face, brighter toward
      // the lip, with the frost over it and a soft sheen gliding along; a
      // soft-lit back edge, a bright lip, a front face that fades down; soft
      // diagonal shine streaks and small star glints.
      const len = Math.max(220, w * 0.62);
      const run = (x: number) => yb - 7 - 7 * Math.sin((2 * Math.PI * (x + FW)) / len);
      const lipAt = (x: number) =>
        run(x) + 4 + 1.4 * Math.sin(x / 43 + clock * 0.5) + 0.8 * Math.sin(x / 19 - clock * 0.35);
      const backAt = (x: number, l: number) =>
        l - 30 + 5 * Math.sin(x / 83 + clock * 0.25 + 1) + 2 * Math.sin(x / 37 - clock * 0.4);
      const xs: number[] = [];
      for (let x = 0; x <= w + 4; x += 4) xs.push(x);
      const lips = xs.map(lipAt);
      const backs = xs.map((x, i) => backAt(x, lips[i]));
      const curve = (ys: number[]) => {
        ctx.moveTo(xs[0], ys[0]);
        for (let i = 1; i < xs.length; i++) {
          const mx = (xs[i - 1] + xs[i]) / 2;
          ctx.quadraticCurveTo(xs[i - 1], ys[i - 1], mx, (ys[i - 1] + ys[i]) / 2);
        }
        ctx.lineTo(xs[xs.length - 1], ys[ys.length - 1]);
      };
      const hi = Math.min(...backs);
      const lo2 = Math.max(...lips);
      ctx.save();
      ctx.beginPath();
      curve(backs);
      for (let i = xs.length - 1; i >= 0; i--) ctx.lineTo(xs[i], lips[i]);
      ctx.closePath();
      ctx.clip();
      const face = ctx.createLinearGradient(0, hi, 0, lo2);
      face.addColorStop(0, "rgba(225, 236, 255, 0.035)");
      face.addColorStop(0.6, "rgba(225, 236, 255, 0.075)");
      face.addColorStop(1, "rgba(225, 236, 255, 0.11)");
      ctx.fillStyle = face;
      ctx.fillRect(0, hi - 2, w, lo2 - hi + 4);
      if (frost) ctx.drawImage(frost, 0, 0, w, h);
      // soft diagonal shine streaks, fixed in the ice
      ctx.lineCap = "round";
      for (let x = 30; x < w; x += 70) {
        for (const [dx, a, lw2] of [[0, 0.07, 3], [9, 0.045, 2]] as const) {
          ctx.strokeStyle = `rgba(245, 250, 255, ${a})`;
          ctx.lineWidth = lw2;
          ctx.beginPath();
          ctx.moveTo(x + dx, hi + 4);
          ctx.lineTo(x + dx + 12, hi + 20);
          ctx.stroke();
        }
      }
      // a soft sheen gliding along the face
      const sx = ((clock * 18) % (w + 160)) - 80;
      const sheen = ctx.createLinearGradient(sx - 50, 0, sx + 50, 0);
      sheen.addColorStop(0, "rgba(255, 255, 255, 0)");
      sheen.addColorStop(0.5, "rgba(255, 255, 255, 0.04)");
      sheen.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = sheen;
      ctx.fillRect(0, hi - 2, w, lo2 - hi + 4);
      // the skate marks, cut into the frost
      if (mk) {
        ctx.globalAlpha = markAlpha;
        ctx.drawImage(mk, 0, 0, w, h);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      // the front face, under the lip down to the strip's foot
      ctx.beginPath();
      curve(lips);
      ctx.lineTo(w + 4, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      const front = ctx.createLinearGradient(0, lo2 - 14, 0, h);
      front.addColorStop(0, "rgba(225, 236, 255, 0.10)");
      front.addColorStop(1, "rgba(225, 236, 255, 0.01)");
      ctx.fillStyle = front;
      ctx.fill();
      // the edges: a soft-lit back edge, a bright lip with a soft glow
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(235, 242, 255, 0.05)";
      ctx.beginPath();
      curve(backs);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(235, 242, 255, 0.12)";
      ctx.beginPath();
      curve(backs);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(245, 250, 255, 0.06)";
      ctx.beginPath();
      curve(lips);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(245, 250, 255, 0.32)";
      ctx.beginPath();
      curve(lips);
      ctx.stroke();
      // star glints: a soft glow with a tiny cross, now and then
      for (let i = 0; i < 5; i++) {
        const a = Math.max(0, Math.sin(clock * 1.2 + i * 1.9)) ** 8;
        if (a < 0.05) continue;
        const gx = ((i + 0.5) / 5) * w + ((i * 13) % 9) * 2 - 8;
        const l = lipAt(gx);
        const b = backAt(gx, l);
        const gy = b + (l - b) * (0.3 + ((i * 3) % 5) / 10);
        const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, 5);
        g.addColorStop(0, `rgba(255, 255, 255, ${0.35 * a})`);
        g.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(gx - 5, gy - 5, 10, 10);
        ctx.fillStyle = `rgba(255, 255, 255, ${0.5 * a})`;
        ctx.fillRect(gx - 2.5, gy - 0.25, 5, 0.5);
        ctx.fillRect(gx - 0.25, gy - 2.5, 0.5, 5);
      }

      // the strokes run on their own clock; his place on the run is a
      // separate thing, moved by the speed they give him
      const { n, kick } = poseAt(clock);
      const th = clock % HALF; // time into this stroke-and-glide
      let pose: ReturnType<typeof at> | null = null;
      if (wait > 0) {
        wait -= dt;
        if (wait <= 0) reset();
      } else {
        // momentum: the push eases him up to speed, the long glide carries it
        // and lets it ebb slowly; he never stops, and the glide ends exactly
        // where the next push starts, so the speed has no steps or kinks
        const floor = 0.45;
        const e =
          th < STROKE
            ? floor + (1 - floor) * ease(th / STROKE)
            : floor + (1 - floor) * (1 - ease((th - STROKE) / GLIDE));
        // about half the long-stride pace, with the legs at work more often
        // (the user, 2026-12-17: "too fast and isn't moving his legs enough")
        s += (45 + 55 * e) * dt;
        if (s >= total) wait = PAUSE;
        else {
          pose = at(s);
          // the marks: each blade cuts a fine scratch into the frost as he
          // goes — a crisp bright line inside a faint, wider band of scraped
          // powder — side by side, drifting a little with his weight; drawn
          // from where he was last frame, so they never break
          if (mkx) {
            const o = Math.sin(((clock % CYCLE) / CYCLE) * Math.PI * 2) * 1.2;
            if (lastMark >= 0) {
              const a0 = at(lastMark);
              const a1 = at(s);
              mkx.lineCap = "butt"; // round ends would bead where frames meet
              for (const [side, a] of [[-1, 0.4], [1, 0.24]] as const) {
                const off = side * 2 + o;
                const p0x = a0.x - Math.sin(a0.ang) * off;
                const p0y = a0.y - 1 + Math.cos(a0.ang) * off;
                const p1x = a1.x - Math.sin(a1.ang) * off;
                const p1y = a1.y - 1 + Math.cos(a1.ang) * off;
                for (const [lw3, k] of [[3, 0.12], [0.8, 1]] as const) {
                  mkx.strokeStyle = `rgba(240, 248, 255, ${a * k})`;
                  mkx.lineWidth = lw3;
                  mkx.beginPath();
                  mkx.moveTo(p0x, p0y);
                  mkx.lineTo(p1x, p1y);
                  mkx.stroke();
                }
              }
            }
            lastMark = s;
            at(s); // leave the segment cursor at his place
          }
        }
      }

      // between runs the marks melt away, so the next run starts on clean ice
      if (wait > 0) markAlpha = Math.max(0, markAlpha - dt / PAUSE);

      if (pose) {
        // tilt with the small turns, lean forward, a touch more on a push
        // a low, steady forward lean that deepens a touch through the push
        const fwd = 0.06 + (th < STROKE ? 0.02 * Math.sin((th / STROKE) * Math.PI) : 0);
        let d = pose.ang + fwd - lean;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        lean += d * Math.min(1, dt * 5);
        const c = Math.cos(lean);
        const sn = Math.sin(lean);
        // the pushing blade kicks up ice chips
        chipAt -= dt;
        if (kick && chipAt <= 0) {
          chipAt = 0.04;
          const lx = (BLADE_X[n] - AX) * SCALE;
          const wx = pose.x + lx * c;
          const wy = pose.y + lx * sn;
          for (let i = 0; i < 2; i++) {
            // back along his heading, and up off the ice
            const sp = 30 + Math.random() * 30;
            const up = 12 + Math.random() * 22;
            chips.push({
              x: wx,
              y: wy,
              vx: -sp * c + up * sn + (Math.random() - 0.5) * 8,
              vy: -sp * sn - up * c,
              t: clock,
            });
          }
        }
        // his reflection in the glass: mirrored at the skates, squashed for
        // the slab's angle, faint, carried down through the front face
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, pose.y, w, h - pose.y);
        ctx.clip();
        ctx.globalAlpha = 0.2;
        ctx.translate(pose.x, pose.y);
        ctx.scale(1, -0.55);
        ctx.rotate(lean);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, n * FW, 0, FW, FH, -AX * SCALE, -AY * SCALE, FW * SCALE, FH * SCALE);
        ctx.restore();
        ctx.save();
        ctx.translate(pose.x, pose.y);
        ctx.rotate(lean);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, n * FW, 0, FW, FH, -AX * SCALE, -AY * SCALE, FW * SCALE, FH * SCALE);
        ctx.imageSmoothingEnabled = false;
        ctx.restore();
      }

      // ice chips: tiny squares that fly back, drop and melt
      chips = chips.filter((p) => clock - p.t < 0.55);
      for (const p of chips) {
        p.vy += 160 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const k = 1 - (clock - p.t) / 0.55;
        ctx.fillStyle = `rgba(225, 242, 255, ${0.75 * k})`;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
      }

      // a few snowflakes drifting through, one now and then from near his skates
      for (const f of flakes) {
        f.y += f.v * dt;
        f.x += Math.sin(clock * 0.9 + f.p) * 6 * dt;
        if (f.y > h) {
          f.y = -2;
          f.x = pose && Math.random() < 0.4 ? pose.x + (Math.random() - 0.5) * 40 : Math.random() * w;
        }
        ctx.fillStyle = "rgba(240, 248, 255, 0.45)";
        ctx.fillRect(Math.round(f.x), Math.round(f.y), f.z, f.z);
      }
    };

    // he skates only while the strip is empty
    const check = () => {
      const t = cv.getBoundingClientRect().top;
      const lastMsg = log.lastElementChild as HTMLElement | null;
      const bottom = lastMsg ? lastMsg.getBoundingClientRect().bottom : 0;
      const full = log.scrollHeight > log.clientHeight + 1 || bottom > t - 8;
      if (full === hidden) return;
      hidden = full;
      cv.classList.toggle("is-off", full);
      if (full) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else {
        reset();
        chips = [];
        wait = 0;
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    const poll = window.setInterval(check, 300);
    check();
    if (!hidden) raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(poll);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={canvas} className="am-santa" aria-hidden="true" />;
}
