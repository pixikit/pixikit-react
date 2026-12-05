'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type SheenTextProps = {
  /** The text to shine; children work too. */
  text?: string;
  children?: ReactNode;
  /** The base colour of the text. */
  color?: string;
  /** The colour of the light passing over it. */
  shineColor?: string;
  /** Seconds for one sweep across the text. */
  speed?: number;
  /** Seconds of rest between sweeps. */
  delay?: number;
  /** The tilt of the band of light, in degrees. 90 is upright, higher leans it forward. */
  angle?: number;
  /** How wide the band of light is, as a percentage of the text. */
  shineWidth?: number;
  /** How gently the band fades at its edges, 0 for a crisp glint to 1 for a soft sheen. */
  softness?: number;
  /** How many bands of light follow each other. */
  bands?: number;
  /** A soft bloom of light that travels with the band, 0 to 1. */
  glow?: number;
  /** Which way the light travels. */
  direction?: 'left' | 'right';
  /** The feel of each sweep: smooth glides in and out, linear keeps an even pace, snappy flashes across and waits. */
  easing?: 'smooth' | 'linear' | 'snappy';
  /** When it shines: on a loop, once each time the pointer enters, or once when scrolled into view. */
  trigger?: 'loop' | 'hover' | 'view';
  /** Sweep back and forth instead of always starting from the same side. */
  yoyo?: boolean;
  /** While hovered, the light glides after the pointer, then slides off when it leaves. */
  followPointer?: boolean;
  /** Freeze the sweep while the pointer is over the text. */
  pauseOnHover?: boolean;
  /** Show plain text with no shine. */
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
};

const cls = {
  root: 'relative inline-block',
  text: 'inline-block bg-clip-text text-transparent [-webkit-background-clip:text]',
  glow: 'pointer-events-none absolute inset-0 inline-block select-none bg-clip-text text-transparent blur-[6px] [-webkit-background-clip:text]',
};

const QUERY = '(prefers-reduced-motion: reduce)';
const EASE = {
  smooth: (u: number) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2),
  linear: (u: number) => u,
  snappy: (u: number) => (u < 0.45 ? 1 - (1 - u / 0.45) ** 3 : 1),
};

/** A band of light sweeps across text. */
export function SheenText({
  text,
  children,
  color = 'var(--muted-foreground)',
  shineColor = 'var(--foreground)',
  speed = 2,
  delay = 0,
  angle = 120,
  shineWidth = 40,
  softness = 0.8,
  bands = 1,
  glow = 0,
  direction = 'left',
  easing = 'smooth',
  trigger = 'loop',
  yoyo = false,
  followPointer = false,
  pauseOnHover = false,
  disabled = false,
  className,
  style,
}: SheenTextProps) {
  const root = useRef<HTMLSpanElement>(null);
  const face = useRef<HTMLSpanElement>(null);
  const bloom = useRef<HTMLSpanElement>(null);
  const content = text ?? children;
  const flat = `linear-gradient(${color}, ${color})`;

  useEffect(() => {
    const box = root.current;
    const el = face.current;
    if (!box || !el) return;
    const half = Math.max(1, shineWidth) / 2;
    const core = half * (1 - Math.min(1, Math.max(0, softness)));
    const count = Math.max(1, Math.round(bands));
    const gap = Math.max(1, shineWidth) * 1.5;
    const tail = (count - 1) * gap;
    const ease = EASE[easing] ?? EASE.smooth;

    const paint = (pos: number | null, sign: number) => {
      const gradient = (base: string) => {
        if (pos === null) return `linear-gradient(${base}, ${base})`;
        const centres = Array.from({ length: count }, (_, k) => pos - k * gap * sign).sort((a, b) => a - b);
        const stops = centres
          .map((c) => `${base} ${c - half}%, ${shineColor} ${c - core}%, ${shineColor} ${c + core}%, ${base} ${c + half}%`)
          .join(', ');
        return `linear-gradient(${angle}deg, ${stops})`;
      };
      el.style.backgroundImage = gradient(color);
      if (bloom.current) bloom.current.style.backgroundImage = gradient('transparent');
    };

    if (disabled || window.matchMedia(QUERY).matches) {
      paint(null, 1);
      return;
    }

    let sign = direction === 'left' ? -1 : 1;
    // The band starts and ends well off the text, so each sweep has a beat of plain text.
    const from = (s: number) => (s > 0 ? -half - 30 : 130 + half);
    const to = (s: number) => (s > 0 ? 130 + half + tail : -30 - half - tail);
    let u = trigger === 'loop' ? 0 : 1;
    let rest = 0;
    let running = trigger === 'loop';
    let cur = from(sign);
    let hovered = false;
    let target = 50;
    let exiting = false;
    let visible = false;
    let seen = false;
    let frame = 0;
    let last = 0;
    paint(trigger === 'loop' ? cur : null, sign);

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      frame = requestAnimationFrame(tick);
      if (hovered && pauseOnHover) return;
      if (hovered && followPointer) {
        const before = cur;
        cur += (target - cur) * (1 - Math.exp(-dt * 9));
        if (Math.abs(cur - before) > 0.01) sign = cur > before ? 1 : -1;
        exiting = true;
        paint(cur, sign);
        return;
      }
      if (exiting) {
        cur += (sign * (160 + 2 * half + tail) * dt) / Math.max(0.1, speed);
        const out = sign > 0 ? cur >= to(sign) : cur <= to(sign);
        paint(out ? null : cur, sign);
        if (out) {
          exiting = false;
          u = 1;
          rest = 0;
        }
        return;
      }
      if (!running) return;
      if (u < 1) {
        u = Math.min(1, u + dt / Math.max(0.1, speed));
        cur = from(sign) + (to(sign) - from(sign)) * ease(u);
        paint(cur, sign);
        return;
      }
      rest += dt;
      if (rest < delay) return;
      rest = 0;
      if (trigger === 'loop') {
        if (yoyo) sign = -sign;
        u = 0;
      } else {
        running = false;
        paint(null, sign);
      }
    };
    const sweep = () => {
      u = 0;
      rest = 0;
      running = true;
    };
    const start = () => {
      cancelAnimationFrame(frame);
      if (!visible) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && trigger === 'view' && !seen) {
        seen = true;
        sweep();
      }
      start();
    });
    io.observe(box);

    const onEnter = () => {
      hovered = true;
      if (trigger === 'hover' && !followPointer) sweep();
    };
    const onLeave = () => {
      hovered = false;
    };
    const onMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      target = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    };
    box.addEventListener('pointerenter', onEnter);
    box.addEventListener('pointerleave', onLeave);
    box.addEventListener('pointermove', onMove);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      box.removeEventListener('pointerenter', onEnter);
      box.removeEventListener('pointerleave', onLeave);
      box.removeEventListener('pointermove', onMove);
    };
  }, [color, shineColor, speed, delay, angle, shineWidth, softness, bands, direction, easing, trigger, yoyo, followPointer, pauseOnHover, disabled, glow]);

  return (
    <span ref={root} data-slot="sheen-text" className={cn(cls.root, className)} style={style}>
      <span ref={face} className={cls.text} style={{ backgroundImage: flat }}>
        {content}
      </span>
      {glow > 0 && !disabled && (
        <span ref={bloom} aria-hidden="true" className={cls.glow} style={{ opacity: Math.min(1, glow) }}>
          {content}
        </span>
      )}
    </span>
  );
}
