// A small pixel-art Santa skiing through the chat panel's empty space, just
// above the question bar (the user, 2026-12-17, with their own sprite sheet,
// "Pixel Santa Skiing Sprite Sheet.png"). He comes in from the left edge,
// skis two loop-de-loops, leaves a fading dotted trail, leaves through the
// right edge, pauses, and goes again.
//
// One canvas, drawn in on-screen px. It sits over the panel's empty strip,
// never over the question bar (its bottom follows the form's height), the
// panel's overflow clips it, and it takes no clicks. When the conversation
// grows into the strip he fades out rather than ski over the words, and
// comes back when there's room. Nothing runs with reduced motion.
//
// The sprite: public/chat/santa-ski.png, 8 frames of 142×128 (2×), cut from
// the owner's sheet with a transparent ground, every frame aligned on the
// bottom of the skis (anchor x 77, y 128).

import { useEffect, useRef } from "react";

const SRC = "/chat/santa-ski.png";
const FRAMES = 8;
const FW = 142; // one frame, sprite px
const FH = 128;
const AX = 77; // the skis' contact point in a frame, sprite px
const TALL = 64; // on screen, px
const FPS = 12;
const PAUSE = 1.6; // s between runs
const TRAIL_LIFE = 2.2; // s for a trail dot to fade
const TRAIL_STEP = 7; // px of path between dots

type Pt = { x: number; y: number; s: number };

// The run, in on-screen px for a strip w × h: in flat from the left, two loops
// (a prolate cycloid: x = x0 + a·t − b·sin t, y = yc − b·cos t; it loops while
// b > a, and its bottoms meet the flats level and tangent), out flat right.
function track(w: number, h: number): Pt[] {
  const yb = h - 14; // the snow line
  const b = Math.min(46, (h - 30) / 2); // loop height / 2
  const a = Math.min(26, w / 17); // stretch: the loops' spacing is 2πa
  const yc = yb - b;
  const x0 = w / 2 - a * Math.PI;
  const pts: Pt[] = [];
  const push = (x: number, y: number) => {
    const p = pts[pts.length - 1];
    pts.push({ x, y, s: p ? p.s + Math.hypot(x - p.x, y - p.y) : 0 });
  };
  const start = x0 - a * Math.PI;
  const end = x0 + 3 * a * Math.PI;
  for (let x = -FW; x < start; x += 4) push(x, yb);
  for (let i = 0; i <= 400; i++) {
    const t = -Math.PI + (4 * Math.PI * i) / 400;
    push(x0 + a * t - b * Math.sin(t), yc - b * Math.cos(t));
  }
  for (let x = end + 4; x <= w + FW; x += 4) push(x, yb);
  return pts;
}

export default function SantaSki() {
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
    let pts: Pt[] = [];
    let total = 0;
    let top = 0; // the run's highest point
    const size = () => {
      // the strip sits on the question bar, whatever its height
      cv.style.bottom = `${form.offsetHeight}px`;
      const r = cv.getBoundingClientRect(); // on-screen px (the page is zoomed)
      const dpr = window.devicePixelRatio || 1;
      w = r.width;
      h = r.height;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      pts = track(w, h);
      total = pts[pts.length - 1].s;
      top = Math.min(...pts.map((p) => p.y));
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(panel);
    ro.observe(form);

    // where along the run, and the look there
    let seg = 0;
    const at = (s: number) => {
      while (seg < pts.length - 2 && pts[seg + 1].s < s) seg++;
      while (seg > 0 && pts[seg].s > s) seg--;
      const p = pts[seg];
      const q = pts[seg + 1];
      const f = q.s > p.s ? (s - p.s) / (q.s - p.s) : 0;
      return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, ang: Math.atan2(q.y - p.y, q.x - p.x) };
    };

    let s = 0; // px along the run
    let lean = 0; // the drawn angle, eased toward the track's
    let wait = 0; // s left in the pause
    let clock = 0;
    let lastDot = -Infinity;
    let dots: { x: number; y: number; t: number }[] = [];
    let hidden = false;
    let raf = 0;
    let last = 0;

    const reset = () => {
      s = 0;
      seg = 0;
      lean = 0;
      lastDot = -Infinity;
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      clock += dt;
      ctx.clearRect(0, 0, w, h);
      if (!pts.length || !img.complete || !img.naturalWidth) return;

      let pose: ReturnType<typeof at> | null = null;
      if (wait > 0) {
        wait -= dt;
        if (wait <= 0) reset();
      } else {
        // a little gravity: quicker low, slower over the top of a loop
        const here = at(s);
        const low = (here.y - top) / Math.max(1, h - 14 - top);
        s += (105 + 95 * low) * dt;
        if (s >= total) {
          wait = PAUSE;
        } else {
          pose = at(s);
          if (s - lastDot >= TRAIL_STEP) {
            dots.push({ x: pose.x, y: pose.y, t: clock });
            lastDot = s;
          }
        }
      }

      // the trail: faint dots that fade as he goes
      dots = dots.filter((d) => clock - d.t < TRAIL_LIFE);
      for (const d of dots) {
        const k = 1 - (clock - d.t) / TRAIL_LIFE;
        ctx.fillStyle = `rgba(255, 255, 255, ${0.32 * k})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      if (pose) {
        // lean into the turn: ease toward the track's angle the short way
        let d = pose.ang - lean;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        lean += d * Math.min(1, dt * 14);
        const k = TALL / FH;
        const n = Math.floor(clock * FPS) % FRAMES;
        ctx.save();
        ctx.translate(pose.x, pose.y);
        ctx.rotate(lean);
        ctx.drawImage(img, n * FW, 0, FW, FH, -AX * k, -TALL, FW * k, TALL);
        ctx.restore();
      }
    };

    // he skis only while the strip is empty: a conversation that reaches it
    // fades him out, and he starts over once there's room again
    const check = () => {
      const top = cv.getBoundingClientRect().top;
      const lastMsg = log.lastElementChild as HTMLElement | null;
      const bottom = lastMsg ? lastMsg.getBoundingClientRect().bottom : 0;
      const full = log.scrollHeight > log.clientHeight + 1 || bottom > top - 8;
      if (full === hidden) return;
      hidden = full;
      cv.classList.toggle("is-off", full);
      if (full) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else {
        reset();
        dots = [];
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
