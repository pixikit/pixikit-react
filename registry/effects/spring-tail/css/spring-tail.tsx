'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './spring-tail.css';

const cx = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(' ');

export type SpringTailProps = {
  /** How many points make up the tail. */
  pointsCount?: number;
  /** Thickness of the tail at the pointer, 0 to 1 of 56 pixels. */
  lineWidth?: number;
  /** How hard each point is pulled toward the one ahead of it. */
  springStrength?: number;
  /** How quickly the swing dies out; higher settles sooner. */
  dampening?: number;
  /** Colour of the tail; any CSS colour. */
  color?: string;
  /** Softness of the tail's edge in pixels. */
  blur?: number;
  /** How the tail's strokes combine with each other. */
  mixBlendMode?: GlobalCompositeOperation;
  /** Makes the tail thicker the faster the pointer moves. */
  velocityScale?: boolean;
  /** Opacity of the whole tail. */
  trailOpacity?: number;
  /** How smoothly the head follows the pointer; higher is slower. */
  smoothFactor?: number;
  className?: string;
  style?: CSSProperties;
};

const S = {
layer: 'pk-spring-tail',
};

/** A springy tail that trails the pointer inside the nearest positioned parent and snaps back when it stops. */
export function SpringTail({
  pointsCount = 40,
  lineWidth = 0.3,
  springStrength = 0.4,
  dampening = 0.5,
  color = '#000000',
  blur = 0,
  mixBlendMode = 'source-over',
  velocityScale = false,
  trailOpacity = 1,
  smoothFactor = 1,
  className,
  style,
}: SpringTailProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ pointsCount, lineWidth, springStrength, dampening, color, mixBlendMode, velocityScale, smoothFactor });
  useEffect(() => {
    latest.current = { pointsCount, lineWidth, springStrength, dampening, color, mixBlendMode, velocityScale, smoothFactor };
  });

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    const host = el?.parentElement;
    if (!el || !ctx || !host) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    type Dot = { x: number; y: number; vx: number; vy: number };
    let dots: Dot[] = [];
    const aim = { x: 0, y: 0 };
    const head = { x: 0, y: 0 };
    let inside = false;
    let ink = '#000';
    let seen = '';
    let w = 1;
    let h = 1;
    let dpr = 1;
    let raf = 0;
    let last = 0;
    let rest = 0;
    let visible = true;
    let speed = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = el.offsetWidth || 1;
      h = el.offsetHeight || 1;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
    };

    const tick = (now: number) => {
      raf = 0;
      const p = latest.current;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (seen !== p.color) {
        seen = p.color;
        el.style.color = p.color;
        ink = getComputedStyle(el).color;
      }
      const n = Math.max(2, Math.round(p.pointsCount));
      if (dots.length !== n) dots = Array.from({ length: n }, (_, i) => dots[i] ?? { x: head.x, y: head.y, vx: 0, vy: 0 });
      const ox = head.x;
      const oy = head.y;
      const k = still || p.smoothFactor <= 0.05 ? 1 : 1 - Math.exp(-dt * (14 / p.smoothFactor));
      head.x += (aim.x - head.x) * k;
      head.y += (aim.y - head.y) * k;
      dots[0].x = head.x;
      dots[0].y = head.y;
      speed += (Math.hypot(head.x - ox, head.y - oy) / Math.max(dt, 0.001) - speed) * 0.2;
      const steps = still ? 0 : Math.max(1, Math.round(dt * 60));
      for (let s = 0; s < steps; s++) {
        for (let i = 1; i < n; i++) {
          const a = dots[i - 1];
          const d = dots[i];
          d.vx = (d.vx + (a.x - d.x) * p.springStrength) * (1 - Math.min(0.9, p.dampening * 0.6));
          d.vy = (d.vy + (a.y - d.y) * p.springStrength) * (1 - Math.min(0.9, p.dampening * 0.6));
          d.x += d.vx;
          d.y += d.vy;
        }
      }
      if (still) for (const d of dots) Object.assign(d, { x: head.x, y: head.y });
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = p.mixBlendMode;
      ctx.strokeStyle = ink;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const base = p.lineWidth * 56 * (p.velocityScale ? Math.min(1, 0.15 + speed / 900) : 1);
      let moving = 0;
      for (let i = n - 1; i >= 1; i--) {
        const a = dots[i];
        const b = dots[i - 1];
        const len = Math.hypot(a.x - b.x, a.y - b.y);
        moving += len;
        if (len < 0.6) continue;
        ctx.lineWidth = Math.max(0.5, base * (1 - i / n) ** 0.8);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      rest = moving < 0.5 && Math.abs(aim.x - head.x) + Math.abs(aim.y - head.y) < 0.1 ? rest + dt : 0;
      if (visible && (inside || rest < 0.4)) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (raf || !visible) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      const k = box.width / (el.offsetWidth || 1) || 1;
      const x = (event.clientX - box.left) / k;
      const y = (event.clientY - box.top) / k;
      if (x < 0 || y < 0 || x > w || y > h) {
        inside = false;
        return;
      }
      aim.x = x;
      aim.y = y;
      if (!inside) {
        inside = true;
        seen = '';
        head.x = x;
        head.y = y;
        for (const d of dots) Object.assign(d, { x, y, vx: 0, vy: 0 });
      }
      wake();
    };
    const out = () => {
      inside = false;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    io.observe(el);
    const html = document.documentElement;
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('blur', out);
    html.addEventListener('pointerleave', out);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('blur', out);
      html.removeEventListener('pointerleave', out);
    };
  }, []);

  return <canvas ref={canvas} aria-hidden data-slot="spring-tail" className={cx(S.layer, className)} style={{ opacity: trailOpacity, filter: blur > 0 ? `blur(${blur}px)` : undefined, ...style }} />;
}
