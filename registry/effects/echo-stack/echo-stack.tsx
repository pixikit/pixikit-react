'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type EchoStackProps = {
  /** The text of the crisp front copy and every echo. */
  text?: string;
  /** How many ghost copies trail behind the text, up to 24. */
  echoes?: number;
  /** How slowly the deeper echoes catch up with the text, 0 to 1. */
  lag?: number;
  /** How far the echoes spread on entrance and how far the text leans toward the pointer, in pixels. */
  offset?: number;
  /** The side the entrance trail settles in from. */
  direction?: 'right' | 'left' | 'up' | 'down' | 'diagonal';
  /** How much opacity each echo keeps from the one in front of it. */
  fade?: number;
  /** The blur of the deepest echo, in pixels. */
  blur?: number;
  /** A colour blended into the echoes, stronger toward the back. Pass false for plain echoes. */
  tint?: string | false;
  /** Two colours the echoes run between, nearest to deepest. Replaces the tint. */
  echoColors?: [string, string];
  /** Draws the echoes as filled text or thin outlines. */
  echoStyle?: 'solid' | 'outline';
  /** The size of the deepest echo relative to the text. Below 1 the trail recedes, above 1 it looms. */
  echoScale?: number;
  /** Whether the echoes play on entrance, run the live trail, or both. */
  mode?: 'entrance' | 'pointer' | 'both';
  /** What drives the live trail: the pointer, a slow figure-eight while the pointer is away, or the page scroll. */
  trail?: 'pointer' | 'auto' | 'scroll';
  /** Clicking the text releases a burst of echoes from the click point. */
  clickBurst?: boolean;
  /** The distance over which the pointer pulls the text to its full offset, in pixels. */
  cursorRadius?: number;
  /** How long the entrance takes to settle, in milliseconds. */
  duration?: number;
  /** The timing curve of the entrance. */
  ease?: 'linear' | 'ease-out' | 'ease-in-out' | 'snappy';
  /** The font size. */
  fontSize?: string | number;
  /** The font weight. */
  fontWeight?: string | number;
  /** The colour of the front copy. Follows the surrounding text by default. */
  color?: string;
  className?: string;
  style?: CSSProperties;
};

const EASES: Record<string, (t: number) => number> = {
  linear: (t) => t,
  'ease-out': (t) => 1 - (1 - t) ** 3,
  'ease-in-out': (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  snappy: (t) => (t === 1 ? 1 : 1 - 2 ** (-10 * t)),
};

const DIRECTIONS: Record<string, [number, number]> = {
  right: [1, 0],
  left: [-1, 0],
  up: [0, -1],
  down: [0, 1],
  diagonal: [0.7071, -0.7071],
};

const BURSTS = 5;

/** A heading followed by fading ghost copies: they trail in on entrance, lag behind as the text leans toward the pointer, and burst out on click. */
export function EchoStack({
  text = 'Motion Echo',
  echoes = 12,
  lag = 0.24,
  offset = 36,
  direction = 'right',
  fade = 0.72,
  blur = 3,
  tint = '#7dd3fc',
  echoColors,
  echoStyle = 'solid',
  echoScale = 1,
  mode = 'both',
  trail = 'pointer',
  clickBurst = true,
  cursorRadius = 320,
  duration = 900,
  ease = 'ease-out',
  fontSize = 'clamp(3rem, 9vw, 7rem)',
  fontWeight = 800,
  color = 'currentColor',
  className,
  style,
}: EchoStackProps) {
  const root = useRef<HTMLSpanElement>(null);
  const count = Math.max(1, Math.min(24, Math.round(echoes)));
  const live = useRef({ lag, offset, direction, fade, blur, echoScale, mode, trail, clickBurst, cursorRadius, duration, ease });
  useEffect(() => {
    live.current = { lag, offset, direction, fade, blur, echoScale, mode, trail, clickBurst, cursorRadius, duration, ease };
  });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ghosts = Array.from(el.querySelectorAll<HTMLElement>('[data-echo]')).reverse();
    const bursts = Array.from(el.querySelectorAll<HTMLElement>('[data-burst]'));
    const face = el.querySelector<HTMLElement>('[data-face]');
    if (!face) return;
    const n = ghosts.length;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pos = new Float32Array(n * 2);
    const front = [0, 0];
    let frame = 0;
    let visible = false;
    let last = 0;
    let clock = 0;
    let entered = still || live.current.mode === 'pointer' ? Infinity : -1;
    let pointer: [number, number] | null = null;
    let seen = -10;
    let burstAt = -10;
    let scrollKick = 0;
    let lastScroll = window.scrollY;

    const tick = (now: number) => {
      const o = live.current;
      const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05);
      last = now;
      clock += dt;
      if (entered < 0) entered = clock;
      const rect = el.getBoundingClientRect();
      const scale = el.offsetWidth / Math.max(rect.width, 1);
      let tx = 0;
      let ty = 0;
      const trailing = o.mode !== 'entrance';
      let near = false;
      if (trailing && pointer && clock - seen < 4) {
        const dx = (pointer[0] - (rect.left + rect.width / 2)) * scale;
        const dy = (pointer[1] - (rect.top + rect.height / 2)) * scale;
        const d = Math.hypot(dx, dy);
        near = d < o.cursorRadius;
        if (o.trail === 'pointer' || near) {
          const pull = Math.min(1, d / Math.max(o.cursorRadius, 1));
          tx = (dx / Math.max(d, 1)) * o.offset * pull;
          ty = (dy / Math.max(d, 1)) * o.offset * pull;
        }
      }
      if (trailing && o.trail === 'auto' && !near) {
        tx = Math.sin(clock * 0.9) * o.offset;
        ty = Math.sin(clock * 1.8) * o.offset * 0.5;
      }
      const follow = 1 - Math.pow(0.0008, dt);
      front[0] += (tx - front[0]) * follow;
      front[1] += (ty - front[1]) * follow;
      face.style.transform = `translate(${front[0]}px, ${front[1]}px)`;

      const dir = DIRECTIONS[o.direction] ?? DIRECTIONS.right;
      const easing = EASES[o.ease] ?? EASES['ease-out'];
      const since = (clock - entered) * 1000;
      scrollKick *= Math.pow(0.02, dt);
      for (let i = 0; i < n; i++) {
        const k = (i + 1) / n;
        const rate = 1 - Math.pow(Math.pow(Math.min(0.98, Math.max(0, o.lag)), 0.5) * (0.35 + 0.6 * k), dt * 8);
        pos[i * 2] += (front[0] - pos[i * 2]) * rate;
        pos[i * 2 + 1] += (front[1] - pos[i * 2 + 1]) * rate;
        const settle = since >= 0 && Number.isFinite(since) ? 1 - easing(Math.min(1, Math.max(0, since - (i + 1) * o.lag * 250) / Math.max(o.duration, 1))) : 0;
        const ex = dir[0] * o.offset * (i + 1) * settle;
        const ey = dir[1] * o.offset * (i + 1) * settle + (o.trail === 'scroll' && trailing ? scrollKick * k : 0);
        const x = pos[i * 2] + ex;
        const y = pos[i * 2 + 1] + ey;
        const away = Math.hypot(x - front[0], y - front[1]);
        const size = 1 + (o.echoScale - 1) * k;
        ghosts[i].style.transform = `translate(${x}px, ${y}px) scale(${size})`;
        ghosts[i].style.opacity = String(Math.pow(o.fade, i + 1) * Math.min(1, away / 5 + Math.abs(size - 1) * 4));
        ghosts[i].style.filter = o.blur > 0 ? `blur(${o.blur * k}px)` : '';
      }
      face.style.opacity = String(Number.isFinite(since) ? Math.min(1, 0.25 + since / Math.max(o.duration * 0.5, 1)) : 1);

      const b = clock - burstAt;
      for (let i = 0; i < bursts.length; i++) {
        const p = Math.min(1, Math.max(0, (b - i * 0.05) / 0.75));
        const on = b < 1.1 && p > 0 && p < 1;
        bursts[i].style.opacity = on ? String((1 - p) * 0.45) : '0';
        if (on) bursts[i].style.transform = `scale(${1 + (1 - (1 - p) ** 3) * (0.25 + i * 0.16) * (1 + o.offset / 36) * 0.5})`;
      }
      frame = requestAnimationFrame(tick);
    };

    const run = () => {
      cancelAnimationFrame(frame);
      if (still || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    io.observe(el);

    const onMove = (event: PointerEvent) => {
      pointer = [event.clientX, event.clientY];
      seen = clock;
    };
    const onOut = () => {
      pointer = null;
    };
    const onClick = (event: MouseEvent) => {
      if (!live.current.clickBurst || still) return;
      const rect = el.getBoundingClientRect();
      const ox = ((event.clientX - rect.left) / Math.max(rect.width, 1)) * 100;
      const oy = ((event.clientY - rect.top) / Math.max(rect.height, 1)) * 100;
      for (const burst of bursts) burst.style.transformOrigin = `${ox}% ${oy}%`;
      burstAt = clock;
    };
    const onScroll = () => {
      const y = window.scrollY;
      scrollKick = Math.max(-240, Math.min(240, scrollKick + (y - lastScroll) * 1.2));
      lastScroll = y;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onOut);
    el.addEventListener('click', onClick);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onOut);
      el.removeEventListener('click', onClick);
      window.removeEventListener('scroll', onScroll);
    };
  }, [count, text]);

  const tone = (k: number) => {
    if (echoColors && echoColors.length >= 2) return `color-mix(in oklab, ${echoColors[1]} ${Math.round(k * 100)}%, ${echoColors[0]})`;
    if (tint) return `color-mix(in oklab, ${tint} ${Math.round(25 + k * 75)}%, ${color})`;
    return color;
  };
  const look = (k: number): CSSProperties =>
    echoStyle === 'outline' ? { color: 'transparent', WebkitTextStroke: `1px ${tone(k)}`, opacity: 0 } : { color: tone(k), opacity: 0 };

  return (
    <span data-slot="echo-stack" ref={root} className={cn('relative inline-block cursor-default select-none whitespace-nowrap leading-[1.1] tracking-tight', className)} style={{ fontSize, fontWeight, color, ...style }}>
      {Array.from({ length: count }, (_, n) => {
        const i = count - 1 - n;
        return (
          <span key={i} data-echo="" aria-hidden="true" className="pointer-events-none absolute inset-0 will-change-transform" style={look((i + 1) / count)}>
            {text}
          </span>
        );
      })}
      {Array.from({ length: BURSTS }, (_, i) => (
        <span key={i} data-burst="" aria-hidden="true" className="pointer-events-none absolute inset-0 will-change-transform" style={look((i + 1) / BURSTS)}>
          {text}
        </span>
      ))}
      <span data-face="" className="relative inline-block will-change-transform">
        {text}
      </span>
    </span>
  );
}
