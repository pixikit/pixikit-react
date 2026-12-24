'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type RippleTextProps = {
  /** The word drawn in dots. */
  text?: string;
  /** The dots at rest. `currentColor` follows the text colour. */
  color?: string;
  /** The colour a wave lights the dots in. */
  rippleColor?: string;
  /** Each dot's size in pixels at 720px wide; it scales with the width. */
  dotSize?: number;
  /** The distance between dots in pixels at 720px wide; it scales with the width. */
  spacing?: number;
  /** The shape of the dots; `mixed` gives each letter its own: squares, circles, then triangles. */
  dotShape?: 'circle' | 'square' | 'triangle' | 'mixed';
  /** How strong the word is at rest, 0 to 1; a wave lights it up from there. */
  restOpacity?: number;
  /** The faint dots around the word: `even` everywhere, or `rise` to fade them in towards the bottom. */
  field?: 'even' | 'rise';
  /** How much of a wave survives each step: lower settles sooner, higher rings on. */
  damping?: number;
  /** The widest it grows, in pixels; it never overflows a narrower container. */
  width?: number;
  /** The height in pixels; the word is fitted to the width and this height. */
  height?: number;
  /** Any CSS font-family; `inherit` uses the page font. */
  fontFamily?: string;
  /** The word's weight, 100 to 900. */
  fontWeight?: number;
  className?: string;
};

type Shape = 'circle' | 'square' | 'triangle';
type Dot = { x: number; y: number; i: number; base: number; shape: Shape };

const SHAPES: Shape[] = ['square', 'circle', 'triangle'];
const LEVELS = 16;
const DROP = 5;
const BASE_WIDTH = 720;

/** Any CSS colour, `currentColor` and `var()` included, as the canvas can paint it. */
function resolveColor(probe: HTMLElement, value: string) {
  probe.style.color = value;
  const out = getComputedStyle(probe).color;
  probe.style.color = '';
  return out || value;
}

/** A word drawn in dots on a water surface: the pointer drops into it and the waves light the dots as they pass. */
export function RippleText({
  text: textProp = 'Pixi',
  color = 'currentColor',
  rippleColor = '#7c3aed',
  dotSize = 4,
  spacing = 6,
  dotShape = 'circle',
  restOpacity = 0.92,
  field = 'even',
  damping = 0.965,
  width = 720,
  height = 280,
  fontFamily = 'inherit',
  fontWeight = 800,
  className,
}: RippleTextProps) {
  const text = textProp || 'Pixi';
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = wrap.current;
    const cv = canvas.current;
    if (!box || !cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let step = Math.max(3, spacing);
    let radius = Math.max(0.5, dotSize / 2);
    const keep = Math.min(0.995, Math.max(0.8, damping));

    let dots: Dot[] = [];
    let cols = 0;
    let rows = 0;
    let dpr = 1;
    let ink = '#0a0a0a';
    let glow = rippleColor;
    let cur = new Float32Array(0);
    let prev = new Float32Array(0);
    let frame = 0;
    let visible = true;
    let live = true;
    let last: { c: number; r: number } | null = null;

    const paints = () => {
      ink = resolveColor(cv, color);
      glow = resolveColor(cv, rippleColor);
    };

    const layout = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = box.clientWidth;
      const h = Math.max(20, box.clientHeight);
      if (!w) return;
      // Dots grow and spread with the box, so the word reads the same at any width.
      const k = Math.min(2, Math.max(0.5, w / BASE_WIDTH));
      step = Math.max(3, spacing * k);
      radius = Math.max(0.5, (dotSize * k) / 2);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      paints();
      cols = Math.ceil(w / step);
      rows = Math.ceil(h / step);
      cur = new Float32Array(cols * rows);
      prev = new Float32Array(cols * rows);

      // The word on a hidden canvas, fitted to the box, then sampled on the dot grid.
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const o = off.getContext('2d', { willReadFrequently: true });
      if (!o) return;
      const family = (fontFamily && fontFamily !== 'inherit' ? fontFamily : getComputedStyle(box).fontFamily) || 'sans-serif';
      const weight = Math.min(900, Math.max(100, Math.round(fontWeight)));
      o.direction = getComputedStyle(box).direction === 'rtl' ? 'rtl' : 'ltr';
      o.font = `${weight} 100px ${family}`;
      const m = o.measureText(text);
      const wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight || m.width || 1;
      const tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 72;
      const size = Math.min((w * 0.94) / wide, (h * 0.84) / tall) * 100;
      o.font = `${weight} ${size}px ${family}`;
      o.textAlign = 'center';
      o.textBaseline = 'alphabetic';
      const fit = o.measureText(text);
      o.fillText(text, w / 2, h / 2 + (fit.actualBoundingBoxAscent - fit.actualBoundingBoxDescent) / 2);
      // Where each letter ends, so `mixed` can give each its own shape.
      const rtl = o.direction === 'rtl';
      const full = fit.width;
      o.textAlign = 'left';
      const ends: number[] = [];
      let read = '';
      if (dotShape === 'mixed') {
        for (const letter of text) {
          read += letter;
          ends.push(o.measureText(read).width);
        }
      }
      const shapeAt = (x: number): Shape => {
        if (dotShape !== 'mixed') return dotShape;
        const along = rtl ? (w + full) / 2 - x : x - (w - full) / 2;
        const letter = ends.findIndex((end) => along < end);
        return SHAPES[(letter < 0 ? ends.length - 1 : letter) % SHAPES.length];
      };
      const word = Math.min(1, Math.max(0, restOpacity));
      const around: Shape = dotShape === 'mixed' ? 'circle' : dotShape;
      const data = o.getImageData(0, 0, w, h).data;
      dots = [];
      for (let r = 0; r < rows; r++) {
        const y = r * step + step / 2;
        if (y >= h) continue;
        for (let c = 0; c < cols; c++) {
          const x = c * step + step / 2;
          if (x >= w) continue;
          const i = r * cols + c;
          if (data[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] > 128) dots.push({ x, y, i, base: word, shape: shapeAt(x) });
          else if (field === 'rise') {
            if (y > h * 0.3) dots.push({ x, y, i, base: 0.05 + Math.min(1, (y - h * 0.3) / (h * 0.6)) * 0.08, shape: around });
          } else if (c % 2 === 0 && r % 2 === 0) dots.push({ x, y, i, base: 0.12, shape: around });
        }
      }
    };

    /** One step of the wave equation on the grid; returns the tallest wave left. */
    const simulate = () => {
      let peak = 0;
      for (let r = 1; r < rows - 1; r++) {
        for (let c = 1; c < cols - 1; c++) {
          const i = r * cols + c;
          const v = ((cur[i - 1] + cur[i + 1] + cur[i - cols] + cur[i + cols]) * 0.5 - prev[i]) * keep;
          prev[i] = v;
          const a = v < 0 ? -v : v;
          if (a > peak) peak = a;
        }
      }
      const t = cur;
      cur = prev;
      prev = t;
      return peak;
    };

    const draw = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Dots grouped by colour and strength, so the whole word fills in a few calls.
      const paths = Array.from({ length: LEVELS * 2 }, () => new Path2D());
      const r0 = radius;
      const shift = step * 0.5;
      for (const d of dots) {
        const i = d.i;
        const v = cur[i];
        const gx = (cur[i + 1] ?? 0) - (cur[i - 1] ?? 0);
        const gy = (cur[i + cols] ?? 0) - (cur[i - cols] ?? 0);
        const lift = Math.min(1, Math.abs(v) * 0.18 + (Math.abs(gx) + Math.abs(gy)) * 0.12);
        const alpha = Math.min(1, d.base + lift * 0.6);
        const level = Math.min(LEVELS - 1, Math.round(alpha * (LEVELS - 1)));
        if (!level) continue;
        const tint = lift > 0.22 ? 1 : 0;
        const x = d.x + Math.max(-shift, Math.min(shift, gx * 0.9));
        const y = d.y + Math.max(-shift, Math.min(shift, gy * 0.9));
        const s = r0 * (1 + Math.max(0, v) * 0.06);
        const p = paths[tint * LEVELS + level];
        if (d.shape === 'square') p.rect(x - s, y - s, s * 2, s * 2);
        else if (d.shape === 'triangle') {
          p.moveTo(x, y - s * 1.1);
          p.lineTo(x + s * 1.1, y + s * 0.9);
          p.lineTo(x - s * 1.1, y + s * 0.9);
          p.closePath();
        } else {
          p.moveTo(x + s, y);
          p.arc(x, y, s, 0, Math.PI * 2);
        }
      }
      for (let k = 0; k < paths.length; k++) {
        ctx.globalAlpha = (k % LEVELS) / (LEVELS - 1);
        ctx.fillStyle = k >= LEVELS ? glow : ink;
        ctx.fill(paths[k]);
      }
      ctx.globalAlpha = 1;
    };

    const loop = () => {
      const peak = simulate();
      draw();
      frame = peak > 0.02 && visible ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => {
      if (!frame && visible) frame = requestAnimationFrame(loop);
    };

    /** Press into the surface at a cell, softly over a small round area. */
    const press = (c: number, r: number, amount: number) => {
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const cc = c + dc;
          const rr = r + dr;
          if (cc < 1 || rr < 1 || cc >= cols - 1 || rr >= rows - 1) continue;
          cur[rr * cols + cc] += amount * Math.exp(-(dc * dc + dr * dr) / 2);
        }
      }
    };

    const cell = (e: PointerEvent) => {
      const b = cv.getBoundingClientRect();
      return { c: Math.round((e.clientX - b.left) / step), r: Math.round((e.clientY - b.top) / step) };
    };
    const onMove = (e: PointerEvent) => {
      const { c, r } = cell(e);
      // Drop along the path since the last move, so a fast swipe leaves a wake.
      const from = last ?? { c, r };
      const n = Math.max(1, Math.round(Math.hypot(c - from.c, r - from.r)));
      for (let k = 1; k <= n; k++) {
        press(Math.round(from.c + ((c - from.c) * k) / n), Math.round(from.r + ((r - from.r) * k) / n), DROP / Math.sqrt(n));
      }
      last = { c, r };
      kick();
    };
    const onLeave = () => {
      last = null;
    };
    const onDown = (e: PointerEvent) => {
      const { c, r } = cell(e);
      press(c, r, DROP * 4);
      kick();
    };

    const redraw = () => {
      layout();
      draw();
    };
    redraw();
    document.fonts?.ready.then(() => live && redraw());
    const ro = new ResizeObserver(redraw);
    ro.observe(box);
    // Light and dark change what currentColor and theme variables resolve to.
    const mo = new MutationObserver(() => {
      paints();
      draw();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) kick();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    io.observe(box);
    if (!still) {
      cv.addEventListener('pointermove', onMove);
      cv.addEventListener('pointerleave', onLeave);
      cv.addEventListener('pointerdown', onDown);
    }
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      ro.disconnect();
      mo.disconnect();
      io.disconnect();
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerleave', onLeave);
      cv.removeEventListener('pointerdown', onDown);
    };
  }, [text, color, rippleColor, dotSize, spacing, dotShape, restOpacity, field, damping, width, height, fontFamily, fontWeight]);

  return (
    <div
      ref={wrap}
      data-slot="ripple-text"
      className={cn(
        'relative h-[var(--pk-ripple-text-height)] w-[min(100%,var(--pk-ripple-text-width))] select-none',
        className,
      )}
      style={{ '--pk-ripple-text-width': `${width}px`, '--pk-ripple-text-height': `${height}px` } as CSSProperties}
    >
      <canvas ref={canvas} role="img" aria-label={text} className="block size-full" />
    </div>
  );
}
