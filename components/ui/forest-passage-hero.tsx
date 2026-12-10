import { useEffect, useId, useRef, useState, type RefObject } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
  type Variants,
} from "framer-motion";
import { ArrowRight } from "lucide-react";

import tablePhoto from "../../assets/kitchen-table.webp";
import relief from "../../assets/kitchen-relief.png";

const SCENE = {
  src: tablePhoto, depth: relief, ratio: 2 / 3, plate: { u: 0.69, v: 0.16 },
  alt: "A wooden prep table, from a ball of pasta dough and a rolling pin to a plate of tagliatelle."
};

const TRAVEL = { wide: 1.6, tall: 2.25 };

// fx/fy: 0 shows the left/top edge of the photo, 1 the right/bottom edge.
const CAMERA = {
  // Constant climb rate; fx follows the bends of the path. The last 4% holds
  // on the clearing.
  at: [0, 0.3, 0.55, 0.8, 0.96, 1],
  fx: [0.50, 0.53, 0.61, 0.68, 0.75, 0.75],
  fy: [1, 0.6875, 0.427, 0.167, 0, 0],
  zoom: [1, 1.03, 1.05, 1.08, 1.1, 1.1],
};

// Parallax budget. The depth map is soft and low in contrast (a ingredient stands
// only 0.15 to 0.25 above the table next to it), so the shader reads relief
// against a blurred copy and stretches it; the slope of the whole photo
// counts at half weight. An offset is what relief +0.5 moves against -0.5.
// Kept small on purpose: about 2% of the width reads as height, more as jelly.
const DEPTH = {
  gain: 3.5,
  slope: 0.5,
  // Hard cap on the combined offset, in stage widths.
  maxOffset: 0.035,
  // While panning, ingredients run this many seconds of travel ahead of the table.
  lead: 0.09,
  leadMax: 0.03,
  // Slow circular drift of the hovering camera.
  sway: 0.005,
  swayPeriod: 9,
  // Pointer reach in px; ingredients and table part by about 5 px each way.
  pointer: 24,
  // Landing over the clearing: zoom, extra parallax, a push away from the
  // cabins that lifts the ingredients, and a slight pitch that settles again.
  landFrom: 0.8,
  landZoom: 0.16,
  landBoost: 0.35,
  landPush: 0.032,
  landPitch: (4 * Math.PI) / 180,
  // Fragment budget: big screens trade a little DPR for a steady 60 fps.
  maxPixels: 1_700_000,
};

type Puff = [rx: number, ry: number, x: number, y: number, alpha: number];

type Cloud = {
  band: "mid" | "near";
  // Scroll window in which the cloud crosses the stage from bottom to top.
  from: number;
  to: number;
  // Box in % of the stage; puffs are in % of the box and fade out inside it.
  left: number;
  width: number;
  height: number;
  drift: [number, number];
  peak: number;
  puffs: Puff[];
};

// Loose clusters of uneven puffs, never full width: a band with a straight
// edge reads as a graphic, not as mist. Mid clouds drift a little faster than
// the photo; the near bank is big, quick and slightly out of focus, and
// crosses the headline once, mid way.
const CLOUDS: Cloud[] = [
  {
    band: "mid",
    from: 0.02,
    to: 0.36,
    left: 46,
    width: 58,
    height: 60,
    drift: [0, -5],
    peak: 0.13,
    puffs: [
      [30, 34, 42, 52, 0.9],
      [20, 24, 70, 40, 0.7],
      [15, 18, 22, 62, 0.55],
    ],
  },
  {
    band: "near",
    from: 0.3,
    to: 0.5,
    left: -12,
    width: 84,
    height: 84,
    drift: [-4, 8],
    peak: 0.12,
    puffs: [
      [26, 30, 40, 50, 0.85],
      [18, 22, 68, 60, 0.65],
      [14, 17, 18, 40, 0.5],
    ],
  },
  {
    band: "mid",
    from: 0.52,
    to: 0.88,
    left: 8,
    width: 64,
    height: 60,
    drift: [4, -4],
    peak: 0.14,
    puffs: [
      [28, 32, 58, 48, 0.85],
      [20, 26, 28, 58, 0.65],
      [13, 16, 84, 38, 0.5],
    ],
  },
];

type FloorWisp = {
  // Centre in photo coordinates, width in photo widths, height to width.
  u: number;
  v: number;
  size: number;
  aspect: number;
  // Slow sideways creep over the whole journey, in photo widths.
  creep: number;
  puffs: Puff[];
};

// Thin mist lying in the low ground: over the pond, along the stream and at
// the edge of the clearing. Pinned to the photo, so it travels with the table.
const FLOOR_MIST: FloorWisp[] = [
  {
    u: 0.2,
    v: 0.7,
    size: 0.34,
    aspect: 0.5,
    creep: 0.03,
    puffs: [
      [34, 30, 40, 52, 0.9],
      [22, 22, 70, 44, 0.7],
      [16, 18, 18, 60, 0.6],
    ],
  },
  {
    u: 0.68,
    v: 0.81,
    size: 0.26,
    aspect: 0.55,
    creep: -0.025,
    puffs: [
      [32, 30, 46, 50, 0.85],
      [20, 22, 22, 58, 0.6],
    ],
  },
  {
    u: 0.3,
    v: 0.47,
    size: 0.24,
    aspect: 0.55,
    creep: 0.02,
    puffs: [
      [26, 24, 42, 54, 0.8],
      [16, 18, 70, 42, 0.6],
      [12, 14, 22, 40, 0.5],
      [10, 12, 60, 70, 0.45],
    ],
  },
  {
    u: 0.76,
    v: 0.24,
    size: 0.28,
    aspect: 0.55,
    creep: -0.02,
    puffs: [
      [30, 32, 44, 50, 0.85],
      [20, 22, 72, 58, 0.65],
      [14, 16, 20, 44, 0.5],
    ],
  },
];

const FLOOR_ALPHA = 0.12;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

const piecewise = (v: number, xs: number[], ys: number[]) => {
  if (v <= xs[0]) return ys[0];
  for (let i = 0; i < xs.length - 1; i += 1) {
    if (v <= xs[i + 1]) return ys[i] + ((ys[i + 1] - ys[i]) * (v - xs[i])) / (xs[i + 1] - xs[i]);
  }
  return ys[ys.length - 1];
};

// Box size in px for a stage of w by h.
const boxFor = (w: number, h: number) => {
  const bh = Math.max(w / SCENE.ratio, h * (w >= h ? TRAVEL.wide : TRAVEL.tall));
  return { bw: bh * SCENE.ratio, bh };
};

/* ---------- view: which part of the photo the stage shows ---------- */

// u0/v0 is the photo coordinate at the stage's top left, du/dv the share of
// the photo the stage spans. Both the image pan and the shader read this.
type View = { u0: number; v0: number; du: number; dv: number };

// Exactly the framing of the plain image pan.
const panView = (p: number, w: number, h: number): View => {
  const { bw, bh } = boxFor(w, h);
  const z = piecewise(p, CAMERA.at, CAMERA.zoom);
  const x = (w - bw * z) * piecewise(p, CAMERA.at, CAMERA.fx);
  const y = (h - bh * z) * piecewise(p, CAMERA.at, CAMERA.fy);
  return { u0: -x / (bw * z), v0: -y / (bh * z), du: w / (bw * z), dv: h / (bh * z) };
};

const landAt = (p: number) => {
  const t = clamp01((p - DEPTH.landFrom) / (1 - DEPTH.landFrom));
  return t * t * (3 - 2 * t);
};

// The shader's framing: the pan plus the landing zoom, then fitted so the
// furthest a sample can be pushed still lands on the photo. Only shrinks or
// nudges as much as needed, so the framing stays the pan's.
const depthView = (p: number, w: number, h: number) => {
  const pan = panView(p, w, h);
  const land = landAt(p);
  const pitch = DEPTH.landPitch * Math.sin(Math.PI * land);
  const zoom = 1 + DEPTH.landZoom * land;
  // The serving plate stays in place on screen while the view closes in on them.
  const fx = clamp01((SCENE.plate.u - pan.u0) / pan.du);
  const fy = clamp01((SCENE.plate.v - pan.v0) / pan.dv);
  let du = pan.du / zoom;
  let dv = pan.dv / zoom;
  let u0 = pan.u0 + fx * (pan.du - du);
  let v0 = pan.v0 + fy * (pan.dv - dv);
  const focal = 1.4 * Math.max(w, h);
  const reach =
    0.5 * DEPTH.maxOffset * w * (1 + DEPTH.landBoost * land) +
    0.5 * DEPTH.landPush * land * Math.hypot(w, h) +
    (0.25 * w * h * Math.sin(pitch)) / focal +
    2;
  const mu = (reach * du) / w;
  const mv = (reach * dv) / h;
  const s = Math.min(1, 1 / (du + 2 * mu), 1 / (dv + 2 * mv));
  const cu = u0 + du / 2;
  const cv = v0 + dv / 2;
  du *= s;
  dv *= s;
  u0 = Math.min(Math.max(cu - du / 2, mu * s), 1 - mu * s - du);
  v0 = Math.min(Math.max(cv - dv / 2, mv * s), 1 - mv * s - dv);
  return { view: { u0, v0, du, dv }, land, pitch, focal, fx, fy };
};

/* ---------- plain camera, also the fallback ---------- */

function Camera({
  progress,
  sw,
  sh,
}: {
  progress: MotionValue<number>;
  sw: MotionValue<number>;
  sh: MotionValue<number>;
}) {
  const width = useTransform([sw, sh], ([w, h]: number[]) => boxFor(w, h).bw);
  const height = useTransform([sw, sh], ([w, h]: number[]) => boxFor(w, h).bh);
  const scale = useTransform(progress, (p) => piecewise(p, CAMERA.at, CAMERA.zoom));
  const x = useTransform([progress, sw, sh], ([p, w, h]: number[]) => {
    const z = piecewise(p, CAMERA.at, CAMERA.zoom);
    return (w - boxFor(w, h).bw * z) * piecewise(p, CAMERA.at, CAMERA.fx);
  });
  const y = useTransform([progress, sw, sh], ([p, w, h]: number[]) => {
    const z = piecewise(p, CAMERA.at, CAMERA.zoom);
    return (h - boxFor(w, h).bh * z) * piecewise(p, CAMERA.at, CAMERA.fy);
  });

  return (
    <motion.img
      src={SCENE.src}
      alt={SCENE.alt}
      crossOrigin="anonymous"
      draggable={false}
      decoding="async"
      className="absolute left-0 top-0 max-w-none select-none"
      style={{ width, height, x, y, scale, transformOrigin: "0 0", willChange: "transform" }}
    />
  );
}

/* ---------- depth camera ---------- */

const VERTEX = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

// Parallax occlusion: walk from the ingredients down to the table along the
// offset and take the first surface the ray meets, so a ingredient covers what is
// behind it instead of dragging the table along. Six steps plus two secant
// refinements are enough for the soft depth map. Relief runs from -0.5 (table)
// to +0.5 (ingredient tops) around the local mean, which stays put.
const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform sampler2D uPhoto;
uniform sampler2D uDepth;
uniform sampler2D uMean;
uniform vec2 uRelief;
uniform vec2 uStage;
uniform vec4 uView;
uniform vec2 uOffset;
uniform vec3 uPush;
uniform vec3 uPitch;
uniform vec2 uEdge;

float gap(vec2 base, vec2 off, float mean, float e) {
  float d = texture2D(uDepth, base - off * e).r;
  return clamp((d - mean) * uRelief.x + (mean - 0.5) * uRelief.y, -0.5, 0.5) - e;
}

void main() {
  vec2 q = vUv * uStage - 0.5 * uStage;
  // Pitch with the top leaning away, solved back onto the flat photo.
  float y = q.y * uPitch.z / (uPitch.y * uPitch.z + q.y * uPitch.x);
  float x = q.x * (uPitch.z - y * uPitch.x) / uPitch.z;
  q = vec2(x, y) + 0.5 * uStage;

  vec2 toUv = uView.zw / uStage;
  vec2 base = uView.xy + q * toUv;
  vec2 off = (uOffset + (q - uPush.xy) * uPush.z) * toUv;
  float mean = texture2D(uMean, base).r;

  const int STEPS = 6;
  float tA = 0.5;
  float gA = gap(base, off, mean, 0.5);
  float tB = 0.5;
  float gB = gA;
  if (gA < 0.0) {
    for (int i = 1; i < STEPS; i++) {
      float t = 0.5 - float(i) / float(STEPS - 1);
      float g = gap(base, off, mean, t);
      if (g >= 0.0) {
        tB = t;
        gB = g;
        break;
      }
      tA = t;
      gA = g;
    }
    for (int k = 0; k < 2; k++) {
      float t = mix(tA, tB, clamp(gA / min(gA - gB, -0.00001), 0.0, 1.0));
      float g = gap(base, off, mean, t);
      if (g >= 0.0) {
        tB = t;
        gB = g;
      } else {
        tA = t;
        gA = g;
      }
    }
    tB = mix(tA, tB, clamp(gA / min(gA - gB, -0.00001), 0.0, 1.0));
  }
  vec2 uv = clamp(base - off * tB, uEdge, 1.0 - uEdge);
  gl_FragColor = vec4(texture2D(uPhoto, uv).rgb, 1.0);
}`;

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => {
      // Decode off the main thread before the upload needs the pixels.
      img.decode().then(
        () => resolve(img),
        () => resolve(img),
      );
    };
    img.onerror = () => reject(new Error(src));
    img.src = src;
  });

// Halves until close, then lands on the size: each step is a clean 2 x 2
// average, so the small copy is smooth instead of aliased.
const shrink = (img: HTMLImageElement | HTMLCanvasElement, w: number, h: number) => {
  let src: HTMLImageElement | HTMLCanvasElement = img;
  let cw = img.width;
  let ch = img.height;
  do {
    cw = Math.max(w, Math.round(cw / 2));
    ch = Math.max(h, Math.round(ch / 2));
    const c = document.createElement("canvas");
    c.width = cw;
    c.height = ch;
    c.getContext("2d")?.drawImage(src, 0, 0, cw, ch);
    src = c;
  } while (cw > w || ch > h);
  return src;
};

type Spring = { x: number; y: number; vx: number; vy: number };

// Critically damped, so nothing overshoots into a wobble.
const stepSpring = (s: Spring, tx: number, ty: number, k: number, dt: number) => {
  const c = 2 * Math.sqrt(k);
  s.vx += (k * (tx - s.x) - c * s.vx) * dt;
  s.vy += (k * (ty - s.y) - c * s.vy) * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
};

// Eases a vector into a radius instead of clipping it.
const softCap = (x: number, y: number, max: number) => {
  const len = Math.hypot(x, y);
  if (len < 1e-6 || max <= 0) return [0, 0];
  const k = (max * Math.tanh(len / max)) / len;
  return [x * k, y * k];
};

function DepthCamera({
  progress,
  stageRef,
  sw,
  sh,
  live,
}: {
  progress: MotionValue<number>;
  stageRef: RefObject<HTMLDivElement | null>;
  sw: MotionValue<number>;
  sh: MotionValue<number>;
  live: MotionValue<number>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [showImage, setShowImage] = useState(true);
  const [canvasOn, setCanvasOn] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const attrs: WebGLContextAttributes = {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: "low-power",
    };
    const gl2 = canvas.getContext("webgl2", attrs);
    const gl = (gl2 ?? canvas.getContext("webgl", attrs)) as WebGLRenderingContext | null;

    let disposed = false;
    let raf = 0;
    let visible = false;
    let ready = false;

    const fallBack = () => {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      live.set(0);
      setShowImage(true);
      setCanvasOn(false);
    };

    if (!gl) {
      fallBack();
      return;
    }

    const compile = (type: number, src: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
    };
    const vs = compile(gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram();
    if (!vs || !fs || !program) {
      fallBack();
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      fallBack();
      return;
    }
    gl.useProgram(program);

    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const u = (name: string) => gl.getUniformLocation(program, name);
    const uni = {
      photo: u("uPhoto"),
      depth: u("uDepth"),
      mean: u("uMean"),
      relief: u("uRelief"),
      stage: u("uStage"),
      view: u("uView"),
      offset: u("uOffset"),
      push: u("uPush"),
      pitch: u("uPitch"),
      edge: u("uEdge"),
    };
    gl.uniform1i(uni.photo, 0);
    gl.uniform1i(uni.depth, 1);
    gl.uniform1i(uni.mean, 2);
    gl.uniform2f(uni.relief, DEPTH.gain, DEPTH.slope);

    const textures: WebGLTexture[] = [];
    const maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    let photoSize = { w: 1024, h: 1536 };

    const upload = (unit: number, img: HTMLImageElement | HTMLCanvasElement, mips: boolean) => {
      let w = img.width;
      let h = img.height;
      // Rare small GPUs: shrink to fit rather than fail.
      const k = Math.min(1, maxSize / Math.max(w, h));
      const source = k < 1 ? shrink(img, Math.floor(w * k), Math.floor(h * k)) : img;
      w = source.width;
      h = source.height;
      const tex = gl.createTexture();
      if (!tex) return null;
      textures.push(tex);
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      // WebGL 1 cannot mipmap a 2160 x 3840 texture; plain linear is fine there.
      const mipmap = mips && gl2 !== null;
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        mipmap ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR,
      );
      if (mipmap) gl.generateMipmap(gl.TEXTURE_2D);
      return { w, h };
    };

    // Phones pan with the finger, so no pointer input and a lighter canvas.
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const dprCap = coarse ? 1.5 : 2;

    const pointer = { x: 0, y: 0 };
    const pointerPosition = { x: 0, y: 0 };
    let pointerChanged = false;
    const tilt: Spring = { x: 0, y: 0, vx: 0, vy: 0 };
    const lead: Spring = { x: 0, y: 0, vx: 0, vy: 0 };
    let prev: { cu: number; cv: number } | null = null;
    let clock = 0;
    let last = 0;
    let size = { w: 0, h: 0 };

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointerPosition.x = e.clientX;
      pointerPosition.y = e.clientY;
      pointerChanged = true;
    };
    const onLeave = () => {
      pointerChanged = false;
      pointer.x = 0;
      pointer.y = 0;
    };
    if (fine) {
      stage.addEventListener("pointermove", onPointer);
      stage.addEventListener("pointerleave", onLeave);
    }

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      clock += dt;

      const w = sw.get();
      const h = sh.get();
      if (w < 2 || h < 2) return;
      if (pointerChanged) {
        const r = stage.getBoundingClientRect();
        pointer.x = clamp01((pointerPosition.x - r.left) / r.width) * 2 - 1;
        pointer.y = clamp01((pointerPosition.y - r.top) / r.height) * 2 - 1;
        pointerChanged = false;
      }
      if (w !== size.w || h !== size.h) {
        const dpr = Math.min(
          window.devicePixelRatio || 1,
          dprCap,
          Math.sqrt(DEPTH.maxPixels / (w * h)),
        );
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
        size = { w, h };
        prev = null;
      }

      const p = progress.get();
      const pan = panView(p, w, h);
      const { view, land, pitch, focal, fx, fy } = depthView(p, w, h);

      // Pan speed in stage px per second, read off the photo point under the
      // centre of the stage. Content moves opposite to the window.
      const cu = pan.u0 + pan.du / 2;
      const cv = pan.v0 + pan.dv / 2;
      let vx = 0;
      let vy = 0;
      if (prev && dt > 0) {
        vx = (-(cu - prev.cu) / pan.du) * (w / dt);
        vy = (-(cv - prev.cv) / pan.dv) * (h / dt);
      }
      prev = { cu, cv };
      const [lx, ly] = softCap(vx * DEPTH.lead, vy * DEPTH.lead, DEPTH.leadMax * w);
      stepSpring(lead, lx, ly, 60, dt);
      stepSpring(tilt, pointer.x, pointer.y, 28, dt);

      const phase = (clock / DEPTH.swayPeriod) * Math.PI * 2;
      const sway = DEPTH.sway * w;
      // Crowns run ahead in the pan direction and lean away from the pointer,
      // as if the camera slid toward it.
      const [ox, oy] = softCap(
        lead.x + Math.cos(phase) * sway - tilt.x * DEPTH.pointer,
        lead.y + Math.sin(phase) * sway * 0.7 - tilt.y * DEPTH.pointer,
        DEPTH.maxOffset * w,
      );
      const strength = 1 + DEPTH.landBoost * land;

      gl.uniform2f(uni.stage, w, h);
      gl.uniform4f(uni.view, view.u0, view.v0, view.du, view.dv);
      gl.uniform2f(uni.offset, ox * strength, oy * strength);
      gl.uniform3f(uni.push, fx * w, fy * h, DEPTH.landPush * land);
      gl.uniform3f(uni.pitch, Math.sin(pitch), Math.cos(pitch), focal);
      gl.uniform2f(uni.edge, 0.5 / photoSize.w, 0.5 / photoSize.h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const run = () => {
      cancelAnimationFrame(raf);
      if (disposed || !ready || !visible || document.hidden) return;
      last = 0;
      prev = null;
      raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    io.observe(stage);
    document.addEventListener("visibilitychange", run);

    const onLost = (e: Event) => {
      e.preventDefault();
      fallBack();
    };
    canvas.addEventListener("webglcontextlost", onLost);

    Promise.all([loadImage(SCENE.src), loadImage(SCENE.depth)]).then(([photo, depth]) => {
      if (disposed) return;
      const ps = upload(0, photo, true);
      // A quarter size on purpose: a softer edge spreads the shift over more
      // pixels, so ingredient edges ease instead of streaking.
      const ds = upload(1, shrink(depth, 256, 384), false);
      // A few ingredients wide per texel: the mean the ingredients stand out from.
      const ms = upload(2, shrink(depth, 12, 18), false);
      if (!ps || !ds || !ms || gl.getError() !== gl.NO_ERROR) {
        fallBack();
        return;
      }
      photoSize = ps;
      ready = true;
      // Draw one frame before showing the canvas, so it never flashes black.
      frame(performance.now());
      cancelAnimationFrame(raf);
      animate(live, 1, {
        duration: 0.6,
        ease: "easeOut",
        onComplete: () => {
          if (!disposed) setShowImage(false);
        },
      });
      run();
    }, fallBack);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", run);
      canvas.removeEventListener("webglcontextlost", onLost);
      stage.removeEventListener("pointermove", onPointer);
      stage.removeEventListener("pointerleave", onLeave);
      textures.forEach((t) => gl.deleteTexture(t));
      gl.deleteBuffer(quad);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [progress, stageRef, sw, sh, live]);

  return (
    <>
      {showImage ? <Camera progress={progress} sw={sw} sh={sh} /> : null}
      {canvasOn ? (
        <motion.canvas
          ref={canvasRef}
          role="img"
          aria-label={SCENE.alt}
          className="absolute inset-0 block h-full w-full"
          style={{ opacity: live }}
        />
      ) : null}
    </>
  );
}

/* ---------- mist ---------- */

// Falls off to zero inside its own ellipse, so no puff is ever clipped.
const puff = ([rx, ry, x, y, a]: Puff) =>
  `radial-gradient(ellipse ${rx}% ${ry}% at ${x}% ${y}%, rgba(252,225,190,${a}), rgba(252,225,190,${a * 0.5}) 35%, rgba(252,225,190,0) 100%)`;

// Far wisps are small and made of more, tighter puffs: detail reads as in
// focus, as far away as the table they lie on. The falloff stays smooth, or a
// puff turns into a disc.
const crispPuff = ([rx, ry, x, y, a]: Puff) =>
  `radial-gradient(ellipse ${rx}% ${ry}% at ${x}% ${y}%, rgba(252,225,190,${a}), rgba(252,225,190,${a * 0.5}) 40%, rgba(252,225,190,${a * 0.14}) 72%, rgba(252,225,190,0) 100%)`;

function MistCloud({ cloud, progress }: { cloud: Cloud; progress: MotionValue<number> }) {
  const t = useTransform(progress, (p) => clamp01((p - cloud.from) / (cloud.to - cloud.from)));
  // From just below the stage to just above it, faster than the photo climbs.
  const start = 10000 / cloud.height;
  const y = useTransform(t, (v) => `${start - v * (start + 100)}%`);
  const x = useTransform(t, (v) => `${cloud.drift[0] + (cloud.drift[1] - cloud.drift[0]) * v}%`);
  const scale = useTransform(t, (v) => 0.94 + v * 0.12);
  const opacity = useTransform(t, (v) => cloud.peak * Math.sin(Math.PI * v));

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute top-0"
      style={{
        left: `${cloud.left}%`,
        width: `max(${cloud.width}%, 320px)`,
        height: `${cloud.height}%`,
        x,
        y,
        scale,
        opacity,
        // Near the lens: a touch out of focus, like a shallow depth of field.
        filter: cloud.band === "near" ? "blur(3px)" : undefined,
        background: cloud.puffs.map(puff).join(", "),
        willChange: "transform, opacity",
      }}
    />
  );
}

function FloorMist({ wisp, frame }: { wisp: FloorWisp; frame: MotionValue<StageFrame> }) {
  // Sized once per stage size against the photo at zoom 1; zoom is a scale.
  const width = useTransform(frame, (f) => wisp.size * f.bw);
  const height = useTransform(frame, (f) => wisp.size * f.bw * wisp.aspect);
  const scale = useTransform(frame, (f) => f.w / f.view.du / f.bw);
  const x = useTransform(
    frame,
    (f) => ((wisp.u + wisp.creep * f.p - f.view.u0) / f.view.du) * f.w - (wisp.size * f.bw) / 2,
  );
  const y = useTransform(
    frame,
    (f) => ((wisp.v - f.view.v0) / f.view.dv) * f.h - (wisp.size * f.bw * wisp.aspect) / 2,
  );

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute left-0 top-0"
      style={{
        width,
        height,
        x,
        y,
        scale,
        opacity: FLOOR_ALPHA,
        background: wisp.puffs.map(crispPuff).join(", "),
        willChange: "transform",
      }}
    />
  );
}

type StageFrame = { p: number; w: number; h: number; bw: number; view: View };

const CHAPTERS = [
  { name: "The idea", at: 0, lines: ["Start with", "the guest."], detail: "Who will come through the door, and what will bring them back? That is where we begin a café concept." },
  { name: "The menu", at: .30, lines: ["Roll out", "the menu."], detail: "At the tasting table, we work through ingredients, portions and the dishes a kitchen can make well every day." },
  { name: "The kitchen", at: .56, lines: ["Find the rhythm", "of service."], detail: "Follow an order from prep to pickup. Each station needs the right tools, space and a clear handoff." },
  { name: "The table", at: .82, lines: ["Bring it", "to the table."], detail: "The final test is the guest’s experience, from the first welcome to the last forkful." }
];
function ProjectLink() {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return <button className="project-link" type="button" onClick={() => document.querySelector<HTMLDialogElement>("#brief")?.showModal()}>
    <svg width="0" height="0" aria-hidden><defs><filter id={id} x="-15%" y="-50%" width="135%" height="200%"><feGaussianBlur in="SourceGraphic" stdDeviation="3.8" result="blur"/><feColorMatrix in="blur" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 21 -9" result="goo"/><feComposite in="SourceGraphic" in2="goo" operator="atop"/></filter></defs></svg>
    <span className="project-shapes" aria-hidden style={{filter:"url(#"+id+")"}}><i/><b/></span>
    <span className="project-label">Plan a project</span><span className="project-arrow"><ArrowRight size={18} aria-hidden/></span>
  </button>;
}
function StaticPassage() {
  return <div className="passage-static"><div className="passage-static-inner">
    <h2 className="passage-label">Our approach</h2>
    <ol>{CHAPTERS.map(c => <li key={c.name}><span className="passage-label">{c.name}</span><h3>{c.lines.join(" ")}</h3><p>{c.detail}</p></li>)}</ol>
    <ProjectLink/>
  </div></div>;
}
const rowAnimation: Variants = {
  before: {y:"105%"}, active:{y:"0%",transition:{duration:.58,ease:[.22,1,.36,1]}}, after:{y:"-110%",transition:{duration:.20}}
};
export function ForestPassageHero({still}: {still:boolean}) {
  return still ? <StaticPassage/> : <KitchenJourney/>;
}
function KitchenJourney() {
  const track = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null);
  const nearby = useInView(track,{margin:"300px 0px",once:true});
  const [index,setIndex] = useState(0);
  const activeChapter=useRef(0);
  const sw=useMotionValue(1440),sh=useMotionValue(900),live=useMotionValue(0);
  const {scrollYProgress}=useScroll({target:track,offset:["start start","end end"]});
  const progress=useSpring(scrollYProgress,{stiffness:110,damping:28,mass:.55,restDelta:.0002});
  useMotionValueEvent(progress,"change",value=>{
    let next=0;
    CHAPTERS.forEach((chapter,i)=>{if(value>=chapter.at)next=i;});
    if(next!==activeChapter.current){activeChapter.current=next;setIndex(next);}
  });
  useEffect(()=>{
    const el=stage.current!;
    const sync=()=>{sw.set(el.clientWidth);sh.set(el.clientHeight);};
    sync();const ro=new ResizeObserver(sync);ro.observe(el);return ()=>ro.disconnect();
  },[sw,sh]);
  const frame=useTransform([progress,sw,sh,live],([p,w,h,g]:number[])=>{
    const pan=panView(p,w,h);const depth=depthView(p,w,h).view;
    const view={u0:pan.u0+(depth.u0-pan.u0)*g,v0:pan.v0+(depth.v0-pan.v0)*g,du:pan.du+(depth.du-pan.du)*g,dv:pan.dv+(depth.dv-pan.dv)*g};
    return {p,w,h,bw:boxFor(w,h).bw,view};
  });
  function goTo(i:number) {
    if(!track.current||!stage.current)return;
    const top=track.current.getBoundingClientRect().top+window.scrollY;
    const length=track.current.offsetHeight-stage.current.offsetHeight;
    window.scrollTo({top:top+length*(CHAPTERS[i].at+.012),behavior:"instant"});
  }
  const chapter=CHAPTERS[index];
  return <div className="passage-track" ref={track}>
    <div className="passage-stage" ref={stage}>
      <div className="passage-picture" aria-hidden>
        {nearby ? <DepthCamera progress={progress} stageRef={stage} sw={sw} sh={sh} live={live}/> : <img src={SCENE.src} alt="" className="passage-poster"/>}
        {FLOOR_MIST.map(wisp=><FloorMist key={wisp.u} wisp={wisp} frame={frame}/>)}
        {CLOUDS.map(cloud=><MistCloud key={cloud.from} cloud={cloud} progress={progress}/>)}
      </div>
      <div className="passage-shade"/>
      <div className="passage-ui">
        <div className="passage-top"><h2 className="passage-label">Our approach</h2><a href="#consultancy" className="passage-skip">Skip to services ↓</a></div>
        <div className="passage-bottom">
          <div className="passage-story">
            <span className="passage-label chapter-label">{chapter.name}</span>
            <div className="passage-lines" aria-hidden>
              <AnimatePresence initial={false} mode="popLayout">
                <motion.h3 key={index} initial="before" animate="active" exit="after" variants={{active:{transition:{delayChildren:.12,staggerChildren:.055}}}}>
                  {chapter.lines.map((line,i)=><span className="line-mask" key={line}><motion.span className={i?"chapter-italic":""} variants={rowAnimation}>{line}</motion.span></span>)}
                </motion.h3>
              </AnimatePresence>
            </div>
            <p className="chapter-detail" aria-hidden>{chapter.detail}</p>
            {index===CHAPTERS.length-1 && <ProjectLink/>}
          </div>
          <div className="passage-controls">
            <div className="passage-progress-label"><span>Scroll through the kitchen</span><span>0{index+1} / 04</span></div>
            <nav aria-label="Kitchen chapters">{CHAPTERS.map((c,i)=><button key={c.name} aria-current={index===i?"step":undefined} aria-label={"Go to "+c.name} onClick={()=>goTo(i)}><span className={index>=i?"past":""}/></button>)}</nav>
          </div>
        </div>
      </div>
      <ol className="sr-only">{CHAPTERS.map(c=><li key={c.name}>{c.name}. {c.lines.join(" ")} {c.detail}</li>)}</ol>
    </div>
  </div>;
}
