'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type NoiseOverlayProps = {
  /** Strength of the grain, 0 to 1. */
  opacity?: number;
  /** Size of each grain in CSS pixels; 0.5 is one device pixel on retina screens. */
  size?: number;
  /** How many times per second the grain changes; 0 keeps it still, like a paper texture. */
  fps?: number;
  /** How the grain mixes with what is underneath. */
  blendMode?: 'normal' | 'overlay' | 'soft-light' | 'multiply' | 'screen' | 'difference';
  /** From soft, fine grain at 0 to harsh, punchy grain at 1. */
  contrast?: number;
  /** Specks, hairs and fibres that flicker over the frame like dust on a film print, 0 to 1. */
  dust?: number;
  /** How often thin vertical scratches run down the frame, 0 to 1. */
  scratches?: number;
  /** Uses coloured grain instead of gray. */
  colored?: boolean;
  /** Adds rolling horizontal lines, like an old screen, 0 to 1. */
  scanlines?: number;
  /** Makes the grain strength jump a little every frame, like a film projector. */
  flicker?: number;
  /** Covers the whole viewport instead of the nearest positioned parent. */
  fixed?: boolean;
  /** Stacking order of the overlay. */
  zIndex?: number;
  className?: string;
  style?: CSSProperties;
};

const TILE = 192;

/** Film grain over its parent or the viewport. */
export function NoiseOverlay({
  opacity = 0.2,
  size = 1,
  fps = 24,
  blendMode = 'overlay',
  contrast = 0.6,
  dust = 0,
  scratches = 0,
  colored = false,
  scanlines = 0,
  flicker = 0,
  fixed = false,
  zIndex,
  className,
  style,
}: NoiseOverlayProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ opacity, size, fps, blendMode, contrast, dust, scratches, colored, scanlines, flicker });

  useEffect(() => {
    latest.current = { opacity, size, fps, blendMode, contrast, dust, scratches, colored, scanlines, flicker };
  });

  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext('2d');
    const tile = document.createElement('canvas');
    tile.width = tile.height = TILE;
    const tctx = tile.getContext('2d');
    if (!cv || !ctx || !tctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const image = tctx.createImageData(TILE, TILE);
    const lines: { x: number; life: number; age: number; drift: number }[] = [];
    let frame = 0;
    let drawn = -Infinity;
    let visible = false;
    let ratio = 1;
    let roll = 0;

    const fit = () => {
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.max(1, Math.round(cv.clientWidth * ratio));
      cv.height = Math.max(1, Math.round(cv.clientHeight * ratio));
    };

    const grain = () => {
      const o = latest.current;
      const data = image.data;
      // Blends that keep mid gray neutral get gray grain; the others get specks with their own alpha.
      const neutral = o.blendMode === 'overlay' || o.blendMode === 'soft-light';
      const swing = 0.3 + 0.7 * Math.min(1, Math.max(0, o.contrast));
      for (let i = 0; i < data.length; i += 4) {
        const v = Math.random() - 0.5;
        if (o.colored) {
          data[i] = 128 + (Math.random() - 0.5) * 255 * swing;
          data[i + 1] = 128 + (Math.random() - 0.5) * 255 * swing;
          data[i + 2] = 128 + (Math.random() - 0.5) * 255 * swing;
        } else data[i] = data[i + 1] = data[i + 2] = neutral ? 128 + v * 255 * swing : v > 0 ? 255 : 0;
        data[i + 3] = neutral || o.colored ? 255 : Math.abs(v) * 2 * 255 * swing;
      }
      tctx.putImageData(image, 0, 0);
    };

    const draw = (dt: number) => {
      const o = latest.current;
      const w = cv.width;
      const h = cv.height;
      grain();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const cell = Math.max(0.5, o.size) * ratio;
      const pattern = ctx.createPattern(tile, 'repeat');
      if (pattern) {
        ctx.imageSmoothingEnabled = false;
        ctx.setTransform(cell, 0, 0, cell, -Math.random() * TILE * cell, -Math.random() * TILE * cell);
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, w / cell + TILE, h / cell + TILE);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }
      if (o.scanlines > 0) {
        roll = (roll + dt * 28) % (4 * ratio);
        ctx.fillStyle = `rgba(0, 0, 0, ${(0.55 * o.scanlines).toFixed(3)})`;
        for (let y = -4 * ratio + roll; y < h; y += 4 * ratio) ctx.fillRect(0, y, w, 1.5 * ratio);
      }
      if (o.dust > 0) {
        const specks = Math.round(o.dust * 14 * Math.random());
        for (let i = 0; i < specks; i++) {
          const x = Math.random() * w;
          const y = Math.random() * h;
          ctx.strokeStyle = ctx.fillStyle = Math.random() < 0.6 ? 'rgba(0, 0, 0, 0.75)' : 'rgba(255, 255, 255, 0.75)';
          if (Math.random() < 0.7) {
            ctx.beginPath();
            ctx.arc(x, y, (0.6 + Math.random() * 1.8) * ratio, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const len = (8 + Math.random() * 26) * ratio;
            const a = Math.random() * Math.PI * 2;
            ctx.lineWidth = 0.8 * ratio;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + (Math.random() - 0.5) * len, y + Math.sin(a) * len * 0.5 + (Math.random() - 0.5) * len, x + Math.cos(a) * len, y + Math.sin(a) * len);
            ctx.stroke();
          }
        }
      }
      if (o.scratches > 0) {
        if (lines.length < 4 && Math.random() < o.scratches * dt * 1.4) lines.push({ x: Math.random() * w, life: 0.4 + Math.random() * 2.6, age: 0, drift: (Math.random() - 0.5) * 14 * ratio });
        for (let i = lines.length - 1; i >= 0; i--) {
          const line = lines[i];
          line.age += dt;
          if (line.age > line.life) {
            lines.splice(i, 1);
            continue;
          }
          const x = line.x + line.drift * line.age + (Math.random() - 0.5) * 1.5 * ratio;
          ctx.fillStyle = `rgba(255, 255, 255, ${(0.35 + Math.random() * 0.4).toFixed(3)})`;
          ctx.fillRect(x, 0, Math.max(1, 0.8 * ratio), h);
        }
      }
      const jump = o.flicker > 0 ? 1 - o.flicker * 0.6 * Math.random() : 1;
      cv.style.opacity = String(Math.min(1, Math.max(0, o.opacity)) * jump);
    };

    const tick = (now: number) => {
      const rate = latest.current.fps;
      if (rate > 0 && now - drawn >= 1000 / rate) {
        draw(Math.min(0.2, (now - drawn) / 1000) || 1 / rate);
        drawn = now;
      } else if (rate <= 0 && drawn === -Infinity) {
        draw(0);
        drawn = now;
      }
      frame = requestAnimationFrame(tick);
    };

    const run = () => {
      cancelAnimationFrame(frame);
      if (still) draw(0);
      else if (visible) frame = requestAnimationFrame(tick);
    };

    fit();
    draw(0);
    const ro = new ResizeObserver(() => {
      fit();
      draw(0);
    });
    ro.observe(cv);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    io.observe(cv);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvas}
      data-slot="noise-overlay"
      aria-hidden
      className={cn('pointer-events-none absolute inset-0 block size-full', className)}
      style={{ ...(fixed ? { position: 'fixed' } : null), mixBlendMode: blendMode, opacity, zIndex, ...style }}
    />
  );
}
