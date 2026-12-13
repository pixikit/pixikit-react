'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type MoteWhirlpoolProps = {
  /** How many rings the funnel holds. */
  discCount?: number;
  /** How many motes ride the rings. */
  particleCount?: number;
  /** Colour of the motes; any CSS colour, variables included. */
  particleColor?: string;
  /** Colour of the rings, with its own transparency. */
  discColor?: string;
  /** Line width of the rings. */
  discLineWidth?: number;
  /** Size of the motes. */
  particleSize?: number;
  /** How steeply the funnel narrows toward the bottom. */
  depth?: number;
  /** How wide the funnel opens. */
  spread?: number;
  /** How fast the rings sink and the motes spin. */
  speed?: number;
  /** Direction of the spin; negative reverses it. */
  rotationDirection?: number;
  /** Horizontal position of the funnel. */
  centerX?: number;
  /** Vertical offset of the funnel. */
  centerY?: number;
  /** How quickly rings fade in at the mouth. */
  fadeInThreshold?: number;
  /** How much of the funnel fades out toward the bottom. */
  fadeOutThreshold?: number;
  /** Opacity of the whole effect. */
  opacity?: number;
  /** The pointer tips the funnel. */
  enableCursorInteraction?: boolean;
  /** How far the pointer tips the funnel. */
  cursorInfluence?: number;
  /** Classes for the root element; give it a height. */
  className?: string;
  /** Inline styles for the root element. */
  style?: CSSProperties;
};


export function MoteWhirlpool({
  discCount = 50,
  particleCount = 10000,
  particleColor = 'var(--foreground)',
  discColor = 'color-mix(in srgb, var(--foreground) 20%, transparent)',
  discLineWidth = 1,
  particleSize = 0.5,
  depth = 1.7,
  spread = 1,
  speed = 0.05,
  rotationDirection = 1,
  centerX = 0.5,
  centerY = 0,
  fadeInThreshold = 0.021,
  fadeOutThreshold = 0.4,
  opacity = 1,
  enableCursorInteraction = true,
  cursorInfluence = 0.1,
  className,
  style,
}: MoteWhirlpoolProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ discCount, particleCount, particleColor, discColor, discLineWidth, particleSize, depth, spread, speed, rotationDirection, centerX, centerY, fadeInThreshold, fadeOutThreshold, opacity, enableCursorInteraction, cursorInfluence });

  useEffect(() => {
    latest.current = { discCount, particleCount, particleColor, discColor, discLineWidth, particleSize, depth, spread, speed, rotationDirection, centerX, centerY, fadeInThreshold, fadeOutThreshold, opacity, enableCursorInteraction, cursorInfluence };
  });

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const read = () => latest.current;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    const MAX = 40000;
    const rand = new Float32Array(MAX * 3);
    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < rand.length; i++) rand[i] = rnd();
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 1;
    let height = 1;
    let dpr = 1;
    let visible = false;
    let frame = 0;
    let last = 0;
    let time = still ? 4 : 0;
    let tx = 0.5;
    let ty = 0.5;
    let px = 0.5;
    let py = 0.5;
    const probe = document.createElement('span');
    probe.style.display = 'none';
    el.parentElement?.appendChild(probe);
    const resolved = { key: '', particle: '#000', disc: '#888', at: 0 };
    const resolveColors = (v: { particleColor: string; discColor: string }, now: number) => {
      const key = v.particleColor + '|' + v.discColor;
      if (key === resolved.key && now - resolved.at < 600) return;
      const read = (value: string) => {
        probe.style.color = '';
        probe.style.color = value;
        return getComputedStyle(probe).color;
      };
      resolved.key = key;
      resolved.at = now;
      resolved.particle = read(v.particleColor);
      resolved.disc = read(v.discColor);
    };
    const smooth = (a: number, b: number, x: number) => {
      const t = Math.min(Math.max((x - a) / (b - a || 1e-6), 0), 1);
      return t * t * (3 - 2 * t);
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, el.clientWidth);
      height = Math.max(1, el.clientHeight);
      el.width = Math.round(width * dpr);
      el.height = Math.round(height * dpr);
    };

    const draw = () => {
      const v = read();
      resolveColors(v, performance.now());
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const infl = v.enableCursorInteraction ? v.cursorInfluence : 0;
      px += (tx - px) * 0.06;
      py += (ty - py) * 0.06;
      const cx = width * v.centerX + (px - 0.5) * width * infl * 0.9;
      const top = height * (0.46 + v.centerY) + (py - 0.5) * height * infl * 1.2;
      const span = height * 0.3;
      const rMax = Math.min(width * 0.48, height * 1.0) * v.spread;
      const tilt = 0.5 + (py - 0.5) * infl * 0.8;
      const flow = time * v.speed;
      const ring = (u: number) => {
        const rx = rMax * Math.exp(-v.depth * 1.2 * u);
        return { rx, ry: rx * tilt, yc: top + u * span };
      };
      const fade = (u: number) => smooth(0, v.fadeInThreshold, u) * (1 - smooth(1 - v.fadeOutThreshold, 1, u));

      ctx.lineWidth = v.discLineWidth;
      ctx.strokeStyle = resolved.disc;
      for (let i = 0; i < v.discCount; i++) {
        const u = (i / v.discCount + flow) % 1;
        const f = fade(u);
        if (f <= 0.01) continue;
        const r = ring(u);
        ctx.globalAlpha = f * v.opacity;
        ctx.beginPath();
        ctx.ellipse(cx, r.yc, r.rx, r.ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      const n = Math.min(Math.round(v.particleCount), MAX);
      const size = Math.max(0.6, v.particleSize * 1.6);
      ctx.fillStyle = resolved.particle;
      for (let bucket = 4; bucket >= 0; bucket--) {
        ctx.globalAlpha = ((bucket + 1) / 5) * v.opacity;
        for (let i = 0; i < n; i++) {
          const u = (rand[i * 3] + flow) % 1;
          const f = fade(u);
          const b = Math.min(4, Math.floor(f * 5));
          if (b !== bucket || f <= 0.02) continue;
          const r = ring(u);
          const a = rand[i * 3 + 1] * Math.PI * 2 + v.rotationDirection * time * v.speed * 14 * (0.5 + u * 2);
          const j = (rand[i * 3 + 2] - 0.5) * r.rx * 0.012;
          const x = cx + (r.rx + j) * Math.cos(a);
          const y = r.yc + (r.ry + j * tilt) * Math.sin(a);
          const s = size * (1.25 - u * 0.6);
          ctx.fillRect(x - s / 2, y - s / 2, s, s);
        }
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now: number) => {
      time += Math.min((now - last) / 1000, 0.1);
      last = now;
      draw();
      frame = requestAnimationFrame(loop);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (still) draw();
      else if (visible) {
        last = performance.now();
        frame = requestAnimationFrame(loop);
      }
    };
    const onMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      tx = Math.min(Math.max((event.clientX - rect.left) / Math.max(rect.width, 1), 0), 1);
      ty = Math.min(Math.max((event.clientY - rect.top) / Math.max(rect.height, 1), 0), 1);
    };

    resize();
    draw();
    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });
    ro.observe(el);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    io.observe(el);
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      probe.remove();
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <div data-slot="mote-whirlpool" className={cn('relative block h-full min-h-60 w-full overflow-hidden', className)} style={{ background: undefined, ...style }}>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 block size-full" />
    </div>
  );
}
