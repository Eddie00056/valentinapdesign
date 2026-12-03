/* Liquid-metal objects. Turns any <img class="mtl"> (a cut-out object with
   alpha) into a live WebGL2 render of that object in polished chrome.

   The image supplies two things only:
     • its silhouette (alpha), upsampled and re-thresholded so edges stay
       crisp at any size, and
     • its form: a blurred copy of the alpha is a height field (the shape
       "inflated" from its outline), whose slope gives a surface normal; the
       render's own luminance rides on top as occlusion / moulded detail.
   The surface is the user's liquid-metal shader (Wealthsimple Pro rim):
   chrome bands — sharp highlight, thin dark line, long fall — drifting and
   noise-wobbled, red/blue reading them slightly apart so sharp edges split
   into thin rainbows. Here the bands are looked up by the REFLECTED view
   vector, so they wrap around the form instead of sliding across it.
   Saturated parts of the source (green glass, flame) become mint metal.

   Each image is wrapped in a span that takes over its layout (size, margins,
   vertical-align, animation classes); the image stays inside, invisible, as
   the fallback if WebGL2 is unavailable. */

const VERT = `#version 300 es
in vec2 aPos;
out vec2 v_uv;
void main() {
  v_uv = vec2(aPos.x * .5 + .5, .5 - aPos.y * .5);
  gl_Position = vec4(aPos, 0., 1.);
}`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D u_img;   // the object, straight alpha
uniform sampler2D u_h;     // blurred alpha = height
uniform float u_time;
uniform float u_bump;
uniform float u_px;        // device px across the object's height
uniform float u_gain;      // exposure, so dark and bright sources read as one metal
in vec2 v_uv;
out vec4 o;

vec2 gradient(vec2 i) {
  float a = 6.2831853 * fract(sin(dot(i, vec2(12.9898, 78.233))) * 43758.5453);
  return vec2(cos(a), sin(a));
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6. - 15.) + 10.);
  float a = dot(gradient(i), f);
  float b = dot(gradient(i + vec2(1, 0)), f - vec2(1, 0));
  float c = dot(gradient(i + vec2(0, 1)), f - vec2(0, 1));
  float d = dot(gradient(i + vec2(1, 1)), f - vec2(1, 1));
  return 1.4 * mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
vec2 rot(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }

// One band of chrome, x in [0,1) — verbatim from the pill shader.
float chrome(float x, float blur) {
  const float w0 = 0.06, w1 = 0.04;
  float c = smoothstep(0., blur, x);
  c = mix(c, 0., smoothstep(w0, w0 + blur, x));
  c = mix(c, 1., smoothstep(w0 + .4 * w1, w0 + .4 * w1 + blur, x));
  c = mix(c, 0., smoothstep(w0 + .55 * w1, w0 + .55 * w1 + blur, x));
  c = mix(c, 1., smoothstep(w0 + w1, w0 + w1 + blur, x));
  float fall = 1. - smoothstep(0., 1., (x - w0 - w1) / (1. - w0 - w1));
  return mix(c, fall, smoothstep(w0 + w1, w0 + w1 + .5 * blur, x));
}

float luma(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }

void main() {
  vec4 t = texture(u_img, v_uv);
  // the render's silhouette, with its soft paper fringe trimmed
  float a = smoothstep(.18, .62, t.a);
  if (a < .003) { o = vec4(0); return; }
  vec3 src = min(t.rgb * u_gain, vec3(1.));
  float lum = luma(src);

  // normals from the render's shading (its moulding) + a little of the outline dome
  vec2 px = 1.25 / vec2(textureSize(u_h, 0));
  float hL = texture(u_h, v_uv - vec2(px.x, 0)).r, hR = texture(u_h, v_uv + vec2(px.x, 0)).r;
  float hU = texture(u_h, v_uv - vec2(0, px.y)).r, hD = texture(u_h, v_uv + vec2(0, px.y)).r;
  vec3 n = normalize(vec3((hL - hR) * u_bump, (hU - hD) * u_bump, 1.));
  vec3 r = reflect(vec3(0, 0, -1), n);

  float T = u_time;
  float warp = noise(v_uv * vec2(1.1, 1.5) + vec2(.11 * T, -.07 * T));
  float fine = noise(v_uv * 3.2 + vec2(-.05 * T, .09 * T) + 7.3);
  vec2 q = rot(r.xy * .9 + (v_uv - .5) * .55, .35 + .15 * sin(.047 * T));
  float s = (q.x + .25 * q.y + .16 * warp + .04 * fine) * 1.1 - .2 * T;
  float blur = .02 + 2. / u_px;
  float d = .006 * (.7 + .5 * warp);
  vec3 b = vec3(chrome(fract(s + d), blur), chrome(fract(s), blur), chrome(fract(s - 1.3 * d), blur));
  b = pow(b, vec3(1.35));

  // base: the render's chrome, contrast pushed toward polished steel
  float base = smoothstep(.06, .95, lum);
  base = pow(base, 1.25);
  vec3 lo = vec3(.07, .075, .085), hi = vec3(.99, .99, 1.);
  vec3 steel = mix(lo, hi, base);
  // the liquid bands as a moving reflection: they brighten the lit side,
  // darken the falls, and lean on the form so the base still reads
  vec3 refl = mix(lo, hi, b);
  float k = .42 + .2 * (1. - n.z);
  vec3 c = mix(steel, refl * (.55 + .75 * base), k);
  c += .16 * pow(1. - n.z, 2.) * hi;                 // edge fresnel
  c = mix(c, hi, .06 * smoothstep(.6, .0, v_uv.y)); // top light

  // saturated parts (green glass, flame) → mint metal on the same rule
  float mx = max(src.r, max(src.g, src.b)), mn = min(src.r, min(src.g, src.b));
  float acc = smoothstep(.2, .4, (mx - mn) / max(mx, .001));
  vec3 mLo = vec3(.0, .13, .08), mHi = vec3(.8, 1., .9);
  vec3 mint = mix(mix(mLo, mHi, pow(smoothstep(.04, .9, lum), 1.1)), mix(mLo, mHi, b), .38);
  mint += .14 * pow(1. - n.z, 2.) * vec3(.6, 1., .8);
  c = mix(c, mint, acc);

  o = vec4(c * a, a);
}`;


/* Empty glass (the user's acrylic reference): the body is see-through, the
   light lives in the edges. Outer rim = where the silhouette ends, split
   R/G/B along the outward normal so it fringes into a thin rainbow; a thin
   inner line where the glass thickness turns; the render's moulding lines
   (its luminance gradient) become internal glass edges; the liquid chrome
   bands ride along all of them as moving glints. */
const FRAG_GLASS = FRAG.slice(0, FRAG.indexOf("void main()")).replace(
  "uniform sampler2D u_h;",
  "uniform sampler2D u_h;\nuniform sampler2D u_d;   // silhouette blurred: 1 deep inside, .5 at the edge",
) + `
float D(vec2 p) { return texture(u_d, p).r; }
// a bevel: bright core right at the edge, falling off over the glass thickness
float rim(float x) { float k = 1. - smoothstep(.5, .9, x); return k * k * (3. - 2. * k); }
float line(float x, float at, float w) { float k = (x - at) / w; return exp(-k * k); }

void main() {
  vec4 t = texture(u_img, v_uv);
  float a = smoothstep(.18, .62, t.a);
  if (a < .003) { o = vec4(0); return; }

  vec2 tx = 1. / vec2(textureSize(u_d, 0));
  float dc = D(v_uv);
  vec2 g = vec2(D(v_uv + vec2(tx.x, 0)) - D(v_uv - vec2(tx.x, 0)), D(v_uv + vec2(0, tx.y)) - D(v_uv - vec2(0, tx.y)));
  vec2 nOut = -g / max(length(g), 1e-5);

  // dispersion: each channel reads the edge a little further along the normal
  float sp = 1.6;
  vec3 Rs = vec3(rim(D(v_uv - nOut * tx * sp)), rim(dc), rim(D(v_uv + nOut * tx * sp)));
  vec3 inner = vec3(line(dc, .93, .022));
  // light from the upper left: edges facing it flare, the far side stays dim
  float lit = .35 + .65 * smoothstep(-.4, .9, dot(nOut, normalize(vec2(-.55, -.85))));

  // moulding → internal edges
  float lum = luma(min(t.rgb * u_gain, vec3(1.)));
  vec2 th = 1.2 / vec2(textureSize(u_h, 0));
  float lx = texture(u_h, v_uv + vec2(th.x, 0)).r - texture(u_h, v_uv - vec2(th.x, 0)).r;
  float ly = texture(u_h, v_uv + vec2(0, th.y)).r - texture(u_h, v_uv - vec2(0, th.y)).r;
  float facet = smoothstep(.035, .16, length(vec2(lx, ly)));

  // liquid glints travelling along the edges
  float T = u_time;
  float warp = noise(v_uv * vec2(1.1, 1.5) + vec2(.11 * T, -.07 * T));
  vec2 q = rot(v_uv - .5 + nOut * .08, .35 + .15 * sin(.047 * T));
  float s = (q.x + .3 * q.y + .16 * warp) * 1.4 - .2 * T;
  float blur = .03 + 2. / u_px;
  float b = pow(chrome(fract(s), blur), 1.2);
  // rainbow only where a glint passes; elsewhere the rim is clean white
  vec3 R = mix(vec3(Rs.g), Rs, smoothstep(.45, .95, b));

  // a long faint streak across the empty body, like light through a slab
  float streak = .10 * b * (1. - R.g);

  vec3 c = R * lit * (.55 + 1.1 * b) + inner * (.2 + .6 * b) * lit + facet * (.35 + .9 * b) * vec3(.92, .95, 1.);
  c += streak + .05 * vec3(.82, .87, .93);                  // clear body: a faint cool lift, never a dark tint
  c *= vec3(.93, .96, 1.);                                  // cool glass white

  // saturated source parts read as mint-tinted glass
  float mx = max(t.r, max(t.g, t.b)), mn = min(t.r, min(t.g, t.b));
  float acc = smoothstep(.22, .42, (mx - mn) / max(mx, .001));
  c = mix(c, c * vec3(.55, 1.15, .85) + vec3(.0, .05, .03), acc);

  float alpha = clamp(max(max(R.r, R.b) * lit, max(facet * .75, inner.g * .45)) + .035 + streak, 0., 1.);
  o = vec4(c * a, alpha * a);
}`;

type Item = { gl: WebGL2RenderingContext; canvas: HTMLCanvasElement; host: HTMLElement; uT: WebGLUniformLocation | null; uPx: WebGLUniformLocation | null; card: Element | null };

function program(gl: WebGL2RenderingContext, frag = FRAG) {
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; }
    return s;
  };
  const v = sh(gl.VERTEX_SHADER, VERT), f = sh(gl.FRAGMENT_SHADER, frag);
  if (!v || !f) return null;
  const p = gl.createProgram()!;
  gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
  return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
}

function texture(gl: WebGL2RenderingContext, unit: number, src: TexImageSource) {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

/* the height field: the silhouette, blurred so it rises smoothly from its edge */
/* the silhouette alone, white, blurred: reads ~.5 on the edge, 1 deep inside */
function silhouette(img: HTMLImageElement) {
  const k = 2, w = img.naturalWidth * k, h = img.naturalHeight * k;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const x = c.getContext("2d")!;
  x.fillStyle = "#000"; x.fillRect(0, 0, w, h);
  x.filter = `brightness(0) invert(1) blur(${Math.max(3, Math.round(Math.min(w, h) * 0.034))}px)`;
  x.drawImage(img, 0, 0, w, h);
  return c;
}

function heightField(img: HTMLImageElement) {
  const k = 2, w = img.naturalWidth * k, h = img.naturalHeight * k;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const x = c.getContext("2d")!;
  // luminance of the render, lightly blurred: bright = raised toward the light
  x.filter = `grayscale(1) blur(${Math.max(1, Math.round(Math.min(w, h) * 0.008))}px)`;
  x.drawImage(img, 0, 0, w, h);
  // plus a soft dome from the outline so edges still turn away
  x.globalCompositeOperation = "lighter";
  x.globalAlpha = .35;
  x.filter = `brightness(0) invert(1) blur(${Math.round(Math.min(w, h) * 0.03)}px)`;
  x.drawImage(img, 0, 0, w, h);
  return c;
}

/* mean luminance of the solid pixels → gain that brings it to polished-steel mid-grey */
function gain(img: HTMLImageElement) {
  const c = document.createElement("canvas");
  c.width = 64; c.height = Math.max(1, Math.round(64 * img.naturalHeight / img.naturalWidth));
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(img, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height).data;
  let sum = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { sum += (.2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]) / 255; n++; }
  const mean = n ? sum / n : .5;
  return Math.min(2.4, Math.max(1, .5 / mean));
}

export function mountLiquidMetal(root: ParentNode = document) {
  const items: Item[] = [];
  const hover = new WeakMap<Element, boolean>();

  root.querySelectorAll<HTMLImageElement>("img.mtl").forEach((img) => {
    const host = document.createElement("span");
    host.className = img.className.replace("mtl", "mtl-host");
    host.style.cssText = img.getAttribute("style") || "";
    // carry every other attribute across — data-z for parallax, and Astro's
    // data-astro-cid-* scope marker so the page's scoped CSS still matches
    for (const at of [...img.attributes]) if (!["src", "alt", "class", "style"].includes(at.name)) host.setAttribute(at.name, at.value);
    img.removeAttribute("style");
    img.className = "mtl-src";
    img.replaceWith(host);
    host.append(img);

    const canvas = document.createElement("canvas");
    canvas.className = "mtl-gl";
    for (const at of [...img.attributes]) if (at.name.startsWith("data-astro-cid")) canvas.setAttribute(at.name, at.value);
    host.append(canvas);

    const start = () => {
      host.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
      const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true });
      const glass = (host.dataset.mat || "glass") === "glass";
      const p = gl && program(gl, glass ? FRAG_GLASS : FRAG);
      if (!gl || !p) { host.dataset.metal = "static"; return; }
      host.dataset.metal = "live";
      gl.useProgram(p);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const aPos = gl.getAttribLocation(p, "aPos");
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
      texture(gl, 0, img);
      texture(gl, 1, heightField(img));
      if (glass) { texture(gl, 2, silhouette(img)); host.dataset.glass = ""; }
      gl.uniform1i(gl.getUniformLocation(p, "u_img"), 0);
      gl.uniform1i(gl.getUniformLocation(p, "u_h"), 1);
      gl.uniform1i(gl.getUniformLocation(p, "u_d"), 2);
      gl.uniform1f(gl.getUniformLocation(p, "u_bump"), 4);
      gl.uniform1f(gl.getUniformLocation(p, "u_gain"), gain(img));
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const card = host.closest(".card");
      if (card && !hover.has(card)) {
        hover.set(card, false);
        card.addEventListener("pointerenter", () => hover.set(card, true));
        card.addEventListener("pointerleave", () => hover.set(card, false));
      }
      items.push({ gl, canvas, host, uT: gl.getUniformLocation(p, "u_time"), uPx: gl.getUniformLocation(p, "u_px"), card });
    };
    img.complete && img.naturalWidth ? start() : img.addEventListener("load", start, { once: true });
  });

  // one clock per card, so hovering a card speeds only its metal (as the pill does)
  const clocks = new WeakMap<Element | object, { phase: number; speed: number }>();
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let last = performance.now();
  const frame = (now: number) => {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    for (const it of items) {
      const r = it.host.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) continue;
      const dpr = Math.min(devicePixelRatio || 1, 3);
      const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (it.canvas.width !== w || it.canvas.height !== h) { it.canvas.width = w; it.canvas.height = h; it.gl.viewport(0, 0, w, h); }
      const key = it.card || it;
      let c = clocks.get(key);
      if (!c) clocks.set(key, (c = { phase: 4, speed: 1 }));
      if (it === items.find((x) => (x.card || x) === key)) {
        c.speed += (((it.card && hover.get(it.card)) ? 2.2 : 1) - c.speed) * Math.min(1, dt * 3);
        if (!still) c.phase += dt * c.speed;
      }
      it.gl.uniform1f(it.uT, c.phase + r.left * .002);   // neighbours sit at slightly different points in the flow
      it.gl.uniform1f(it.uPx, h);
      it.gl.clearColor(0, 0, 0, 0);
      it.gl.clear(it.gl.COLOR_BUFFER_BIT);
      it.gl.drawArrays(it.gl.TRIANGLE_STRIP, 0, 4);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
