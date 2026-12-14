'use client';

import { useEffect, useRef, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { cssColor } from '@/lib/pixikit/shader-canvas';

export type CellSwarmProps = {
  /** The outline of each cell. */
  shape?: 'square' | 'hexagon' | 'diamond';
  /** The colour of a cell that is on. */
  color?: string;
  /** The colour of a cell that is off. */
  offColor?: string;
  /** The colour behind the cells. Dark by default, so it looks the same on light pages; use transparent to show what is behind. */
  backgroundColor?: string;
  /** Width of a cell, in pixels. */
  cellSize?: number;
  /** Space between cells, in pixels. */
  gap?: number;
  /** Corner radius of a square cell, in pixels. */
  radius?: number;
  /** Share of cells that are on at any moment, from 0 to 1. */
  density?: number;
  /** How busy the grid is: the share of cells that change each second. */
  flicker?: number;
  /** A click sends a bright wave across the grid. */
  ripple?: boolean;
  /** Where the wave starts: the middle of the grid or the point clicked. */
  rippleFrom?: 'center' | 'pointer';
  /** How fast the wave travels. */
  rippleSpeed?: number;
  /** Cells switch on from the middle outward the first time the grid scrolls into view. */
  intro?: boolean;
  /** Freezes the flicker. Clicks still send waves. */
  paused?: boolean;
  /** Content held in the middle; the cells beneath it step aside. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'relative block min-h-60 w-full overflow-hidden',
  canvas: 'pointer-events-none absolute inset-0 block size-full',
  content: 'pointer-events-none absolute inset-0 z-10 flex items-center justify-center [&>*]:pointer-events-auto',
};

const LEVELS = [0.32, 0.55, 0.8, 1];

type Cell = { x: number; y: number; d: number; level: number; target: number };
type Wave = { x: number; y: number; at: number };

const mix = (a: number[], b: number[], k: number) => a.map((v, i) => Math.round((v + (b[i] - v) * k) * 255));

function trace(ctx: CanvasRenderingContext2D, shape: string, x: number, y: number, s: number, r: number) {
  const h = s / 2;
  ctx.beginPath();
  if (shape === 'hexagon') {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      ctx.lineTo(x + Math.cos(a) * h, y + Math.sin(a) * h);
    }
    ctx.closePath();
  } else if (shape === 'diamond') {
    ctx.moveTo(x, y - h);
    ctx.lineTo(x + h, y);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x - h, y);
    ctx.closePath();
  } else {
    ctx.roundRect(x - h, y - h, s, s, Math.min(r, h));
  }
}

/** A grid of small cells that flicker on and off like machines starting and stopping. Content can sit in the middle, the cells stepping aside around it, and a click sends a bright wave rolling across the grid. */
export function CellSwarm({
  shape = 'square',
  color = '#8b5cf6',
  offColor = '#27272a',
  backgroundColor = '#0a0a0b',
  cellSize = 16,
  gap = 6,
  radius = 3,
  density = 0.85,
  flicker = 0.5,
  ripple = true,
  rippleFrom = 'center',
  rippleSpeed = 1,
  intro = true,
  paused = false,
  children,
  className,
  style,
}: CellSwarmProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const waves = useRef<Wave[]>([]);
  const latest = useRef({ shape, color, offColor, cellSize, gap, radius, density, flicker, ripple, rippleFrom, rippleSpeed, intro, paused });

  useEffect(() => {
    latest.current = { shape, color, offColor, cellSize, gap, radius, density, flicker, ripple, rippleFrom, rippleSpeed, intro, paused };
  });

  useEffect(() => {
    const el = canvas.current;
    const host = root.current;
    const ctx = el?.getContext('2d');
    if (!el || !host || !ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cells: Cell[] = [];
    let w = 0;
    let h = 0;
    let key = '';
    let raf = 0;
    let last = 0;
    let shown = -1;
    let visible = false;
    let on: number[] = [0, 0, 0];
    let off: number[] = [0, 0, 0];
    let colorsAt = -1e9;

    const roll = (density: number) => (Math.random() < density ? LEVELS[Math.floor(Math.random() * LEVELS.length)] : 0);

    const layout = () => {
      const v = latest.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const pitch = Math.max(4, v.cellSize) + Math.max(0, v.gap);
      const cols = Math.max(1, Math.floor((w - v.gap) / pitch));
      const rows = Math.max(1, Math.floor((h - v.gap) / pitch));
      const ox = (w - cols * pitch + pitch) / 2;
      const oy = (h - rows * pitch + pitch) / 2;
      const hole = content.current?.firstElementChild?.getBoundingClientRect();
      const box = host.getBoundingClientRect();
      const pad = v.gap + v.cellSize / 2;
      const prev = new Map(cells.map((c) => [`${c.x},${c.y}`, c]));
      const next: Cell[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = ox + c * pitch;
          const y = oy + r * pitch;
          if (hole && hole.width > 0) {
            const hx = hole.left - box.left;
            const hy = hole.top - box.top;
            if (x > hx - pad && x < hx + hole.width + pad && y > hy - pad && y < hy + hole.height + pad) continue;
          }
          const old = prev.get(`${x},${y}`);
          const target = old ? old.target : roll(v.density);
          next.push({ x, y, d: Math.hypot(x - w / 2, y - h / 2), level: old ? old.level : target, target });
        }
      }
      cells = next;
      key = `${v.shape}${v.cellSize}${v.gap}`;
    };

    const draw = (now: number) => {
      const v = latest.current;
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      if (`${v.shape}${v.cellSize}${v.gap}` !== key) layout();
      if (now - colorsAt > 1000) {
        colorsAt = now;
        on = cssColor(v.color, host);
        off = cssColor(v.offColor, host);
      }
      if (!v.paused && !reduced) {
        const changes = cells.length * v.flicker * dt * 0.6;
        for (let i = Math.floor(changes + Math.random()); i > 0; i--) {
          const cell = cells[Math.floor(Math.random() * cells.length)];
          if (cell) cell.target = roll(v.density);
        }
      }
      if (shown < 0) shown = v.intro && !reduced ? 0 : 1;
      if (shown < 1) shown = Math.min(1, shown + dt / 0.9);
      const reach = shown * Math.hypot(w, h) * 0.55;
      const waveSpeed = 520 * Math.max(0.1, v.rippleSpeed);
      waves.current = waves.current.filter((wave) => now - wave.at < 2400);
      ctx.clearRect(0, 0, w, h);
      const size = Math.max(4, v.cellSize);
      ctx.lineWidth = 1;
      for (const cell of cells) {
        cell.level += (cell.target - cell.level) * (1 - Math.exp(-dt * 7));
        if (shown < 1 && cell.d > reach) continue;
        const pop = shown < 1 ? Math.min(1, (reach - cell.d) / 60) : 1;
        let boost = 0;
        for (const wave of waves.current) {
          const age = (now - wave.at) / 1000;
          const dist = Math.hypot(cell.x - wave.x, cell.y - wave.y);
          const q = (dist - age * waveSpeed) / 46;
          boost += Math.exp(-q * q) * Math.exp(-age * 1.1);
        }
        const lit = Math.min(1.8, cell.level + boost * 1.1);
        const s = size * (0.86 + 0.14 * pop);
        trace(ctx, v.shape, cell.x, cell.y, s, v.radius);
        if (lit < 0.04) {
          ctx.fillStyle = `rgba(${off.map((c) => Math.round(c * 255)).join(',')},${0.35 * pop})`;
          ctx.fill();
          continue;
        }
        const k = Math.min(1, lit);
        const hot = Math.max(0, lit - 1);
        const fill = mix(mix(off, on, 0.1 + k * 0.42).map((c) => c / 255), [1, 1, 1], hot * 0.35);
        const edge = mix(on, [1, 1, 1], 0.12 + hot * 0.6);
        ctx.fillStyle = `rgba(${fill.join(',')},${pop})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(${edge.join(',')},${(0.2 + k * 0.55 + hot * 0.25) * pop})`;
        ctx.stroke();
      }
    };

    const loop = (now: number) => {
      draw(now);
      raf = visible ? requestAnimationFrame(loop) : 0;
    };

    const start = () => {
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(loop);
      }
    };

    layout();
    const sizeWatch = new ResizeObserver(() => {
      layout();
      if (!raf) draw(performance.now());
    });
    sizeWatch.observe(host);
    if (content.current) sizeWatch.observe(content.current);
    const viewWatch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    viewWatch.observe(host);
    return () => {
      cancelAnimationFrame(raf);
      sizeWatch.disconnect();
      viewWatch.disconnect();
    };
  }, []);

  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    const v = latest.current;
    const host = root.current;
    if (!v.ripple || !host) return;
    const r = host.getBoundingClientRect();
    const fromPointer = v.rippleFrom === 'pointer' && event.detail > 0;
    waves.current.push({
      x: fromPointer ? event.clientX - r.left : r.width / 2,
      y: fromPointer ? event.clientY - r.top : r.height / 2,
      at: performance.now(),
    });
  };

  return (
    <div ref={root} data-slot="cell-swarm" data-shape={shape} className={cn(S.root, className)} style={{ backgroundColor, ...style }} onClick={onClick}>
      <canvas ref={canvas} aria-hidden="true" className={S.canvas} />
      {children ? (
        <div ref={content} className={S.content}>
          {children}
        </div>
      ) : null}
    </div>
  );
}
