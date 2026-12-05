'use client';

import { Children, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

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
      className={cn('relative box-border h-[300px] w-full overflow-hidden rounded-[28px] bg-card p-8 text-card-foreground shadow-[0_0_0_1px_var(--border),0_18px_40px_-18px_rgb(0_0_0/0.4)]', itemClassName)}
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
  className,
}: PinStackProps) {
  const kids = Children.toArray(children ?? DEFAULT_CARDS);
  const n = kids.length;
  const root = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const wraps = useRef<(HTMLDivElement | null)[]>([]);
  const faces = useRef<(HTMLDivElement | null)[]>([]);
  const [spacer, setSpacer] = useState(holdDistance);
  const [pad, setPad] = useState(0);
  const cfg = useRef({ itemDistance, itemStackDistance, stackPosition, itemScale, baseScale, dimAmount, blurAmount, tiltAmount, rotationAmount, holdDistance, useWindowScroll, snap, onStackComplete, n });
  const lay = useRef({ tops: [] as number[], heights: [] as number[], vh: 0 });
  const raf = useRef(0);
  const done = useRef(false);

  useEffect(() => {
    cfg.current = { itemDistance, itemStackDistance, stackPosition, itemScale, baseScale, dimAmount, blurAmount, tiltAmount, rotationAmount, holdDistance, useWindowScroll, snap, onStackComplete, n };
  });

  const update = useCallback(() => {
    const el = root.current;
    const box = inner.current;
    const c = cfg.current;
    if (!el || !box) return;
    const { tops, heights, vh } = lay.current;
    const offset = c.useWindowScroll ? box.getBoundingClientRect().top : -el.scrollTop;
    const stackTop = len(c.stackPosition, vh);
    const landed: number[] = [];
    for (let j = 0; j < c.n; j++) {
      const rel = offset + (tops[j] ?? 0);
      const pin = stackTop + j * c.itemStackDistance;
      const travel = Math.max(1, (heights[j - 1] ?? 0) + c.itemDistance - c.itemStackDistance);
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
      face.style.transform = `perspective(1200px) rotateX(${(c.tiltAmount * near).toFixed(2)}deg) rotate(${turn.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
      face.style.filter = `${dim < 0.999 ? `brightness(${dim.toFixed(3)})` : ''} ${blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : ''}`.trim();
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
    const tops: number[] = [];
    let y = stackTop;
    heights.forEach((h) => {
      tops.push(y);
      y += h + c.itemDistance;
    });
    lay.current = { tops, heights, vh };
    const last = Math.max(0, c.n - 1);
    const pin = stackTop + last * c.itemStackDistance;
    setPad(Math.round(stackTop));
    setSpacer(Math.max(0, Math.round(vh - (heights[last] ?? 0) - pin)) + c.holdDistance);
    update();
  }, [update]);

  useEffect(() => {
    measure();
  }, [measure, n, itemDistance, itemStackDistance, stackPosition, itemScale, baseScale, dimAmount, blurAmount, tiltAmount, rotationAmount, holdDistance, useWindowScroll]);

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
      const next = top + (glide.target - top) * 0.14;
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
      const { tops, heights, vh } = lay.current;
      const stackTop = len(c.stackPosition, vh);
      const base = useWindowScroll ? window.scrollY + (inner.current?.getBoundingClientRect().top ?? 0) : 0;
      const top = getTop();
      for (let j = 1; j < c.n; j++) {
        const at = base + tops[j] - (stackTop + j * c.itemStackDistance);
        const reach = ((heights[j - 1] ?? 0) + c.itemDistance) * 0.4;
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
  }, [useWindowScroll, smoothScroll, update, measure, n]);

  const pin = typeof stackPosition === 'number' ? `${stackPosition}px` : stackPosition.trim().endsWith('%') ? stackPosition : `${parseFloat(stackPosition) || 0}px`;

  return (
    <div
      ref={root}
      data-slot="pin-stack"
      tabIndex={useWindowScroll ? undefined : 0}
      className={cn(useWindowScroll ? 'relative w-full' : 'relative h-[500px] w-full overflow-y-auto overscroll-contain outline-none [scrollbar-width:none]', className)}
    >
      <div ref={inner} className={'relative px-[6%]'} style={{ paddingTop: pad }}>
        {kids.map((child, i) => (
          <div
            key={i}
            ref={(el) => {
              wraps.current[i] = el;
            }}
            className={'sticky'}
            style={{
              top: `calc(${useWindowScroll && pin.endsWith('%') ? `${parseFloat(pin)}vh` : pin} + ${i * itemStackDistance}px)`,
              marginBottom: i < n - 1 ? itemDistance : 0,
              zIndex: i + 1,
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
