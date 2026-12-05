'use client';

import { useEffect, useId, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type BlockTrailProps = {
  /** Fills its own box, or the whole page above everything. */
  scope?: 'container' | 'page';
  /** Number of pixels across the longer side. */
  gridSize?: number;
  /** Radius of the trail brush, as a fraction of the longer side. */
  trailSize?: number;
  /** How long each part of the trail lasts, in milliseconds. */
  maxAge?: number;
  /** How many in-between points fill gaps on fast moves; higher is smoother. */
  interpolate?: number;
  /** Easing curve for how the trail swells in and fades out. */
  easingFunction?: (x: number) => number;
  /** Pixel colour. */
  color?: string;
  /** A second colour the trail shifts to as it ages; leave it out for a single colour. */
  trailColor?: string;
  /** Melts neighbouring pixels into liquid blobs; turn it off for separate pixels. */
  gooeyFilter?: boolean;
  /** How much the goo rounds the blobs. */
  gooeyStrength?: number;
  /** Shape of each pixel when goo is off. */
  shape?: 'square' | 'circle' | 'diamond';
  /** Space between pixels, as a fraction of a pixel; with goo on it draws fine seams between them. */
  gap?: number;
  /** How pixels disappear: fading out, shrinking away or dropping out in a dither pattern. */
  decay?: 'fade' | 'shrink' | 'dither';
  /** How much the trail keeps drifting in the direction the pointer moved, 0 to 1. */
  flow?: number;
  /** Makes the trail sag down as it fades; negative values make it rise, -1 to 1. */
  gravity?: number;
  /** Makes fading pixels flicker, 0 to 1. */
  sparkle?: number;
  /** Glossy light on the pixels: bevels on every step, a brighter core and highlights, 0 to 1. */
  shine?: number;
  /** A soft glow around the trail, 0 to 1. */
  glow?: number;
  /** Clicking splashes a ring of trail out from the pointer. */
  clickBurst?: boolean;
  /** An image the trail reveals: each pixel takes the colour of the image beneath it. */
  imageSrc?: string;
  /** Highest device pixel ratio drawn; capped at 2. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const identity = (x: number) => x;

function rgb(value: string, el: Element): [number, number, number] {
  const span = document.createElement('span');
  span.style.color = value;
  span.style.display = 'none';
  el.appendChild(span);
  const parts = getComputedStyle(span).color.match(/[\d.]+/g) ?? [];
  span.remove();
  return [Number(parts[0] ?? 255), Number(parts[1] ?? 255), Number(parts[2] ?? 255)];
}

/** Big pixels light up under the pointer and melt away, leaving a blocky liquid trail. */
export function BlockTrail({
  scope = 'container',
  gridSize = 40,
  trailSize = 0.1,
  maxAge = 250,
  interpolate = 5,
  easingFunction = identity,
  color = '#ffffff',
  trailColor,
  gooeyFilter = true,
  gooeyStrength = 2,
  shape = 'square',
  gap = 0.08,
  decay = 'fade',
  flow = 0,
  gravity = 0,
  sparkle = 0,
  shine = 0.6,
  glow = 0.4,
  clickBurst = false,
  imageSrc,
  dpr: maxDpr = 2,
  className,
  style,
}: BlockTrailProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const blur = useRef<SVGFEGaussianBlurElement>(null);
  const filterId = `pk-goo-${useId().replace(/:/g, '')}`;
  const latest = useRef({ gridSize, trailSize, maxAge, interpolate, easingFunction, color, trailColor, gooeyFilter, gooeyStrength, shape, gap, decay, flow, gravity, sparkle, shine, glow, clickBurst });
  useEffect(() => {
    latest.current = { gridSize, trailSize, maxAge, interpolate, easingFunction, color, trailColor, gooeyFilter, gooeyStrength, shape, gap, decay, flow, gravity, sparkle, shine, glow, clickBurst };
  });

  useEffect(() => {
    const host = root.current;
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!host || !el || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let born = new Float64Array(0);
    let power = new Float32Array(0);
    let since = new Float64Array(0);
    let dirX = new Float32Array(0);
    let dirY = new Float32Array(0);
    let pixels: Uint8ClampedArray | null = null;
    let picture: HTMLImageElement | null = null;
    const bursts: { x: number; y: number; age: number }[] = [];
    let cols = 1;
    let rows = 1;
    let cell = 10;
    let grid = 0;
    let w = 1;
    let h = 1;
    let dpr = 1;
    let raf = 0;
    let clock = 0;
    let lastFrame = 0;
    let visible = true;
    let prev: { x: number; y: number } | null = null;
    let tint: [number, number, number] = [255, 255, 255];
    let tail: [number, number, number] | null = null;
    let seen = '';

    const sample = () => {
      if (!picture || !picture.complete || !picture.naturalWidth) return (pixels = null);
      const off = document.createElement('canvas');
      off.width = cols;
      off.height = rows;
      const o = off.getContext('2d');
      if (!o) return;
      const s = Math.max(cols / picture.naturalWidth, rows / picture.naturalHeight);
      o.drawImage(picture, (cols - picture.naturalWidth * s) / 2, (rows - picture.naturalHeight * s) / 2, picture.naturalWidth * s, picture.naturalHeight * s);
      try {
        pixels = o.getImageData(0, 0, cols, rows).data;
      } catch {
        pixels = null;
      }
    };

    const layout = () => {
      dpr = Math.min(window.devicePixelRatio || 1, Math.min(2, Math.max(0.5, maxDpr)));
      w = host.offsetWidth || 1;
      h = host.offsetHeight || 1;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      grid = Math.max(4, Math.round(latest.current.gridSize));
      cell = Math.max(w, h) / grid;
      cols = Math.ceil(w / cell);
      rows = Math.ceil(h / cell);
      born = new Float64Array(cols * rows).fill(-1e9);
      power = new Float32Array(cols * rows);
      since = new Float64Array(cols * rows);
      dirX = new Float32Array(cols * rows);
      dirY = new Float32Array(cols * rows);
      sample();
    };

    const stamp = (x: number, y: number, dx: number, dy: number, reach: number, force = 1) => {
      const life = Math.max(1, latest.current.maxAge);
      const c0 = Math.max(0, Math.floor((x - reach) / cell));
      const c1 = Math.min(cols - 1, Math.floor((x + reach) / cell));
      const r0 = Math.max(0, Math.floor((y - reach) / cell));
      const r1 = Math.min(rows - 1, Math.floor((y + reach) / cell));
      for (let r = r0; r <= r1; r++)
        for (let c = c0; c <= c1; c++) {
          const d = Math.hypot((c + 0.5) * cell - x, (r + 0.5) * cell - y);
          if (d > reach) continue;
          const i = r * cols + c;
          const next = force * (1 - (d / reach) ** 2 * 0.45);
          const left = Math.max(0, 1 - (clock - born[i]) / life) * power[i];
          if (next < left) continue;
          if (left < (latest.current.decay === 'fade' ? 0.69 : 0.02)) since[i] = clock;
          born[i] = clock;
          power[i] = next;
          dirX[i] = dx;
          dirY[i] = dy;
        }
    };

    const draw = () => {
      const p = latest.current;
      const key = `${p.color}|${p.trailColor ?? ''}`;
      if (key !== seen) {
        seen = key;
        tint = rgb(p.color, host);
        tail = p.trailColor ? rgb(p.trailColor, host) : null;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const life = Math.max(1, p.maxAge);
      const goo = p.gooeyFilter;
      const seam = goo ? 0 : cell * Math.min(0.9, Math.max(0, p.gap));
      let alive = 0;
      ctx.shadowColor = `rgb(${tint[0]}, ${tint[1]}, ${tint[2]})`;
      for (let i = 0; i < born.length; i++) {
        const age = clock - born[i];
        if (age >= life) continue;
        alive++;
        const t = age / life;
        const swell = Math.min(1, (clock - since[i]) / 60);
        const k = Math.max(0, Math.min(1, p.easingFunction(1 - t))) * power[i];
        const c = i % cols;
        const r = Math.floor(i / cols);
        let alpha = 1;
        let scale = swell * 0.5 + 0.5;
        if (p.decay === 'fade') alpha = Math.max(0, Math.min(1, (k - 0.69) * 40));
        else if (p.decay === 'shrink') scale *= Math.sqrt(k);
        else if (k < BAYER[(r % 4) * 4 + (c % 4)]) continue;
        if (p.sparkle > 0 && t > 0.3 && Math.random() < p.sparkle * 0.5) alpha *= 0.25 + Math.random() * 0.5;
        const drift = cell * 3.5 * t;
        const x = c * cell + dirX[i] * p.flow * drift;
        const y = r * cell + dirY[i] * p.flow * drift + p.gravity * cell * 5 * t * t;
        const base = pixels ? [pixels[i * 4], pixels[i * 4 + 1], pixels[i * 4 + 2]] : tail ? tint.map((v, n) => v + ((tail as number[])[n] - v) * t) : tint;
        const core = p.shine * 0.45 * power[i] * (1 - t);
        const [cr, cg, cb] = base.map((v) => Math.round(v + (255 - v) * core));
        const size = (cell - seam) * scale;
        const px = x + (cell - size) / 2;
        const py = y + (cell - size) / 2;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`;
        ctx.shadowBlur = p.glow > 0 && !goo ? p.glow * cell * 1.4 * dpr : 0;
        ctx.beginPath();
        if (goo || p.shape === 'square') ctx.rect(px - (goo ? 0.5 : 0), py - (goo ? 0.5 : 0), size + (goo ? 1 : 0), size + (goo ? 1 : 0));
        else if (p.shape === 'circle') ctx.arc(px + size / 2, py + size / 2, size / 2, 0, Math.PI * 2);
        else {
          ctx.moveTo(px + size / 2, py);
          ctx.lineTo(px + size, py + size / 2);
          ctx.lineTo(px + size / 2, py + size);
          ctx.lineTo(px, py + size / 2);
        }
        ctx.fill();
        if (p.shine > 0 && (goo || p.shape === 'square') && size > 3) {
          ctx.shadowBlur = 0;
          const edge = Math.max(1, size * 0.12);
          ctx.globalAlpha = alpha * p.shine * 0.5;
          ctx.fillStyle = '#fff';
          ctx.fillRect(px, py, size, edge);
          ctx.fillRect(px, py, edge, size);
          ctx.fillStyle = '#000';
          ctx.globalAlpha = alpha * p.shine * 0.28;
          ctx.fillRect(px, py + size - edge, size, edge);
          ctx.fillRect(px + size - edge, py, edge, size);
        }
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      return alive;
    };

    const tick = (now: number) => {
      raf = 0;
      const p = latest.current;
      const dt = Math.min(now - lastFrame, 50);
      lastFrame = now;
      clock += dt;
      if (Math.max(4, Math.round(p.gridSize)) !== grid) layout();
      for (let n = bursts.length - 1; n >= 0; n--) {
        const burst = bursts[n];
        burst.age += dt;
        const ring = (burst.age / 420) * Math.max(w, h) * 0.28;
        if (burst.age > 420) {
          bursts.splice(n, 1);
          continue;
        }
        const steps = Math.max(10, Math.round((ring * 6.3) / cell));
        for (let s = 0; s < steps; s++) {
          const a = (s / steps) * Math.PI * 2;
          stamp(burst.x + Math.cos(a) * ring, burst.y + Math.sin(a) * ring, Math.cos(a), Math.sin(a), cell * 0.9);
        }
      }
      const alive = draw();
      el.style.filter = p.gooeyFilter ? `url(#${filterId})${p.glow > 0 ? ` drop-shadow(0 0 ${(p.glow * cell * 0.9).toFixed(1)}px rgb(${tint.join(' ')} / 0.75))` : ''}` : 'none';
      blur.current?.setAttribute('stdDeviation', (Math.max(0.1, p.gooeyStrength) * cell * 0.13).toFixed(2));
      const seam = p.gooeyFilter ? Math.max(0, Math.min(0.9, p.gap)) * cell : 0;
      const mask = seam >= 0.5 ? `linear-gradient(90deg, transparent ${seam.toFixed(1)}px, #000 ${seam.toFixed(1)}px), linear-gradient(transparent ${seam.toFixed(1)}px, #000 ${seam.toFixed(1)}px)` : '';
      if (el.dataset.mask !== mask) {
        el.dataset.mask = mask;
        el.style.maskImage = el.style.webkitMaskImage = mask || 'none';
        el.style.maskSize = el.style.webkitMaskSize = `${cell}px ${cell}px`;
        el.style.maskComposite = 'intersect';
        el.style.setProperty('-webkit-mask-composite', 'source-in');
      }
      if (visible && (alive > 0 || bursts.length > 0)) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (raf || !visible) return;
      lastFrame = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const local = (event: PointerEvent) => {
      const box = host.getBoundingClientRect();
      const k = box.width / (host.offsetWidth || 1) || 1;
      return { x: (event.clientX - box.left) / k, y: (event.clientY - box.top) / k };
    };
    const onMove = (event: PointerEvent) => {
      const p = latest.current;
      const { x, y } = local(event);
      if (x < 0 || y < 0 || x > w || y > h) return (prev = null);
      const from = prev ?? { x, y };
      const dx = x - from.x;
      const dy = y - from.y;
      const d = Math.hypot(dx, dy) || 1;
      const reach = Math.max(cell * 0.5, p.trailSize * Math.max(w, h) * 0.6);
      // faster strokes stamp harder, so they draw wider and last longer
      const force = 0.77 + 0.23 * Math.min(1, (d / Math.max(w, h)) ** 2 * 1e4);
      const steps = still ? 1 : Math.max(1, Math.round(p.interpolate));
      for (let s = 1; s <= steps; s++) stamp(from.x + (dx * s) / steps, from.y + (dy * s) / steps, dx / d, dy / d, reach, force);
      prev = { x, y };
      wake();
    };
    const onDown = (event: PointerEvent) => {
      const { x, y } = local(event);
      if (!latest.current.clickBurst || still || x < 0 || y < 0 || x > w || y > h) return;
      bursts.push({ x, y, age: 0 });
      wake();
    };
    const out = () => (prev = null);

    if (imageSrc) {
      picture = new Image();
      picture.crossOrigin = 'anonymous';
      picture.onload = sample;
      picture.src = imageSrc;
    }
    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(host);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    });
    io.observe(host);
    const html = document.documentElement;
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('blur', out);
    html.addEventListener('pointerleave', out);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      if (picture) picture.onload = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('blur', out);
      html.removeEventListener('pointerleave', out);
    };
  }, [imageSrc, maxDpr, filterId]);

  return (
    <div
      ref={root}
      aria-hidden
      data-slot="block-trail"
      className={cn('relative block min-h-60 w-full overflow-hidden', className)}
      style={{ ...style, ...(scope === 'page' ? { position: 'fixed', inset: 0, zIndex: 50, pointerEvents: 'none' } : null) }}
    >
      <svg width="0" height="0" focusable="false" style={{ position: 'absolute' }}>
        <defs>
          <filter id={filterId}>
            <feGaussianBlur ref={blur} in="SourceGraphic" stdDeviation="3" result="blur" />
            <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="goo" />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>
      <canvas ref={canvas} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', pointerEvents: 'none' }} />
    </div>
  );
}
