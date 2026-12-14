'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { cssColor } from '@/lib/pixikit/shader-canvas';

export type GlyphKind = 'cube' | 'hexagon' | 'diamond' | 'square' | 'asterisk' | 'fork' | 'reticle';

export type GlyphScatterProps = {
  /** Picks the layout. A new number clears the old glyphs with a blur and scatters new ones in. */
  seed?: number;
  /** The colour of the few highlighted glyphs, and of the ones that scatter in next. */
  accent?: string;
  /** Share of glyphs drawn in the accent colour, from 0 to 1. */
  accentShare?: number;
  /** How many glyphs are scattered. */
  count?: number;
  /** Which glyph shapes are used: cube, hexagon, diamond, square, asterisk, fork or reticle. */
  glyphs?: GlyphKind[];
  /** Width of a glyph, in pixels. */
  glyphSize?: number;
  /** How far each glyph floats around its place when idle, from 0 (still) up. */
  drift?: number;
  /** The colour of the grey glyph strokes. */
  lineColor?: string;
  /** The colour behind the glyphs. Dark by default, so it looks the same on light pages; use transparent to show what is behind. */
  backgroundColor?: string;
  /** Freezes the idle float. A new seed still scatters. */
  paused?: boolean;
  /** Content held in the middle; the glyphs step aside around it. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'relative block min-h-60 w-full overflow-hidden',
  canvas: 'pointer-events-none absolute inset-0 block size-full',
  content: 'pointer-events-none absolute inset-0 z-10 flex items-center justify-center [&>*]:pointer-events-auto',
};

const ALL: GlyphKind[] = ['cube', 'hexagon', 'diamond', 'square', 'asterisk', 'fork', 'reticle'];
const OUT = 520;
const IN = 700;
const STAGGER = 650;

type Item = { kind: GlyphKind; x: number; y: number; size: number; rot: number; hot: boolean; alpha: number; phase: number; delay: number };
type Layer = { seed: number; items: Item[]; accent: number[] | null; at: number };

function rng(seed: number) {
  let a = Math.floor(seed * 2654435761) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function poly(ctx: CanvasRenderingContext2D, n: number, r: number, start: number) {
  for (let i = 0; i < n; i++) {
    const a = start + (Math.PI * 2 * i) / n;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
}

function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
}

function shape(ctx: CanvasRenderingContext2D, kind: GlyphKind, s: number) {
  const h = s / 2;
  ctx.beginPath();
  if (kind === 'square') {
    ctx.roundRect(-h * 0.8, -h * 0.8, s * 0.8, s * 0.8, 2);
  } else if (kind === 'hexagon') {
    poly(ctx, 6, h, Math.PI / 6);
  } else if (kind === 'diamond') {
    poly(ctx, 4, h, 0);
  } else if (kind === 'cube') {
    poly(ctx, 6, h, Math.PI / 6);
    for (const i of [1, 3, 5]) {
      const a = Math.PI / 6 + (Math.PI / 3) * i;
      line(ctx, 0, 0, Math.cos(a) * h, Math.sin(a) * h);
    }
  } else if (kind === 'asterisk') {
    for (let i = 0; i < 3; i++) {
      const a = (Math.PI / 3) * i;
      line(ctx, -Math.cos(a) * h, -Math.sin(a) * h, Math.cos(a) * h, Math.sin(a) * h);
    }
  } else if (kind === 'fork') {
    line(ctx, 0, h, 0, -h * 0.1);
    line(ctx, 0, -h * 0.1, -h * 0.8, -h);
    line(ctx, 0, -h * 0.1, 0, -h);
    line(ctx, 0, -h * 0.1, h * 0.8, -h);
  } else {
    ctx.arc(0, 0, h * 0.55, 0, Math.PI * 2);
    ctx.moveTo(0, -h);
    ctx.lineTo(0, -h * 0.25);
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.25);
    ctx.moveTo(-h, 0);
    ctx.lineTo(-h * 0.25, 0);
    ctx.moveTo(h, 0);
    ctx.lineTo(h * 0.25, 0);
  }
  ctx.stroke();
}

const rgba = (c: number[], a: number) => `rgba(${c.map((v) => Math.round(v * 255)).join(',')},${a})`;
const ease = (t: number) => 1 - (1 - t) ** 3;

/** A loose field of small line glyphs, mostly grey with a few in an accent colour, around content in the middle. A new seed blurs the old glyphs away and scatters new ones in with a stagger. */
export function GlyphScatter({
  seed = 1,
  accent = '#f59e0b',
  accentShare = 0.14,
  count = 56,
  glyphs = ['cube', 'hexagon', 'diamond', 'square', 'asterisk', 'fork', 'reticle'],
  glyphSize = 22,
  drift = 1,
  lineColor = '#52525b',
  backgroundColor = '#0a0a0b',
  paused = false,
  children,
  className,
  style,
}: GlyphScatterProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const latest = useRef({ seed, accent, accentShare, count, glyphs, glyphSize, drift, lineColor, paused });

  useEffect(() => {
    latest.current = { seed, accent, accentShare, count, glyphs, glyphSize, drift, lineColor, paused };
  });

  useEffect(() => {
    const el = canvas.current;
    const host = root.current;
    const ctx = el?.getContext('2d');
    if (!el || !host || !ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0;
    let h = 0;
    let hole: { x: number; y: number; w: number; h: number } | null = null;
    let key = '';
    let current: Layer | null = null;
    let leaving: Layer | null = null;
    let raf = 0;
    let last = 0;
    let clock = 0;
    let visible = false;
    let acc: number[] = [1, 1, 1];
    let grey: number[] = [0.5, 0.5, 0.5];
    let colorsAt = -1e9;

    const measure = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const box = content.current?.firstElementChild?.getBoundingClientRect();
      const rect = host.getBoundingClientRect();
      hole = box && box.width > 0 ? { x: box.left - rect.left, y: box.top - rect.top, w: box.width, h: box.height } : null;
    };

    const build = (v: typeof latest.current): Item[] => {
      const rand = rng(v.seed);
      const kinds = v.glyphs.length ? v.glyphs : ALL;
      const n = Math.max(1, Math.round(v.count));
      const pad = v.glyphSize * 0.9;
      const cols = Math.max(1, Math.round(Math.sqrt((n * w) / Math.max(1, h))));
      const rows = Math.max(1, Math.ceil(n / cols));
      const cw = w / cols;
      const ch = h / rows;
      const items: Item[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = Math.min(w - pad, Math.max(pad, (c + 0.5 + (rand() - 0.5) * 0.8) * cw));
          const y = Math.min(h - pad, Math.max(pad, (r + 0.5 + (rand() - 0.5) * 0.8) * ch));
          const kind = kinds[Math.floor(rand() * kinds.length)];
          const size = v.glyphSize * (0.7 + rand() * 0.6);
          const rot = kind === 'asterisk' || kind === 'fork' ? (rand() - 0.5) * 1.2 : (rand() - 0.5) * 0.5;
          const hot = rand() < v.accentShare;
          const alpha = 0.45 + rand() * 0.55;
          const phase = rand() * Math.PI * 2;
          const jitter = rand();
          if (hole) {
            const m = size;
            if (x > hole.x - m && x < hole.x + hole.w + m && y > hole.y - m && y < hole.y + hole.h + m) continue;
          }
          items.push({ kind, x, y, size, rot, hot, alpha, phase, delay: jitter });
        }
      }
      const order = [...items].sort((a, b) => Math.hypot(a.x - w / 2, a.y - h / 2) - Math.hypot(b.x - w / 2, b.y - h / 2));
      order.forEach((item, i) => {
        item.delay = ((i + item.delay * 6) / Math.max(1, order.length)) * STAGGER;
      });
      return items;
    };

    const sync = (now: number) => {
      const v = latest.current;
      const hx = hole ? `${Math.round(hole.x)}${Math.round(hole.w)}${Math.round(hole.y)}${Math.round(hole.h)}` : '';
      const next = `${v.count}|${v.glyphs.join()}|${v.glyphSize}|${v.accentShare}|${w}|${h}|${hx}`;
      if (current && current.seed !== v.seed && next === key) {
        if (!reduced) leaving = { ...current, accent: acc, at: now };
        current = { seed: v.seed, items: build(v), accent: null, at: now };
      } else if (!current || next !== key || current.seed !== v.seed) {
        const fresh = !current;
        current = { seed: v.seed, items: build(v), accent: null, at: fresh && !reduced ? now : -1e9 };
        leaving = null;
      }
      key = next;
    };

    const draw = (now: number) => {
      const v = latest.current;
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      if (!v.paused && !reduced) clock += dt;
      if (now - colorsAt > 1000) {
        colorsAt = now;
        acc = cssColor(v.accent, host);
        grey = cssColor(v.lineColor, host);
      }
      sync(now);
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1.25;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const amp = reduced ? 0 : v.drift * 4;
      const paint = (set: Layer, mode: 'in' | 'out') => {
        const color = set.accent ?? acc;
        for (const it of set.items) {
          let k = 1;
          let s = 1;
          if (mode === 'in') {
            k = Math.min(1, Math.max(0, (now - set.at - it.delay) / IN));
            if (k <= 0) continue;
            k = ease(k);
            s = 0.6 + 0.4 * k;
          } else {
            k = 1 - Math.min(1, (now - set.at) / OUT);
          }
          ctx.save();
          ctx.translate(it.x + Math.sin(clock * 0.6 + it.phase) * amp, it.y + Math.cos(clock * 0.5 + it.phase * 1.3) * amp);
          ctx.rotate(it.rot + (mode === 'in' && k < 1 ? (1 - k) * 0.6 : 0));
          ctx.scale(s, s);
          ctx.strokeStyle = rgba(it.hot ? color : grey, it.alpha * k * (it.hot ? 1 : 0.9));
          shape(ctx, it.kind, it.size);
          ctx.restore();
        }
      };
      if (leaving) {
        const t = (now - leaving.at) / OUT;
        if (t >= 1) leaving = null;
        else {
          ctx.save();
          if ('filter' in ctx) ctx.filter = `blur(${(t * 7).toFixed(1)}px)`;
          paint(leaving, 'out');
          ctx.restore();
        }
      }
      if (current) paint(current, 'in');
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

    measure();
    const sizeWatch = new ResizeObserver(() => {
      measure();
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

  return (
    <div ref={root} data-slot="glyph-scatter" className={cn(S.root, className)} style={{ backgroundColor, ...style }}>
      <canvas ref={canvas} aria-hidden="true" className={S.canvas} />
      {children ? (
        <div ref={content} className={S.content}>
          {children}
        </div>
      ) : null}
    </div>
  );
}
