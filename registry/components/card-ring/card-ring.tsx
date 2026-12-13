'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export type CardRingCard = { id: string | number; content?: ReactNode; background?: string; image?: string; alt?: string };

export type CardRingProps = {
  /** The cards; they repeat or are cut so the ring holds count cards. */
  cards?: CardRingCard[];
  /** How many cards sit on the ring. */
  count?: number;
  /** Radius of the ring in pixels. */
  radius?: number;
  /** Seconds one full turn takes. */
  duration?: number;
  /** Card width in pixels. */
  cardWidth?: number;
  /** Card height in pixels. */
  cardHeight?: number;
  /** Pause rotation when hovering over the component */
  pauseOnHover?: boolean;
  /** Turn the other way. */
  reverse?: boolean;
  /** Enable drag to rotate the circle */
  draggable?: boolean;
  /** Turn on its own. */
  autoPlay?: boolean;
  /** Callback when a card is clicked */
  onCardClick?: (card: CardRingCard, index: number) => void;
  /** Enable mouse wheel to control rotation */
  mouseWheel?: boolean;
  className?: string;
  /** Class for every card. */
  cardClassName?: string;
  /** Angle in degrees the ring starts at. */
  initialRotation?: number;
};

const swatch = (i: number) => {
  const hue = (i * 37 + 190) % 360;
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 190"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 60% 72%)"/><stop offset="1" stop-color="hsl(${(hue + 50) % 360} 55% 40%)"/></linearGradient></defs><rect width="160" height="190" fill="url(#g)"/></svg>`,
  )}`;
};
const DEFAULT_CARDS: CardRingCard[] = Array.from({ length: 10 }, (_, i) => ({ id: i, image: swatch(i), alt: `Card ${i + 1}`, content: i + 1 }));

const S = {
  root: 'relative h-[500px] w-full touch-pan-y select-none overflow-hidden data-[draggable=true]:cursor-grab data-[draggable=true]:active:cursor-grabbing',
  card: 'absolute left-0 top-0 grid appearance-none place-items-center overflow-hidden rounded-xl border border-white/10 bg-[var(--muted)] p-0 shadow-lg backdrop-blur-sm will-change-transform',
  image: 'pointer-events-none absolute inset-0 block size-full max-w-none object-cover',
  content: 'relative text-6xl font-semibold text-white [text-shadow:0_2px_16px_rgba(0,0,0,0.35)]',
};

export function CardRing({
  cards = DEFAULT_CARDS,
  count = 10,
  radius = 360,
  duration = 20,
  cardWidth = 160,
  cardHeight = 190,
  pauseOnHover = true,
  reverse = false,
  draggable = false,
  autoPlay = true,
  onCardClick,
  mouseWheel = false,
  className,
  cardClassName,
  initialRotation = 0,
}: CardRingProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const clickRef = useRef(onCardClick);
  const base = cards.length ? cards : DEFAULT_CARDS;
  const n = Math.max(1, Math.round(count));
  const list = Array.from({ length: n }, (_, i) => base[i % base.length]);

  useEffect(() => {
    clickRef.current = onCardClick;
  }, [onCardClick]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = 360 / n;
    let rot = initialRotation;
    let boost = 0;
    let snap: number | null = null;
    let hover = false;
    let dragging = false;
    let moved = 0;
    let lastX = 0;
    let lastT = 0;
    let W = root.clientWidth;
    let H = root.clientHeight;
    let raf = 0;
    let prev = performance.now();

    const place = () => {
      const cx = W / 2;
      const cy = H / 2 + 0.3 * (2 * radius + cardHeight);
      for (let i = 0; i < n; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        const a = rot + i * step;
        const r = (a * Math.PI) / 180;
        const x = cx + radius * Math.sin(r) - cardWidth / 2;
        const y = cy - radius * Math.cos(r) - cardHeight / 2;
        el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${a.toFixed(2)}deg)`;
      }
    };
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      if (snap !== null) {
        rot += (snap - rot) * (1 - Math.pow(0.001, dt));
        if (Math.abs(snap - rot) < 0.05) {
          rot = snap;
          snap = null;
        }
      } else if (!dragging) {
        const base = autoPlay && !reduce && !(pauseOnHover && hover) ? (360 / Math.max(1, duration)) * (reverse ? -1 : 1) : 0;
        rot += (base + boost) * dt;
        boost *= Math.pow(0.04, dt);
        if (Math.abs(boost) < 0.05) boost = 0;
      }
      place();
      raf = requestAnimationFrame(tick);
    };
    const onDown = (e: PointerEvent) => {
      if (!draggable || (e.pointerType === 'mouse' && e.button !== 0)) return;
      dragging = true;
      moved = 0;
      snap = null;
      boost = 0;
      lastX = e.clientX;
      lastT = e.timeStamp;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dt = Math.max(1, e.timeStamp - lastT);
      moved += Math.abs(dx);
      if (moved > 6 && !root.hasPointerCapture(e.pointerId)) root.setPointerCapture(e.pointerId);
      rot += dx * 0.25;
      boost = boost * 0.5 + ((dx * 0.25) / dt) * 1000 * 0.5;
      lastX = e.clientX;
      lastT = e.timeStamp;
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (e.timeStamp - lastT > 90) boost = 0;
    };
    const onClickCapture = (e: MouseEvent) => {
      if (moved > 6) {
        e.stopPropagation();
        e.preventDefault();
      }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      snap = null;
      boost += (e.deltaY + e.deltaX) * 0.35;
      boost = Math.max(-400, Math.min(400, boost));
    };
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') hover = true;
    };
    const onLeave = () => {
      hover = false;
    };
    const ro = new ResizeObserver(() => {
      W = root.clientWidth;
      H = root.clientHeight;
    });
    ro.observe(root);
    root.addEventListener('pointerdown', onDown);
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerup', onUp);
    root.addEventListener('pointercancel', onUp);
    root.addEventListener('click', onClickCapture, true);
    root.addEventListener('pointerenter', onEnter);
    root.addEventListener('pointerleave', onLeave);
    if (mouseWheel) root.addEventListener('wheel', onWheel, { passive: false });
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerup', onUp);
      root.removeEventListener('pointercancel', onUp);
      root.removeEventListener('click', onClickCapture, true);
      root.removeEventListener('pointerenter', onEnter);
      root.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('wheel', onWheel);
    };
  }, [n, radius, duration, cardWidth, cardHeight, pauseOnHover, reverse, draggable, autoPlay, mouseWheel, initialRotation]);

  return (
    <div ref={rootRef} data-slot="card-ring" data-draggable={draggable} role="group" aria-roledescription="carousel" aria-label="Card ring" className={`${S.root} ${className ?? ''}`}>
      {list.map((card, i) => {
        const inner = (
          <>
            {card.image ? <img src={card.image} alt={card.alt ?? ''} draggable={false} className={S.image} /> : null}
            {card.content !== undefined ? <span className={S.content}>{card.content}</span> : null}
          </>
        );
        const props = {
          className: `${S.card} ${cardClassName ?? ''}`,
          style: { width: cardWidth, height: cardHeight, background: card.background },
        };
        return onCardClick ? (
          <button
            key={i}
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
            type="button"
            onClick={() => clickRef.current?.(card, i)}
            {...props}
          >
            {inner}
          </button>
        ) : (
          <div
            key={i}
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
            {...props}
          >
            {inner}
          </div>
        );
      })}
    </div>
  );
}
