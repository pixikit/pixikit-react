'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './hatch-tail.css';
import { clamp, createLoop, fitCanvas, toRgb, trackPointer, watchVisible } from '@/lib/pixikit/pointer-field';

export type HatchTailProps = {
  /** Size of one dither cell, in pixels. */
  ditherSize?: number;
  /** Radius of the pointer's influence, as a fraction of the width. */
  radius?: number;
  /** Falloff of the trail's edge; higher is tighter and harder. */
  exponent?: number;
  /** How fast the trail fades each frame, 0 to 1. */
  decay?: number;
  /** Strength of the trail; higher fills more cells. */
  intensity?: number;
  /** Colour of the dither cells; any CSS colour. */
  color?: string;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'pk-hatch-tail',
};

const cx = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(' ');

const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];

/** A pointer trail drawn as a decaying field of ordered-dither cells. */
export function HatchTail({ ditherSize = 6, radius = 0.1, exponent = 2, decay = 0.01, intensity = 0.5, color = '#ff9ffc', className, style }: HatchTailProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ ditherSize, radius, exponent, decay, intensity, color });
  useEffect(() => {
    latest.current = { ditherSize, radius, exponent, decay, intensity, color };
  });

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const cell = document.createElement('canvas');
    const cctx = cell.getContext('2d');
    if (!cctx) return;
    let w = 1;
    let h = 1;
    let cols = 1;
    let rows = 1;
    let size = 6;
    let field = new Float32Array(1);
    let image = cctx.createImageData(1, 1);
    let last: { x: number; y: number } | null = null;
    let rgbFor = latest.current.color;
    let rgb = toRgb(rgbFor, el);

    const resize = () => {
      ({ w, h } = fitCanvas(el, 'container', 2));
      size = Math.max(1, latest.current.ditherSize);
      cols = Math.ceil(w / size);
      rows = Math.ceil(h / size);
      cell.width = cols;
      cell.height = rows;
      field = new Float32Array(cols * rows);
      image = cctx.createImageData(cols, rows);
    };

    const stamp = (x: number, y: number) => {
      const p = latest.current;
      const R = Math.max(2, p.radius * w);
      const r0 = Math.max(0, Math.floor((y - R) / size));
      const r1 = Math.min(rows - 1, Math.ceil((y + R) / size));
      const c0 = Math.max(0, Math.floor((x - R) / size));
      const c1 = Math.min(cols - 1, Math.ceil((x + R) / size));
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const d = Math.hypot((c + 0.5) * size - x, (r + 0.5) * size - y) / R;
          if (d >= 1) continue;
          const v = (1 - d) ** p.exponent;
          const i = r * cols + c;
          if (v > field[i]) field[i] = v;
        }
      }
    };

    const loop = createLoop((dt) => {
      const p = latest.current;
      if (Math.max(1, p.ditherSize) !== size) resize();
      if (rgbFor !== p.color) {
        rgb = toRgb(p.color, el);
        rgbFor = p.color;
      }
      const keep = (1 - clamp(p.decay, 0, 0.99)) ** (dt * 60);
      const data = image.data;
      let live = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const v = (field[i] *= keep);
          if (v > live) live = v;
          const on = v * p.intensity * 2 > (BAYER[(r & 7) * 8 + (c & 7)] + 0.5) / 64;
          const o = i * 4;
          data[o] = rgb[0];
          data[o + 1] = rgb[1];
          data[o + 2] = rgb[2];
          data[o + 3] = on ? 255 : 0;
        }
      }
      cctx.putImageData(image, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(cell, 0, 0, el.width, el.height);
      if (live < 0.004) field.fill(0);
      return live >= 0.004;
    });

    resize();
    const ro = new ResizeObserver(() => resize());
    ro.observe(el);
    const themeWatch = new MutationObserver(() => {
      rgbFor = '';
      loop.wake();
    });
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
    const unwatch = watchVisible(el, 'container', loop.setVisible);
    const stop = trackPointer(el, 'container', {
      enter: (p) => {
        last = { x: p.x, y: p.y };
      },
      move: (p) => {
        const from = last ?? { x: p.x, y: p.y };
        const steps = Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / (size * 0.75)));
        for (let s = 1; s <= steps; s++) stamp(from.x + ((p.x - from.x) * s) / steps, from.y + ((p.y - from.y) * s) / steps);
        last = { x: p.x, y: p.y };
        loop.wake();
      },
      leave: () => {
        last = null;
      },
    });
    return () => {
      loop.stop();
      ro.disconnect();
      themeWatch.disconnect();
      unwatch();
      stop();
    };
  }, []);

  return <canvas ref={canvas} aria-hidden data-slot="hatch-tail" className={cx(S.root, className)} style={style} />;
}
