'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { cn } from '@/lib/utils';

export type StageCarouselItem = string | { image: string; alt?: string };

export type StageCarouselProps = {
  /** The slides: image URLs, or objects with an image URL and alt text. */
  items?: StageCarouselItem[];
  /** Width of each card, in pixels. */
  cardWidth?: number;
  /** Height of each card, in pixels. */
  cardHeight?: number;
  /** Corner rounding of the cards, in pixels. */
  radius?: number;
  /** Color laid over cards as they recede, shading the depth of the stack. */
  tint?: string;
  /** Distance between cards along the depth axis, in pixels. */
  depth?: number;
  /** Sideways offset per card, so the stack fans out to one side, in pixels. */
  spread?: number;
  /** How far each receding card turns around the vertical axis, in degrees. */
  tilt?: number;
  /** The side the stack fans and tilts toward. */
  tiltDirection?: 'left' | 'right';
  /** CSS perspective in pixels; lower values exaggerate the depth. */
  perspective?: number;
  /** How many cards deep stay visible before the rest fade out. */
  visibleCards?: number;
  /** How quickly brightness, tint and blur build up with depth. */
  falloff?: number;
  /** The most blur applied to the furthest visible card, in pixels. */
  blur?: number;
  /** Length of the move to the next card, in milliseconds. */
  duration?: number;
  /** The easing of the move, by its common name. */
  ease?: 'power1.out' | 'power2.out' | 'power3.out' | 'power4.out' | 'expo.out' | 'back.out' | 'power2.inOut' | 'none';
  /** Advances on a timer, pausing on hover or focus. */
  autoplay?: boolean;
  /** Time between automatic moves, in milliseconds. */
  autoplayDelay?: number;
  /** Wraps from the last card back to the first. */
  loop?: boolean;
  /** Shows the previous and next buttons. */
  showControls?: boolean;
  /** Shows the dot indicators. */
  showIndicators?: boolean;
  /** Called whenever the front card changes. */
  onChange?: (index: number, item: StageCarouselItem) => void;
  className?: string;
};

const out = (p: number) => (t: number) => 1 - Math.pow(1 - t, p);
const EASE = {
  'power1.out': out(2),
  'power2.out': out(3),
  'power3.out': out(4),
  'power4.out': out(5),
  'expo.out': (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  'back.out': (t: number) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2),
  'power2.inOut': (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  none: (t: number) => t,
};

const scene = (i: number) => {
  const h = (i * 51 + 20) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 760" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h} 70% 62%)"/><stop offset=".6" stop-color="hsl(${(h + 40) % 360} 80% 78%)"/><stop offset="1" stop-color="hsl(${(h + 70) % 360} 85% 85%)"/></linearGradient></defs><rect width="600" height="760" fill="url(#s)"/><circle cx="${200 + (i % 3) * 100}" cy="${220 + (i % 2) * 60}" r="60" fill="#fff" fill-opacity=".8"/><path d="M0 500Q150 410 300 480T600 450V760H0Z" fill="hsl(${(h + 20) % 360} 45% 42%)"/><path d="M0 590Q190 500 360 570T600 540V760H0Z" fill="hsl(${(h + 10) % 360} 50% 30%)"/><path d="M0 680Q220 600 390 660T600 640V760H0Z" fill="hsl(${h} 55% 18%)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const DEFAULT_ITEMS: StageCarouselItem[] = ['Valley at dawn', 'Forest road', 'Coast', 'Works', 'First snow', 'Golden hour', 'Night sky'].map(
  (alt, i) => ({ image: scene(i), alt }),
);

const mod = (v: number, n: number) => ((v % n) + n) % n;

/** A stack of cards receding into depth: the front card leaves toward the viewer and the next one comes forward. */
export function StageCarousel({
  items = DEFAULT_ITEMS,
  cardWidth = 300,
  cardHeight = 380,
  radius = 18,
  tint = '#05060a',
  depth = 220,
  spread = 90,
  tilt = 22,
  tiltDirection = 'right',
  perspective = 1400,
  visibleCards = 4,
  falloff = 0.2,
  blur = 6,
  duration = 700,
  ease = 'power3.out',
  autoplay = false,
  autoplayDelay = 3200,
  loop = true,
  showControls = true,
  showIndicators = true,
  onChange,
  className,
}: StageCarouselProps) {
  const count = items.length;
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const shades = useRef<(HTMLSpanElement | null)[]>([]);
  const cfg = useRef({ count, depth, spread, tilt, tiltDirection, visibleCards, falloff, blur, duration, ease, loop, items, onChange });
  const m = useRef({ pos: 0, from: 0, to: 0, start: 0, raf: 0, dragging: false, hover: false });
  const drag = useRef({ x: 0, pos: 0, moved: false });
  const [active, setActive] = useState(0);

  useEffect(() => {
    cfg.current = { count, depth, spread, tilt, tiltDirection, visibleCards, falloff, blur, duration, ease, loop, items, onChange };
  });

  const apply = useCallback(() => {
    const c = cfg.current;
    const dir = c.tiltDirection === 'left' ? -1 : 1;
    const pos = m.current.pos;
    for (let i = 0; i < c.count; i++) {
      const el = cards.current[i];
      if (!el) continue;
      let k = i - pos;
      if (c.loop && c.count > 1) k = mod(k + 1, c.count) - 1;
      const back = Math.max(0, k);
      const gone = Math.max(0, -k);
      const x = dir * c.spread * back - dir * c.spread * 2.2 * gone;
      const z = -c.depth * back + c.depth * 1.6 * gone;
      const turn = -dir * c.tilt * Math.min(1, back) + dir * c.tilt * 0.5 * Math.min(1, gone);
      const fade = Math.max(0, Math.min(1, c.visibleCards - back)) * Math.max(0, 1 - gone * 1.4);
      el.style.transform = `translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${turn.toFixed(2)}deg)`;
      el.style.opacity = fade.toFixed(3);
      el.style.filter = back > 0.01 ? `blur(${((c.blur * Math.min(back, c.visibleCards)) / Math.max(1, c.visibleCards)).toFixed(2)}px)` : 'none';
      el.style.zIndex = String(100 - Math.round(back * 2) + (gone > 0 ? 1 : 0));
      el.style.visibility = fade <= 0.002 ? 'hidden' : 'visible';
      el.style.pointerEvents = Math.abs(k) < 0.5 ? 'auto' : 'none';
      const shade = shades.current[i];
      if (shade) shade.style.opacity = Math.min(0.92, back * c.falloff * 1.6).toFixed(3);
    }
  }, []);

  const tickRef = useRef<(now: number) => void>(() => {});
  const tick = useCallback(
    (now: number) => {
      const s = m.current;
      const c = cfg.current;
      const t = c.duration <= 0 ? 1 : Math.min(1, (now - s.start) / c.duration);
      s.pos = s.from + (s.to - s.from) * EASE[c.ease](t);
      apply();
      s.raf = t < 1 ? requestAnimationFrame((t) => tickRef.current(t)) : 0;
    },
    [apply],
  );

  const goTo = useCallback(
    (to: number) => {
      const s = m.current;
      const c = cfg.current;
      if (c.count < 1) return;
      const target = c.loop ? to : Math.min(c.count - 1, Math.max(0, to));
      const index = mod(Math.round(target), c.count);
      setActive((prev) => {
        if (prev !== index) c.onChange?.(index, c.items[index]);
        return index;
      });
      s.from = s.pos;
      s.to = target;
      s.start = performance.now();
      cancelAnimationFrame(s.raf);
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        s.pos = target;
        apply();
        s.raf = 0;
      } else s.raf = requestAnimationFrame((t) => tickRef.current(t));
    },
    [apply, tick],
  );

  const step = useCallback((by: number) => goTo(Math.round(m.current.to) + by), [goTo]);

  useEffect(() => {
    apply();
  }, [apply, count, depth, spread, tilt, tiltDirection, visibleCards, falloff, blur, loop, cardWidth, cardHeight]);
  useEffect(() => {
    tickRef.current = tick;
  }, [tick]);

  useEffect(() => {
    const s = m.current;
    return () => cancelAnimationFrame(s.raf);
  }, []);

  useEffect(() => {
    if (!autoplay || count < 2) return;
    const id = setInterval(() => {
      const s = m.current;
      if (s.hover || s.dragging) return;
      const next = Math.round(s.to) + 1;
      goTo(!cfg.current.loop && next > count - 1 ? 0 : next);
    }, Math.max(600, autoplayDelay));
    return () => clearInterval(id);
  }, [autoplay, autoplayDelay, count, goTo]);

  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let last = 0;
    const onWheel = (e: WheelEvent) => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(d) < 8) return;
      const s = m.current;
      const next = Math.round(s.to) + Math.sign(d);
      if (!cfg.current.loop && (next < 0 || next > cfg.current.count - 1)) return;
      e.preventDefault();
      const now = performance.now();
      if (now - last < 380) return;
      last = now;
      step(Math.sign(d));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [step]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'Home') goTo(0);
    else if (e.key === 'End') goTo(count - 1);
    else return;
    e.preventDefault();
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || count < 2) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const s = m.current;
    cancelAnimationFrame(s.raf);
    s.raf = 0;
    s.dragging = true;
    drag.current = { x: e.clientX, pos: s.pos, moved: false };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const s = m.current;
    if (!s.dragging) return;
    const el = e.currentTarget;
    const ratio = el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1;
    const dx = (e.clientX - drag.current.x) / ratio;
    if (Math.abs(dx) > 4) drag.current.moved = true;
    let p = drag.current.pos - dx / 95;
    if (!cfg.current.loop) p = Math.min(count - 1 + 0.25, Math.max(-0.25, p));
    s.pos = p;
    apply();
  };
  const up = () => {
    const s = m.current;
    if (!s.dragging) return;
    s.dragging = false;
    goTo(Math.round(s.pos));
  };

  const arrow = (dir: -1 | 1) => (
    <button
      type="button"
      aria-label={dir < 0 ? 'Previous slide' : 'Next slide'}
      disabled={!loop && (dir < 0 ? active === 0 : active === count - 1)}
      onClick={() => step(dir)}
      className={'absolute top-1/2 z-[200] grid size-[42px] -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/20 bg-[rgb(18_20_26/0.55)] text-white outline-none backdrop-blur transition-colors hover:border-white/40 hover:bg-[rgb(28_31_40/0.85)] focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:opacity-35'}
      style={dir < 0 ? { left: 16 } : { right: 16 }}
    >
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={dir < 0 ? 'm14.5 6-6 6 6 6' : 'm9.5 6 6 6-6 6'} />
      </svg>
    </button>
  );

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label="Depth carousel"
      data-slot="stage-carousel"
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerEnter={() => (m.current.hover = true)}
      onPointerLeave={() => (m.current.hover = false)}
      onFocus={() => (m.current.hover = true)}
      onBlur={() => (m.current.hover = false)}
      className={cn('relative w-full select-none overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-ring', className)}
      style={{ height: cardHeight + 120, '--dc-tint': tint } as CSSProperties}
    >
      <div
        ref={stage}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className={'absolute inset-0 grid cursor-grab touch-pan-y place-items-center [transform-style:preserve-3d]'}
        style={{ perspective, paddingBottom: showIndicators ? 20 : 0 }}
      >
        {items.map((raw, i) => {
          const item = typeof raw === 'string' ? { image: raw, alt: undefined } : raw;
          return (
            <div
              key={i}
              ref={(el) => {
                cards.current[i] = el;
              }}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
              aria-hidden={i === active ? undefined : true}
              className={'relative col-start-1 row-start-1 max-w-[80%] overflow-hidden bg-muted shadow-[0_24px_48px_-16px_rgb(0_0_0/0.45)] will-change-transform'}
              style={{ width: cardWidth, height: cardHeight, borderRadius: radius }}
            >
              <img src={item.image} alt={item.alt ?? ''} draggable={false} className={'pointer-events-none size-full object-cover'} />
              <span
                ref={(el) => {
                  shades.current[i] = el;
                }}
                aria-hidden
                className={'pointer-events-none absolute inset-0 bg-[var(--dc-tint)] opacity-0'}
              />
            </div>
          );
        })}
      </div>
      {showControls && count > 1 && arrow(-1)}
      {showControls && count > 1 && arrow(1)}
      {showIndicators && count > 1 && (
        <div role="tablist" aria-label="Slides" className={'absolute bottom-4 left-1/2 z-[200] flex -translate-x-1/2 items-center gap-2 rounded-full bg-[rgb(14_16_22/0.4)] px-3 py-2 backdrop-blur-sm'}>
          {items.map((_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Slide ${i + 1}`}
              onClick={() => {
                const at = Math.round(m.current.to);
                let delta = i - mod(at, count);
                if (loop) {
                  if (delta > count / 2) delta -= count;
                  else if (delta < -count / 2) delta += count;
                }
                goTo(at + delta);
              }}
              className={'grid cursor-pointer place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring'}
            >
              <span
                className={'block h-[7px] rounded-full bg-white transition-[width,opacity] duration-300 motion-reduce:transition-none'}
                style={{ width: i === active ? 20 : 7, opacity: i === active ? 1 : 0.32 }}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
