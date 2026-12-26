'use client';

import { Children, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type PinStackCard = { title: string; description?: string; image?: string };

export type PinStackProps = {
  /** The cards to stack, usually PinStackItem elements. */
  children?: ReactNode;
  /** The gap between cards before they stack, in pixels; larger gaps mean more scrolling between cards. */
  itemDistance?: number;
  /** How far each card rests below the one before it in the stack, in pixels; 0 piles them exactly. */
  itemStackDistance?: number;
  /** Where the stack pins, from the top of the viewport or container: a number of pixels or a % string. */
  stackPosition?: number | string;
  /** How much a card shrinks for each card stacked on top of it. */
  itemScale?: number;
  /** The smallest a buried card can shrink to. */
  baseScale?: number;
  /** How much a card darkens for each card stacked on top of it, from 0 to 1. */
  dimAmount?: number;
  /** Blur added for each card stacked on top, in pixels. */
  blurAmount?: number;
  /** How far buried cards lean back in 3D, in degrees. */
  tiltAmount?: number;
  /** How far buried cards turn, alternating left and right like a loose pile, in degrees. */
  rotationAmount?: number;
  /** How long the finished stack stays pinned before it scrolls away, in pixels of scrolling. */
  holdDistance?: number;
  /** Glides mouse wheel scrolling; touch, keyboard and scrollbar scrolling stay native. */
  smoothScroll?: boolean;
  /** When scrolling stops near a card, glides it the rest of the way onto the stack. */
  snap?: boolean;
  /** Stacks the cards as the page scrolls instead of scrolling inside its own container. */
  useWindowScroll?: boolean;
  /** Called when the last card lands on the stack. */
  onStackComplete?: () => void;
  /** Cards from data, used when there are no children: a title, a line of text and an image. */
  items?: PinStackCard[];
  /** How cards behind the top one move: piled and shrunk, fanned like a hand, faded, tipped back, zoomed out, or lifted away. */
  variant?: 'stack' | 'deck' | 'fade' | 'flip' | 'zoom' | 'reveal';
  /** Viewport heights of scrolling for each card; 0 uses itemDistance. */
  scrollLength?: number;
  /** How many buried cards stay visible; deeper ones fade out. 0 keeps them all. */
  depth?: number;
  /** How much the wheel glide trails the scroll, from 0 for exact to 0.6 for slow. Needs smoothScroll. */
  smooth?: number;
  /** Viewing distance for the tilt of buried cards, in pixels. */
  perspective?: number;
  /** Corner radius of the cards, in pixels. */
  borderRadius?: number;
  /** Width of the cards in pixels; 0 fills the box. */
  cardWidth?: number;
  /** Height of the cards: pixels, or a fraction of the box height when 1 or less. 0 keeps each card's own height. */
  cardHeight?: number;
  /** Shows a progress bar along the edge. */
  showProgress?: boolean;
  /** Shows which card is on top, like 02 / 05. */
  showCounter?: boolean;
  /** Called with the index of the card on top whenever it changes. */
  onIndexChange?: (index: number) => void;
  className?: string;
};

export type PinStackItemProps = {
  /** What goes on the card. */
  children?: ReactNode;
  /** Extra class names for the card: its size, colors and content. */
  itemClassName?: string;
  /** Inline styles for the card. */
  style?: CSSProperties;
};

const S = {
  cover: 'absolute inset-0 size-full object-cover',
  caption: 'relative z-10 flex h-full flex-col justify-end rounded-[inherit] bg-gradient-to-t from-black/60 to-transparent p-6 text-white',
  heading: 'm-0 text-2xl font-semibold',
  text: 'm-0 mt-2 text-sm opacity-80',
  hud: 'pointer-events-none sticky top-[calc(100%-1.75rem)] z-[100] h-0',
  hudBox: 'absolute inset-x-0 top-0 flex items-center justify-center gap-3',
  count: 'text-xs tabular-nums text-muted-foreground',
  track: 'h-0.5 w-24 overflow-hidden rounded-full bg-border',
  fill: 'block size-full origin-left bg-foreground',
};

const len = (v: number | string, vh: number) => {
  if (typeof v === 'number') return v;
  const n = parseFloat(v);
  if (Number.isNaN(n)) return 0;
  return v.trim().endsWith('%') ? (n / 100) * vh : n;
};

/** One card of a PinStack. */
export function PinStackItem({ children, itemClassName, style }: PinStackItemProps) {
  return (
    <div
      data-slot="scroll-stack-item"
      className={cn('relative box-border h-[var(--ps-height,300px)] w-full overflow-hidden rounded-[var(--ps-radius,28px)] bg-card p-8 text-card-foreground shadow-[0_0_0_1px_var(--border),0_18px_40px_-18px_rgb(0_0_0/0.4)]', itemClassName)}
      style={style}
    >
      {children}
    </div>
  );
}

const scene = (i: number) => {
  const h = (i * 67 + 215) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 540" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h} 72% 52%)"/><stop offset=".65" stop-color="hsl(${(h + 40) % 360} 82% 74%)"/><stop offset="1" stop-color="hsl(${(h + 75) % 360} 88% 82%)"/></linearGradient></defs><rect width="1200" height="540" fill="url(#s)"/><circle cx="${880 - (i % 3) * 300}" cy="${130 + (i % 2) * 40}" r="54" fill="#fff" fill-opacity=".85"/><path d="M0 360Q300 270 600 340T1200 300V540H0Z" fill="hsl(${(h + 25) % 360} 48% 42%)"/><path d="M0 430Q340 350 680 410T1200 380V540H0Z" fill="hsl(${(h + 12) % 360} 54% 30%)"/><path d="M0 495Q400 430 740 480T1200 460V540H0Z" fill="hsl(${h} 58% 18%)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const DEFAULT_CARDS = ['Night field', 'The pier', 'Storm front', 'Clear noon', 'Dusk'].map((title, i) => (
  <PinStackItem key={title} style={{ padding: 0 }}>
    <img src={scene(i)} alt={title} draggable={false} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
  </PinStackItem>
));

/** Cards that pin and pile up as you scroll, each buried card shrinking, dimming and settling under the next. */
export function PinStack({
  children,
  itemDistance = 100,
  itemStackDistance = 24,
  stackPosition = '15%',
  itemScale = 0.05,
  baseScale = 0.8,
  dimAmount = 0.2,
  blurAmount = 0,
  tiltAmount = 0,
  rotationAmount = 0,
  holdDistance = 200,
  smoothScroll = true,
  snap = false,
  useWindowScroll = false,
  onStackComplete,
  items,
  variant = 'stack',
  scrollLength = 0,
  depth = 0,
  smooth = 0.16,
  perspective = 1200,
  borderRadius = 28,
  cardWidth = 0,
  cardHeight = 0,
  showProgress = false,
  showCounter = false,
  onIndexChange,
  className,
}: PinStackProps) {
  const fromItems = items?.map((card) => (
    <PinStackItem key={card.title}>
      {card.image && <img src={card.image} alt="" draggable={false} className={S.cover} />}
      <div className={card.image ? S.caption : undefined}>
        <h3 className={S.heading}>{card.title}</h3>
        {card.description && <p className={S.text}>{card.description}</p>}
      </div>
    </PinStackItem>
  ));
  const kids = Children.toArray(children ?? fromItems ?? DEFAULT_CARDS);
  const n = kids.length;
  const root = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const wraps = useRef<(HTMLDivElement | null)[]>([]);
  const faces = useRef<(HTMLDivElement | null)[]>([]);
  const [spacer, setSpacer] = useState(holdDistance);
  const [pad, setPad] = useState(0);
  const [view, setView] = useState(0);
  const [dists, setDists] = useState<number[]>([]);
  const counter = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const lastIndex = useRef(-1);
  const inPlace = variant === 'fade' || variant === 'flip' || variant === 'zoom' || variant === 'reveal';
  const step = inPlace ? 0 : itemStackDistance;
  const cfg = useRef({ itemDistance, itemStackDistance: step, stackPosition, itemScale, baseScale, dimAmount, blurAmount, tiltAmount, rotationAmount, holdDistance, useWindowScroll, snap, onStackComplete, n, variant, scrollLength, depth, smooth, perspective, onIndexChange });
  const lay = useRef({ tops: [] as number[], heights: [] as number[], dists: [] as number[], vh: 0 });
  const raf = useRef(0);
  const done = useRef(false);

  useEffect(() => {
    cfg.current = { itemDistance, itemStackDistance: step, stackPosition, itemScale, baseScale, dimAmount, blurAmount, tiltAmount, rotationAmount, holdDistance, useWindowScroll, snap, onStackComplete, n, variant, scrollLength, depth, smooth, perspective, onIndexChange };
  });

  const update = useCallback(() => {
    const el = root.current;
    const box = inner.current;
    const c = cfg.current;
    if (!el || !box) return;
    const { tops, heights, dists: gaps, vh } = lay.current;
    const offset = c.useWindowScroll ? box.getBoundingClientRect().top : -el.scrollTop;
    const stackTop = len(c.stackPosition, vh);
    const landed: number[] = [];
    const away: number[] = [];
    for (let j = 0; j < c.n; j++) {
      const rel = offset + (tops[j] ?? 0);
      const pin = stackTop + j * c.itemStackDistance;
      const travel = Math.max(1, (heights[j - 1] ?? 0) + (gaps[j - 1] ?? c.itemDistance) - c.itemStackDistance);
      away.push(j === 0 ? 0 : Math.max(0, rel - pin));
      landed.push(j === 0 ? 1 : Math.min(1, Math.max(0, 1 - (rel - pin) / travel)));
    }
    for (let i = 0; i < c.n; i++) {
      const face = faces.current[i];
      if (!face) continue;
      let buried = 0;
      for (let j = i + 1; j < c.n; j++) buried += landed[j];
      const near = Math.min(1, buried);
      const scale = Math.max(c.baseScale, 1 - c.itemScale * buried);
      const turn = (i % 2 ? -1 : 1) * c.rotationAmount * near;
      const blur = c.blurAmount * buried;
      const dim = Math.max(0.05, 1 - c.dimAmount * buried);
      let move = '';
      let fade = 1;
      let size = scale;
      let lean = c.tiltAmount * near;
      const spin = turn;
      let clip = '';
      const own = landed[i];
      if (c.variant === 'deck') lean += near * 16;
      else if (c.variant !== 'stack') {
        move = `translateY(${(-away[i]).toFixed(1)}px) `;
        const inc = 1 - own;
        if (c.variant === 'fade') {
          fade = own * (1 - near);
          size = scale * (1 + inc * 0.05);
        } else if (c.variant === 'zoom') {
          fade = own * (1 - near);
          size = (1 + near * 0.25) * (0.6 + 0.4 * own);
        } else if (c.variant === 'flip') {
          fade = own * (1 - near);
          lean = near * 70 - inc * 80;
        } else {
          clip = `inset(${(inc * 100).toFixed(2)}% 0 0 0)`;
        }
      }
      if (c.depth > 0) fade = Math.min(fade, Math.max(0, Math.min(1, c.depth + 1 - buried)));
      face.style.clipPath = clip;
      face.style.opacity = fade < 0.999 ? fade.toFixed(3) : '';
      face.style.transform = `${move}perspective(${c.perspective}px) rotateX(${lean.toFixed(2)}deg) rotate(${spin.toFixed(2)}deg) scale(${size.toFixed(4)})`;
      face.style.filter = `${dim < 0.999 ? `brightness(${dim.toFixed(3)})` : ''} ${blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : ''}`.trim();
    }
    let index = 0;
    for (let j = 1; j < c.n; j++) if (landed[j] >= 0.5) index = j;
    if (counter.current) counter.current.textContent = `${String(index + 1).padStart(2, '0')} / ${String(c.n).padStart(2, '0')}`;
    if (bar.current) bar.current.style.transform = `scaleX(${c.n > 1 ? (landed.reduce((sum, v, j) => sum + (j ? v : 0), 0) / (c.n - 1)).toFixed(4) : 1})`;
    if (index !== lastIndex.current) {
      if (lastIndex.current >= 0) c.onIndexChange?.(index);
      lastIndex.current = index;
    }
    const complete = c.n > 0 && landed[c.n - 1] >= 0.999;
    if (complete && !done.current) c.onStackComplete?.();
    done.current = complete;
  }, []);

  const measure = useCallback(() => {
    const el = root.current;
    const c = cfg.current;
    if (!el) return;
    const vh = c.useWindowScroll ? window.innerHeight : el.clientHeight;
    const heights = Array.from({ length: c.n }, (_, i) => wraps.current[i]?.offsetHeight ?? 0);
    const stackTop = len(c.stackPosition, vh);
    const gaps = heights.map((h) => (c.scrollLength > 0 ? Math.max(0, Math.round(c.scrollLength * vh - h)) : c.itemDistance));
    const tops: number[] = [];
    let y = stackTop;
    heights.forEach((h, i) => {
      tops.push(y);
      y += h + gaps[i]!;
    });
    lay.current = { tops, heights, dists: gaps, vh };
    setView(vh);
    setDists((prev) => (prev.length === gaps.length && prev.every((v, i) => v === gaps[i]) ? prev : gaps));
    const last = Math.max(0, c.n - 1);
    const pin = stackTop + last * c.itemStackDistance;
    setPad(Math.round(stackTop));
    setSpacer(Math.max(0, Math.round(vh - (heights[last] ?? 0) - pin)) + c.holdDistance);
    update();
  }, [update]);

  useEffect(() => {
    measure();
  }, [measure, n, itemDistance, step, stackPosition, itemScale, baseScale, dimAmount, blurAmount, tiltAmount, rotationAmount, holdDistance, useWindowScroll, variant, depth, perspective, scrollLength, cardHeight, cardWidth]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const getTop = () => (useWindowScroll ? window.scrollY : el.scrollTop);
    const setTop = (y: number) => (useWindowScroll ? window.scrollTo(0, y) : (el.scrollTop = y));
    const maxTop = () => (useWindowScroll ? document.documentElement.scrollHeight - window.innerHeight : el.scrollHeight - el.clientHeight);
    const glide = { target: 0, raf: 0, on: false };
    let idle = 0;

    const run = () => {
      const top = getTop();
      const next = top + (glide.target - top) * (smooth > 0 ? Math.min(1, Math.max(0.02, (0.14 * 0.16) / smooth)) : 1);
      if (Math.abs(glide.target - top) < 0.6) {
        setTop(glide.target);
        glide.on = false;
        glide.raf = 0;
        return;
      }
      setTop(next);
      glide.raf = requestAnimationFrame(run);
    };
    const glideTo = (y: number) => {
      glide.target = Math.min(maxTop(), Math.max(0, y));
      if (!glide.on) {
        glide.on = true;
        glide.raf = requestAnimationFrame(run);
      }
    };
    const settle = () => {
      const c = cfg.current;
      if (!c.snap || glide.on) return;
      const { tops, heights, dists: gaps, vh } = lay.current;
      const stackTop = len(c.stackPosition, vh);
      const base = useWindowScroll ? window.scrollY + (inner.current?.getBoundingClientRect().top ?? 0) : 0;
      const top = getTop();
      for (let j = 1; j < c.n; j++) {
        const at = base + tops[j] - (stackTop + j * c.itemStackDistance);
        const reach = ((heights[j - 1] ?? 0) + (gaps[j - 1] ?? c.itemDistance)) * 0.4;
        if (Math.abs(top - at) > 1 && Math.abs(top - at) < reach) {
          if (still) setTop(at);
          else glideTo(at);
          return;
        }
      }
    };
    const onScroll = () => {
      if (!raf.current) {
        raf.current = requestAnimationFrame(() => {
          raf.current = 0;
          update();
        });
      }
      clearTimeout(idle);
      idle = window.setTimeout(settle, 140);
    };
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      const from = glide.on ? glide.target : getTop();
      const to = Math.min(maxTop(), Math.max(0, from + e.deltaY * (e.deltaMode === 1 ? 32 : 1)));
      if (Math.abs(to - getTop()) < 1 && !glide.on) return;
      e.preventDefault();
      glideTo(to);
    };
    const target: HTMLElement | Window = useWindowScroll ? window : el;
    target.addEventListener('scroll', onScroll, { passive: true });
    if (smoothScroll && !still) (target as HTMLElement).addEventListener('wheel', onWheel as EventListener, { passive: false });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    wraps.current.forEach((w) => w && ro.observe(w));
    window.addEventListener('resize', measure);
    return () => {
      target.removeEventListener('scroll', onScroll);
      (target as HTMLElement).removeEventListener('wheel', onWheel as EventListener);
      window.removeEventListener('resize', measure);
      ro.disconnect();
      clearTimeout(idle);
      cancelAnimationFrame(glide.raf);
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [useWindowScroll, smoothScroll, smooth, update, measure, n]);

  const pin = typeof stackPosition === 'number' ? `${stackPosition}px` : stackPosition.trim().endsWith('%') ? stackPosition : `${parseFloat(stackPosition) || 0}px`;

  return (
    <div
      ref={root}
      data-slot="pin-stack"
      tabIndex={useWindowScroll ? undefined : 0}
      style={{ '--ps-radius': `${borderRadius}px`, ...(cardHeight > 0 ? { '--ps-height': `${cardHeight <= 1 ? Math.round(cardHeight * (view || 500)) : cardHeight}px` } : null) } as CSSProperties}
      className={cn(useWindowScroll ? 'relative w-full' : 'relative h-[500px] w-full overflow-y-auto overscroll-contain outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-[var(--ring)] [scrollbar-width:none]', className)}
    >
      {(showProgress || showCounter) && (
        <div aria-hidden className={S.hud}>
          <div className={S.hudBox}>
            {showCounter && <span ref={counter} className={S.count} />}
            {showProgress && (
              <span className={S.track}>
                <span ref={bar} className={S.fill} />
              </span>
            )}
          </div>
        </div>
      )}
      <div ref={inner} className={'relative px-[6%]'} style={{ paddingTop: pad }}>
        {kids.map((child, i) => (
          <div
            key={i}
            ref={(el) => {
              wraps.current[i] = el;
            }}
            className={'sticky'}
            style={{
              top: `calc(${useWindowScroll && pin.endsWith('%') ? `${parseFloat(pin)}vh` : pin} + ${i * step}px)`,
              marginBottom: i < n - 1 ? (dists[i] ?? itemDistance) : 0,
              zIndex: i + 1,
              ...(cardWidth > 0 ? { maxWidth: cardWidth, marginInline: 'auto' } : null),
            }}
          >
            <div
              ref={(el) => {
                faces.current[i] = el;
              }}
              className={'origin-top will-change-transform'}
            >
              {child}
            </div>
          </div>
        ))}
        <div aria-hidden className={'pointer-events-none'} style={{ height: spacer }} />
      </div>
    </div>
  );
}
