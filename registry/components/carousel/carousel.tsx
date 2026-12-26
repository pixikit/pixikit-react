'use client';

import {
  isValidElement,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/utils';

export type CarouselItem = { title?: string; description?: string; icon?: ReactNode; image?: string; alt?: string };

export type CarouselProps = {
  /** The cards. Objects get the built-in card, strings are image URLs and React elements render as they are. */
  items?: (CarouselItem | string | ReactNode)[];
  /** The carousel's width in pixels, or any CSS width. It never grows past its container. */
  baseWidth?: number | string;
  /** A card's width divided by its height. */
  aspectRatio?: number;
  /** Space on each side of the active card where its neighbours show, in pixels. */
  peek?: number;
  /** Space between cards, in pixels. */
  gap?: number;
  /** Corner radius of the cards, in pixels. */
  radius?: number;
  /** Holds the cards and controls in a panel that masks them as they slide out. Without it the cards fade at the edges. */
  frame?: boolean;
  /** How the cards move from one to the next. */
  effect?: 'tilt' | 'slide' | 'scale' | 'fade' | 'cube';
  /** The navigation under the cards. Bars fill with the autoplay timer. */
  indicator?: 'dots' | 'bars' | 'counter' | 'none';
  /** Shows previous and next buttons. */
  arrows?: boolean;
  /** Moves to the next card on a timer. */
  autoplay?: boolean;
  /** Time on each card while autoplay is on, in milliseconds. */
  autoplayDelay?: number;
  /** Holds the autoplay while the pointer or keyboard focus is on the carousel. */
  pauseOnHover?: boolean;
  /** Wraps from the last card to the first and back. */
  loop?: boolean;
  /** Lets people drag, swipe or scroll sideways through the cards. */
  draggable?: boolean;
  /** Turns the cards into circles. */
  round?: boolean;
  /** The card shown first, counting from 0. */
  initialIndex?: number;
  /** Color scheme of the cards, frame and controls. */
  theme?: 'dark' | 'light';
  /** Called with the index of the new card whenever it changes. */
  onChange?: (index: number) => void;
  className?: string;
  style?: CSSProperties;
};

const SPRING = 210;
const DAMPING = 26;

const icon = (d: string) => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

const DEFAULT_ITEMS: CarouselItem[] = [
  { title: 'Swipe with momentum', description: 'Fling the cards and they glide into place.', icon: icon('M8 13V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V11m0-.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L5.2 14.6a1.4 1.4 0 0 1 2.3-1.6L8 13.6') },
  { title: 'Autoplay with a timer', description: 'The indicator fills up so people know what comes next.', icon: icon('M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z') },
  { title: 'Five ways to move', description: 'Tilt, slide, scale, fade or turn like a cube.', icon: icon('M12 3 3 8v8l9 5 9-5V8l-9-5Zm0 0v18M3 8l9 5 9-5') },
  { title: 'Keyboard friendly', description: 'Arrow keys, Home and End move between cards.', icon: icon('M4 7h16v10H4zM8 11h.01M12 11h.01M16 11h.01M9 14h6') },
  { title: 'Bring any content', description: 'Pass text, images or your own components as cards.', icon: icon('M4 5h16v14H4zM4 15l4.5-4.5 4 4L15 12l5 5M15 9h.01') },
];

const THEME = {
  dark: { '--cr-panel': '#17151f', '--cr-card': '#2b2835', '--cr-card2': '#1f1c28', '--cr-line': 'rgb(255 255 255 / 0.1)', '--cr-soft': 'rgb(255 255 255 / 0.1)', '--cr-fg': '#f5f4f8', '--cr-dim': 'rgb(245 244 248 / 0.6)' },
  light: { '--cr-panel': '#ffffff', '--cr-card': '#ffffff', '--cr-card2': '#f1f0f4', '--cr-line': 'rgb(20 16 30 / 0.12)', '--cr-soft': 'rgb(20 16 30 / 0.07)', '--cr-fg': '#17151f', '--cr-dim': 'rgb(23 21 31 / 0.6)' },
};

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const mod = (v: number, n: number) => ((v % n) + n) % n;

/** A card carousel you can drag, fling, scroll or step through, with five transitions, three indicators, arrows, loop and autoplay. */
export function Carousel({
  items = DEFAULT_ITEMS,
  baseWidth = 300,
  aspectRatio = 1.25,
  peek = 0,
  gap = 16,
  radius = 12,
  frame = true,
  effect = 'tilt',
  indicator = 'dots',
  arrows = false,
  autoplay = false,
  autoplayDelay = 3000,
  pauseOnHover = false,
  loop = false,
  draggable = true,
  round = false,
  initialIndex = 0,
  theme = 'dark',
  onChange,
  className,
  style,
}: CarouselProps) {
  const count = items.length;
  const canLoop = loop && count > 1;
  const start = clamp(initialIndex, 0, Math.max(0, count - 1));
  const viewport = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const cfg = useRef({ count, canLoop, effect, gap, onChange });
  const m = useRef({ pos: start, vel: 0, target: start, raf: 0, last: 0, dragging: false, hover: false, visible: true, wheel: 0, wheelAt: 0 });
  const drag = useRef({ x: 0, pos: 0, lastX: 0, lastT: 0, vel: 0, moved: false });
  const [active, setActive] = useState(start);

  useEffect(() => {
    cfg.current = { count, canLoop, effect, gap, onChange };
  });

  const apply = useCallback(() => {
    const { count: n, canLoop: wrap, effect: fx, gap: g } = cfg.current;
    const w = cards.current[0]?.offsetWidth ?? 0;
    const s = w + g;
    const pos = m.current.pos;
    for (let i = 0; i < n; i++) {
      const el = cards.current[i];
      if (!el) continue;
      const raw = i - pos;
      const r = wrap ? mod(raw + n / 2, n) - n / 2 : raw;
      const a = Math.abs(r);
      const near = clamp(r, -1, 1);
      let transform = `translate3d(${(r * s).toFixed(2)}px, 0, 0)`;
      let opacity = 1;
      let origin = '50% 50%';
      if (fx === 'tilt') {
        transform += ` rotateY(${(near * -42).toFixed(2)}deg)`;
        origin = r > 0 ? '0% 50%' : '100% 50%';
        opacity = 1 - 0.35 * Math.min(a, 1);
      } else if (fx === 'scale') {
        transform += ` scale(${(1 - 0.16 * Math.min(a, 1)).toFixed(4)})`;
        opacity = 1 - 0.45 * Math.min(a, 1);
      } else if (fx === 'fade') {
        transform = 'none';
        opacity = Math.max(0, 1 - a);
      } else if (fx === 'cube') {
        transform = `translateZ(${(-w / 2).toFixed(1)}px) rotateY(${(clamp(r, -1.2, 1.2) * 90).toFixed(2)}deg) translateZ(${(w / 2).toFixed(1)}px)`;
        opacity = a < 1 ? 1 - 0.4 * a : 0;
      }
      el.style.transform = transform;
      el.style.transformOrigin = origin;
      el.style.opacity = opacity.toFixed(3);
      el.style.visibility = a > 2.6 || (fx === 'fade' && a >= 1) ? 'hidden' : 'visible';
      el.style.zIndex = String(10 - Math.round(a));
      el.style.pointerEvents = a < 0.5 ? 'auto' : 'none';
    }
  }, []);

  const tickRef = useRef<(now: number) => void>(() => {});
  const tick = useCallback(
    (t: number) => {
      const s = m.current;
      const dt = Math.min(0.05, (t - s.last) / 1000 || 0.016);
      s.last = t;
      if (!s.dragging) {
        let left = dt;
        while (left > 0) {
          const h = Math.min(left, 1 / 120);
          s.vel += (SPRING * (s.target - s.pos) - DAMPING * s.vel) * h;
          s.pos += s.vel * h;
          left -= h;
        }
      }
      apply();
      if (!s.dragging && Math.abs(s.target - s.pos) < 0.0005 && Math.abs(s.vel) < 0.002) {
        s.pos = s.target;
        s.vel = 0;
        apply();
        s.raf = 0;
        return;
      }
      s.raf = requestAnimationFrame((t) => tickRef.current(t));
    },
    [apply],
  );

  const run = useCallback(() => {
    const s = m.current;
    if (s.raf) return;
    s.last = performance.now();
    s.raf = requestAnimationFrame((t) => tickRef.current(t));
  }, [tick]);
  useEffect(() => {
    tickRef.current = tick;
  }, [tick]);

  const goTo = useCallback(
    (to: number) => {
      const s = m.current;
      const { count: n, canLoop: wrap } = cfg.current;
      if (n < 1) return;
      const before = mod(Math.round(s.target), n);
      s.target = wrap ? to : clamp(to, 0, n - 1);
      const now = mod(Math.round(s.target), n);
      setActive(now);
      if (now !== before) cfg.current.onChange?.(now);
      if (reducedMotion()) {
        s.pos = s.target;
        s.vel = 0;
        apply();
      } else run();
    },
    [apply, run],
  );

  const step = useCallback(
    (by: number) => {
      const { count: n, canLoop: wrap } = cfg.current;
      const to = Math.round(m.current.target) + by;
      goTo(!wrap && to > n - 1 && by > 0 && cfg.current.count > 0 ? n - 1 : to);
    },
    [goTo],
  );

  useEffect(() => {
    apply();
  }, [apply, baseWidth, aspectRatio, peek, gap, effect, count, canLoop, round]);

  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => (m.current.visible = e.isIntersecting));
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, [apply]);

  useEffect(() => {
    if (m.current.target > count - 1 && !canLoop) goTo(count - 1);
  }, [count, canLoop, goTo]);

  useEffect(() => {
    const s = m.current;
    return () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, []);

  useEffect(() => {
    if (!autoplay || count < 2 || reducedMotion()) return;
    const id = setInterval(() => {
      const s = m.current;
      if (s.dragging || !s.visible || (pauseOnHover && s.hover)) return;
      const next = Math.round(s.target) + 1;
      goTo(next > count - 1 && !canLoop ? 0 : next);
    }, Math.max(600, autoplayDelay));
    return () => clearInterval(id);
  }, [autoplay, autoplayDelay, pauseOnHover, count, canLoop, goTo, active]);

  // Sideways wheel and trackpad swipes step one card at a time.
  useEffect(() => {
    const el = viewport.current;
    if (!el || !draggable) return;
    const onWheel = (e: WheelEvent) => {
      const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
      if (Math.abs(dx) <= Math.abs(e.shiftKey ? 0 : e.deltaY)) return;
      e.preventDefault();
      const s = m.current;
      const now = performance.now();
      if (now - s.wheelAt < 320) return;
      s.wheel += dx;
      if (Math.abs(s.wheel) > 40) {
        step(Math.sign(s.wheel));
        s.wheel = 0;
        s.wheelAt = now;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [draggable, step]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'Home') goTo(0);
    else if (e.key === 'End') goTo(count - 1);
    else return;
    e.preventDefault();
  };

  const stride = () => (cards.current[0]?.offsetWidth ?? 1) + gap;
  const scale = () => {
    const el = viewport.current;
    return el && el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1;
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!draggable || e.button !== 0 || count < 2) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const s = m.current;
    s.dragging = true;
    s.vel = 0;
    drag.current = { x: e.clientX, pos: s.pos, lastX: e.clientX, lastT: performance.now(), vel: 0, moved: false };
    run();
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const s = m.current;
    if (!s.dragging) return;
    const d = drag.current;
    const unit = stride() * scale();
    let p = d.pos - (e.clientX - d.x) / unit;
    if (!canLoop) {
      const last = count - 1;
      if (p < 0) p *= 0.35;
      else if (p > last) p = last + (p - last) * 0.35;
    }
    const now = performance.now();
    const dt = Math.max(1, now - d.lastT);
    d.vel = d.vel * 0.5 + (((d.lastX - e.clientX) / unit / dt) * 1000) * 0.5;
    d.lastX = e.clientX;
    d.lastT = now;
    if (Math.abs(e.clientX - d.x) > 4) d.moved = true;
    s.pos = p;
  };
  const up = () => {
    const s = m.current;
    if (!s.dragging) return;
    s.dragging = false;
    const d = drag.current;
    const v = performance.now() - d.lastT > 90 ? 0 : clamp(d.vel, -14, 14);
    let to = Math.round(s.pos + v * 0.22);
    const pulled = s.pos - d.pos;
    if (to === Math.round(d.pos) && Math.abs(pulled) > 0.18) to += Math.sign(pulled);
    goTo(to);
    s.vel = v;
  };

  const dotTo = (i: number) => {
    const at = Math.round(m.current.target);
    let delta = i - mod(at, count);
    if (canLoop) {
      if (delta > count / 2) delta -= count;
      else if (delta < -count / 2) delta += count;
    }
    goTo(at + delta);
  };

  const atStart = !canLoop && active === 0;
  const atEnd = !canLoop && active === count - 1;
  const arrow = (dir: -1 | 1) => (
    <button
      type="button"
      aria-label={dir < 0 ? 'Previous slide' : 'Next slide'}
      disabled={dir < 0 ? atStart : atEnd}
      onClick={() => step(dir)}
      className={'grid size-8 shrink-0 cursor-pointer [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 place-items-center rounded-full bg-[var(--cr-soft)] text-[var(--cr-fg)] outline-none transition-opacity hover:bg-[var(--cr-line)] focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:opacity-35'}
    >
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={dir < 0 ? 'm14.5 6-6 6 6 6' : 'm9.5 6 6 6-6 6'} />
      </svg>
    </button>
  );

  // Outside the frame the controls sit on the page, so they take the page's colors.
  const loose = (round || !frame ? { '--cr-fg': 'var(--foreground)', '--cr-dim': 'var(--muted-foreground)', '--cr-soft': 'color-mix(in oklab, var(--foreground) 8%, transparent)', '--cr-line': 'color-mix(in oklab, var(--foreground) 14%, transparent)' } : undefined) as CSSProperties | undefined;
  const controls = count > 1 && (arrows || indicator !== 'none') && (
    <div className={'flex items-center justify-center gap-3'} style={loose}>
      {arrows && arrow(-1)}
      {indicator === 'dots' && (
        <div className={'flex items-center'}>
          {items.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Go to slide ${i + 1}`}
              aria-current={i === active ? 'true' : undefined}
              onClick={() => dotTo(i)}
              className={'grid size-5 cursor-pointer [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-6 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring'}
            >
              <span
                className={'block size-1.5 rounded-full bg-[var(--cr-fg)] transition-[opacity,transform] duration-200 motion-reduce:transition-none'}
                style={{ opacity: i === active ? 1 : 0.28, transform: `scale(${i === active ? 1.15 : 1})` }}
              />
            </button>
          ))}
        </div>
      )}
      {indicator === 'bars' && (
        <div className={'flex min-w-0 flex-1 items-center gap-1.5'}>
          {items.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Go to slide ${i + 1}`}
              aria-current={i === active ? 'true' : undefined}
              onClick={() => dotTo(i)}
              className={'h-5 min-w-0 flex-1 [@media(pointer:coarse)]:h-11 cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring'}
            >
              <span className={'block h-1 overflow-hidden rounded-full bg-[var(--cr-line)]'}>
                <span
                  key={i === active ? `on-${active}` : 'off'}
                  ref={(el) => {
                    if (el && i === active) requestAnimationFrame(() => (el.style.width = '100%'));
                  }}
                  className={'block h-full rounded-full bg-[var(--cr-fg)]'}
                  style={{
                    width: i === active && !autoplay ? '100%' : 0,
                    transition: i === active && autoplay ? `width ${Math.max(600, autoplayDelay)}ms linear` : 'none',
                  }}
                />
              </span>
            </button>
          ))}
        </div>
      )}
      {indicator === 'counter' && (
        <span className={'min-w-12 text-center text-xs font-medium tabular-nums text-[var(--cr-dim)]'}>
          {active + 1} / {count}
        </span>
      )}
      {arrows && arrow(1)}
    </div>
  );

  const panel = round ? 9999 : radius + 10;

  return (
    <div
      data-slot="carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label="Carousel"
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerEnter={() => (m.current.hover = true)}
      onPointerLeave={() => (m.current.hover = false)}
      onFocus={() => (m.current.hover = true)}
      onBlur={() => (m.current.hover = false)}
      className={cn('flex max-w-full flex-col gap-2.5 text-[var(--cr-fg)] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background', className)}
      style={{ width: round ? `calc(${typeof baseWidth === 'number' ? `${baseWidth}px` : baseWidth} * 0.8)` : baseWidth, borderRadius: panel, ...(THEME[theme] as CSSProperties), ...style }}
    >
      <div
        className={frame ? 'flex flex-col gap-2 overflow-hidden bg-[var(--cr-panel)] p-2.5 shadow-sm ring-1 ring-[var(--cr-line)]' : 'flex flex-col gap-2'}
        style={{ borderRadius: panel }}
      >
        <div
          ref={viewport}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          className={'grid touch-pan-y select-none [perspective:900px]'}
          style={{
            cursor: draggable && count > 1 ? 'grab' : undefined,
            paddingInline: peek / 2 + (frame ? 0 : 48),
            marginInline: frame ? 0 : -48,
            overflow: frame ? 'visible' : 'hidden',
            maskImage: frame ? undefined : 'linear-gradient(to right, transparent, #000 48px, #000 calc(100% - 48px), transparent)',
            WebkitMaskImage: frame ? undefined : 'linear-gradient(to right, transparent, #000 48px, #000 calc(100% - 48px), transparent)',
          }}
        >
          {items.map((raw, i) => {
            const item: CarouselItem | null =
              typeof raw === 'string' ? { image: raw } : raw && typeof raw === 'object' && !isValidElement(raw) && !Array.isArray(raw) ? (raw as CarouselItem) : null;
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
                className={'relative col-start-1 row-start-1 flex w-full flex-col justify-between overflow-hidden bg-[linear-gradient(to_bottom,var(--cr-card),var(--cr-card2))] ring-1 ring-inset ring-[var(--cr-line)] will-change-transform [backface-visibility:hidden]'}
                style={{
                  aspectRatio: round ? 1 : aspectRatio,
                  borderRadius: round ? '50%' : radius,
                  alignItems: round ? 'center' : undefined,
                  justifyContent: round ? 'center' : undefined,
                  textAlign: round ? 'center' : undefined,
                }}
              >
                {!item ? (
                  (raw as ReactNode)
                ) : (
                  <>
                    {item.image && (
                      <img src={item.image} alt={item.alt ?? ''} draggable={false} className={'pointer-events-none absolute inset-0 size-full object-cover'} />
                    )}
                    {item.image && (item.title || item.description) && (
                      <span aria-hidden className={'absolute inset-0 bg-[linear-gradient(to_top,rgb(0_0_0/0.7),transparent_65%)]'} />
                    )}
                    {item.icon ? (
                      <span className={'relative m-3.5 grid size-8 shrink-0 place-items-center rounded-full bg-[var(--cr-soft)] text-base'}>{item.icon}</span>
                    ) : (
                      <span />
                    )}
                    {(item.title || item.description) && (
                      <div className={'relative flex flex-col gap-1 p-3.5'} style={{ color: item.image ? '#fff' : undefined, paddingTop: round ? 0 : undefined }}>
                        {item.title && <p className={'m-0 text-[15px] font-semibold leading-snug'}>{item.title}</p>}
                        {item.description && !round && (
                          <p className={'m-0 text-xs leading-relaxed opacity-70'}>{item.description}</p>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
        {!round && controls}
      </div>
      {round && controls}
      <span aria-live="polite" className={'sr-only'}>
        {count > 0 ? `Slide ${active + 1} of ${count}` : ''}
      </span>
    </div>
  );
}
