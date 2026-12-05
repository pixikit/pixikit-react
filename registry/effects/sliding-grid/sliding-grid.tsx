'use client';

import { isValidElement, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type SlidingGridItem = string | ReactNode | { src: string; alt?: string };

export type SlidingGridProps = {
  /** The tile content. Image URLs and paths render as photos, other strings as text, and nodes as they are. Items repeat to fill the wall. */
  items?: SlidingGridItem[];
  /** The rows of tiles. More rows means smaller tiles. */
  rows?: number;
  /** The width of each tile divided by its height. Below 1 gives portrait tiles. */
  aspectRatio?: number;
  /** The space between tiles, in pixels. */
  gap?: number;
  /** The corner radius of the tiles, in pixels. Large values give pills. */
  radius?: number;
  /** The rotation of the whole wall, in degrees. */
  angle?: number;
  /** Leans the wall back in 3D, in degrees. 0 keeps it flat. */
  tilt?: number;
  /** The drift speed of the rows, in pixels per second. 0 keeps them still. */
  speed?: number;
  /** Which way the rows drift. `alternate` sends neighbouring rows in opposite directions. */
  direction?: 'alternate' | 'left' | 'right';
  /** How far the rows slide against each other as the pointer moves across the page, 0 to 1. */
  parallax?: number;
  /** The size of the area around the pointer where dimmed or grayscale tiles come back to full colour, 0 to 1. 0 turns it off. */
  spotlight?: number;
  /** Fades the tiles outside the spotlight, which keeps text on top readable, 0 to 1. */
  dim?: number;
  /** Shows the tiles in grayscale until the spotlight brings their colour back. */
  grayscale?: boolean;
  /** Fades the edges of the wall into the page, 0 to 1. */
  fade?: number;
  /** The background of text and empty tiles. Follows the theme when empty. */
  tileColor?: string;
  /** The colour of text tiles. Follows the theme when empty. */
  textColor?: string;
  /** Picks the default tile and text colours. */
  theme?: 'dark' | 'light';
  className?: string;
  /** Inline styles for the root. */
  style?: CSSProperties;
};

const SAMPLE = [
  'radial-gradient(120% 90% at 20% 15%, #7dd3fc, transparent 55%), linear-gradient(135deg, #172554, #1d4ed8 70%, #0f766e)',
  'radial-gradient(90% 80% at 75% 25%, #f9a8d4, transparent 55%), linear-gradient(160deg, #2e1065, #86198f 65%, #be123c)',
  'radial-gradient(100% 90% at 30% 80%, #fde68a, transparent 50%), linear-gradient(120deg, #052e16, #15803d 60%, #4d7c0f)',
  'radial-gradient(90% 90% at 70% 70%, #fdba74, transparent 55%), linear-gradient(145deg, #431407, #c2410c 60%, #a16207)',
  'radial-gradient(110% 80% at 25% 30%, #c4b5fd, transparent 55%), linear-gradient(135deg, #1e1b4b, #4338ca 60%, #7e22ce)',
  'radial-gradient(90% 90% at 80% 20%, #bae6fd, transparent 50%), linear-gradient(150deg, #0f172a, #0369a1 65%, #155e75)',
  'radial-gradient(100% 90% at 20% 75%, #fecdd3, transparent 50%), linear-gradient(125deg, #4a044e, #be185d 60%, #c2410c)',
  'radial-gradient(90% 80% at 65% 30%, #d9f99d, transparent 55%), linear-gradient(140deg, #1c1917, #3f6212 60%, #166534)',
];
const MIN_PER_ROW = 12;
const IMAGE = /^(https?:|data:image\/|\/|\.{1,2}\/)|\.(png|jpe?g|webp|avif|gif|svg)(\?.*)?$/i;

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A slanted wall of tiles whose rows drift past each other, slide with the pointer and come back to full colour under a spotlight. */
export function SlidingGrid({
  items = [],
  rows = 4,
  aspectRatio = 1.33,
  gap = 16,
  radius = 14,
  angle = -12,
  tilt = 0,
  speed = 24,
  direction = 'alternate',
  parallax = 0.5,
  spotlight = 0.6,
  dim = 0.35,
  grayscale = false,
  fade = 0.5,
  tileColor = '',
  textColor = '',
  theme = 'dark',
  className,
  style,
}: SlidingGridProps) {
  const box = useRef<HTMLDivElement>(null);
  const tracks = useRef<(HTMLDivElement | null)[]>([]);
  const veil = useRef<HTMLDivElement>(null);
  const cfg = { speed, direction, parallax, spotlight, gap };
  const live = useRef(cfg);
  const visible = Math.max(1, Math.round(rows));
  const rowTotal = visible + 2;
  const perRow = Math.max(MIN_PER_ROW, items.length);
  const dark = theme !== 'light';
  const tileBg = tileColor || (dark ? '#1c1826' : '#f4f4f5');
  const ink = textColor || (dark ? '#f4f4f5' : '#18181b');
  const edge = Math.min(Math.max(fade, 0), 1) * 32;
  const mask = `linear-gradient(to right, transparent, #000 ${edge}%, #000 ${100 - edge}%, transparent), linear-gradient(to bottom, transparent, #000 ${edge}%, #000 ${100 - edge}%, transparent)`;

  useEffect(() => {
    live.current = cfg;
  });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const still = reducedMotion();
    const offsets = Array.from({ length: rowTotal }, () => 0);
    let frame = 0;
    let last = 0;
    let seen = false;
    let px = 0.5;
    let py = 0.5;
    let inside = false;
    let slide = 0;
    let lightR = 0;
    let lightX = 0.5;
    let lightY = 0.5;

    const paint = (dt: number) => {
      const c = live.current;
      const first = tracks.current[0]?.firstElementChild as HTMLElement | null;
      const period = first ? (first.offsetWidth + c.gap) * perRow : 0;
      slide += ((inside ? px - 0.5 : 0) - slide) * Math.min(1, dt * 5);
      tracks.current.forEach((track, r) => {
        if (!track || !period) return;
        const way = c.direction === 'left' ? -1 : c.direction === 'right' ? 1 : r % 2 ? 1 : -1;
        offsets[r] += way * c.speed * dt;
        const shift = (r % 2 ? -1 : 1) * slide * c.parallax * 260;
        const x = (((offsets[r] + shift) % period) + period) % period;
        track.style.transform = `translate3d(${(x - period).toFixed(2)}px, 0, 0)`;
      });
      const shade = veil.current;
      if (shade) {
        const k = Math.min(1, dt * 8);
        lightX += (px - lightX) * k;
        lightY += (py - lightY) * k;
        const goal = inside && c.spotlight > 0 ? Math.min(Math.max(c.spotlight, 0), 1) * Math.max(el.clientWidth, el.clientHeight) * 0.75 : 0;
        lightR += (goal - lightR) * Math.min(1, dt * 6);
        shade.style.setProperty('--pk-light', `${Math.max(1, lightR).toFixed(1)}px`);
        shade.style.setProperty('--pk-x', `${(lightX * 100).toFixed(2)}%`);
        shade.style.setProperty('--pk-y', `${(lightY * 100).toFixed(2)}%`);
      }
    };
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      paint(dt);
      frame = requestAnimationFrame(loop);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (!seen || still) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    };
    const onMove = (event: PointerEvent) => {
      const r = el.getBoundingClientRect();
      px = (event.clientX - r.left) / Math.max(r.width, 1);
      py = (event.clientY - r.top) / Math.max(r.height, 1);
      inside = px >= 0 && py >= 0 && px <= 1 && py <= 1;
      if (still) paint(1);
    };
    const onLeave = () => {
      inside = false;
      if (still) paint(1);
    };

    paint(0);
    const ro = new ResizeObserver(() => paint(0));
    ro.observe(el);
    const io = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      run();
    });
    io.observe(el);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [rowTotal, perRow]);

  const tile = (item: SlidingGridItem | undefined, index: number) => {
    if (item && typeof item === 'object' && !isValidElement(item) && 'src' in item) {
      return <img src={item.src} alt={item.alt ?? ''} draggable={false} className="size-full object-cover" />;
    }
    if (typeof item === 'string' && IMAGE.test(item)) {
      return <img src={item} alt="" draggable={false} className="size-full object-cover" />;
    }
    if (typeof item === 'string') {
      return <span className="px-4 text-center text-lg font-medium">{item}</span>;
    }
    if (item === undefined) {
      return <span aria-hidden className="size-full" style={{ background: SAMPLE[index % SAMPLE.length] }} />;
    }
    return item as ReactNode;
  };

  return (
    <div
      ref={box}
      data-slot="sliding-grid"
      className={cn('relative block h-80 w-full overflow-hidden', className)}
      style={{ containerType: 'size', ...style }}
    >
      <div className="absolute inset-0" style={{ maskImage: mask, WebkitMaskImage: mask, maskComposite: 'intersect' }}>
      <div
        className="absolute left-1/2 top-1/2 flex flex-col"
        style={{ gap, transform: `translate(-50%, -50%) perspective(1400px) rotateX(${tilt}deg) rotate(${angle}deg)` }}
      >
        {Array.from({ length: rowTotal }, (_, r) => (
          <div
            key={r}
            ref={(node) => {
              tracks.current[r] = node;
            }}
            className="flex w-max will-change-transform"
            style={{ gap }}
          >
            {Array.from({ length: perRow * 3 }, (_, col) => {
              const index = (r * 3 + col) % perRow;
              return (
                <div
                  key={col}
                  className="grid flex-none place-items-center overflow-hidden"
                  style={{
                    height: `calc(137cqh / ${visible} - ${gap}px)`,
                    aspectRatio: String(aspectRatio),
                    borderRadius: radius,
                    background: tileBg,
                    color: ink,
                  }}
                >
                  {tile(items.length ? items[index % items.length] : undefined, index)}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div
        ref={veil}
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: dark ? `rgba(0, 0, 0, ${dim})` : `rgba(255, 255, 255, ${dim})`,
          backdropFilter: grayscale ? 'grayscale(1)' : undefined,
          WebkitBackdropFilter: grayscale ? 'grayscale(1)' : undefined,
          maskImage: 'radial-gradient(circle var(--pk-light, 1px) at var(--pk-x, 50%) var(--pk-y, 50%), transparent 0%, transparent 30%, #000 100%)',
          WebkitMaskImage: 'radial-gradient(circle var(--pk-light, 1px) at var(--pk-x, 50%) var(--pk-y, 50%), transparent 0%, transparent 30%, #000 100%)',
        }}
      />
      </div>
    </div>
  );
}
