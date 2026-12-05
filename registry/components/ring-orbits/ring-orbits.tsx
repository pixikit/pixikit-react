'use client';

import { useEffect, useRef } from 'react';

export type RingOrbitsProps = {
  /** One array of image URLs per ring, innermost first. */
  rows?: string[][];
  /** Diameter of each image, in pixels. */
  circleSize?: number;
  /** Radius of the innermost ring, in pixels. */
  baseRadius?: number;
  /** Distance between one ring and the next, in pixels. */
  orbitGap?: number;
  /** Seconds a ring takes for one full turn. */
  rotationDuration?: number;
  /** Seconds each ring waits after the one inside it before entering. */
  rowDelay?: number;
  /** The way the rings turn. */
  direction?: 'clockwise' | 'counterclockwise';
  /** Turns every other ring the opposite way. */
  alternateDirection?: boolean;
  /** Fades rings toward the outside ('out'), toward the centre ('in'), or not at all. */
  fadeMode?: 'in' | 'out' | 'none';
  /** Blurs the faded rings as well. */
  fadeBlur?: boolean;
  /** Draws the dashed path of each ring. */
  showPaths?: boolean;
  /** Plays the entrance: images scale in ring by ring. */
  animate?: boolean;
  /** Seconds each image takes to scale in. */
  animationDuration?: number;
  /** Seconds between one image and the next on the same ring. */
  animationStagger?: number;
  /** Size change per ring: positive grows outer rings, negative shrinks them. */
  staggerScaleFactor?: number;
  className?: string;
};

const TONES = [
  ['#e9c9b1', '#7a2e2e'], ['#f1d2b6', '#c9632b'], ['#c8d3e6', '#27406e'], ['#d9d4cc', '#2c2c2e'],
  ['#e6dccb', '#3a3a3a'], ['#f0d9a8', '#c98a1e'], ['#d7e4dc', '#2f6b58'], ['#ead1d6', '#8a3552'],
];
const face = (i: number) => {
  const [bg, top] = TONES[i % TONES.length];
  const skin = ['#f2c9a5', '#d9a379', '#a86f4c', '#7b4a2f'][i % 4];
  const hair = ['#2b1d16', '#6b3a1e', '#111111', '#b9792f'][(i * 3) % 4];
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${bg}"/><path d="M8 64c2-16 12-22 24-22s22 6 24 22z" fill="${top}"/><circle cx="32" cy="27" r="11" fill="${skin}"/><path d="M20 26c0-9 5-14 12-14s12 5 12 14c-3-5-7-7-12-7s-9 2-12 7z" fill="${hair}"/></svg>`,
  )}`;
};
const ring = (n: number, from: number) => Array.from({ length: n }, (_, i) => face(from + i));
const DEFAULT_ROWS = [ring(6, 0), ring(8, 6), ring(10, 14), ring(12, 24), ring(14, 36)];

const K = {
  root: 'relative h-[600px] w-full overflow-hidden',
  path: 'pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[var(--border)]',
  ring: 'absolute left-1/2 top-1/2 size-0',
  item: 'absolute left-0 top-0 max-w-none rounded-full object-cover shadow-[0_0_0_3px_var(--background),0_4px_14px_rgb(0_0_0/0.14)] will-change-transform',
};

const backOut = (t: number) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);

export function RingOrbits({
  rows = DEFAULT_ROWS,
  circleSize = 64,
  baseRadius = 120,
  orbitGap = 100,
  rotationDuration = 20,
  rowDelay = 0.5,
  direction = 'clockwise',
  alternateDirection = false,
  fadeMode = 'none',
  fadeBlur = false,
  showPaths = true,
  animate = true,
  animationDuration = 0.6,
  animationStagger = 0.15,
  staggerScaleFactor = 0,
  className = '',
}: RingOrbitsProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const opts = useRef({ circleSize, baseRadius, orbitGap, rotationDuration, rowDelay, direction, alternateDirection, animate, animationDuration, animationStagger, staggerScaleFactor });
  useEffect(() => {
    opts.current = { circleSize, baseRadius, orbitGap, rotationDuration, rowDelay, direction, alternateDirection, animate, animationDuration, animationStagger, staggerScaleFactor };
  });

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let seen = false;
    let last = 0;
    let turn = 0;
    let age = 0;
    const draw = (now: number) => {
      const o = opts.current;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      age += dt;
      turn += still ? 0 : dt / Math.max(0.1, o.rotationDuration);
      const sign = o.direction === 'clockwise' ? 1 : -1;
      root.querySelectorAll<HTMLElement>('[data-ring]').forEach((el, r) => {
        const dir = o.alternateDirection && r % 2 ? -sign : sign;
        const radius = o.baseRadius + r * o.orbitGap;
        const size = o.circleSize * Math.max(0.1, 1 + r * o.staggerScaleFactor);
        const kids = el.children;
        for (let i = 0; i < kids.length; i++) {
          const a = (i / kids.length + turn * dir) * Math.PI * 2 - Math.PI / 2;
          const start = r * o.rowDelay + i * o.animationStagger;
          const p = !o.animate || still ? 1 : Math.min(1, Math.max(0, (age - start) / Math.max(0.01, o.animationDuration)));
          const s = (size / o.circleSize) * (p >= 1 ? 1 : p <= 0 ? 0 : backOut(p));
          (kids[i] as HTMLElement).style.transform = `translate(${Math.cos(a) * radius - o.circleSize / 2}px, ${Math.sin(a) * radius - o.circleSize / 2}px) scale(${s})`;
        }
      });
      raf = seen && !still ? requestAnimationFrame(draw) : 0;
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      last = 0;
      if (seen && !raf) raf = requestAnimationFrame(draw);
    });
    io.observe(root);
    draw(0);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  const n = rows.length;
  return (
    <div ref={rootRef} className={[K.root, className].filter(Boolean).join(' ')}>
      {showPaths &&
        rows.map((_, r) => {
          const d = (baseRadius + r * orbitGap) * 2;
          return <span key={r} aria-hidden className={K.path} style={{ width: d, height: d }} />;
        })}
      {rows.map((row, r) => {
        const step = fadeMode === 'out' ? r : fadeMode === 'in' ? n - 1 - r : 0;
        return (
          <div
            key={r}
            data-ring
            className={K.ring}
            style={{ opacity: Math.max(0, 1 - step * 0.2), filter: fadeBlur && step ? `blur(${step * 2}px)` : undefined }}
          >
            {row.map((src, i) => (
              <img key={i} src={src} alt="" draggable={false} className={K.item} style={{ width: circleSize, height: circleSize, transform: 'scale(0)' }} />
            ))}
          </div>
        );
      })}
    </div>
  );
}
