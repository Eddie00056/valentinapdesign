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
    // The floor: a slab of frosted ice drawn as pixel art (the user,
    // 2026-12-17: "more gamefied … better spread"), on a coarse grid of P
    // on-screen px, scaled up with no smoothing so its curves step like a
    // retro game's. `lo` is that grid, redrawn each frame; `mk` holds the
    // skate marks on the same grid — empty when a run starts ("no one has
    // skated on top of it"), cut in as he skates, kept for the run, melted
    // away in the pause.
    // 1, not 2: at 2 the floor was "way too pixelated" (the user, 2026-12-17)
    const P = 1;
    let lw = 0;
    let lh = 0;
    let lo: HTMLCanvasElement | null = null;
    let mk: HTMLCanvasElement | null = null;
    let lox: CanvasRenderingContext2D | null = null;
    let mkx: CanvasRenderingContext2D | null = null;
    let buf: ImageData | null = null;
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
      ctx.imageSmoothingEnabled = false; // pixels stay pixels
      pts = track(w, yb);
      total = pts[pts.length - 1].s;
      lw = Math.ceil(w / P) + 1;
      lh = Math.ceil(h / P);
      lo = document.createElement("canvas");
      lo.width = lw;
      lo.height = lh;
      mk = document.createElement("canvas");
      mk.width = lw;
      mk.height = lh;
      lox = lo.getContext("2d");
      mkx = mk.getContext("2d");
      buf = lox ? lox.createImageData(lw, lh) : null;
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
      if (mkx) mkx.clearRect(0, 0, lw, lh);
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

      // The ice, column by column on the pixel grid. Its front lip follows
      // the run's small turns plus a gentle ripple; its back edge rolls
      // about 30px behind on a slower, wider wave (spread across the strip);
      // both drift slowly. His skates stay on it (the lip runs ≥1.8px below
      // the run). The face is three flat bands, brighter toward the lip; a
      // lit row on the back edge, a bright lip, a shade row under it, and a
      // front face stepping down to nothing; short diagonal shine streaks
      // and plus-shaped twinkles, as an ice tile in a game would have.
      const len = Math.max(220, w * 0.62);
      const run = (x: number) => yb - 7 - 7 * Math.sin((2 * Math.PI * (x + FW)) / len);
      const lipAt = (x: number) =>
        run(x) + 4 + 1.4 * Math.sin(x / 43 + clock * 0.5) + 0.8 * Math.sin(x / 19 - clock * 0.35);
      const backAt = (x: number, l: number) =>
        l - 30 + 5 * Math.sin(x / 83 + clock * 0.25 + 1) + 2 * Math.sin(x / 37 - clock * 0.4);
      if (lo && lox && buf && mk) {
        const d = buf.data;
        d.fill(0);
        const put = (x: number, y: number, r: number, g: number, b: number, a: number) => {
          if (x < 0 || y < 0 || x >= lw || y >= lh) return;
          const i = (y * lw + x) * 4;
          d[i] = r;
          d[i + 1] = g;
          d[i + 2] = b;
          d[i + 3] = Math.round(a * 255);
        };
        const L: number[] = [];
        const B: number[] = [];
        for (let cx = 0; cx < lw; cx++) {
          const X = cx * P + P / 2;
          const l = Math.round(lipAt(X) / P);
          const b = Math.round(backAt(X, lipAt(X)) / P);
          L.push(l);
          B.push(b);
          for (let y = b; y < l; y++) {
            const f = (y - b) / Math.max(1, l - b);
            put(cx, y, 205, 226, 255, f < 0.34 ? 0.045 : f < 0.67 ? 0.075 : 0.11);
          }
          put(cx, b, 232, 242, 255, 0.2);
          put(cx, b + 1, 232, 242, 255, 0.08);
          put(cx, l, 246, 250, 255, 0.5);
          put(cx, l + 1, 130, 168, 220, 0.24);
          put(cx, l + 2, 130, 168, 220, 0.12);
          const steps = [0.1, 0.09, 0.075, 0.06, 0.05, 0.04, 0.03, 0.022, 0.015, 0.01];
          for (let k = 0; k < steps.length; k++) put(cx, l + 3 + k, 205, 226, 255, steps[k]);
        }
        // shine: pairs of short diagonals across the face, every ~70px
        for (let cx = 12; cx < lw; cx += 70) {
          for (let k = 0; k < 7; k++) {
            for (const dx of [0, 5]) {
              const x = cx + k + dx;
              const y = B[Math.min(lw - 1, x)] + 5 + k;
              if (x < lw && y < L[x] - 1) put(x, y, 245, 250, 255, dx ? 0.12 : 0.2);
            }
          }
        }
        // twinkles: a plus that blooms now and then on the face
        for (let i = 0; i < 5; i++) {
          const cx = Math.round(((i + 0.5) / 5) * lw + ((i * 13) % 9) - 4);
          if (cx < 1 || cx >= lw - 1) continue;
          const a = Math.max(0, Math.sin(clock * 1.2 + i * 1.9)) ** 8;
          if (a < 0.05) continue;
          const cy = Math.round(B[cx] + (L[cx] - B[cx]) * (0.3 + ((i * 3) % 5) / 10));
          put(cx, cy, 255, 255, 255, 0.55 * a);
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(cx + dx, cy + dy, 235, 245, 255, 0.3 * a);
          for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) put(cx + dx, cy + dy, 235, 245, 255, 0.12 * a);
        }
        lox.putImageData(buf, 0, 0);
        // the marks over the ice (always on it: they're cut at the skates,
        // which stay inside the lip)
        lox.save();
        lox.globalAlpha = markAlpha;
        lox.drawImage(mk, 0, 0);
        lox.restore();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(lo, 0, 0, lw * P, lh * P);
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
          // the marks: each blade cuts a line of pixels into the ice as he
          // goes, side by side, drifting a little with his weight
          // every half pixel of the way travelled since the last frame, so
          // the lines are unbroken however fast he goes or the frames come
          if (mkx) {
            const o = Math.sin(((clock % CYCLE) / CYCLE) * Math.PI * 2) * 1.2;
            const from = lastMark < 0 ? s : lastMark;
            for (let m = from; m <= s; m += 0.5) {
              const q = at(m);
              const nx = -Math.sin(q.ang);
              const ny = Math.cos(q.ang);
              for (const [side, a] of [[-1, 0.25], [1, 0.15]] as const) { // ~2 cuts a pixel: ≈44% / 28%
                const off = side * 2 + o;
                mkx.fillStyle = `rgba(255, 255, 255, ${a})`;
                mkx.fillRect(Math.round((q.x + nx * off) / P), Math.round((q.y - 1 + ny * off) / P), 1, 1);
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
