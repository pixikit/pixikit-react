'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor } from '@/lib/pixikit/shader-canvas';

export type PulsePipelineStage = {
  /** The name above the cells. */
  title: string;
  /** The outline of each cell. */
  shape: 'diamond' | 'hexagon' | 'square' | 'circle';
  /** Cells across. */
  columns: number;
  /** Cells down. */
  rows: number;
  /** The colour of a lit cell. */
  color: string;
};

export type PulsePipelineProps = {
  /** The stages, joined in order by wires. */
  stages?: PulsePipelineStage[];
  /** The colour of the glowing pulse that travels along the wires. */
  pulseColor?: string;
  /** How fast the pulse travels. */
  speed?: number;
  /** Seconds a stage takes to light all its cells. */
  fillTime?: number;
  /** Starts again after the last stage; off, the last picture stays. */
  loop?: boolean;
  /** Change this number to play the sequence again from the start. */
  playKey?: number;
  /** The colour of the wires and the port stubs. */
  wireColor?: string;
  /** The colour behind the stages. Dark by default, so it looks the same on light pages; use transparent to show what is behind. */
  backgroundColor?: string;
  /** Width of a cell, in pixels. */
  cellSize?: number;
  /** Space between cells, in pixels. */
  gap?: number;
  /** Freezes the sequence where it is. */
  paused?: boolean;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'relative block w-full overflow-hidden [container-type:inline-size]',
  stage: 'relative block aspect-[3/4] max-h-full w-full @[520px]:aspect-[16/7]',
  canvas: 'absolute inset-0 block size-full',
};

const DEFAULT_STAGES: PulsePipelineStage[] = [
  { title: 'GENERATE', shape: 'diamond', columns: 3, rows: 3, color: '#fb923c' },
  { title: 'STORE', shape: 'hexagon', columns: 7, rows: 2, color: '#4ade80' },
  { title: 'DELIVER', shape: 'square', columns: 10, rows: 4, color: '#a78bfa' },
];

const PAD = 14;
const TITLE = 24;
const WIRE_H = 60;
const WIRE_V = 46;
const BASE_SPEED = 260;
const HOLD = 1;
const FADE = 0.6;
const LEAD = 0.3;

type Panel = { x: number; y: number; w: number; h: number };
type Layout = { panels: Panel[]; wires: number[][][]; lengths: number[]; scale: number; ox: number; oy: number };

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const rgba = (c: number[], a: number) => `rgba(${c.map((v) => Math.round(v * 255)).join(',')},${a})`;

function trace(ctx: CanvasRenderingContext2D, shape: string, x: number, y: number, s: number) {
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
  } else if (shape === 'circle') {
    ctx.arc(x, y, h, 0, Math.PI * 2);
  } else {
    ctx.roundRect(x - h, y - h, s, s, Math.min(3, h));
  }
}

function pointAt(path: number[][], d: number) {
  let left = d;
  for (let i = 1; i < path.length; i++) {
    const seg = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    if (left <= seg || i === path.length - 1) {
      const k = seg ? Math.min(1, left / seg) : 0;
      return [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * k, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * k];
    }
    left -= seg;
  }
  return path[path.length - 1];
}

function trail(path: number[][], from: number, to: number) {
  const pts = [pointAt(path, from)];
  let acc = 0;
  for (let i = 1; i < path.length; i++) {
    const seg = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    if (acc + seg > from && acc < to) pts.push(path[i]);
    acc += seg;
  }
  pts.push(pointAt(path, to));
  return pts;
}

/** Three panels of small cells joined by right-angle wires. A glowing pulse travels from panel to panel, and when it arrives that panel lights its cells one by one in reading order, until the last one is full and the loop starts again. Under a narrow box the panels stack and the wires turn down. */
export function PulsePipeline({
  stages = DEFAULT_STAGES,
  pulseColor = '#f4f4f5',
  speed = 1,
  fillTime = 1.6,
  loop = true,
  playKey = 0,
  wireColor = '#52525b',
  backgroundColor = '#0a0a0b',
  cellSize = 12,
  gap = 4,
  paused = false,
  className,
  style,
}: PulsePipelineProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ stages, pulseColor, speed, fillTime, loop, playKey, wireColor, cellSize, gap, paused });

  useEffect(() => {
    latest.current = { stages, pulseColor, speed, fillTime, loop, playKey, wireColor, cellSize, gap, paused };
  });

  useEffect(() => {
    const el = canvas.current;
    const host = root.current;
    const ctx = el?.getContext('2d');
    if (!el || !host || !ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let layout: Layout = { panels: [], wires: [], lengths: [], scale: 1, ox: 0, oy: 0 };
    let key = '';
    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;
    let clock = 0;
    let seenKey = latest.current.playKey;
    let visible = false;
    let pulse: number[] = [1, 1, 1];
    let wire: number[] = [0.3, 0.3, 0.3];
    let colorsAt = -1e9;

    const measure = () => {
      const v = latest.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      const pitch = Math.max(4, v.cellSize) + Math.max(0, v.gap);
      const sizes = v.stages.map((s) => ({
        w: s.columns * pitch - v.gap + PAD * 2,
        h: s.rows * pitch - v.gap + PAD * 2 + TITLE,
      }));
      const wide = w >= 520;
      const panels: Panel[] = [];
      let tw = 0;
      let th = 0;
      if (wide) {
        tw = sizes.reduce((a, s) => a + s.w, 0) + WIRE_H * (sizes.length - 1);
        th = Math.max(...sizes.map((s) => s.h));
        let x = 0;
        sizes.forEach((s) => {
          panels.push({ x, y: (th - s.h) / 2, w: s.w, h: s.h });
          x += s.w + WIRE_H;
        });
      } else {
        tw = Math.max(...sizes.map((s) => s.w));
        th = sizes.reduce((a, s) => a + s.h, 0) + WIRE_V * (sizes.length - 1);
        let y = 0;
        sizes.forEach((s) => {
          panels.push({ x: (tw - s.w) / 2, y, w: s.w, h: s.h });
          y += s.h + WIRE_V;
        });
      }
      const margin = 20;
      const scale = Math.min(1.6, (w - margin * 2) / tw, (h - margin * 2) / th);
      const wires: number[][][] = [];
      for (let i = 0; i + 1 < panels.length; i++) {
        const a = panels[i];
        const b = panels[i + 1];
        if (wide) {
          const y1 = a.y + TITLE / 2 + PAD / 2;
          const y2 = b.y + TITLE / 2 + PAD / 2;
          const mid = a.x + a.w + WIRE_H / 2;
          wires.push([[a.x + a.w, y1], [mid, y1], [mid, y2], [b.x, y2]]);
        } else {
          const x1 = a.x + a.w * 0.72;
          const x2 = b.x + b.w * 0.28;
          const mid = a.y + a.h + WIRE_V / 2;
          wires.push([[x1, a.y + a.h], [x1, mid], [x2, mid], [x2, b.y]]);
        }
      }
      const lengths = wires.map((p) => p.slice(1).reduce((sum, pt, i) => sum + Math.hypot(pt[0] - p[i][0], pt[1] - p[i][1]), 0));
      layout = { panels, wires, lengths, scale, ox: (w - tw * scale) / 2, oy: (h - th * scale) / 2 };
      key = `${v.stages.length}${v.cellSize}${v.gap}${w}${h}`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now: number) => {
      const v = latest.current;
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      if (`${v.stages.length}${v.cellSize}${v.gap}${el.clientWidth}${el.clientHeight}` !== key) measure();
      if (now - colorsAt > 1000) {
        colorsAt = now;
        pulse = cssColor(v.pulseColor, host);
        wire = cssColor(v.wireColor, host);
      }
      if (v.playKey !== seenKey) {
        seenKey = v.playKey;
        clock = 0;
      }
      if (!v.paused) clock += dt;

      const count = v.stages.length;
      const fill = Math.max(0.2, v.fillTime);
      const travel = layout.lengths.map((len) => len / (BASE_SPEED * Math.max(0.1, v.speed)));
      const starts: number[] = [];
      const hops: number[] = [];
      let at = LEAD;
      for (let i = 0; i < count; i++) {
        starts.push(at);
        at += fill;
        if (i + 1 < count) {
          hops.push(at);
          at += travel[i] ?? 0;
        }
      }
      const fadeAt = at + HOLD;
      const total = fadeAt + FADE;
      const t = reduced ? 0 : v.loop ? clock % total : Math.min(clock, fadeAt);
      const fade = reduced ? 1 : 1 - clamp((t - fadeAt) / FADE);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.setTransform(dpr * layout.scale, 0, 0, dpr * layout.scale, dpr * layout.ox, dpr * layout.oy);
      ctx.lineJoin = 'round';

      layout.wires.forEach((path, i) => {
        const done = reduced ? 1 : clamp((t - hops[i]) / (travel[i] || 1));
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = rgba(wire, 0.9);
        ctx.beginPath();
        path.forEach((pt, k) => (k ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1])));
        ctx.stroke();
        const len = layout.lengths[i];
        if (done > 0) {
          const pts = trail(path, 0, len * done);
          ctx.strokeStyle = rgba(pulse, 0.32 * fade);
          ctx.beginPath();
          pts.forEach((pt, k) => (k ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1])));
          ctx.stroke();
        }
        if (!reduced && done > 0 && done < 1) {
          const d = len * done;
          const tail = Math.min(d, 46);
          for (let s = 0; s < 8; s++) {
            const pts = trail(path, d - tail * ((s + 1) / 8), d - tail * (s / 8));
            ctx.strokeStyle = rgba(pulse, 0.85 * (1 - s / 8));
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            pts.forEach((pt, k) => (k ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1])));
            ctx.stroke();
          }
          const [px, py] = pointAt(path, d);
          const glow = ctx.createRadialGradient(px, py, 0, px, py, 14);
          glow.addColorStop(0, rgba(pulse, 0.9));
          glow.addColorStop(1, rgba(pulse, 0));
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(px, py, 14, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#18181b';
        ctx.strokeStyle = rgba(wire, 1);
        ctx.lineWidth = 1.5;
        for (const end of [path[0], path[path.length - 1]]) {
          ctx.beginPath();
          ctx.roundRect(end[0] - 3, end[1] - 3, 6, 6, 2);
          ctx.fill();
          ctx.stroke();
        }
      });

      const pitch = Math.max(4, v.cellSize) + Math.max(0, v.gap);
      const size = Math.max(4, v.cellSize);
      v.stages.forEach((stage, i) => {
        const p = layout.panels[i];
        if (!p) return;
        const progress = reduced ? 1 : clamp((t - starts[i]) / fill);
        const active = !reduced && progress > 0 && progress < 1;
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, p.h, 8);
        ctx.fillStyle = '#111113';
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = active ? '#52525b' : '#3f3f46';
        ctx.stroke();
        ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = active || (progress >= 1 && fade > 0.5) ? '#f4f4f5' : '#a1a1aa';
        ctx.fillText(stage.title, p.x + PAD, p.y + PAD / 2 + TITLE / 2);
        const on = cssColor(stage.color, host);
        const n = stage.columns * stage.rows;
        const slot = progress * n;
        for (let k = 0; k < n; k++) {
          const cx = p.x + PAD + (k % stage.columns) * pitch + size / 2;
          const cy = p.y + PAD + TITLE + Math.floor(k / stage.columns) * pitch + size / 2;
          const q = reduced ? 1 : clamp(slot - k) * fade;
          trace(ctx, stage.shape, cx, cy, size);
          ctx.fillStyle = '#27272a';
          ctx.fill();
          if (q > 0.01) {
            ctx.save();
            ctx.shadowColor = rgba(on, 0.8 * q);
            ctx.shadowBlur = 8 * q;
            ctx.fillStyle = rgba(on, 0.2 + 0.8 * q);
            trace(ctx, stage.shape, cx, cy, size);
            ctx.fill();
            ctx.restore();
          }
        }
      });
    };

    const loopFrame = (now: number) => {
      draw(now);
      raf = visible && !reduced ? requestAnimationFrame(loopFrame) : 0;
    };

    const start = () => {
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(loopFrame);
      }
    };

    measure();
    draw(performance.now());
    const sizeWatch = new ResizeObserver(() => {
      measure();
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

  return (
    <div ref={root} data-slot="pulse-pipeline" className={cn(S.root, className)} style={{ backgroundColor, ...style }}>
      <div className={S.stage}>
        <canvas ref={canvas} role="img" aria-label={stages.map((s) => s.title).join(', then ')} className={S.canvas} />
      </div>
    </div>
  );
}
