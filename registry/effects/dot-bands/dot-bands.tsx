'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

export type DotBandsProps = {
  /** The slope of the bands: `falling` runs down to the right, `rising` up to the right, `both` mirrors them toward the centre. */
  direction?: 'falling' | 'rising' | 'both';
  /** Where the bands sit; `both` leaves the centre third empty for content. */
  sides?: 'both' | 'left' | 'right' | 'full';
  /** How many bands per side. */
  bands?: number;
  /** The width of a band, in grid cells. */
  bandWidth?: number;
  /** A dot's size in pixels. */
  dotSize?: number;
  /** The space between dots, in pixels. */
  gap?: number;
  /** The shape of each dot. */
  shape?: 'circle' | 'square';
  /** The dot colour; any CSS colour, variables included. */
  color?: string;
  /** How packed the middle of a band is, 0 to 1. */
  density?: number;
  /** How often dots swap between faint, ring and solid: swaps per second per 100 dots. 0 stops it. */
  twinkle?: number;
  /** Turns dots near the pointer solid. */
  pointer?: boolean;
  /** The radius around the pointer that turns dots solid, in pixels. */
  pointerRadius?: number;
  /** The same seed draws the same bands. */
  seed?: number;
  className?: string;
};

const S = {
  root: 'pointer-events-none absolute inset-0 size-full overflow-hidden',
  canvas: 'block size-full',
};

type Opts = Required<Omit<DotBandsProps, 'className'>>;

type Grid = { x: Int32Array; y: Int32Array; state: Uint8Array; heat: Float32Array; n: number; size: number };

const FILL = [0.28, 0, 1];
const RING = 0.8;
const TAU = Math.PI * 2;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function resolveColor(host: Element, value: string) {
  const probe = document.createElement('span');
  probe.style.color = value;
  probe.style.display = 'none';
  host.appendChild(probe);
  const out = getComputedStyle(probe).color;
  probe.remove();
  return out;
}

function rand(seed: number, x: number, y: number, k: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed + 1, 2246822519) ^ Math.imul(k + 1, 3266489917);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const pickState = (r: number) => (r < 0.6 ? 0 : r < 0.88 ? 1 : 2);
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

type Region = { from: number; to: number; dir: number; k: number; lines: number[] };

function build(o: Opts, W: number, H: number, dpr: number): Grid {
  const size = Math.max(1, Math.round(o.dotSize * dpr));
  const step = Math.max(size + 1, Math.round((o.dotSize + o.gap) * dpr));
  const cols = Math.floor((W + step - size) / step);
  const rows = Math.floor((H + step - size) / step);
  const empty: Grid = { x: new Int32Array(0), y: new Int32Array(0), state: new Uint8Array(0), heat: new Float32Array(0), n: 0, size };
  if (cols < 1 || rows < 1) return empty;
  const ox = Math.floor((W - (cols * step - (step - size))) / 2);
  const oy = Math.floor((H - (rows * step - (step - size))) / 2);

  const left = o.direction === 'rising' ? -1 : 1;
  const right = o.direction === 'falling' ? 1 : -1;
  const spans: [number, number, number][] =
    o.sides === 'both'
      ? [[0, cols / 3, left], [(cols * 2) / 3, cols, right]]
      : o.sides === 'left'
        ? [[0, cols / 2, left]]
        : o.sides === 'right'
          ? [[cols / 2, cols, right]]
          : [[0, cols, o.direction === 'rising' ? -1 : 1]];
  const count = Math.max(1, Math.round(o.bands));
  const regions: Region[] = spans.map(([from, to, dir]) => {
    const k = Math.min(1, (0.9 * rows) / Math.max(to - from, 1));
    const lines = Array.from({ length: count }, (_, i) => ((i + 0.5) * rows) / count - (dir * k * (to - from)) / 2);
    return { from, to, dir, k, lines };
  });

  const lo = o.sides === 'both' ? 1 / 3 : 0;
  const half = Math.max(o.bandWidth, 1) / 2;
  const x = new Int32Array(cols * rows);
  const y = new Int32Array(cols * rows);
  const state = new Uint8Array(cols * rows);
  let n = 0;
  for (let cy = 0; cy < rows; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      const m = Math.abs(((cx + 0.5) / cols) * 2 - 1);
      const s = clamp01(clamp01((m - lo) / (1 - lo)) * 1.6);
      const fade = o.sides === 'full' ? 0.4 + 0.6 * m : s * s * (3 - 2 * s);
      let t = 0;
      for (const r of regions) {
        if (cx < r.from || cx >= r.to) continue;
        const norm = Math.sqrt(1 + r.k * r.k);
        for (const c of r.lines) {
          const d = Math.abs(cy - (c + r.dir * r.k * (cx - r.from))) / norm;
          const v = 1 - d / half;
          if (v > t) t = v;
        }
      }
      if (t <= 0) continue;
      if (rand(o.seed, cx, cy, 0) >= o.density * t ** 0.8 * fade) continue;
      x[n] = ox + cx * step;
      y[n] = oy + cy * step;
      state[n] = pickState(rand(o.seed, cx, cy, 1));
      n++;
    }
  }
  return { x, y, state, heat: new Float32Array(n), n, size };
}

function mount(box: HTMLElement, cv: HTMLCanvasElement, o: Opts): () => void {
  const ctx = cv.getContext('2d');
  if (!ctx) return () => {};
  const still = reducedMotion();
  let color = resolveColor(box, o.color);
  let grid = build(o, 0, 0, 1);
  let dpr = 1;
  let W = 0;
  let H = 0;
  let frame = 0;
  let last = 0;
  let visible = false;
  let acc = 0;
  let px = 0;
  let py = 0;
  let near = false;
  let warm = false;

  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    const lw = Math.max(1, Math.round(dpr));
    ctx.lineWidth = lw;
    const { x, y, state, heat, n, size } = grid;
    const r = size / 2;
    for (let i = 0; i < n; i++) {
      const s = state[i];
      const fill = FILL[s] + (1 - FILL[s]) * heat[i];
      const ring = s === 1 ? RING * (1 - heat[i]) : 0;
      if (fill > 0.01) {
        ctx.globalAlpha = fill;
        if (o.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(x[i] + r, y[i] + r, r, 0, TAU);
          ctx.fill();
        } else ctx.fillRect(x[i], y[i], size, size);
      }
      if (ring > 0.01) {
        ctx.globalAlpha = ring;
        if (o.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(x[i] + r, y[i] + r, Math.max(r - lw / 2, 0.5), 0, TAU);
          ctx.stroke();
        } else ctx.strokeRect(x[i] + lw / 2, y[i] + lw / 2, size - lw, size - lw);
      }
    }
    ctx.globalAlpha = 1;
  };

  const ease = (dt: number) => {
    const { x, y, heat, n, size } = grid;
    const rr = o.pointerRadius * dpr;
    const r2 = rr * rr;
    const half = size / 2;
    let any = false;
    for (let i = 0; i < n; i++) {
      const dx = x[i] + half - px;
      const dy = y[i] + half - py;
      const target = o.pointer && near && dx * dx + dy * dy < r2 ? 1 : 0;
      let h = heat[i];
      if (h !== target) {
        h += (target - h) * (1 - Math.exp(-dt * (target > h ? 20 : 2.5)));
        if (Math.abs(target - h) < 0.01) h = target;
        heat[i] = h;
      }
      if (h > 0) any = true;
    }
    warm = any;
  };

  const tick = (t: number) => {
    frame = 0;
    const dt = last ? Math.min((t - last) / 1000, 0.05) : 0.016;
    last = t;
    if (o.twinkle > 0 && grid.n > 0) {
      acc += (o.twinkle * grid.n * dt) / 100;
      for (let c = 0; acc >= 1 && c < 60; c++, acc--) {
        grid.state[(Math.random() * grid.n) | 0] = pickState(Math.random());
      }
      if (acc > 1) acc = 0;
    }
    ease(dt);
    draw();
    if (o.twinkle > 0 || warm || near) schedule();
    else last = 0;
  };

  const schedule = () => {
    if (!frame && !still && visible && !document.hidden) frame = requestAnimationFrame(tick);
  };

  const measure = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, Math.round(box.clientWidth * dpr));
    H = Math.max(1, Math.round(box.clientHeight * dpr));
    cv.width = W;
    cv.height = H;
    grid = build(o, W, H, dpr);
    draw();
  };

  const moved = (e: PointerEvent) => {
    if (!o.pointer) return;
    const b = cv.getBoundingClientRect();
    px = (e.clientX - b.left) * dpr;
    py = (e.clientY - b.top) * dpr;
    near = true;
    if (still) {
      ease(10);
      draw();
    } else schedule();
  };
  const left = () => {
    near = false;
    if (still) {
      ease(10);
      draw();
    } else schedule();
  };
  const refresh = () => {
    color = resolveColor(box, o.color);
    draw();
  };
  const sync = () => {
    if (visible && !document.hidden) schedule();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    }
  };

  measure();
  const ro = new ResizeObserver(measure);
  ro.observe(box);
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  io.observe(box);
  const mo = new MutationObserver(refresh);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
  const scheme = window.matchMedia('(prefers-color-scheme: dark)');
  scheme.addEventListener('change', refresh);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pointermove', moved, { passive: true });
  document.documentElement.addEventListener('pointerleave', left);
  window.addEventListener('blur', left);

  return () => {
    cancelAnimationFrame(frame);
    ro.disconnect();
    io.disconnect();
    mo.disconnect();
    scheme.removeEventListener('change', refresh);
    document.removeEventListener('visibilitychange', sync);
    window.removeEventListener('pointermove', moved);
    document.documentElement.removeEventListener('pointerleave', left);
    window.removeEventListener('blur', left);
  };
}

/** A background of diagonal bands of dots that twinkle and turn solid near the pointer. */
export function DotBands({
  direction = 'both',
  sides = 'both',
  bands = 3,
  bandWidth = 7,
  dotSize = 4,
  gap = 4,
  shape = 'circle',
  color = 'var(--primary)',
  density = 0.7,
  twinkle = 6,
  pointer = true,
  pointerRadius = 120,
  seed = 1,
  className,
}: DotBandsProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    return mount(el, cv, { direction, sides, bands, bandWidth, dotSize, gap, shape, color, density, twinkle, pointer, pointerRadius, seed });
  }, [direction, sides, bands, bandWidth, dotSize, gap, shape, color, density, twinkle, pointer, pointerRadius, seed]);

  return (
    <div ref={box} aria-hidden data-slot="dot-bands" className={cn(S.root, className)}>
      <canvas ref={canvas} className={S.canvas} />
    </div>
  );
}
