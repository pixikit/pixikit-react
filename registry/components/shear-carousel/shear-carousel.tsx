'use client';

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';

export type ShearCarouselItem = { src: string; alt: string; title?: string };

export type ShearCarouselProps = {
  /** The slides: a photo, its alt text and an optional title. */
  items?: ShearCarouselItem[];
  /** Slide shown first. */
  initialIndex?: number;
  /** Width of a slide in pixels. */
  cardWidth?: number;
  /** Shape of a slide as a CSS ratio, width / height. */
  aspectRatio?: string;
  /** Degrees each step away from the middle turns a slide about its vertical axis. */
  rotation?: number;
  /** Size of the slides beside the middle one, 1 for the same size. */
  inactiveScale?: number;
  /** Depth of the 3D view in pixels; lower is stronger. */
  perspective?: number;
  /** Corner radius of a slide in pixels. */
  borderRadius?: number;
  /** Blur in pixels on the title of slides that are not in the middle. */
  titleBlur?: number;
  /** Speed multiplier of the slide animation. */
  speed?: number;
  /** Shows the title on each slide. */
  showTitles?: boolean;
  /** Shows the previous and next buttons. */
  showControls?: boolean;
  /** Shows a dash for every slide. */
  showDots?: boolean;
  /** Wraps around at the ends. */
  loop?: boolean;
  /** Advances on its own. */
  autoplay?: boolean;
  /** Milliseconds between autoplay steps. */
  autoplayDelay?: number;
  /** Drag or swipe sideways to move between slides. */
  enableDrag?: boolean;
  /** Arrow keys move between slides while the carousel has focus. */
  enableKeyboard?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Called when a different slide comes to the middle. */
  onIndexChange?: (index: number) => void;
};

const scene = (i: number) => {
  const sky = ['#cfe3f0', '#e8dcc8', '#d4dccf', '#dcd0e2', '#f0d9c8', '#c9dbe0'][i % 6];
  const wall = ['#f3f1ec', '#e2e6ea', '#ece3d6', '#dfe7e2'][i % 4];
  const shade = ['#b9c3cc', '#c8b9a6', '#a9b8ad', '#b7aec4'][(i * 3) % 4];
  const k = 18 + ((i * 7) % 24);
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><rect width="300" height="400" fill="${sky}"/><rect x="${k}" y="70" width="${250 - k}" height="330" fill="${wall}"/><rect x="${k + 70}" y="70" width="${180 - k}" height="330" fill="${shade}"/><rect x="${k + 20}" y="${110 + (i % 3) * 20}" width="46" height="60" fill="${sky}"/><rect x="${k + 20}" y="${230 + (i % 2) * 20}" width="46" height="60" fill="${sky}"/></svg>`,
  )}`;
};
const NAMES = ['Stacked in White', 'Long Curve', 'Quiet Line', 'Glass and Gravity', 'Cut From the Sky', 'Cobalt Face', 'Concrete Court', 'City in Motion', 'Water and Wall', 'Vanishing Point'];
const DEFAULT_ITEMS: ShearCarouselItem[] = NAMES.map((title, i) => ({ src: scene(i), alt: `${title}, a drawn facade`, title }));

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const S = {
  root: 'relative w-full touch-pan-y select-none overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[dragging=true]:cursor-grabbing',
  stage: 'relative mx-auto my-6 w-full',
  strip: 'absolute left-1/2 top-0 h-full w-0 will-change-transform motion-reduce:!transition-none',
  slide: 'absolute top-0',
  card: 'relative size-full overflow-hidden will-change-transform motion-reduce:!transition-none',
  button: 'relative block size-full cursor-pointer appearance-none overflow-hidden border-0 bg-transparent p-0 outline-none',
  image: 'pointer-events-none block size-full max-w-none object-cover',
  caption: 'pointer-events-none absolute inset-x-0 bottom-0 flex bg-gradient-to-t from-black/60 to-transparent p-3 pt-10 text-left',
  title: 'text-sm font-medium text-white transition-[filter,opacity] duration-300 motion-reduce:transition-none',
  controls: 'flex items-center justify-center gap-3 pb-4',
  arrow: 'grid size-7 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)] disabled:cursor-default disabled:opacity-40 disabled:hover:text-[var(--muted-foreground)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11',
  dots: 'flex items-center gap-1',
  dot: 'h-[3px] w-5 cursor-pointer appearance-none rounded-full border-0 bg-[var(--border)] p-0 transition-colors data-[active=true]:bg-[var(--foreground)] motion-reduce:transition-none [@media(pointer:coarse)]:relative [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:-inset-y-[21px] [@media(pointer:coarse)]:after:-inset-x-[2px] [@media(pointer:coarse)]:after:content-[""]',
};

type View = { pos: number; ks: number[]; flips: boolean[] };

const settle = (view: View, pos: number, n: number, loop: boolean): View => {
  const next = loop ? pos : Math.min(Math.max(pos, 0), n - 1);
  const ks = Array.from({ length: n }, (_, i) => (loop ? Math.round((next - i) / n) : 0));
  return { pos: next, ks, flips: ks.map((k, i) => k !== view.ks[i]) };
};

export function ShearCarousel({
  items = DEFAULT_ITEMS,
  initialIndex = 3,
  cardWidth = 200,
  aspectRatio = '3 / 4',
  rotation = 60,
  inactiveScale = 0.85,
  perspective = 800,
  borderRadius = 8,
  titleBlur = 2,
  speed = 1,
  showTitles = true,
  showControls = true,
  showDots = true,
  loop = false,
  autoplay = false,
  autoplayDelay = 3000,
  enableDrag = true,
  enableKeyboard = true,
  className,
  style,
  onIndexChange,
}: ShearCarouselProps) {
  const n = items.length;
  const [view, setView] = useState<View>(() => settle({ pos: 0, ks: [], flips: [] }, Math.min(initialIndex, Math.max(n - 1, 0)), n, false));
  const [dragging, setDragging] = useState(false);
  const gesture = useRef<{ x: number; pos: number; lx: number; lt: number; vx: number; moved: boolean } | null>(null);
  const [a, b] = aspectRatio.split('/').map(Number);
  const ratio = b ? a / b : a || 0.75;
  const height = cardWidth / ratio;
  const active = n ? ((Math.round(view.pos) % n) + n) % n : 0;

  const go = (target: number) => setView((v) => settle(v, target, n, loop));
  const step = (delta: number) => setView((v) => settle(v, Math.round(v.pos) + delta, n, loop));

  useEffect(() => {
    if (!autoplay || n < 2 || calm()) return;
    const id = window.setInterval(() => setView((v) => (!loop && Math.round(v.pos) >= n - 1 ? settle(v, 0, n, false) : settle(v, Math.round(v.pos) + 1, n, loop))), Math.max(autoplayDelay, 300));
    return () => window.clearInterval(id);
  }, [autoplay, autoplayDelay, loop, n]);

  const lastActive = useRef(active);
  useEffect(() => {
    if (lastActive.current === active) return;
    lastActive.current = active;
    onIndexChange?.(active);
  }, [active, onIndexChange]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!enableDrag || e.button !== 0) return;
    gesture.current = { x: e.clientX, pos: view.pos, lx: e.clientX, lt: e.timeStamp, vx: 0, moved: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g) return;
    const dx = e.clientX - g.x;
    if (!g.moved && Math.abs(dx) < 5) return;
    if (!g.moved) {
      g.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragging(true);
    }
    g.vx = g.vx * 0.6 + ((e.clientX - g.lx) / Math.max(e.timeStamp - g.lt, 1)) * 0.4;
    g.lx = e.clientX;
    g.lt = e.timeStamp;
    setView((v) => settle(v, g.pos - dx / cardWidth, n, loop));
  };
  const onPointerEnd = () => {
    const g = gesture.current;
    gesture.current = null;
    if (!g?.moved) return;
    setDragging(false);
    setView((v) => settle(v, Math.round(v.pos - (g.vx * 140) / cardWidth), n, loop));
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!enableKeyboard) return;
    if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(n - 1);
    else return;
    e.preventDefault();
  };

  const ease = dragging ? 'none' : `transform ${0.7 / Math.max(speed, 0.05)}s cubic-bezier(0.22, 1, 0.36, 1)`;

  return (
    <div
      data-slot="shear-carousel"
      data-dragging={dragging}
      role="group"
      aria-roledescription="carousel"
      aria-label="Photo carousel"
      tabIndex={enableKeyboard ? 0 : undefined}
      className={[S.root, className].filter(Boolean).join(' ')}
      style={style}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onClickCapture={(e) => {
        if (gesture.current?.moved) e.stopPropagation();
      }}
    >
      <div className={S.stage} style={{ height }}>
        <div className={S.strip} style={{ transform: `translateX(${-(view.pos + 0.5) * cardWidth}px)`, transition: ease }}>
          {items.map((item, i) => {
            const idx = i + view.ks[i] * n;
            const d = idx - view.pos;
            const scale = 1 - (1 - inactiveScale) * Math.min(Math.abs(d), 1);
            const current = i === active;
            return (
              <div key={i} className={S.slide} style={{ left: idx * cardWidth, width: cardWidth, height, perspective }}>
                <div
                  className={S.card}
                  data-active={current}
                  style={{
                    borderRadius,
                    transform: `scale(${scale}) rotateY(${d * rotation}deg)`,
                    transition: dragging || view.flips[i] ? 'none' : `transform ${0.7 / Math.max(speed, 0.05)}s cubic-bezier(0.22, 1, 0.36, 1)`,
                  }}
                >
                  <button type="button" className={S.button} aria-label={item.title ?? item.alt} aria-current={current} tabIndex={-1} onClick={() => go(idx)}>
                    <img src={item.src} alt={item.alt} draggable={false} className={S.image} />
                    {showTitles && item.title ? (
                      <span className={S.caption}>
                        <span className={S.title} style={{ filter: current ? 'none' : `blur(${titleBlur}px)`, opacity: current ? 1 : 0.6 }}>
                          {item.title}
                        </span>
                      </span>
                    ) : null}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {showControls || showDots ? (
        <div className={S.controls}>
          {showControls ? (
            <button type="button" className={S.arrow} aria-label="Previous slide" disabled={!loop && active === 0} onClick={() => step(-1)}>
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 3 5 8l5 5" /></svg>
            </button>
          ) : null}
          {showDots ? (
            <div className={S.dots}>
              {items.map((item, i) => (
                <button key={i} type="button" className={S.dot} data-active={i === active} aria-label={`Go to slide ${i + 1}`} aria-current={i === active} onClick={() => go(i + view.ks[i] * n)} />
              ))}
            </div>
          ) : null}
          {showControls ? (
            <button type="button" className={S.arrow} aria-label="Next slide" disabled={!loop && active === n - 1} onClick={() => step(1)}>
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg>
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
