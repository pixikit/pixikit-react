'use client';

import './char-swells.css';
import { useEffect, useRef, type CSSProperties } from 'react';
const cx = (...v: (string | undefined | false)[]) => v.filter(Boolean).join(' ');

export type CharSwellsProps = {
  /** String of characters to use for the ASCII gradient, from faint to dense. */
  characters?: string;
  /** Colour of the ASCII characters. Defaults to the surrounding text colour. */
  color?: string;
  /** Tension of the wave flow (0.1 to 2.0). */
  waveTension?: number;
  /** Twist amount of the wave flow (0.0 to 1.0). */
  waveTwist?: number;
  /** Invert the character mapping. */
  invert?: boolean;
  /** Scale of the noise and wave pattern (zoom). */
  noiseScale?: number;
  /** Size of individual ASCII characters and grid cells. */
  elementSize?: number;
  /** Animation speed multiplier. */
  speed?: number;
  /** Whether the waves react to the pointer. */
  hasCursorInteraction?: boolean;
  /** Intensity of the wave effect. */
  intensity?: number;
  /** Intensity of the pointer interaction. */
  interactionIntensity?: number;
  className?: string;
  /** Direct URL to a video file to be rendered as ASCII instead of the waves. */
  videoUrl?: string;
  style?: CSSProperties;
};

const K = {
  root: 'pk-char-swells',
  canvas: 'pk-char-swells__canvas',
};

function resolve(value: string, el: Element) {
  const span = document.createElement('span');
  span.style.color = value;
  span.style.display = 'none';
  el.appendChild(span);
  const out = getComputedStyle(span).color;
  span.remove();
  return out;
}

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

function noise(x: number, y: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy);
  const b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1);
  const d = hash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function CharSwells({
  characters = ' .:-+*=%@#',
  color = 'currentColor',
  waveTension = 0.5,
  waveTwist = 0.1,
  invert = false,
  noiseScale = 1,
  elementSize = 16,
  speed = 1,
  hasCursorInteraction = true,
  intensity = 1,
  interactionIntensity = 1,
  className,
  videoUrl = '',
  style,
}: CharSwellsProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    const ctx = cv?.getContext('2d');
    if (!el || !cv || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const chars = Array.from(characters || ' ');
    let w = 0;
    let h = 0;
    let dpr = 1;
    let ink = color;
    let family = 'monospace';
    let clock = 0;
    let last = performance.now();
    let frame = 0;
    let visible = true;
    let ticks = 0;
    let pointer = { x: -9999, y: -9999, on: 0, tx: -9999, ty: -9999 };
    const video = videoUrl ? document.createElement('video') : null;
    const probe = document.createElement('canvas');
    const pctx = probe.getContext('2d', { willReadFrequently: true });
    if (video) {
      video.src = videoUrl;
      video.crossOrigin = 'anonymous';
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      void video.play().catch(() => {});
    }

    const resize = () => {
      w = Math.max(1, el.clientWidth);
      h = Math.max(1, el.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ink = resolve(color, el);
      family = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    };

    const draw = () => {
      const cw = Math.max(3, elementSize * 0.6);
      const chh = Math.max(4, elementSize);
      const cols = Math.ceil(w / cw);
      const rows = Math.ceil(h / chh);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.font = `${chh * 0.95}px ${family}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = ink;
      let lum: Uint8ClampedArray | null = null;
      if (video && pctx && video.readyState >= 2) {
        probe.width = cols;
        probe.height = rows;
        pctx.drawImage(video, 0, 0, cols, rows);
        lum = pctx.getImageData(0, 0, cols, rows).data;
      }
      const t = clock * speed;
      const scale = (noiseScale * 0.9) / Math.max(120, Math.min(w, h) * 0.5);
      const tension = waveTension;
      const px = pointer.x;
      const py = pointer.y;
      const radius = Math.max(60, Math.min(w, h) * 0.3);
      const n = chars.length - 1;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const x = i * cw + cw / 2;
          const y = j * chh + chh / 2;
          let v: number;
          if (video) {
            if (!lum) continue;
            const o = (j * cols + i) * 4;
            v = (lum[o] * 0.299 + lum[o + 1] * 0.587 + lum[o + 2] * 0.114) / 255;
          } else {
            let qx = x * scale;
            let qy = y * scale;
            const wx = noise(qx * 1.1 + 3, qy * 1.1 + t * 0.25) - 0.5;
            const wy = noise(qx * 1.1 + 11, qy * 1.1 - t * 0.2) - 0.5;
            qx += wx * tension * 3;
            qy += wy * tension * 3;
            const ang = waveTwist * Math.PI * 2 * (noise(qx * 0.6, qy * 0.6 + t * 0.1) - 0.5);
            const rx = qx * Math.cos(ang) - qy * Math.sin(ang);
            const ry = qx * Math.sin(ang) + qy * Math.cos(ang);
            v = 0.5 + 0.5 * Math.sin(rx * 5.2 + ry * 1.3 - t * 0.9 + noise(rx * 2, ry * 2) * 2.5);
            v = 0.5 + (v - 0.5) * intensity;
          }
          if (pointer.on > 0.01 && hasCursorInteraction) {
            const dx = x - px;
            const dy = y - py;
            const d = Math.hypot(dx, dy) / radius;
            if (d < 1.6) {
              const fall = Math.exp(-d * d * 1.6) * pointer.on * interactionIntensity;
              v += fall * (0.55 * Math.sin(d * 9 - clock * 5) + 0.3);
            }
          }
          v = Math.min(1, Math.max(0, v));
          if (invert) v = 1 - v;
          const idx = Math.round(v * n);
          if (idx <= 0 && chars[0] === ' ') continue;
          ctx.globalAlpha = 0.25 + 0.75 * v;
          ctx.fillText(chars[idx], x, y);
        }
      }
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (!visible) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock += dt;
      if (++ticks % 20 === 0) ink = resolve(color, el);
      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 10);
      pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 10);
      draw();
    };
    const move = (event: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const k = r.width / Math.max(1, el.clientWidth);
      pointer.tx = (event.clientX - r.left) / k;
      pointer.ty = (event.clientY - r.top) / k;
      if (pointer.on < 0.5) {
        pointer.x = pointer.tx;
        pointer.y = pointer.ty;
      }
      pointer.on = 1;
    };
    const leave = () => {
      pointer = { ...pointer, on: 0 };
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      last = performance.now();
    });
    io.observe(el);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    if (still) draw();
    else frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
    };
  }, [characters, color, waveTension, waveTwist, invert, noiseScale, elementSize, speed, hasCursorInteraction, intensity, interactionIntensity, videoUrl]);

  return (
    <div data-slot="char-swells" ref={root} aria-hidden="true" className={cx(K.root, className)} style={style}>
      <canvas ref={canvas} className={K.canvas} />
    </div>
  );
}
