'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type DotFrameProps = {
  /** What sits inside the frame, on the inner panel. */
  children?: ReactNode;
  /** How many rings of dots run around the panel. */
  rows?: number;
  /** A dot's size in pixels. */
  dotSize?: number;
  /** The space between dots, in pixels. */
  gap?: number;
  /** The radius of the outer corner, in pixels. */
  radius?: number;
  /** The look of the band: `tint` is primary at low opacity, `solid` is primary with light dots, `plain` has no band colour. */
  tone?: 'tint' | 'solid' | 'plain';
  /** What starts the wave around the frame. */
  trigger?: 'hover' | 'focus' | 'both' | 'always' | 'none';
  /** How many laps the wave runs per second. */
  speed?: number;
  /** How many dots the lit tail of the wave covers. */
  tail?: number;
  /** Controls the wave from outside; overrides the trigger. */
  active?: boolean;
  className?: string;
  /** Classes for the inner panel. */
  panelClassName?: string;
};

const S = {
  root: 'relative isolate block',
  canvas: 'pointer-events-none absolute inset-0 block size-full',
  panel: 'relative bg-[var(--card)] text-[color:var(--card-foreground)]',
  tint: 'bg-[color-mix(in_oklab,var(--primary)_10%,transparent)]',
  solid: 'bg-[var(--primary)]',
  plain: 'bg-transparent',
};

type Opts = { rows: number; dotSize: number; gap: number; radius: number; tone: 'tint' | 'solid' | 'plain'; speed: number; tail: number };

type Wave = { setOn: (on: boolean) => void };

const TAU = Math.PI * 2;
const DOT_COLOR = { tint: 'var(--primary)', solid: 'var(--primary-foreground)', plain: 'var(--border)' };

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

type Dots = { x: Int32Array; y: Int32Array; t: Float32Array; n: number; size: number; ring0: number };

function build(o: Opts, w: number, h: number, dpr: number): Dots {
  const size = Math.max(1, Math.round(o.dotSize * dpr));
  const cell = o.dotSize + o.gap;
  const nx = Math.floor((w - o.gap) / cell);
  const ny = Math.floor((h - o.gap) / cell);
  const x = new Int32Array(Math.max(nx * ny, 0));
  const y = new Int32Array(x.length);
  const t = new Float32Array(x.length);
  let n = 0;
  let ring0 = 0;
  if (nx < 1 || ny < 1) return { x, y, t, n, size, ring0 };
  const sx = o.gap + (w - 2 * o.gap - (nx * cell - o.gap)) / 2;
  const sy = o.gap + (h - 2 * o.gap - (ny * cell - o.gap)) / 2;
  const reach = o.radius - o.gap - o.dotSize / 2 + cell * 0.45;
  const a = w / 2;
  const b = h / 2;
  const perimeter = 4 * a + 4 * b;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      if (i >= o.rows && i < nx - o.rows && j >= o.rows && j < ny - o.rows) continue;
      const cx = sx + i * cell + o.dotSize / 2;
      const cy = sy + j * cell + o.dotSize / 2;
      const qx = cx < o.radius ? o.radius - cx : cx > w - o.radius ? cx - (w - o.radius) : 0;
      const qy = cy < o.radius ? o.radius - cy : cy > h - o.radius ? cy - (h - o.radius) : 0;
      if (qx > 0 && qy > 0 && Math.hypot(qx, qy) > reach) continue;
      const ux = (cx - a) / a;
      const uy = (cy - b) / b;
      const m = Math.max(Math.abs(ux), Math.abs(uy)) || 1;
      const vx = ux / m;
      const vy = uy / m;
      const d =
        vy <= -1 + 1e-6
          ? ((vx + 1) / 2) * 2 * a
          : vx >= 1 - 1e-6
            ? 2 * a + ((vy + 1) / 2) * 2 * b
            : vy >= 1 - 1e-6
              ? 2 * a + 2 * b + ((1 - vx) / 2) * 2 * a
              : 4 * a + 2 * b + ((1 - vy) / 2) * 2 * b;
      x[n] = Math.round(cx * dpr - size / 2);
      y[n] = Math.round(cy * dpr - size / 2);
      t[n] = d / perimeter;
      if (i === 0 || j === 0 || i === nx - 1 || j === ny - 1) ring0++;
      n++;
    }
  }
  return { x, y, t, n, size, ring0 };
}

function mount(box: HTMLElement, cv: HTMLCanvasElement, o: Opts): Wave & { destroy: () => void } {
  const ctx = cv.getContext('2d');
  if (!ctx) return { setOn: () => {}, destroy: () => {} };
  const still = reducedMotion();
  const restRing = o.tone === 'plain' ? 1 : 0.7;
  let color = resolveColor(box, DOT_COLOR[o.tone]);
  let dots = build(o, 0, 0, 1);
  let dpr = 1;
  let W = 0;
  let H = 0;
  let tailFrac = 0.1;
  let frame = 0;
  let last = 0;
  let visible = false;
  let phase = 0;
  let endAt = 0;
  let running = false;
  let lit = false;

  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    const lw = Math.max(1, Math.round(dpr));
    ctx.lineWidth = lw;
    const { x, y, t, n, size } = dots;
    const r = size / 2;
    const head = phase - Math.floor(phase);
    for (let i = 0; i < n; i++) {
      let k = 0;
      if (still) k = lit ? 1 : 0;
      else if (running) {
        let dd = head - t[i];
        dd -= Math.floor(dd);
        if (dd < tailFrac) k = (1 - dd / tailFrac) ** 2;
      }
      if (k > 0.01) {
        ctx.globalAlpha = k;
        ctx.beginPath();
        ctx.arc(x[i] + r, y[i] + r, r, 0, TAU);
        ctx.fill();
      }
      if (k < 0.99) {
        ctx.globalAlpha = restRing * (1 - k);
        ctx.beginPath();
        ctx.arc(x[i] + r, y[i] + r, Math.max(r - lw / 2, 0.5), 0, TAU);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  };

  const tick = (now: number) => {
    frame = 0;
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
    last = now;
    phase += o.speed * dt;
    if (phase >= endAt) {
      running = false;
      phase = 0;
      last = 0;
      draw();
      return;
    }
    draw();
    schedule();
  };

  const schedule = () => {
    if (!frame && running && !still && visible && !document.hidden) frame = requestAnimationFrame(tick);
  };

  const setOn = (on: boolean) => {
    if (still) {
      lit = on;
      draw();
      return;
    }
    if (on) {
      endAt = Infinity;
      if (!running) {
        running = true;
        last = 0;
      }
      schedule();
    } else if (running) {
      if (o.speed <= 0) {
        running = false;
        phase = 0;
        draw();
      } else endAt = Math.ceil(phase) + tailFrac;
    }
  };

  const measure = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = box.clientWidth;
    const h = box.clientHeight;
    W = Math.max(1, Math.round(w * dpr));
    H = Math.max(1, Math.round(h * dpr));
    cv.width = W;
    cv.height = H;
    dots = build(o, w, h, dpr);
    tailFrac = Math.min(1, o.tail / Math.max(dots.ring0, 1));
    draw();
  };
  const refresh = () => {
    color = resolveColor(box, DOT_COLOR[o.tone]);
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

  return {
    setOn,
    destroy: () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      scheme.removeEventListener('change', refresh);
      document.removeEventListener('visibilitychange', sync);
    },
  };
}

/** A box whose border is rows of dots; a wave of solid dots runs around it on hover or focus. */
export function DotFrame({
  children,
  rows = 2,
  dotSize = 4,
  gap = 4,
  radius = 20,
  tone = 'tint',
  trigger = 'both',
  speed = 0.5,
  tail = 10,
  active,
  className,
  panelClassName,
}: DotFrameProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const wave = useRef<Wave | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const on =
    active ??
    (trigger === 'always' ||
      ((trigger === 'hover' || trigger === 'both') && hovered) ||
      ((trigger === 'focus' || trigger === 'both') && focused));

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const m = mount(el, cv, { rows, dotSize, gap, radius, tone, speed, tail });
    wave.current = m;
    return () => {
      wave.current = null;
      m.destroy();
    };
  }, [rows, dotSize, gap, radius, tone, speed, tail]);

  useEffect(() => {
    wave.current?.setOn(on);
  });

  return (
    <div
      ref={box}
      data-slot="dot-frame"
      className={cn(S.root, S[tone], className)}
      style={{ padding: rows * (dotSize + gap) + gap, borderRadius: radius }}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      <canvas ref={canvas} aria-hidden className={S.canvas} />
      <div className={cn(S.panel, panelClassName)} style={{ borderRadius: Math.max(6, Math.round(radius * 0.4)) }}>
        {children}
      </div>
    </div>
  );
}
