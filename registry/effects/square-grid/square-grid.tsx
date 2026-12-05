'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type SquareGridProps = {
  /** The shape of the cells. `cross` and `dot` draw markers where grid lines would meet. */
  shape?: 'square' | 'tile' | 'hexagon' | 'triangle' | 'diamond' | 'circle' | 'cross' | 'dot';
  /** The size of each cell, in pixels. */
  cellSize?: number;
  /** The thickness of the grid lines, in pixels. */
  lineWidth?: number;
  /** Which way the grid drifts. `none` holds it still. */
  direction?: 'diagonal' | 'up' | 'down' | 'left' | 'right' | 'none';
  /** How fast the grid drifts. */
  speed?: number;
  /** The colour of the grid lines; any CSS colour. */
  lineColor?: string;
  /** The colour cell borders light up in under the pointer. */
  hoverColor?: string;
  /** The colour that fills lit cells. Follows `hoverColor` when empty. */
  hoverFillColor?: string;
  /** How solid the inside of a lit cell gets, 0 for outlines only to 1. */
  fillOpacity?: number;
  /** Lights cells in shifting rainbow colours instead of the hover colour. */
  rainbow?: boolean;
  /** Tilts the grid back in perspective, in degrees. Positive pushes the top away. */
  tiltX?: number;
  /** Turns the grid sideways in perspective, in degrees. Positive pushes the right side away. */
  tiltY?: number;
  /** The size of the light around the pointer, in cells. 0 lights only the cell under it. */
  radius?: number;
  /** How long lit cells take to fade after the pointer moves on, in seconds. */
  trail?: number;
  /** The soft glow around lit cells, 0 to 1. */
  glow?: number;
  /** Lets random cells light up on their own now and then, 0 to 1. */
  twinkle?: number;
  /** Fades the grid out toward the edges, 0 to 1. */
  fade?: number;
  /** A click sends a ring of lit cells rolling out across the grid. */
  clickCascade?: boolean;
  /** Draws the grid in from the middle when it first appears. */
  intro?: boolean;
  /** The opacity of the whole grid. */
  opacity?: number;
  /** The colour behind the grid. */
  backgroundColor?: string;
  /** Freezes the drift and the lights. */
  paused?: boolean;
  /** The highest device pixel ratio drawn; the screen's by default, capped at 2. */
  dpr?: number;
  className?: string;
  /** Inline styles for the container. */
  style?: CSSProperties;
};

type Cfg = Required<Omit<SquareGridProps, 'className' | 'style' | 'dpr'>> & { dpr?: number };

type Pointer = { x: number; y: number; vx: number; vy: number; inside: boolean; down: boolean };

type Scene = {
  resize: (w: number, h: number) => void;
  draw: (t: number, dt: number) => void;
  press?: (x: number, y: number) => void;
  release?: (x: number, y: number) => void;
};

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let swatch: CanvasRenderingContext2D | null = null;

/** Any CSS colour, `var()` and `currentColor` included, as 0..255 `[r, g, b]`. */
function rgbOf(value: string, host: Element): [number, number, number] {
  const probe = document.createElement('span');
  probe.style.color = value;
  probe.style.display = 'none';
  host.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  swatch ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!swatch) return [0, 0, 0];
  swatch.clearRect(0, 0, 1, 1);
  swatch.fillStyle = '#000';
  swatch.fillStyle = computed || value;
  swatch.fillRect(0, 0, 1, 1);
  const [r, g, b] = swatch.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => {
  const k = clamp01((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};

/** Fades the drawn frame out toward the edges; `amount` 0..1. */
function fadeEdges(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number, reach = 0.5) {
  if (amount <= 0) return;
  const k = Math.min(amount, 1) * reach;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  for (const horizontal of [true, false]) {
    const g = horizontal ? ctx.createLinearGradient(0, 0, w, 0) : ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(k, '#000');
    g.addColorStop(1 - k, '#000');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

/** Sizes the canvas to its box, runs the scene while visible, and returns the cleanup. */
function mountCanvas(
  box: HTMLElement,
  cv: HTMLCanvasElement,
  make: (ctx: CanvasRenderingContext2D, pointer: Pointer) => Scene,
  state: () => { paused: boolean; dpr?: number },
): () => void {
  const ctx = cv.getContext('2d');
  if (!ctx) return () => {};
  const pointer: Pointer = { x: -9999, y: -9999, vx: 0, vy: 0, inside: false, down: false };
  const scene = make(ctx, pointer);
  const still = reducedMotion();
  let frame = 0;
  let visible = false;
  let last = 0;
  let elapsed = still ? 6 : 0;
  let w = 0;
  let h = 0;
  let ratio = 0;
  let px = 0;
  let py = 0;
  let seen = false;

  const measure = () => {
    w = box.clientWidth;
    h = box.clientHeight;
    ratio = Math.min(window.devicePixelRatio || 1, Math.max(state().dpr || 2, 0.5), 2);
    const dpr = ratio;
    cv.width = Math.max(1, Math.round(w * dpr));
    cv.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scene.resize(w, h);
  };
  const paint = (dt: number) => {
    ctx.clearRect(0, 0, w, h);
    scene.draw(elapsed, dt);
  };
  const loop = (now: number) => {
    const now_ = state();
    if (Math.min(window.devicePixelRatio || 1, Math.max(now_.dpr || 2, 0.5), 2) !== ratio) measure();
    const dt = now_.paused ? 0 : Math.min((now - last) / 1000, 0.05);
    last = now;
    elapsed += dt;
    if (dt > 0) {
      const tracked = pointer.inside && seen;
      const k = tracked ? 0.45 : 1;
      pointer.vx += ((tracked ? (pointer.x - px) / dt : 0) - pointer.vx) * k;
      pointer.vy += ((tracked ? (pointer.y - py) / dt : 0) - pointer.vy) * k;
      px = pointer.x;
      py = pointer.y;
      seen = pointer.inside;
    }
    paint(dt);
    frame = requestAnimationFrame(loop);
  };
  const run = () => {
    cancelAnimationFrame(frame);
    if (still || !visible) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  };

  // Layout pixels, so an ancestor transform does not skew the pointer.
  const locate = (event: PointerEvent) => {
    const r = cv.getBoundingClientRect();
    const sx = r.width / (cv.offsetWidth || 1) || 1;
    const sy = r.height / (cv.offsetHeight || 1) || 1;
    const x = (event.clientX - r.left) / sx;
    const y = (event.clientY - r.top) / sy;
    pointer.x = x;
    pointer.y = y;
    pointer.inside = x >= 0 && y >= 0 && x <= w && y <= h;
  };
  const onLeave = () => {
    pointer.inside = false;
    pointer.down = false;
  };
  const onDown = (event: PointerEvent) => {
    locate(event);
    if (!pointer.inside) return;
    pointer.down = true;
    scene.press?.(pointer.x, pointer.y);
  };
  const onUp = (event: PointerEvent) => {
    locate(event);
    if (pointer.down) scene.release?.(pointer.x, pointer.y);
    pointer.down = false;
  };

  measure();
  paint(0);
  const ro = new ResizeObserver(() => {
    measure();
    paint(0);
  });
  ro.observe(box);
  const io =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          run();
        });
  if (io) io.observe(box);
  else {
    visible = true;
    run();
  }
  window.addEventListener('pointermove', locate, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  window.addEventListener('blur', onLeave);

  return () => {
    cancelAnimationFrame(frame);
    ro.disconnect();
    io?.disconnect();
    window.removeEventListener('pointermove', locate);
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('blur', onLeave);
  };
}

const DRIFT: Record<Cfg['direction'], [number, number]> = {
  diagonal: [0.7071, 0.7071],
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
  none: [0, 0],
};

const ROUND = Array.from({ length: 20 }, (_, i) => [Math.cos((i / 20) * Math.PI * 2), Math.sin((i / 20) * Math.PI * 2)]);
const HEX = Array.from({ length: 6 }, (_, i) => [Math.cos(((i * 60 + 30) * Math.PI) / 180), Math.sin(((i * 60 + 30) * Math.PI) / 180)]);

function makeSquareGrid(
  ctx: CanvasRenderingContext2D,
  pointer: Pointer,
  host: HTMLElement,
  read: () => Cfg,
): Scene {
  const first = read();
  const css = (rgb: [number, number, number], a = 1) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
  const line = rgbOf(first.lineColor, host);
  const hover = rgbOf(first.hoverColor, host);
  const fill = rgbOf(first.hoverFillColor || first.hoverColor, host);
  const heat = new Map<number, number>();
  const rings: { u: number; v: number; r: number }[] = [];
  const pts: number[] = [];
  let w = 0;
  let h = 0;
  let driftX = 0;
  let driftY = 0;
  let sinA = 0;
  let cosA = 1;
  let sinB = 0;
  let cosB = 1;
  let depth = 1000;

  const project = (u: number, v: number, out: number[]) => {
    const y = v * cosA;
    const z = v * sinA;
    const x = u * cosB + z * sinB;
    const zz = -u * sinB + z * cosB;
    const k = depth / (depth - zz);
    out.push(w / 2 + x * k, h / 2 + y * k);
  };
  const unproject = (sx: number, sy: number): [number, number] => {
    const nx = cosA * sinB;
    const ny = -sinA;
    const nz = cosA * cosB;
    const x = sx - w / 2;
    const y = sy - h / 2;
    const s = (-nz * depth) / (nx * x + ny * y - nz * depth);
    const qx = s * x;
    const qy = s * y;
    const qz = depth - s * depth;
    const x1 = qx * cosB - qz * sinB;
    const z1 = qx * sinB + qz * cosB;
    return [x1, qy * cosA + z1 * sinA];
  };

  return {
    resize: (width, height) => {
      w = width;
      h = height;
      depth = Math.max(w, h) * 1.3;
    },
    press: (x, y) => {
      if (!read().clickCascade) return;
      const [u, v] = unproject(x, y);
      rings.push({ u, v, r: 0 });
    },
    draw: (t, dt) => {
      const c = read();
      const size = Math.max(8, c.cellSize);
      const a = (clampTilt(c.tiltX) * Math.PI) / 180;
      const b = (clampTilt(c.tiltY) * Math.PI) / 180;
      sinA = Math.sin(a);
      cosA = Math.cos(a);
      sinB = Math.sin(b);
      cosB = Math.cos(b);
      const [dx, dy] = DRIFT[c.direction] ?? DRIFT.none;
      driftX += dx * c.speed * 40 * dt;
      driftY += dy * c.speed * 40 * dt;

      // The slice of the plane that is on screen.
      let minU = Infinity;
      let maxU = -Infinity;
      let minV = Infinity;
      let maxV = -Infinity;
      for (const [sx, sy] of [[0, 0], [w, 0], [0, h], [w, h]]) {
        const [u, v] = unproject(sx, sy);
        minU = Math.min(minU, u);
        maxU = Math.max(maxU, u);
        minV = Math.min(minV, v);
        maxV = Math.max(maxV, v);
      }
      const cap = Math.max(w, h) * 2;
      minU = Math.max(minU, -cap);
      maxU = Math.min(maxU, cap);
      minV = Math.max(minV, -cap);
      maxV = Math.min(maxV, cap);

      const hex = c.shape === 'hexagon';
      const tri = c.shape === 'triangle';
      const marker = c.shape === 'cross' || c.shape === 'dot';
      const stepX = tri ? size / 2 : size;
      const stepY = hex || tri ? size * 0.866 : size;
      const i0 = Math.floor((minU - driftX) / stepX) - 1;
      const i1 = Math.ceil((maxU - driftX) / stepX) + 1;
      const j0 = Math.floor((minV - driftY) / stepY) - 1;
      const j1 = Math.ceil((maxV - driftY) / stepY) + 1;

      const [pu, pv] = pointer.inside ? unproject(pointer.x, pointer.y) : [1e9, 1e9];
      const far = Math.hypot(w, h) * 0.7;
      for (let r = rings.length - 1; r >= 0; r--) {
        rings[r].r += 620 * dt;
        if (rings[r].r > far) rings.splice(r, 1);
      }
      const cool = dt / Math.max(c.trail, 0.05);
      heat.forEach((value, key) => {
        if (value - cool <= 0) heat.delete(key);
        else heat.set(key, value - cool);
      });

      ctx.globalAlpha = clamp01(c.opacity);
      if (c.backgroundColor && c.backgroundColor !== 'transparent') {
        ctx.fillStyle = c.backgroundColor;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.save();
      if (c.intro && t < 1.6) {
        const k = smooth(0, 1.5, t);
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, far * 1.05 * k, 0, Math.PI * 2);
        ctx.clip();
      }
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.lineWidth = c.lineWidth;
      ctx.strokeStyle = css(line);
      ctx.fillStyle = css(line);
      ctx.beginPath();
      // Plain cells light in fours around the grid corner nearest the pointer.
      const snap = c.shape === 'square' || c.shape === 'tile';
      const gu = snap ? Math.round((pu - driftX) / stepX) * stepX + driftX : pu;
      const gv = snap ? Math.round((pv - driftY) / stepY) * stepY + driftY : pv;
      const lit: { level: number; from: number; to: number; i: number; j: number }[] = [];
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          let cu = i * stepX + driftX;
          let cv = j * stepY + driftY;
          const up = tri && ((i + j) & 1) === 0;
          if (hex) cu += (j & 1) * size * 0.5;
          else if (tri) cv += up ? stepY * 0.667 : stepY * 0.333;
          else if (!marker) {
            cu += size / 2;
            cv += size / 2;
          }
          const key = (i + 4096) * 8192 + (j + 4096);
          // Light from the pointer, a click ring and the odd twinkle.
          const d = Math.hypot(cu - gu, cv - gv) / size;
          let glowing = c.radius <= 0 ? (d < 0.5 ? 1 : 0) : clamp01((c.radius + 0.2 - d) / (Math.max(c.radius, 0.5) * 0.6));
          if (c.twinkle > 0 && dt > 0 && Math.random() < c.twinkle * dt * 0.05) glowing = Math.max(glowing, 0.5 + Math.random() * 0.5);
          let level = heat.get(key) ?? 0;
          if (glowing > level) {
            level = glowing;
            heat.set(key, level);
          }
          for (const ring of rings) {
            const off = Math.abs(Math.hypot(cu - ring.u, cv - ring.v) - ring.r) / size;
            if (off < 1.15) level = Math.max(level, Math.min(1, (1 - ring.r / far) * (1 - ring.r / far) * 2.4) * Math.min(1, (1.15 - off) * 2.5));
          }

          const from = pts.length;
          if (c.shape === 'square' || c.shape === 'tile') {
            const half = c.shape === 'tile' ? size * 0.42 : size / 2;
            project(cu - half, cv - half, pts);
            project(cu + half, cv - half, pts);
            project(cu + half, cv + half, pts);
            project(cu - half, cv + half, pts);
          } else if (c.shape === 'diamond') {
            project(cu, cv - size / 2, pts);
            project(cu + size / 2, cv, pts);
            project(cu, cv + size / 2, pts);
            project(cu - size / 2, cv, pts);
          } else if (hex) {
            for (const [x, y] of HEX) project(cu + x * size * 0.5774, cv + y * size * 0.5774, pts);
          } else if (tri) {
            const top = j * stepY + driftY;
            project(cu - size / 2, up ? top + stepY : top, pts);
            project(cu + size / 2, up ? top + stepY : top, pts);
            project(cu, up ? top : top + stepY, pts);
          } else if (c.shape === 'circle') {
            for (const [x, y] of ROUND) project(cu + x * size * 0.43, cv + y * size * 0.43, pts);
          } else if (c.shape === 'cross') {
            const arm = size * (0.12 + 0.1 * level);
            project(cu - arm, cv, pts);
            project(cu + arm, cv, pts);
            project(cu, cv - arm, pts);
            project(cu, cv + arm, pts);
          } else {
            const r = Math.max(c.lineWidth, 0.5) * (1.4 + 2 * level);
            for (const [x, y] of ROUND) project(cu + x * r, cv + y * r, pts);
          }
          if (c.shape === 'cross') {
            ctx.moveTo(pts[from], pts[from + 1]);
            ctx.lineTo(pts[from + 2], pts[from + 3]);
            ctx.moveTo(pts[from + 4], pts[from + 5]);
            ctx.lineTo(pts[from + 6], pts[from + 7]);
          } else {
            ctx.moveTo(pts[from], pts[from + 1]);
            for (let q = from + 2; q < pts.length; q += 2) ctx.lineTo(pts[q], pts[q + 1]);
            ctx.closePath();
          }
          if (level > 0.02) lit.push({ level, from, to: pts.length, i, j });
        }
      }
      if (c.shape === 'dot') ctx.fill();
      else ctx.stroke();

      for (const cell of lit) {
        const level = cell.level;
        const tint = c.rainbow ? `hsla(${(((cell.i * 37 + cell.j * 53 + t * 70) % 360) + 360) % 360},90%,60%,` : null;
        ctx.beginPath();
        if (c.shape === 'cross') {
          ctx.moveTo(pts[cell.from], pts[cell.from + 1]);
          ctx.lineTo(pts[cell.from + 2], pts[cell.from + 3]);
          ctx.moveTo(pts[cell.from + 4], pts[cell.from + 5]);
          ctx.lineTo(pts[cell.from + 6], pts[cell.from + 7]);
        } else {
          ctx.moveTo(pts[cell.from], pts[cell.from + 1]);
          for (let q = cell.from + 2; q < cell.to; q += 2) ctx.lineTo(pts[q], pts[q + 1]);
          ctx.closePath();
        }
        ctx.shadowBlur = 0;
        if (!marker) {
          ctx.fillStyle = tint ? `${tint}${c.fillOpacity * level})` : css(fill, c.fillOpacity * level);
          ctx.fill();
        }
        ctx.shadowColor = tint ? `${tint}1)` : css(hover);
        ctx.shadowBlur = c.glow * 18 * level;
        ctx.strokeStyle = tint ? `${tint}${level})` : css(hover, level);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.lineWidth = c.lineWidth + 0.5 * level;
        if (c.shape === 'dot') ctx.fill();
        else ctx.stroke();
      }
      ctx.shadowBlur = 0;
      ctx.restore();
      pts.length = 0;
      ctx.globalAlpha = 1;
      fadeEdges(ctx, w, h, c.fade, 0.32);
    },
  };
}

const clampTilt = (v: number) => Math.max(-70, Math.min(70, v));

/** A drifting grid of cells that light up under the pointer, leave a fading trail and send a ring of light out from a click. */
export function SquareGrid({
  shape = 'square',
  cellSize = 40,
  lineWidth = 1,
  direction = 'diagonal',
  speed = 0.5,
  lineColor = '#2a2734',
  hoverColor = '#ffffff',
  hoverFillColor = '',
  fillOpacity = 0.15,
  rainbow = false,
  tiltX = 0,
  tiltY = 0,
  radius = 1.5,
  trail = 0.6,
  glow = 0.35,
  twinkle = 0,
  fade = 1,
  clickCascade = true,
  intro = true,
  opacity = 1,
  backgroundColor = 'transparent',
  paused = false,
  dpr,
  className,
  style,
}: SquareGridProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cfg: Cfg = {
    shape, cellSize, lineWidth, direction, speed, lineColor, hoverColor, hoverFillColor, fillOpacity, rainbow, tiltX, tiltY,
    radius, trail, glow, twinkle, fade, clickCascade, intro, opacity, backgroundColor, paused, dpr,
  };
  const live = useRef(cfg);

  useEffect(() => {
    live.current = cfg;
  });

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    return mountCanvas(el, cv, (ctx, pointer) => makeSquareGrid(ctx, pointer, el, () => live.current), () => live.current);
  }, [lineColor, hoverColor, hoverFillColor]);

  return (
    <div ref={box} aria-hidden data-slot="square-grid" className={cn('pointer-events-none relative block h-80 w-full', className)} style={style}>
      <canvas ref={canvas} className="absolute inset-0 block size-full" />
    </div>
  );
}
