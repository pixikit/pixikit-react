'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor } from '@/lib/pixikit/shader-canvas';

export type LiveSparklineProps = {
  /** Points to start from, oldest first. Leave empty to start from a generated run. */
  values?: number[];
  /** The bottom of the scale. */
  min?: number;
  /** The top of the scale. */
  max?: number;
  /** Seconds between new points. */
  step?: number;
  /** How far each new point can move, as a share of the range, from 0 to 1. */
  volatility?: number;
  /** Draws the line in steps that hold each value, instead of a smooth line. */
  stepped?: boolean;
  /** Fills softly under the line. */
  fill?: boolean;
  /** The colour of the line, the fill and the live dot. */
  color?: string;
  /** Shows the pill with the latest value. */
  showValue?: boolean;
  /** The unit after the value, such as kW. */
  unit?: string;
  /** Decimals shown in the value. */
  format?: number;
  /** The colour behind the line. Dark by default, so it looks the same on light pages; use transparent to show what is behind. */
  backgroundColor?: string;
  /** Stops the scrolling and the new points. */
  paused?: boolean;
  className?: string;
  style?: CSSProperties;
};

const KEYFRAMES = '@keyframes pk-live-sparkline-pulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.6);opacity:.45}}';

const S = {
  root: 'relative flex min-h-24 w-full items-center gap-3 overflow-hidden p-3',
  plot: 'relative h-full min-h-16 min-w-0 flex-1 self-stretch',
  canvas: 'absolute inset-0 block size-full',
  pill: 'inline-flex shrink-0 items-center gap-2 rounded-full border border-solid border-white/10 bg-white/[0.06] px-3 py-1.5 font-mono text-sm tabular-nums text-zinc-100',
  dot: 'size-2 shrink-0 rounded-full [animation:pk-live-sparkline-pulse_1.6s_ease-in-out_infinite] motion-reduce:animate-none',
  unit: 'text-xs text-zinc-400',
};

const PITCH = 14;
const KEEP = 240;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A small live chart: a line that scrolls left as new points arrive, a pill with the latest value and a pulsing dot. */
export function LiveSparkline({
  values,
  min = 0,
  max = 8,
  step = 1,
  volatility = 0.18,
  stepped = true,
  fill = true,
  color = '#34d399',
  showValue = true,
  unit = 'kW',
  format = 1,
  backgroundColor = '#0a0a0b',
  paused = false,
  className,
  style,
}: LiveSparklineProps) {
  const root = useRef<HTMLDivElement>(null);
  const plot = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const readout = useRef<HTMLSpanElement>(null);
  const latest = useRef({ min, max, step, volatility, stepped, fill, color, format, paused });
  const seedKey = values?.join(',') ?? '';

  useEffect(() => {
    latest.current = { min, max, step, volatility, stepped, fill, color, format, paused };
  });

  useEffect(() => {
    const el = canvas.current;
    const box = plot.current;
    const host = root.current;
    const ctx = el?.getContext('2d');
    if (!el || !box || !host || !ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rand = rng(7);
    const walk = (from: number) => {
      const v = latest.current;
      const range = v.max - v.min;
      const pull = (v.min + range / 2 - from) * 0.06;
      return Math.min(v.max, Math.max(v.min, from + pull + (rand() - 0.5) * 2 * v.volatility * range));
    };
    const pts: number[] = seedKey ? seedKey.split(',').map(Number) : [];
    if (!pts.length) {
      pts.push(latest.current.min + (latest.current.max - latest.current.min) * 0.5);
      for (let i = 0; i < 60; i++) pts.push(walk(pts[pts.length - 1]));
    }
    let w = 0;
    let h = 0;
    let acc = 0;
    let raf = 0;
    let last = 0;
    let visible = false;
    let rgb: number[] = [0.2, 0.8, 0.6];
    let colorAt = -1e9;
    let shown = '';

    const show = () => {
      const node = readout.current;
      if (!node) return;
      const text = pts[pts.length - 1].toFixed(Math.max(0, latest.current.format));
      if (text !== shown) {
        shown = text;
        node.textContent = text;
      }
    };

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = box.clientWidth;
      h = box.clientHeight;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now: number) => {
      const v = latest.current;
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      if (now - colorAt > 1000) {
        colorAt = now;
        rgb = cssColor(v.color, host);
      }
      if (!v.paused) {
        acc += dt / Math.max(0.05, v.step);
        while (acc >= 1) {
          acc -= 1;
          pts.push(walk(pts[pts.length - 1]));
          if (pts.length > KEEP) pts.shift();
        }
      }
      show();
      const p = reduced ? 0 : acc;
      const range = v.max - v.min || 1;
      const top = 8;
      const span = Math.max(1, h - top * 2);
      const n = pts.length;
      const xs = (i: number) => w - (n - 1 - i + p) * PITCH;
      const ys = (value: number) => top + span * (1 - (Math.min(v.max, Math.max(v.min, value)) - v.min) / range);
      const first = Math.max(0, n - 2 - Math.ceil(w / PITCH));
      const c = rgb.map((k) => Math.round(k * 255)).join(',');
      ctx.clearRect(0, 0, w, h);
      ctx.beginPath();
      for (let i = first; i < n; i++) {
        const x = xs(i);
        const y = ys(pts[i]);
        if (i === first) ctx.moveTo(x, y);
        else if (v.stepped) {
          ctx.lineTo(x, ys(pts[i - 1]));
          ctx.lineTo(x, y);
        } else ctx.lineTo(x, y);
      }
      ctx.lineTo(w, ys(pts[n - 1]));
      if (v.fill) {
        ctx.save();
        ctx.lineTo(w, h);
        ctx.lineTo(xs(first), h);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, `rgba(${c},0.26)`);
        grad.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      for (let i = first; i < n; i++) {
        const x = xs(i);
        const y = ys(pts[i]);
        if (i === first) ctx.moveTo(x, y);
        else if (v.stepped) {
          ctx.lineTo(x, ys(pts[i - 1]));
          ctx.lineTo(x, y);
        } else ctx.lineTo(x, y);
      }
      ctx.lineTo(w, ys(pts[n - 1]));
      ctx.lineWidth = 1.75;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = `rgb(${c})`;
      ctx.stroke();
    };

    const loop = (now: number) => {
      draw(now);
      raf = visible ? requestAnimationFrame(loop) : 0;
    };

    size();
    show();
    draw(performance.now());
    const sizeWatch = new ResizeObserver(() => {
      size();
      if (!raf) draw(performance.now());
    });
    sizeWatch.observe(box);
    const viewWatch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) {
        last = 0;
        raf = requestAnimationFrame(loop);
      }
    });
    viewWatch.observe(host);
    return () => {
      cancelAnimationFrame(raf);
      sizeWatch.disconnect();
      viewWatch.disconnect();
    };
  }, [seedKey]);

  return (
    <div ref={root} data-slot="live-sparkline" data-stepped={stepped} className={cn(S.root, className)} style={{ backgroundColor, ...style }}>
      <style>{KEYFRAMES}</style>
      <div ref={plot} className={S.plot}>
        <canvas ref={canvas} aria-hidden="true" className={S.canvas} />
      </div>
      {showValue ? (
        <span className={S.pill}>
          <span aria-hidden="true" className={S.dot} style={{ backgroundColor: color }} />
          <span ref={readout} />
          {unit ? <span className={S.unit}>{unit}</span> : null}
        </span>
      ) : null}
    </div>
  );
}
