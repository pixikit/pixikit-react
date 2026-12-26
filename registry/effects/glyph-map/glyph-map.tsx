'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor } from '@/lib/pixikit/shader-canvas';
import { isLand } from '@/lib/pixikit/world-land';

export type GlyphKind = 'dot' | 'square' | 'diamond' | 'hexagon' | 'fork' | 'ring';

export type GlyphRegion = {
  /** The short name shown beside the spot. */
  label: string;
  /** Latitude of the spot, in degrees. */
  lat: number;
  /** Longitude of the spot, in degrees. */
  lon: number;
  /** The colour of its dot and its burst of glyphs. */
  color: string;
};

export type GlyphMapProps = {
  /** The spots that light up one after another, each with a label. */
  regions?: GlyphRegion[];
  /** Seconds each region keeps the spotlight. */
  cycle?: number;
  /** How far the burst of coloured glyphs spreads around a spot, in cells. */
  burst?: number;
  /** Draws a line from each region to the next, with rings pulsing at the spots. */
  routes?: boolean;
  /** The glyph shapes the land is made of: dot, square, diamond, hexagon, fork and ring. */
  glyphs?: GlyphKind[];
  /** Width of a grid cell, in pixels. */
  cellSize?: number;
  /** How much the glyphs shimmer, from 0 to 1. */
  twinkle?: number;
  /** The colour of the land glyphs. */
  landColor?: string;
  /** The colour behind the map. Dark by default, so it looks the same on light pages; use transparent to show what is behind. */
  backgroundColor?: string;
  /** Hovering or focusing a spot shows its label and pauses the cycle. */
  interactive?: boolean;
  /** Freezes the twinkle and the cycle. */
  paused?: boolean;
  /** Called with the index of the region on show each time it changes. */
  onActiveChange?: (index: number) => void;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'relative block aspect-[8/3] w-full overflow-hidden',
  canvas: 'pointer-events-none absolute inset-0 block size-full',
  anchor: 'absolute z-10 size-0',
  spot: 'pointer-events-none absolute -left-[5px] -top-[5px] size-2.5 rounded-full bg-[var(--c)] opacity-0 shadow-[0_0_0_4px_color-mix(in_oklab,var(--c)_30%,transparent)] transition-opacity duration-500 data-[active=true]:opacity-100 motion-reduce:transition-none',
  label:
    'pointer-events-none absolute top-0 flex -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-solid border-[#3f3f46] bg-[rgba(24,24,27,0.9)] py-1.5 pl-2.5 pr-3 text-xs font-medium leading-none text-[#f4f4f5] opacity-0 transition-[opacity,translate] duration-500 data-[side=left]:right-3 data-[side=right]:left-3 data-[side=left]:translate-x-2 data-[side=right]:-translate-x-2 data-[active=true]:translate-x-0 data-[active=true]:opacity-100 motion-reduce:transition-none',
  labelDot: 'size-2 shrink-0 rounded-full bg-[var(--c)]',
  hotspot: 'absolute -left-4 -top-4 size-8 cursor-pointer rounded-full border-0 bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:left-1/2 [@media(pointer:coarse)]:after:top-1/2 [@media(pointer:coarse)]:after:size-11 [@media(pointer:coarse)]:after:-translate-x-1/2 [@media(pointer:coarse)]:after:-translate-y-1/2 [@media(pointer:coarse)]:after:content-[""]',
};

const KINDS: GlyphKind[] = ['dot', 'square', 'diamond', 'hexagon', 'fork', 'ring'];
const TOP = 75;
const SPAN = 135;

const DEFAULT_REGIONS: GlyphRegion[] = [
  { label: 'Sunmere Solar Fields', lat: 36, lon: -115, color: '#fbbf24' },
  { label: 'Ridgeback Wind Park', lat: 57, lon: -4, color: '#5eead4' },
  { label: 'Halden Storage Hub', lat: 51, lon: 10, color: '#a78bfa' },
  { label: 'Thar Sun Array', lat: 27, lon: 72, color: '#fbbf24' },
  { label: 'Hinode Grid Storage', lat: 36, lon: 138, color: '#a78bfa' },
  { label: 'Cape Lantern Wind', lat: -33, lon: 20, color: '#5eead4' },
  { label: 'Bluewater Battery Hub', lat: -33, lon: 148, color: '#60a5fa' },
  { label: 'Atacama Sun Array', lat: -23, lon: -69, color: '#fbbf24' },
];

const DEFAULT_GLYPHS: GlyphKind[] = KINDS;

type Cell = { x: number; y: number; land: boolean; kind: number; base: number; phase: number; rate: number; roll: number };

const hash = (a: number, b: number, c: number) => {
  let h = Math.imul(a + 374761393, 668265263) ^ Math.imul(b + 1274126177, 2246822519) ^ Math.imul(c + 97, 3266489917);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

function glyph(ctx: CanvasRenderingContext2D, kind: GlyphKind, x: number, y: number, r: number) {
  ctx.beginPath();
  if (kind === 'dot') {
    ctx.arc(x, y, r * 0.78, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'square') {
    ctx.rect(x - r * 0.72, y - r * 0.72, r * 1.44, r * 1.44);
    ctx.fill();
  } else if (kind === 'diamond') {
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'hexagon') {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'fork') {
    for (let i = 0; i < 3; i++) {
      const a = (Math.PI * 2 * i) / 3 - Math.PI / 2;
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.lineWidth = Math.max(1, r * 0.34);
    ctx.lineCap = 'round';
    ctx.stroke();
  } else {
    ctx.arc(x, y, r * 0.72, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(1, r * 0.3);
    ctx.stroke();
  }
}

const rgb = (c: number[], a: number) => `rgba(${c.map((v) => Math.round(v * 255)).join(',')},${a})`;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** A world map made of small mixed glyphs on a grid, grey and slowly twinkling. Region labels pop in one after another, each with a burst of same-coloured glyphs around its spot, and an optional set of route lines draws from spot to spot. */
export function GlyphMap({
  regions = DEFAULT_REGIONS,
  cycle = 3.2,
  burst = 6,
  routes = false,
  glyphs = ['dot', 'square', 'diamond', 'hexagon', 'fork', 'ring'],
  cellSize = 9,
  twinkle = 0.5,
  landColor = '#71717a',
  backgroundColor = '#0a0a0b',
  interactive = true,
  paused = false,
  onActiveChange,
  className,
  style,
}: GlyphMapProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [shown, setShown] = useState(0);
  const held = useRef(-1);
  const latest = useRef({ regions, cycle, burst, routes, glyphs, cellSize, twinkle, landColor, paused, onActiveChange });

  useEffect(() => {
    latest.current = { regions, cycle, burst, routes, glyphs, cellSize, twinkle, landColor, paused, onActiveChange };
  });

  useEffect(() => {
    const el = canvas.current;
    const host = root.current;
    const ctx = el?.getContext('2d');
    if (!el || !host || !ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cells: Cell[] = [];
    let pitch = 9;
    let w = 0;
    let h = 0;
    let key = '';
    let raf = 0;
    let last = 0;
    let clock = 0;
    let elapsed = 0;
    let current = -1;
    let visible = false;
    let land = [0, 0, 0];
    let tints: number[][] = [];
    const lit: number[] = [];
    const at: number[] = [];
    let colorsAt = -1e9;

    const sig = () => {
      const v = latest.current;
      return `${w}x${h}|${v.cellSize}|${v.glyphs.join()}`;
    };

    const layout = () => {
      const v = latest.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cols = Math.max(8, Math.round(w / Math.max(3, v.cellSize)));
      const rows = Math.max(4, Math.round(h / Math.max(3, v.cellSize)));
      const px = w / cols;
      const py = h / rows;
      pitch = Math.min(px, py);
      const pool = v.glyphs.length ? v.glyphs : DEFAULT_GLYPHS;
      const next: Cell[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = (c + 0.5) * px;
          const y = (r + 0.5) * py;
          let hits = 0;
          for (const [dx, dy] of [[0, 0], [-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) {
            const lon = -180 + ((c + 0.5 + dx) / cols) * 360;
            const lat = TOP - ((r + 0.5 + dy) / rows) * SPAN;
            if (isLand(lon, lat)) hits++;
          }
          next.push({
            x,
            y,
            land: hits >= 2,
            kind: Math.floor(hash(c, r, 1) * pool.length),
            base: 0.22 + hash(c, r, 2) * 0.7,
            phase: hash(c, r, 3) * Math.PI * 2,
            rate: 0.5 + hash(c, r, 4) * 1.4,
            roll: hash(c, r, 5),
          });
        }
      }
      cells = next;
      key = sig();
    };

    const spot = (region: GlyphRegion) => ({ x: ((region.lon + 180) / 360) * w, y: ((TOP - region.lat) / SPAN) * h });

    const draw = (now: number) => {
      const v = latest.current;
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      if (host.clientWidth !== w || host.clientHeight !== h || sig() !== key) layout();
      if (now - colorsAt > 1000) {
        colorsAt = now;
        land = cssColor(v.landColor, host);
        tints = v.regions.map((r) => cssColor(r.color, host));
      }
      const n = v.regions.length;
      const period = Math.max(0.5, v.cycle);
      const live = !v.paused && !reduced;
      if (live) {
        clock += dt;
        if (held.current < 0) elapsed += dt;
      }
      if (held.current >= 0) elapsed = held.current * period;
      const idx = n ? (held.current >= 0 ? held.current : Math.floor(elapsed / period) % n) : -1;
      if (idx !== current) {
        current = idx;
        at[idx] = clock;
        setShown(idx);
        v.onActiveChange?.(idx);
      }
      while (lit.length < n) lit.push(0);
      for (let i = 0; i < n; i++) {
        const target = i === idx ? 1 : 0;
        lit[i] = reduced ? target : lit[i] + (target - lit[i]) * (1 - Math.exp(-dt * (target ? 6 : 2.5)));
      }

      const boost = new Float32Array(cells.length);
      const tint = new Int16Array(cells.length).fill(-1);
      const spots = v.regions.map(spot);
      for (let i = 0; i < n; i++) {
        if (lit[i] < 0.02) continue;
        const age = reduced ? 9 : clock - (at[i] ?? 0);
        const reveal = v.burst * (1 - Math.pow(1 - clamp(age / 0.7), 3));
        for (let k = 0; k < cells.length; k++) {
          const cell = cells[k];
          const d = Math.hypot(cell.x - spots[i].x, cell.y - spots[i].y) / pitch;
          if (d > v.burst) continue;
          const fall = 1 - d / Math.max(1, v.burst);
          if (cell.roll > 0.3 + 0.7 * fall) continue;
          const wgt = lit[i] * clamp(reveal - d + 1) * (0.45 + 0.55 * fall);
          if (wgt > boost[k]) {
            boost[k] = wgt;
            tint[k] = i;
          }
        }
      }

      ctx.clearRect(0, 0, w, h);
      const pool = v.glyphs.length ? v.glyphs : DEFAULT_GLYPHS;
      const r0 = Math.max(1.4, v.cellSize * 0.34);
      ctx.fillStyle = rgb(land, 1);
      ctx.strokeStyle = ctx.fillStyle;
      const hot: number[] = [];
      for (let k = 0; k < cells.length; k++) {
        const cell = cells[k];
        if (boost[k] > 0.03) {
          hot.push(k);
          continue;
        }
        if (!cell.land) continue;
        const wave = reduced ? 1 : 0.5 + 0.5 * Math.sin(clock * cell.rate + cell.phase);
        ctx.globalAlpha = cell.base * (1 - v.twinkle * 0.8 + v.twinkle * 0.8 * wave) * 0.85;
        glyph(ctx, pool[cell.kind], cell.x, cell.y, r0);
      }
      for (const k of hot) {
        const cell = cells[k];
        const t = tints[tint[k]] ?? land;
        const b = Math.min(1, boost[k]);
        ctx.fillStyle = rgb(t, 1);
        ctx.strokeStyle = ctx.fillStyle;
        ctx.globalAlpha = 0.3 + 0.7 * b;
        glyph(ctx, pool[cell.kind], cell.x, cell.y, r0 * (0.9 + 0.5 * b));
      }
      ctx.globalAlpha = 1;

      if (v.routes && n > 1) {
        ctx.lineCap = 'round';
        for (let i = 0; i < n; i++) {
          if (lit[i] < 0.02) continue;
          const t = tints[i] ?? land;
          const a = spots[i];
          const b = spots[(i + 1) % n];
          const age = reduced ? 9 : clock - (at[i] ?? 0);
          const p = clamp(age / (period * 0.6));
          const cx = (a.x + b.x) / 2;
          const cy = (a.y + b.y) / 2 - Math.hypot(b.x - a.x, b.y - a.y) * 0.22;
          const at2 = (u: number) => ({
            x: (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * cx + u * u * b.x,
            y: (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * cy + u * u * b.y,
          });
          ctx.strokeStyle = rgb(t, 0.85 * lit[i]);
          ctx.lineWidth = 1.4;
          ctx.setLineDash([2, 5]);
          ctx.beginPath();
          const steps = Math.max(2, Math.round(40 * p));
          for (let s = 0; s <= steps; s++) {
            const q = at2((s / steps) * p);
            if (s) ctx.lineTo(q.x, q.y);
            else ctx.moveTo(q.x, q.y);
          }
          ctx.stroke();
          ctx.setLineDash([]);
          const head = at2(p);
          ctx.fillStyle = rgb(t, lit[i]);
          ctx.beginPath();
          ctx.arc(head.x, head.y, 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = 1.2;
          const rings = reduced ? [] : [{ at: a, phase: (age * 0.8) % 1 }, { at: b, phase: clamp((age - period * 0.6) / 1.4) }];
          for (const ring of rings) {
            if (ring.phase <= 0 || ring.phase >= 1) continue;
            ctx.strokeStyle = rgb(t, (1 - ring.phase) * 0.8 * lit[i]);
            ctx.beginPath();
            ctx.arc(ring.at.x, ring.at.y, 3 + ring.phase * pitch * 3.2, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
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

  const hold = (index: number) => {
    held.current = index;
  };

  return (
    <div ref={root} data-slot="glyph-map" className={cn(S.root, className)} style={{ backgroundColor, ...style }}>
      <canvas ref={canvas} aria-hidden="true" className={S.canvas} />
      {regions.map((region, index) => {
        const x = ((region.lon + 180) / 360) * 100;
        const y = ((TOP - region.lat) / SPAN) * 100;
        const on = shown === index;
        return (
          <div key={region.label + index} className={S.anchor} style={{ left: `${x}%`, top: `${y}%`, '--c': region.color } as CSSProperties}>
            <span aria-hidden="true" data-active={on} className={S.spot} />
            <span data-active={on} data-side={x > 70 ? 'left' : 'right'} className={S.label}>
              <span aria-hidden="true" className={S.labelDot} />
              {region.label}
            </span>
            {interactive ? (
              <button
                type="button"
                aria-label={region.label}
                className={S.hotspot}
                onPointerEnter={() => hold(index)}
                onPointerLeave={() => hold(-1)}
                onFocus={() => hold(index)}
                onBlur={() => hold(-1)}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
