// "ValentinaLLM" in the site header: a dark glass pill with a liquid-metal
// rim, after the user's MetalButton (2026-12-16, "glowing this like"). It
// opens the chat (AskMe.tsx, the assistant-chat branch) through a window
// event, and only shows once the chat is on the page (html.has-ask-me), so it
// is never a dead button. Needs WebGL2; without it the rim is a still CSS
// gradient.
//
// Changed from the reference: the canvas is measured in the page's own pixels (offsetWidth)
// with the desktop zoom folded into the pixel ratio — the site is drawn at CSS
// zoom 1.25, which screen-pixel rects (getBoundingClientRect) would throw off.

import { useEffect, useRef, useState } from "react";
import "./valentina-llm.css";

const RING_WIDTH = 1.25; // metal ring, CSS px; the glass body is inset by this
const BLOOM_ROOM = 8; // canvas margin for the highlights' bloom, CSS px
const HOVER_SPEED = 2.2; // flow speed while hovered
const START_PHASE = 4; // so the first frame already has a highlight in view

function useLiquidMetal(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  buttonRef: React.RefObject<HTMLButtonElement | null>,
) {
  useEffect(() => {
    const canvas = canvasRef.current;
    const button = buttonRef.current;
    if (!canvas || !button) return;

    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
    const program = gl && createProgram(gl, VERT_SHADER, FRAG_SHADER);
    if (!gl || !program) {
      button.dataset.metal = "static";
      return;
    }
    button.dataset.metal = "live";
    gl.useProgram(program);

    // One triangle that covers the canvas.
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const u = (name: string) => gl.getUniformLocation(program, name);
    const uRes = u("u_res");
    const uDpr = u("u_dpr");
    const uTime = u("u_time");
    const uMetal = u("u_metal");
    const uNear = u("u_near");
    const uRing = u("u_ring");
    const uDark = u("u_dark");

    // The neighbour that catches the shine: the next pill in the header
    // (Projects), as Move money does in the reference.
    const neighbour = (button.parentElement?.nextElementSibling as HTMLElement | null) ?? null;

    // The canvas spans the button (plus room for the bloom) and its
    // neighbour, in the page's own px. Screen rects are zoomed, so they're
    // divided by the button's own screen/page ratio; device px per page px =
    // the screen's ratio × that zoom.
    let metalBox = [0, 0, 0, 0];
    let nearBox = [-1e4, -1e4, 0, 0];
    let dpr = 1;
    let zoom = 1;
    const layout = () => {
      const w = button.offsetWidth;
      const h = button.offsetHeight;
      const m = button.getBoundingClientRect();
      zoom = h > 0 ? m.height / h : 1;
      dpr = Math.min(window.devicePixelRatio || 1, 3) * zoom;
      let left = -BLOOM_ROOM;
      let top = -BLOOM_ROOM;
      let right = w + BLOOM_ROOM;
      let bottom = h + BLOOM_ROOM;
      let near: number[] | null = null;
      if (neighbour && neighbour.offsetParent) {
        const n = neighbour.getBoundingClientRect();
        near = [(n.left - m.left) / zoom, (n.top - m.top) / zoom, n.width / zoom, n.height / zoom];
        left = Math.min(left, near[0] - 1);
        top = Math.min(top, near[1] - 1);
        right = Math.max(right, near[0] + near[2] + 1);
        bottom = Math.max(bottom, near[1] + near[3] + 1);
      }
      const width = Math.ceil((right - left) * dpr);
      const height = Math.ceil((bottom - top) * dpr);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
      canvas.style.left = `${left}px`;
      canvas.style.top = `${top}px`;
      canvas.style.width = `${width / dpr}px`;
      canvas.style.height = `${height / dpr}px`;
      metalBox = [-left, -top, w, h];
      nearBox = near ? [near[0] - left, near[1] - top, near[2], near[3]] : [-1e4, -1e4, 0, 0];
    };

    // The flow has its own clock, so hovering can speed it up smoothly.
    let phase = START_PHASE;
    let speed = 1;
    let hovered = false;
    let last = performance.now();
    const draw = () => {
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uDpr, dpr);
      gl.uniform1f(uTime, phase);
      gl.uniform4f(uMetal, metalBox[0], metalBox[1], metalBox[2], metalBox[3]);
      gl.uniform4f(uNear, nearBox[0], nearBox[1], nearBox[2], nearBox[3]);
      // the ring is the reference's 1.25px on screen, whatever the zoom
      gl.uniform1f(uRing, RING_WIDTH / zoom);
      gl.uniform1f(uDark, 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    // Reduced motion: a still frame, redrawn only when something changes.
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      speed += ((hovered ? HOVER_SPEED : 1) - speed) * Math.min(1, dt * 3);
      phase += dt * speed;
      draw();
      raf = requestAnimationFrame(tick);
    };
    const play = () => {
      if (still || raf) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const pause = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    layout();
    draw();

    const onEnter = () => {
      hovered = true;
    };
    const onLeave = () => {
      hovered = false;
    };
    button.addEventListener("pointerenter", onEnter);
    button.addEventListener("pointerleave", onLeave);

    const relayout = () => {
      layout();
      draw();
    };
    const ro = new ResizeObserver(relayout);
    ro.observe(button);
    if (neighbour) ro.observe(neighbour);
    window.addEventListener("resize", relayout);

    // Run only while the button is on screen (it isn't while hidden on phones).
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? play() : pause()));
    io.observe(button);

    return () => {
      pause();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("resize", relayout);
      button.removeEventListener("pointerenter", onEnter);
      button.removeEventListener("pointerleave", onLeave);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
    };
  }, [canvasRef, buttonRef]);
}

function createProgram(gl: WebGL2RenderingContext, vert: string, frag: string) {
  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error("Shader compile error:", gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };
  const vs = compile(gl.VERTEX_SHADER, vert);
  const fs = compile(gl.FRAGMENT_SHADER, frag);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error("Program link error:", gl.getProgramInfoLog(program));
    return null;
  }
  return program;
}

export default function ValentinaLLM() {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [open, setOpen] = useState(false);
  useLiquidMetal(canvasRef, buttonRef);

  // the chat says when it opens or closes, so the button can say so too
  useEffect(() => {
    const onState = (e: Event) => setOpen(Boolean((e as CustomEvent<{ open: boolean }>).detail?.open));
    window.addEventListener("ask-me:state", onState);
    document.documentElement.classList.add("has-llm-button");
    return () => {
      window.removeEventListener("ask-me:state", onState);
      document.documentElement.classList.remove("has-llm-button");
    };
  }, []);

  return (
    <span className="vllm-wrap">
      <button
        ref={buttonRef}
        type="button"
        className="vllm"
        aria-expanded={open}
        aria-controls="am-panel"
        onClick={() => window.dispatchEvent(new CustomEvent("ask-me:toggle"))}
      >
        <canvas ref={canvasRef} className="vllm-metal" aria-hidden="true" />
        {/* the label (the user, 2026-12-17: "change ValentinaLLM to Ask
            Valentina"); the component keeps its old name */}
        Ask Valentina
      </button>
    </span>
  );
}

const VERT_SHADER = `#version 300 es
in vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// Liquid metal: chrome bands (a sharp highlight, a thin dark line, then a long
// fall from bright to dark) drift across the button, wobbled by noise. Red and
// blue read the bands slightly apart, so sharp edges split into thin rainbows.
// The user's shader, unchanged.
const FRAG_SHADER = `#version 300 es
precision highp float;

uniform vec2 u_res;     // canvas, device px
uniform float u_dpr;
uniform float u_time;   // flow clock, s
uniform vec4 u_metal;   // metal button: x, y, w, h in CSS px from the canvas's top-left
uniform vec4 u_near;    // the neighbour that catches the reflection
uniform float u_ring;   // ring width, CSS px
uniform float u_dark;   // 0 light, 1 dark

out vec4 outColor;

vec2 gradient(vec2 i) {
  float a = 6.2831853 * fract(sin(dot(i, vec2(12.9898, 78.233))) * 43758.5453);
  return vec2(cos(a), sin(a));
}

// Smooth 2D gradient noise, about -1..1.
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(gradient(i), f);
  float b = dot(gradient(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
  float c = dot(gradient(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
  float d = dot(gradient(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
  return 1.4 * mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

vec2 rot(vec2 v, float a) {
  float c = cos(a), s = sin(a);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}

// Signed distance to a pill, and the outward normal at its nearest point.
float pill(vec2 p, vec4 r, out vec2 n) {
  float rad = 0.5 * r.w;
  vec2 k = vec2(clamp(p.x, r.x + rad, r.x + r.z - rad), r.y + rad);
  vec2 v = p - k;
  float l = length(v);
  n = l > 1e-4 ? v / l : vec2(0.0, -1.0);
  return l - rad;
}

// One band of chrome, x in [0, 1).
float chrome(float x, float blur) {
  const float w0 = 0.06;
  const float w1 = 0.04;
  float c = smoothstep(0.0, blur, x);
  c = mix(c, 0.0, smoothstep(w0, w0 + blur, x));
  c = mix(c, 1.0, smoothstep(w0 + 0.4 * w1, w0 + 0.4 * w1 + blur, x));
  c = mix(c, 0.0, smoothstep(w0 + 0.55 * w1, w0 + 0.55 * w1 + blur, x));
  c = mix(c, 1.0, smoothstep(w0 + w1, w0 + w1 + blur, x));
  float fall = 1.0 - smoothstep(0.0, 1.0, (x - w0 - w1) / (1.0 - w0 - w1));
  return mix(c, fall, smoothstep(w0 + w1, w0 + w1 + 0.5 * blur, x));
}

const float REPEAT = 1.1;        // bands per button height
const float DISPERSION = 0.019;  // how far apart red and blue read the bands

// The metal at p (CSS px, canvas space). soft blurs the bands' edges, as a
// fraction of a band.
vec3 metal(vec2 p, float soft) {
  vec2 uv = (p - u_metal.xy - 0.5 * u_metal.zw) / u_metal.w;
  float t = u_time;
  float warp = noise(uv * vec2(0.6, 0.9) + vec2(0.11 * t, -0.07 * t));
  float fine = noise(uv * 1.8 + vec2(-0.05 * t, 0.09 * t) + 7.3);
  // Near-vertical bands, so they cross the long edges cleanly.
  vec2 r = rot(uv, 0.35 + 0.15 * sin(0.047 * t));
  float s = (0.55 * r.x + 0.16 * warp + 0.04 * fine) * REPEAT - 0.2 * t;
  float blur = 0.012 + soft + REPEAT * 1.2 / (u_metal.w * u_dpr);
  float d = DISPERSION * (0.7 + 0.5 * warp);
  vec3 b = vec3(
    chrome(fract(s + d), blur),
    chrome(fract(s), blur),
    chrome(fract(s - 1.3 * d), blur)
  );
  // Darker steel, so the highlights read as glints.
  b = pow(b, vec3(1.35));
  vec3 lo = mix(vec3(0.33, 0.34, 0.36), vec3(0.2, 0.2, 0.22), u_dark);
  vec3 hi = vec3(0.97, 0.975, 0.99);
  vec3 c = mix(lo, hi, b);
  // Lit from above.
  return mix(c, hi, 0.08 * smoothstep(0.05, -0.5, uv.y));
}

// The ring around q, softened along it (t is the ring's tangent at q).
vec3 metalSoft(vec2 q, vec2 t, float spread, float soft) {
  return 0.36 * metal(q, soft)
    + 0.2 * (metal(q + t * spread, soft) + metal(q - t * spread, soft))
    + 0.12 * (metal(q + t * 2.0 * spread, soft) + metal(q - t * 2.0 * spread, soft));
}

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

// Light over dark glass: mostly added, so it brightens what's under it.
vec4 addLight(vec3 c, float a) {
  return vec4(c * a, 0.2 * a);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) / u_dpr;
  vec4 col = vec4(0.0);
  vec2 centre = u_metal.xy + 0.5 * u_metal.zw;

  vec2 n;
  float d = pill(p, u_metal, n);

  // Ring: the metal inside the outline (the glass body covers the middle).
  if (d < 0.5 && d > -u_ring - 1.0) {
    float a = clamp(0.5 - d * u_dpr, 0.0, 1.0);
    col = vec4(metal(p, 0.0) * a, a);
  }

  // Bloom: in dark, the bright bands light the edge just outside the ring.
  if (u_dark > 0.5 && d > 0.0 && d < 6.0) {
    vec2 q = p - n * (d + 0.5 * u_ring);
    float bloom = smoothstep(0.7, 0.95, luma(metalSoft(q, vec2(-n.y, n.x), 1.5, 0.0))) * exp(-d / 1.2);
    col += addLight(vec3(1.0), 0.35 * bloom) * (1.0 - col.a);
  }

  // Reflection: the neighbour's facing end catches the ring, mirrored.
  vec2 nn;
  float dn = pill(p, u_near, nn);
  float mc = centre.x;
  float nc = u_near.x + 0.5 * u_near.z;
  float side = sign(nc - mc);
  float mEdge = mc + side * 0.5 * u_metal.z;
  float nEdge = nc - side * 0.5 * u_near.z;
  float into = (p.x - nEdge) * side;
  if (dn < 0.5 && into < 14.0) {
    float gap = (nEdge - mEdge) * side;
    float level = 1.0 - smoothstep(0.3, 0.8, abs(centre.y - (u_near.y + 0.5 * u_near.w)) / u_metal.w);
    float near = (1.0 - smoothstep(8.0, 40.0, gap)) * level;
    // Strong at the facing edge, gone 14px in.
    float reach = 1.0 - smoothstep(0.0, 14.0, into);
    reach *= reach;
    float inside = clamp(0.5 - dn * u_dpr, 0.0, 1.0);
    float depth = max(-dn, 0.0);
    float k = near * reach * inside;

    // Rim: the ring, mirrored and blurred, along the neighbour's edge.
    vec2 pm = vec2(mEdge + nEdge - p.x, p.y);
    float rim = 1.0 - smoothstep(0.4, 2.0, depth);
    vec3 cr = metal(pm, 0.07);
    // Wash: the ring's light, blurred further, just inside the edge.
    vec2 mn;
    float md = pill(pm, u_metal, mn);
    vec2 mq = pm - mn * (md + 0.5 * u_ring);
    vec3 cw = metalSoft(mq, vec2(-mn.y, mn.x), 3.0, 0.12);
    float wash = exp(-depth / 3.5);

    vec4 refl;
    if (u_dark > 0.5) {
      // Light on dark glass: only the bright bands reflect.
      refl = addLight(cr, 0.38 * rim * k * smoothstep(0.35, 0.95, luma(cr)))
        + addLight(cw, 0.17 * wash * k * smoothstep(0.45, 0.95, luma(cw)));
    } else {
      // Light glass: a softened copy on the rim; the wash carries only colour.
      float sat = max(max(cw.r, cw.g), cw.b) - min(min(cw.r, cw.g), cw.b);
      vec3 hue = cw / max(max(max(cw.r, cw.g), cw.b), 1e-3);
      refl = vec4(mix(cr, vec3(1.0), 0.2), 1.0) * 0.35 * rim * k
        + vec4(hue * 0.8, 1.0) * 0.35 * sat * wash * k;
    }
    col += refl * (1.0 - col.a);
  }

  outColor = col;
}
`;
