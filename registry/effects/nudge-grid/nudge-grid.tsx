'use client';

import { useEffect, useImperativeHandle, useRef, type CSSProperties, type ReactNode, type Ref } from 'react';
import { cn } from '@/lib/utils';

export type NudgeGridColor = string | { stops: [string, string] };

export type NudgeGridHandle = {
  /** Sends a ring out from a point in pixels inside the grid; the centre when left out. */
  burst: (x?: number, y?: number) => void;
};

export type NudgeGridProps = {
  /** The width of the grid, any CSS length or a number of pixels. */
  width?: string | number;
  /** The height of the grid, any CSS length or a number of pixels. */
  height?: string | number;
  /** The distance between shapes, in pixels. */
  cellSize?: number;
  /** How far the pointer reaches, as a percentage of the shorter side, 5 to 80. */
  influenceRadiusVmin?: number;
  /** Seconds a shape takes to swell once the pointer or a ring reaches it. */
  attackTime?: number;
  /** Seconds a shape takes to shrink back once it is let go. */
  releaseTime?: number;
  /** How large a resting shape is, as a fraction of a swollen one at scale 1. */
  idleScale?: number;
  /** The smallest scale a shape swells to; each one picks its own between this and the largest. */
  minPeakScale?: number;
  /** The largest scale a shape swells to. */
  maxPeakScale?: number;
  /** How fast a click's ring spreads, in pixels per second. */
  burstSpeed?: number;
  /** How wide a click's ring is, in pixels. */
  burstThickness?: number;
  /** The colour behind the shapes. Transparent by default. */
  backgroundColor?: string;
  /** Which shapes the grid is made of; each cell draws one of them. */
  shapes?: ('circle' | 'triangle' | 'square')[];
  /** The colours cells pick from: a CSS colour, or two colours for a gradient. */
  colors?: NudgeGridColor[];
  /** The highest device pixel ratio drawn. */
  dpr?: number;
  /** The opacity of the whole grid. */
  opacity?: number;
  /** Handle with burst(x, y). */
  ref?: Ref<NudgeGridHandle>;
  /** Content layered above the grid. */
  children?: ReactNode;
  className?: string;
  /** Inline styles for the container. */
  style?: CSSProperties;
};

const S = {
  root: 'relative block h-full min-h-60 w-full overflow-hidden',
  canvas: 'pointer-events-none absolute inset-0 block size-full',
  content: 'relative size-full',
};

const DEFAULT_COLORS: NudgeGridColor[] = [
  '#ef4444', '#f97316', '#f59e0b', '#eab308', '#22c55e', '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6',
  '#6366f1', '#8b5cf6', '#a78bfa', '#ec4899', '#f43f5e', { stops: ['#6366f1', '#22d3ee'] }, { stops: ['#f97316', '#ec4899'] },
];

type Cell = { x: number; y: number; shape: number; color: number; angle: number; peak: number; s: number };
type Ring = { x: number; y: number; r: number };

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** A CSS colour, `var()` and `currentColor` included, as a plain `rgb()` string. */
function resolve(value: string, host: Element): string {
  const probe = document.createElement('span');
  probe.style.color = value;
  probe.style.display = 'none';
  host.appendChild(probe);
  const out = getComputedStyle(probe).color;
  probe.remove();
  return out || value;
}

function rand(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A grid of tiny shapes that swell and spin up under the pointer, and a ring of swelling that rolls out from a click. */
export function NudgeGrid({
  width = '100%',
  height = '100%',
  cellSize = 40,
  influenceRadiusVmin = 30,
  attackTime = 0.5,
  releaseTime = 0.6,
  idleScale = 0.09,
  minPeakScale = 1,
  maxPeakScale = 3,
  burstSpeed = 1200,
  burstThickness = 180,
  backgroundColor = 'transparent',
  shapes = ['circle', 'triangle', 'square'],
  colors = DEFAULT_COLORS,
  dpr = 2,
  opacity = 1,
  ref,
  children,
  className,
  style,
}: NudgeGridProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ cellSize, influenceRadiusVmin, attackTime, releaseTime, idleScale, minPeakScale, maxPeakScale, burstSpeed, burstThickness, shapes, colors, dpr, opacity });
  const fire = useRef<(x?: number, y?: number) => void>(() => {});
  useImperativeHandle(ref, () => ({ burst: (x, y) => fire.current(x, y) }));
  const colorKey = JSON.stringify(colors);
  const shapeKey = shapes.join();

  useEffect(() => {
    live.current = { cellSize, influenceRadiusVmin, attackTime, releaseTime, idleScale, minPeakScale, maxPeakScale, burstSpeed, burstThickness, shapes, colors, dpr, opacity };
  });

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    const ctx = cv?.getContext('2d');
    if (!el || !cv || !ctx) return;
    const still = reducedMotion();
    const pointer = { x: 0, y: 0, inside: false };
    const rings: Ring[] = [];
    let cells: Cell[] = [];
    let palette: { a: string; b: string | null }[] = [];
    let w = 0;
    let h = 0;
    let ratio = 1;
    let builtFor = '';
    let frame = 0;
    let last = 0;
    let visible = false;

    const resolveColors = () => {
      const list = live.current.colors.length ? live.current.colors : DEFAULT_COLORS;
      palette = list.map((c) => (typeof c === 'string' ? { a: resolve(c, el), b: null } : { a: resolve(c.stops[0], el), b: resolve(c.stops[1], el) }));
    };
    const build = () => {
      const v = live.current;
      const size = Math.max(8, v.cellSize);
      const list = v.shapes.length ? v.shapes : ['circle'];
      const cols = Math.max(1, Math.ceil(w / size));
      const rows = Math.max(1, Math.ceil(h / size));
      const ox = (w - cols * size) / 2 + size / 2;
      const oy = (h - rows * size) / 2 + size / 2;
      const rnd = rand(7);
      cells = [];
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const shape = Math.floor(rnd() * list.length);
          const kind = list[shape];
          cells.push({
            x: ox + i * size,
            y: oy + j * size,
            shape,
            color: Math.floor(rnd() * palette.length),
            angle: kind === 'triangle' ? Math.floor(rnd() * 4) * (Math.PI / 2) + rnd() * 0.5 : kind === 'square' ? rnd() * Math.PI : 0,
            peak: rnd(),
            s: v.idleScale,
          });
        }
      builtFor = `${size}|${w}|${h}|${list.join()}|${JSON.stringify(v.colors)}`;
    };
    const measure = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      ratio = Math.min(window.devicePixelRatio || 1, Math.max(live.current.dpr, 0.5));
      cv.width = Math.max(1, Math.round(w * ratio));
      cv.height = Math.max(1, Math.round(h * ratio));
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      resolveColors();
      build();
    };

    const trace = (kind: string, d: number) => {
      const r = d / 2;
      ctx.beginPath();
      if (kind === 'circle') ctx.arc(0, 0, r, 0, Math.PI * 2);
      else if (kind === 'square') ctx.rect(-r * 0.9, -r * 0.9, r * 1.8, r * 1.8);
      else {
        ctx.moveTo(r * 1.1, 0);
        ctx.lineTo(-r * 0.55, r * 0.95);
        ctx.lineTo(-r * 0.55, -r * 0.95);
        ctx.closePath();
      }
    };

    const paint = (dt: number) => {
      const v = live.current;
      const key = `${Math.max(8, v.cellSize)}|${w}|${h}|${(v.shapes.length ? v.shapes : ['circle']).join()}|${JSON.stringify(v.colors)}`;
      if (key !== builtFor) {
        resolveColors();
        build();
      }
      const list = v.shapes.length ? v.shapes : ['circle'];
      const reach = (v.influenceRadiusVmin / 100) * Math.min(w, h);
      const half = Math.max(v.burstThickness, 1) / 2;
      const far = Math.hypot(w, h) + half;
      for (let r = rings.length - 1; r >= 0; r--) {
        rings[r].r += v.burstSpeed * dt;
        if (rings[r].r - half > far) rings.splice(r, 1);
      }
      const rise = 1 - Math.exp(-dt / Math.max(v.attackTime / 3, 0.01));
      const fall = 1 - Math.exp(-dt / Math.max(v.releaseTime / 3, 0.01));
      const span = Math.max(v.maxPeakScale - v.minPeakScale, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = clamp01(v.opacity);
      const unit = Math.max(8, v.cellSize) * 0.26;
      for (const c of cells) {
        let lit = 0;
        if (pointer.inside && reach > 0) {
          const k = 1 - Math.hypot(c.x - pointer.x, c.y - pointer.y) / reach;
          if (k > 0) {
            const m = clamp01(k / 0.6);
            lit = m * m * (3 - 2 * m);
          }
        }
        for (const ring of rings) {
          const off = Math.abs(Math.hypot(c.x - ring.x, c.y - ring.y) - ring.r) / half;
          if (off < 1) lit = Math.max(lit, 1 - off * off);
        }
        const peak = v.minPeakScale + span * c.peak;
        const target = v.idleScale + (peak - v.idleScale) * lit;
        c.s += (target - c.s) * (target > c.s ? rise : fall);
        const d = Math.max(unit * c.s, 3);
        const col = palette[c.color % Math.max(palette.length, 1)];
        if (!col) continue;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.angle + (c.s - v.idleScale) * 0.35);
        const kind = list[c.shape % list.length];
        trace(kind, d);
        if (col.b && d > 6) {
          const g = ctx.createLinearGradient(-d / 2, -d / 2, d / 2, d / 2);
          g.addColorStop(0, col.a);
          g.addColorStop(1, col.b);
          ctx.fillStyle = g;
        } else ctx.fillStyle = col.a;
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      paint(dt);
      frame = requestAnimationFrame(loop);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (still || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    };

    const locate = (event: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      pointer.x = ((event.clientX - r.left) / (r.width || 1)) * w;
      pointer.y = ((event.clientY - r.top) / (r.height || 1)) * h;
      pointer.inside = pointer.x >= 0 && pointer.y >= 0 && pointer.x <= w && pointer.y <= h;
    };
    const onDown = (event: PointerEvent) => {
      locate(event);
      if (pointer.inside) rings.push({ x: pointer.x, y: pointer.y, r: 0 });
    };
    fire.current = (x = w / 2, y = h / 2) => {
      rings.push({ x, y, r: 0 });
    };
    const onLeave = () => {
      pointer.inside = false;
    };
    const onUp = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') pointer.inside = false;
    };

    measure();
    paint(0);
    const ro = new ResizeObserver(() => {
      measure();
      paint(0);
    });
    ro.observe(el);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    io.observe(el);
    window.addEventListener('pointermove', locate, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onLeave, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', locate);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onLeave);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
    };
  }, [colorKey, shapeKey]);

  return (
    <div ref={box} data-slot="nudge-grid" className={cn(S.root, className)} style={{ width, height, backgroundColor, ...style }}>
      <canvas ref={canvas} aria-hidden className={S.canvas} />
      {children ? <div className={S.content}>{children}</div> : null}
    </div>
  );
}
