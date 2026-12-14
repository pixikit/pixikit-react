import { cssColor } from '@/lib/pixikit/shader-canvas';

export type V3 = [number, number, number];

/** How a wire drawing looks; read every frame, so it can change live. */
export type WireLook = {
  backgroundColor: string;
  lineColor: string;
  activeColor: string;
  accent: string;
  lineWidth: number;
  markerSize: number;
  marker: 'diamond' | 'hexagon' | 'square' | 'circle';
  scale: number;
  /** Turn of the view around the vertical axis, in degrees. */
  yaw: number;
  /** Tilt of the view, in degrees; positive looks down from above. */
  pitch: number;
  active: boolean;
  interactive: boolean;
};

export type WireFrame = {
  /** Seconds since mount. */
  t: number;
  dt: number;
  hover: boolean;
  /** 0 at rest, 1 when hovered or held active, eased. */
  focus: number;
  reduced: boolean;
};

/** A line through 3D points; `hidden` draws it dotted where it runs behind the middle of the drawing. */
export type WirePath = { pts: V3[]; dotted?: boolean; hidden?: boolean; closed?: boolean };
/** A flat polygon drawn solid when it faces the viewer and dotted when it faces away. */
export type WireFace = { pts: V3[]; normal?: V3; marks?: boolean };
/** Eight corners in the order -x-y-z, +x-y-z, +x+y-z, -x+y-z, then the same with +z. Back edges are drawn dotted. */
export type WireBox = { corners: V3[]; dotted?: boolean; marks?: boolean };

export type WireScene = {
  paths?: WirePath[];
  faces?: WireFace[];
  boxes?: WireBox[];
  marks?: V3[];
  /** True when nothing in the scene is moving, so drawing can pause until something changes. */
  still?: boolean;
};

type Options = {
  look: () => WireLook;
  scene: (frame: WireFrame) => WireScene;
  maxDpr?: number;
};

const EDGES: [number, number, number, number][] = [
  [0, 1, 0, 2], [1, 2, 0, 5], [2, 3, 0, 3], [3, 0, 0, 4],
  [4, 5, 1, 2], [5, 6, 1, 5], [6, 7, 1, 3], [7, 4, 1, 4],
  [0, 4, 4, 2], [1, 5, 2, 5], [2, 6, 5, 3], [3, 7, 3, 4],
];
const BOX_FACES = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [3, 2, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5]];

export const rotate = (v: V3, axis: 'x' | 'y' | 'z', deg: number): V3 => {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const [x, y, z] = v;
  if (axis === 'y') return [x * c + z * s, y, -x * s + z * c];
  if (axis === 'x') return [x, y * c - z * s, y * s + z * c];
  return [x * c - y * s, x * s + y * c, z];
};

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** Turns a point around a hinge line through `pivot` along one axis. */
export const hinge = (p: V3, pivot: V3, axis: 'x' | 'y' | 'z', deg: number): V3 => add(rotate(sub(p, pivot), axis, deg), pivot);

/** The eight corners of a box, centred on `c` with half sizes `h`, passed through `map`. */
export const boxCorners = (c: V3, h: V3, map: (p: V3) => V3 = (p) => p): V3[] =>
  [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
  ].map(([x, y, z]) => map([c[0] + x * h[0], c[1] + y * h[1], c[2] + z * h[2]]));

/** A circle of radius `r` with `n` steps, laid out by `map` from its 2D point. */
export const circle = (r: number, n: number, map: (x: number, y: number) => V3): V3[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return map(Math.cos(a) * r, Math.sin(a) * r);
  });

export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function stamp(ctx: CanvasRenderingContext2D, kind: string, x: number, y: number, s: number) {
  const h = s / 2;
  ctx.beginPath();
  if (kind === 'diamond') {
    ctx.moveTo(x, y - h);
    ctx.lineTo(x + h, y);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x - h, y);
  } else if (kind === 'hexagon') {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      ctx.lineTo(x + Math.cos(a) * h, y + Math.sin(a) * h);
    }
  } else if (kind === 'square') {
    ctx.rect(x - h * 0.85, y - h * 0.85, h * 1.7, h * 1.7);
  } else {
    ctx.arc(x, y, h * 0.85, 0, Math.PI * 2);
  }
  ctx.closePath();
  ctx.fill();
}

/** Draws a 3D line scene on a canvas in orthographic view: back edges dotted, corner markers in the accent colour, lines brightening on hover or when active. Pauses offscreen and while the scene is still. Returns the cleanup and a wake call for prop changes. */
export function mountWire(canvas: HTMLCanvasElement, host: HTMLElement, { look, scene, maxDpr = 2 }: Options) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { stop: () => {}, wake: () => {} };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0;
  let last = 0;
  let t = 0;
  let visible = false;
  let over = false;
  let focus = 0;
  let colorsAt = -1e9;
  let rgb = { bg: [0, 0, 0], line: [0, 0, 0], on: [0, 0, 0], accent: [0, 0, 0] };
  const css = (c: number[], a = 1) => `rgba(${c.map((v) => Math.round(v * 255)).join(',')},${a})`;

  const draw = (now: number) => {
    const v = look();
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    t += dt;
    if (now - colorsAt > 1000) {
      colorsAt = now;
      rgb = {
        bg: v.backgroundColor === 'transparent' ? [0, 0, 0] : cssColor(v.backgroundColor, host),
        line: cssColor(v.lineColor, host),
        on: cssColor(v.activeColor, host),
        accent: cssColor(v.accent, host),
      };
    }
    const hover = v.interactive && over;
    focus += ((v.active || hover ? 1 : 0) - focus) * (1 - Math.exp(-dt * 8));
    const s = scene({ t, dt, hover, focus, reduced });

    const w = host.clientWidth;
    const h = host.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (v.backgroundColor !== 'transparent') {
      ctx.fillStyle = css(rgb.bg);
      ctx.fillRect(0, 0, w, h);
    }
    const unit = Math.min(w, h) * 0.36 * v.scale;
    const view = (p: V3): V3 => rotate(rotate(p, 'y', -v.yaw), 'x', v.pitch);
    const screen = (q: V3): V3 => [w / 2 + q[0] * unit, h / 2 - q[1] * unit, q[2]];
    const lineRgb = rgb.line.map((c, i) => c + (rgb.on[i] - c) * focus);
    ctx.lineWidth = v.lineWidth;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const dash = [1, 3.5 * Math.max(1, v.lineWidth)];
    const stroke = (pts: V3[], dotted: boolean, closed = false) => {
      ctx.setLineDash(dotted ? dash : []);
      ctx.strokeStyle = css(lineRgb, dotted ? 0.55 : 0.92);
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (closed) ctx.closePath();
      ctx.stroke();
    };
    const marks: V3[] = [];

    for (const path of s.paths ?? []) {
      const pts = path.pts.map((p) => screen(view(p)));
      if (!path.hidden) {
        stroke(pts, !!path.dotted, path.closed);
        continue;
      }
      for (let i = 1; i < pts.length; i++) {
        const back = pts[i][2] < -0.02 && pts[i - 1][2] < -0.02;
        stroke([pts[i - 1], pts[i]], back || !!path.dotted);
      }
    }

    for (const face of s.faces ?? []) {
      const q = face.pts.map(view);
      const n = face.normal ? view(face.normal) : normalOf(q);
      const front = n[2] >= 0;
      const pts = q.map(screen);
      stroke(pts, !front, true);
      if (face.marks) marks.push(...pts);
    }

    for (const box of s.boxes ?? []) {
      const q = box.corners.map(view);
      const mid = q.reduce<V3>((m, p) => add(m, [p[0] / 8, p[1] / 8, p[2] / 8]), [0, 0, 0]);
      const facing = BOX_FACES.map((f) => {
        const c = f.reduce<V3>((m, i) => add(m, [q[i][0] / 4, q[i][1] / 4, q[i][2] / 4]), [0, 0, 0]);
        return c[2] - mid[2] > 1e-4;
      });
      const pts = q.map(screen);
      for (const [a, b, f1, f2] of EDGES) {
        const seen = facing[f1] || facing[f2];
        stroke([pts[a], pts[b]], !!box.dotted || !seen);
      }
      if (box.marks) {
        for (let ci = 0; ci < 8; ci++) {
          const faces = BOX_FACES.map((f, fi) => (f.includes(ci) ? fi : -1)).filter((fi) => fi >= 0);
          const vis = faces.filter((fi) => facing[fi]).length;
          if (vis > 0 && vis < faces.length) marks.push(pts[ci]);
        }
      }
    }

    for (const p of s.marks ?? []) marks.push(screen(view(p)));
    ctx.setLineDash([]);
    ctx.fillStyle = css(rgb.accent, 0.78 + 0.22 * focus);
    for (const [x, y] of marks) stamp(ctx, v.marker, x, y, v.markerSize);
    return s.still === true;
  };

  const loop = (now: number) => {
    const still = draw(now);
    const v = look();
    const settled = Math.abs(focus - (v.active || (v.interactive && over) ? 1 : 0)) < 0.002;
    raf = visible && !(still && settled) ? requestAnimationFrame(loop) : 0;
  };
  const wake = () => {
    if (!raf && visible) {
      last = 0;
      raf = requestAnimationFrame(loop);
    }
  };
  const onEnter = () => {
    over = true;
    wake();
  };
  const onLeave = () => {
    over = false;
    wake();
  };
  host.addEventListener('pointerenter', onEnter);
  host.addEventListener('pointerleave', onLeave);
  const viewWatch = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting;
    if (visible) wake();
  });
  viewWatch.observe(host);
  const sizeWatch = new ResizeObserver(() => {
    last = 0;
    draw(performance.now());
  });
  sizeWatch.observe(host);
  return {
    stop: () => {
      cancelAnimationFrame(raf);
      viewWatch.disconnect();
      sizeWatch.disconnect();
      host.removeEventListener('pointerenter', onEnter);
      host.removeEventListener('pointerleave', onLeave);
    },
    wake,
  };
}

function normalOf(q: V3[]): V3 {
  const a = q[0] ?? [0, 0, 0];
  const b = q[1] ?? a;
  const c = q[2] ?? a;
  const u = sub(b, a);
  const w = sub(c, a);
  return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
}
