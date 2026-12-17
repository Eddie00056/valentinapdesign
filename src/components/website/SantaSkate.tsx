// A small pixel-art Santa ice skating through the chat panel's empty space,
// just above the question bar (the user, 2026-12-17: first skiing from their
// own sprite sheet, then "change Santa from skiing to ice skating").
//
// The sprite: public/chat/santa-skate.png, 16 frames of 84×71 art px, one art
// px per on-screen px. His top half (hat, head, beard, coat, sack, gloves) is
// the owner's sheet snapped to a true pixel grid in its own palette; the
// legs, boots and skates are drawn in that palette and outline. Four phases,
// four frames each: the left leg pushes out and back while the right glides;
// the feet come together and the weight shifts; the right pushes while the
// left glides; together again. The skates stay on the ice (a returning one
// skims up a pixel at most). On each push the gliding knee bends a pixel, his
// weight rides forward, the sack and the pompom follow two frames late, and
// the gloves balance against the pushing leg.
//
// The run: in from the left edge, along the ice with a few small turns, out
// through the right, a pause, again. His place on the run is driven by a
// speed that surges through each push and coasts down through each glide,
// apart from the leg cycle (16 frames: left push, together, right push,
// together), so he slides rather than walks. Around him: a frosty band along the
// bottom of the strip, thin curved skate marks that fade, ice chips kicked
// from the pushing skate, and a few drifting snowflakes.
//
// One canvas, in on-screen px, over the panel's empty strip and never over
// the question bar (its bottom follows the form's height); the panel clips
// it, it takes no clicks, it fades when the conversation reaches it, and
// nothing runs with reduced motion.

import { useEffect, useRef } from "react";

const SRC = "/chat/santa-skate.png";
const FRAMES = 16;
const FW = 84; // one frame, art px = on-screen px
const FH = 71;
const AX = 50; // the gliding blade's contact point in a frame
const AY = 70;
const FPS = 14;
const PAUSE = 1.6; // s between runs
const MARK_LIFE = 2.4; // s for a skate mark to fade
// the pushing blade in each frame: which leg, and its x in the frame
// (from the frame generator; "" while both glide)
const PUSH: [string, number][] = [
  ["f", 44], ["f", 40.6], ["f", 38.1], ["f", 36.3], ["f", 36.2], ["", 0], ["", 0], ["", 0],
  ["n", 54], ["n", 46.6], ["n", 44.1], ["n", 42.3], ["n", 40.2], ["", 0], ["", 0], ["", 0],
];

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
    let glints: { x: number; y: number; p: number }[] = [];
    const size = () => {
      cv.style.bottom = `${form.offsetHeight}px`;
      const r = cv.getBoundingClientRect(); // on-screen px (the page is zoomed)
      const dpr = window.devicePixelRatio || 1;
      w = r.width;
      h = r.height;
      yb = h - 10;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false; // pixels stay pixels
      pts = track(w, yb);
      total = pts[pts.length - 1].s;
      // a few fixed glints in the ice, twinkling slowly out of step
      glints = Array.from({ length: Math.max(4, Math.round(w / 60)) }, (_, i) => ({
        x: ((i + 0.5) / Math.max(4, Math.round(w / 60))) * w + ((i * 37) % 23) - 11,
        y: yb + 3 + ((i * 5) % 7),
        p: i * 1.7,
      }));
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
    let marks: { x: number; y: number; nx: number; ny: number; t: number; o: number }[] = [];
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

      // the ice: a frosty band along the bottom, its edge, a few glints
      const g = ctx.createLinearGradient(0, yb - 26, 0, h);
      g.addColorStop(0, "rgba(190, 220, 255, 0)");
      g.addColorStop(1, "rgba(190, 220, 255, 0.08)");
      ctx.fillStyle = g;
      ctx.fillRect(0, yb - 26, w, h - yb + 26);
      ctx.fillStyle = "rgba(220, 238, 255, 0.10)";
      ctx.fillRect(0, Math.round(yb), w, 1);
      for (const gl of glints) {
        const a = Math.max(0, Math.sin(clock * 1.3 + gl.p)) ** 6;
        if (a < 0.02) continue;
        ctx.fillStyle = `rgba(235, 245, 255, ${0.5 * a})`;
        ctx.fillRect(Math.round(gl.x), Math.round(gl.y), 1, 1);
      }

      // the skating cycle runs on its own clock; his place on the run is a
      // separate thing, moved by the speed the strokes give him
      const cyc = ((clock * FPS) / FRAMES) % 1;
      const n = Math.floor(cyc * FRAMES);
      let pose: ReturnType<typeof at> | null = null;
      if (wait > 0) {
        wait -= dt;
        if (wait <= 0) reset();
      } else {
        // momentum: each push (the first half of each stroke) speeds him
        // up, then he coasts and slows until the next — never stops
        const u = (cyc * 2) % 1;
        const e = u < 0.5 ? 0.25 + 0.75 * Math.sin(Math.PI * u) : 0.25 + 0.75 * ((1 - u) / 0.5) ** 2;
        s += (58 + 72 * e) * dt;
        if (s >= total) wait = PAUSE;
        else {
          pose = at(s);
          // skate marks: a point every 3px, with the track's normal, wandering
          // a little side to side with the stride
          if (s - lastMark >= 3) {
            marks.push({
              x: pose.x,
              y: pose.y,
              nx: -Math.sin(pose.ang),
              ny: Math.cos(pose.ang),
              t: clock,
              // each stroke bows the marks out a little, then back
              o: Math.sin(cyc * Math.PI * 4) * 1.3,
            });
            lastMark = s;
          }
        }
      }

      // the marks: two thin curved lines, fading behind him
      marks = marks.filter((m) => clock - m.t < MARK_LIFE);
      ctx.lineWidth = 1;
      for (const side of [-1, 1]) {
        for (let i = 1; i < marks.length; i++) {
          const a = marks[i - 1];
          const b = marks[i];
          if (Math.hypot(b.x - a.x, b.y - a.y) > 8) continue; // a new run
          const k = 1 - (clock - b.t) / MARK_LIFE;
          ctx.strokeStyle = `rgba(215, 235, 255, ${(side < 0 ? 0.22 : 0.12) * k})`;
          const off = (m: typeof a) => side * 1.5 + m.o;
          ctx.beginPath();
          ctx.moveTo(a.x + a.nx * off(a), a.y + a.ny * off(a));
          ctx.lineTo(b.x + b.nx * off(b), b.y + b.ny * off(b));
          ctx.stroke();
        }
      }

      if (pose) {
        // tilt with the small turns, lean forward, a touch more on a push
        const fwd = 0.05 + 0.03 * Math.max(0, Math.sin(cyc * Math.PI * 4));
        let d = pose.ang + fwd - lean;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        lean += d * Math.min(1, dt * 8);
        const c = Math.cos(lean);
        const sn = Math.sin(lean);
        // the pushing blade kicks up ice chips
        const [leg, bx] = PUSH[n];
        chipAt -= dt;
        if (leg && chipAt <= 0) {
          chipAt = 0.05;
          const lx = bx - AX;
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
        ctx.save();
        ctx.translate(pose.x, pose.y);
        ctx.rotate(lean);
        ctx.drawImage(img, n * FW, 0, FW, FH, -AX, -AY, FW, FH);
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
        marks = [];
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
