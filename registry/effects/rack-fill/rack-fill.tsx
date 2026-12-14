'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Progress } from '@/components/pixikit/progress';
import { cn } from '@/lib/utils';
import { cssColor } from '@/lib/pixikit/shader-canvas';

export type RackFillProps = {
  /** How many lanes run side by side, from 1 to 5. */
  lanes?: number;
  /** How many slots each rack row holds. */
  slots?: number;
  /** The outline of each slot. */
  slotShape?: 'hexagon' | 'square' | 'circle' | 'diamond';
  /** The colour of a filled slot, the glow and the streak. */
  color?: string;
  /** How fast items stream and slots fill. */
  speed?: number;
  /** What the counter counts up to before it starts over. */
  total?: number;
  /** The words after the counter. */
  label?: string;
  /** The words after the queued count. */
  queuedLabel?: string;
  /** Shows the counter, the queued count and the progress bar under the racks. */
  footer?: boolean;
  /** The colour behind the racks. Dark by default, so it looks the same on light pages; use transparent to show what is behind. */
  backgroundColor?: string;
  /** Freezes the stream and the counter. */
  paused?: boolean;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'relative flex min-h-72 w-full flex-col overflow-hidden',
  stage: 'relative min-h-0 flex-1',
  canvas: 'pointer-events-none absolute inset-0 block size-full',
  footer:
    'flex flex-wrap items-center gap-x-6 gap-y-3 border-0 border-t border-solid border-[#27272a] px-4 py-3 text-sm text-[#a1a1aa] [--muted:#27272a] [--success:var(--pk-rack-fill-color)]',
  count: 'm-0 text-[#a1a1aa]',
  countNumber: 'text-base font-semibold tabular-nums text-[#f4f4f5]',
  queued: 'm-0 flex items-center gap-2 tabular-nums',
  queuedDot: 'size-1.5 rounded-full bg-[#71717a]',
  bar: 'min-w-24 flex-1 basis-40',
};

const IDLE = '#27272a';
const IDLE_EDGE = '#3f3f46';
const LINE = '#52525b';
const ITEM = '#d4d4d8';

type Lane = { phase: 0 | 1 | 2; filled: number; t: number; items: number[]; spawn: number; age: number[] };

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const rgb = (c: number[], a: number) => `rgba(${c.map((v) => Math.round(v * 255)).join(',')},${a})`;

function trace(ctx: CanvasRenderingContext2D, shape: string, x: number, y: number, r: number) {
  ctx.beginPath();
  if (shape === 'hexagon') {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
  } else if (shape === 'circle') {
    ctx.arc(x, y, r * 0.92, 0, Math.PI * 2);
  } else if (shape === 'diamond') {
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath();
  } else {
    ctx.roundRect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7, r * 0.22);
  }
}

/** Lanes of racks fed by dotted lines. Small items stream in from the left and light a hexagon slot each as they arrive; a full row glows, empties to the right in a bright streak and starts over, while a counter, a queued count and a progress bar keep score underneath. */
export function RackFill({
  lanes = 3,
  slots = 6,
  slotShape = 'hexagon',
  color = '#22c55e',
  speed = 1,
  total = 240,
  label = 'homes charged',
  queuedLabel = 'queued',
  footer = true,
  backgroundColor = '#0a0a0b',
  paused = false,
  className,
  style,
}: RackFillProps) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [stats, setStats] = useState({ done: 0, queued: total });
  const latest = useRef({ lanes, slots, slotShape, color, speed, total, paused });

  useEffect(() => {
    latest.current = { lanes, slots, slotShape, color, speed, total, paused };
  });

  useEffect(() => {
    const el = canvas.current;
    const host = stage.current;
    const ctx = el?.getContext('2d');
    if (!el || !host || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rows: Lane[] = [];
    let w = 0;
    let h = 0;
    let key = '';
    let raf = 0;
    let last = 0;
    let clock = 0;
    let done = 0;
    let shownDone = -1;
    let shownQueued = -1;
    let visible = false;
    let tint = [0, 0.8, 0.4];
    let colorsAt = -1e9;
    const grid = { x0: 0, x1: 0, rackH: 0 };

    const sig = () => {
      const v = latest.current;
      return `${Math.min(5, Math.max(1, Math.round(v.lanes)))}|${Math.max(1, Math.round(v.slots))}`;
    };

    const reset = () => {
      const v = latest.current;
      const n = Math.min(5, Math.max(1, Math.round(v.lanes)));
      const s = Math.max(1, Math.round(v.slots));
      rows = Array.from({ length: n }, (_, i) => {
        const filled = still ? s : (i * 2) % s;
        return { phase: 0 as const, filled, t: 0, items: [], spawn: i * 0.35, age: Array.from({ length: s }, () => 9) };
      });
      done = still ? v.total : 0;
      key = sig();
    };

    const layout = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now: number) => {
      const v = latest.current;
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      if (sig() !== key) reset();
      if (now - colorsAt > 1000) {
        colorsAt = now;
        tint = cssColor(v.color, host);
      }
      const live = !v.paused && !still;
      const step = live ? dt * Math.max(0.1, v.speed) : 0;
      if (live) clock += dt;
      const count = rows.length;
      const s = Math.max(1, Math.round(v.slots));
      const pad = Math.min(24, w * 0.04);
      const laneH = h / count;
      grid.x0 = pad + Math.max(36, w * 0.28);
      grid.x1 = w - pad;
      grid.rackH = Math.min(laneH * 0.72, 68);
      const inner = Math.min(14, (grid.x1 - grid.x0) * 0.03);
      const pitch = (grid.x1 - grid.x0 - inner * 2) / s;
      const r = Math.min(pitch * 0.38, grid.rackH * 0.3);
      const slotX = (i: number) => grid.x0 + inner + pitch * (i + 0.5);

      ctx.clearRect(0, 0, w, h);
      let remaining = 0;
      for (let li = 0; li < count; li++) {
        const lane = rows[li];
        const cy = laneH * (li + 0.5);
        if (!still) {
          for (let i = 0; i < lane.age.length; i++) lane.age[i] += dt;
        }
        if (step > 0) {
          if (lane.phase === 0) {
            const flying = lane.items.length;
            lane.spawn -= step;
            if (lane.spawn <= 0 && lane.filled + flying < s) {
              lane.items.push(0);
              lane.spawn = 0.6;
            }
            lane.items = lane.items.map((p) => p + step / 1.1).filter((p) => {
              if (p < 1) return true;
              lane.age[lane.filled] = 0;
              lane.filled += 1;
              done = done >= v.total ? 1 : done + 1;
              return false;
            });
            if (lane.filled >= s) {
              lane.phase = 1;
              lane.t = 0;
              lane.items = [];
            }
          } else if (lane.phase === 1) {
            lane.t += step / 0.8;
            if (lane.t >= 1) {
              lane.phase = 2;
              lane.t = 0;
            }
          } else {
            lane.t += step / 1.1;
            if (lane.t >= 1) {
              lane.phase = 0;
              lane.t = 0;
              lane.filled = 0;
              lane.spawn = 0.3;
              lane.age.fill(9);
            }
          }
        }
        if (lane.phase === 0) remaining += s - lane.filled;

        const left = pad;
        ctx.fillStyle = IDLE;
        ctx.strokeStyle = IDLE_EDGE;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(left, cy - 7, 14, 14, 3);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = LINE;
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';
        ctx.setLineDash([1, 7]);
        ctx.lineDashOffset = -clock * 22 * v.speed;
        ctx.beginPath();
        ctx.moveTo(left + 22, cy);
        ctx.lineTo(grid.x0 - 6, cy);
        ctx.stroke();
        ctx.setLineDash([]);

        const glow = lane.phase === 1 ? Math.sin(Math.min(1, lane.t) * Math.PI) : 0;
        const full = still || lane.phase === 1;
        ctx.save();
        if (glow > 0) {
          ctx.shadowColor = rgb(tint, 0.9);
          ctx.shadowBlur = 20 * glow;
        }
        ctx.strokeStyle = full ? rgb(tint, 0.35 + 0.5 * glow) : IDLE_EDGE;
        ctx.fillStyle = full ? rgb(tint, 0.05 + 0.08 * glow) : 'rgba(24,24,27,0.6)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(grid.x0, cy - grid.rackH / 2, grid.x1 - grid.x0, grid.rackH, 10);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        const head = lane.phase === 2 ? grid.x0 + lane.t * (w - grid.x0 + 60) : -1;
        for (let i = 0; i < s; i++) {
          const x = slotX(i);
          let on = still || lane.phase === 1 || (lane.phase === 0 && i < lane.filled);
          if (lane.phase === 2) on = x > head;
          const pop = lane.age[i] < 0.45 ? 1 + 0.35 * (1 - lane.age[i] / 0.45) : 1;
          trace(ctx, v.slotShape, x, cy, r * (on ? pop : 1));
          if (on) {
            ctx.fillStyle = rgb(tint, 0.9);
            ctx.strokeStyle = rgb(tint.map((c) => c + (1 - c) * 0.45), 1);
          } else {
            ctx.fillStyle = IDLE;
            ctx.strokeStyle = IDLE_EDGE;
          }
          ctx.lineWidth = 1;
          ctx.fill();
          ctx.stroke();
        }

        for (const p of lane.items) {
          const x = left + 22 + p * (grid.x0 - left - 30);
          ctx.fillStyle = ITEM;
          ctx.globalAlpha = 0.9 * clamp(p * 6) * (1 - 0.6 * clamp((p - 0.85) / 0.15));
          ctx.beginPath();
          ctx.roundRect(x - 3.5, cy - 3.5, 7, 7, 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        if (lane.phase === 2) {
          const tail = Math.min(w * 0.25, 160);
          const g = ctx.createLinearGradient(head - tail, 0, head, 0);
          g.addColorStop(0, rgb(tint, 0));
          g.addColorStop(1, rgb(tint, 0.95));
          ctx.fillStyle = g;
          ctx.fillRect(head - tail, cy - 1.25, tail, 2.5);
          const band = ctx.createLinearGradient(head - tail, 0, head, 0);
          band.addColorStop(0, rgb(tint, 0));
          band.addColorStop(1, rgb(tint, 0.22));
          ctx.fillStyle = band;
          ctx.fillRect(head - tail, cy - grid.rackH / 2, tail, grid.rackH);
          ctx.fillStyle = rgb(tint.map((c) => c + (1 - c) * 0.6), 1);
          ctx.beginPath();
          ctx.arc(head, cy, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      const queued = still ? 0 : Math.max(0, v.total - done - remaining);
      if (done !== shownDone || queued !== shownQueued) {
        shownDone = done;
        shownQueued = queued;
        setStats({ done, queued });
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

    reset();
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

  const done = Math.min(stats.done, total);
  const queued = Math.min(stats.queued, total);
  const vars = { backgroundColor, '--pk-rack-fill-color': color, ...style } as CSSProperties;

  return (
    <div data-slot="rack-fill" className={cn(S.root, className)} style={vars}>
      <div ref={stage} className={S.stage}>
        <canvas ref={canvas} aria-hidden="true" className={S.canvas} />
      </div>
      {footer ? (
        <div className={S.footer}>
          <p className={S.count}>
            <span className={S.countNumber}>
              {done} / {total}
            </span>{' '}
            {label}
          </p>
          <p className={S.queued}>
            <span aria-hidden="true" className={S.queuedDot} />
            {queued} {queuedLabel}
          </p>
          <Progress className={S.bar} value={done} max={Math.max(1, total)} size="sm" tone="success" duration={250} />
        </div>
      ) : null}
    </div>
  );
}
