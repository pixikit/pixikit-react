'use client';

import { Children, isValidElement, useCallback, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type HTMLAttributes, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref } from 'react';
import { cn } from '@/lib/utils';

export type CardShuffleProps = {
  /** Cards to show when no children are passed. Each item takes title, image, icon and alt. */
  items?: CardShuffleItem[];
  /** Your own cards. Wrap each one in the exported Card to get the matching tile style. */
  children?: ReactNode;
  /** Width of each card, in px. */
  width?: number;
  /** Height of each card, in px. */
  height?: number;
  /** Horizontal step between stacked cards, in px. */
  cardDistance?: number;
  /** Vertical step between stacked cards, in px. */
  verticalDistance?: number;
  /** How far back each card sits, in px. More depth makes the cards behind smaller. */
  depth?: number;
  /** Slant of the cards, in degrees. */
  skewAmount?: number;
  /** How many cards show in the stack. Extra cards wait hidden at the back. */
  visibleCards?: number;
  /** Time between swaps, in ms. */
  delay?: number;
  /** Sends the front card to the back on a timer. */
  autoplay?: boolean;
  /** Pauses the timer while the cursor is over a card. */
  pauseOnHover?: boolean;
  /** Lets people drag or fling the front card to send it to the back. */
  draggable?: boolean;
  /** Speed of the swap animation. */
  speed?: number;
  /** How much the cards overshoot as they settle, from 0 to 1. */
  bounce?: number;
  /** How much the stack shifts in depth as the cursor moves, from 0 to 1. */
  parallax?: number;
  /** How much the stack fans out while hovered. */
  hoverSpread?: number;
  /** How much the cards behind fade back, from 0 to 1. */
  dim?: number;
  /** Corner radius of the cards, in px. */
  cardRadius?: number;
  /** Fans the cards out from the front one on mount. */
  intro?: boolean;
  /** Color theme of the cards. */
  theme?: 'dark' | 'light';
  /** Called when a card is clicked. Clicking a card behind also brings it to the front. */
  onCardClick?: (index: number) => void;
  /** Called with the index of the new front card after each swap. */
  onChange?: (index: number) => void;
  /** Call next() or prev() to swap from your own controls. */
  ref?: Ref<CardShuffleHandle>;
  /** Elastic settles with the bounce above; linear moves the cards without any overshoot. */
  easing?: 'elastic' | 'linear';
  /** Extra class names for the container. */
  className?: string;
};

const S = {
  root: 'relative touch-pan-y select-none [perspective:900px]',
  card: 'absolute bottom-0 left-0 overflow-hidden outline-none [transform-style:preserve-3d] focus-visible:ring-2 focus-visible:ring-ring',
  tile: 'flex size-full flex-col',
};

export type CardShuffleItem = { title: string; image?: string; icon?: ReactNode; alt?: string };
export type CardShuffleHandle = { next: () => void; prev: () => void };

const night = (sky: string, glow: string, land: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 460 300' preserveAspectRatio='xMidYMid slice'><defs><linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop stop-color='${sky}'/><stop offset='1' stop-color='${glow}'/></linearGradient></defs><rect width='460' height='300' fill='url(#s)'/><circle cx='372' cy='86' r='11' fill='#f8fafc'/><circle cx='372' cy='86' r='30' fill='#f8fafc' opacity='.12'/><path d='M0 210c90-22 180-10 260-2s140 4 200-10v102H0z' fill='${land}'/><rect x='228' y='120' width='3' height='92' fill='#0b1020'/></svg>`,
  )}`;
const dot = (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
    <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
  </svg>
);
const SAMPLE: CardShuffleItem[] = [
  { title: 'Moonrise', image: night('#0b1f5c', '#12357f', '#5d6f1e'), icon: dot, alt: 'A moon over a field at night' },
  { title: 'Dusk', image: night('#b98fc9', '#f0a9b8', '#2f6f8f'), icon: dot, alt: 'A pink sky at dusk' },
  { title: 'Pink drift', image: night('#3b2a5c', '#c77a9a', '#2a2338'), icon: dot, alt: 'Pink clouds drifting' },
  { title: 'Blue hour', image: night('#0a1a47', '#274a8f', '#101a33'), icon: dot, alt: 'A deep blue evening sky' },
];

/** The tile each card uses: pass it as a child of CardShuffle for the matching style. */
export function Card({ className, style, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={className} style={{ width: '100%', height: '100%', boxSizing: 'border-box', padding: 10, ...style }}>
      {children}
    </div>
  );
}

/** A slanted stack of cards in depth; the front one drops away and returns at the back. */
export function CardShuffle({
  items,
  children,
  width = 460,
  height = 340,
  cardDistance = 60,
  verticalDistance = 70,
  depth = 90,
  skewAmount = 6,
  visibleCards = 4,
  delay = 4000,
  autoplay = true,
  pauseOnHover = true,
  draggable = true,
  speed = 1,
  bounce = 0.35,
  parallax = 0.5,
  hoverSpread = 0.12,
  dim = 0.5,
  cardRadius = 18,
  intro = true,
  theme = 'dark',
  onCardClick,
  onChange,
  ref,
  easing = 'elastic',
  className = '',
}: CardShuffleProps) {
  const root = useRef<HTMLDivElement>(null);
  const kids = Children.toArray(children).filter(isValidElement);
  const tiles: ReactNode[] = kids.length
    ? kids
    : (items?.length ? items : SAMPLE).map((item) => (
        <Card key={item.title}>
          <div className={S.tile}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 6px 12px', fontSize: 14, fontWeight: 600 }}>
              {item.icon}
              {item.title}
            </div>
            {item.image && <img src={item.image} alt={item.alt ?? item.title} draggable={false} style={{ flex: 1, minHeight: 0, width: '100%', objectFit: 'cover', borderRadius: Math.max(0, cardRadius - 8), display: 'block' }} />}
          </div>
        </Card>
      ));
  const count = tiles.length;
  const [order, setOrder] = useState<number[]>(() => tiles.map((_, i) => i));
  const [dropping, setDropping] = useState(-1);
  const [rising, setRising] = useState(-1);
  const [fanned, setFanned] = useState(!intro);
  const [hover, setHover] = useState(false);
  const seq = order.length === count ? order : tiles.map((_, i) => i);
  const busy = useRef(false);
  const over = useRef(false);
  const hold = useRef({ id: -1, x: 0, y: 0, k: 1, moved: false, t: 0, v: 0, el: null as HTMLElement | null });
  const notify = useRef(onChange);
  useEffect(() => {
    notify.current = onChange;
  }, [onChange]);
  const dur = 0.6 / Math.max(0.1, speed);
  const still = useRef(false);

  const next = useCallback(() => {
    if (busy.current || count < 2) return;
    busy.current = true;
    const lead = seq[0];
    const quick = still.current;
    setDropping(lead);
    window.setTimeout(
      () => {
        setRising(lead);
        setDropping(-1);
        setOrder((prev) => {
          const now = prev.length === count ? prev : Array.from({ length: count }, (_, i) => i);
          const out = [...now.slice(1), now[0]];
          notify.current?.(out[0]);
          return out;
        });
        window.setTimeout(() => setRising(-1), 40);
        window.setTimeout(() => (busy.current = false), dur * 600);
      },
      quick ? 0 : dur * 620,
    );
  }, [count, dur, seq]);

  const prev = useCallback(() => {
    if (busy.current || count < 2) return;
    busy.current = true;
    setOrder((now) => {
      const base = now.length === count ? now : Array.from({ length: count }, (_, i) => i);
      const out = [base[base.length - 1], ...base.slice(0, -1)];
      notify.current?.(out[0]);
      return out;
    });
    window.setTimeout(() => (busy.current = false), dur * 700);
  }, [count, dur]);

  useImperativeHandle(ref, () => ({ next, prev }), [next, prev]);

  useEffect(() => {
    still.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => setFanned(true), 80);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!autoplay || count < 2) return;
    const timer = window.setInterval(() => {
      if ((pauseOnHover && over.current) || hold.current.id >= 0 || document.hidden) return;
      next();
    }, Math.max(400, delay));
    return () => window.clearInterval(timer);
  }, [autoplay, delay, pauseOnHover, count, next]);

  const track = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = root.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    el.style.setProperty('--pk-px', (((event.clientX - box.left) / (box.width || 1)) * 2 - 1).toFixed(3));
    el.style.setProperty('--pk-py', (((event.clientY - box.top) / (box.height || 1)) * 2 - 1).toFixed(3));
  };
  const down = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggable || busy.current) return;
    const host = root.current;
    const k = (host ? host.getBoundingClientRect().width / (host.offsetWidth || 1) : 1) || 1;
    hold.current = { id: event.pointerId, x: event.clientX, y: event.clientY, k, moved: false, t: performance.now(), v: 0, el: event.currentTarget };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    const h = hold.current;
    if (h.id !== event.pointerId || !h.el) return;
    const dx = (event.clientX - h.x) / h.k;
    const dy = (event.clientY - h.y) / h.k;
    if (Math.hypot(dx, dy) < 5 && !h.moved) return;
    h.moved = true;
    const now = performance.now();
    h.v = Math.hypot(event.movementX, event.movementY) / Math.max(1, now - h.t);
    h.t = now;
    h.el.style.transition = 'none';
    h.el.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`;
    h.el.style.rotate = `${(dx / 30).toFixed(2)}deg`;
  };
  const up = (event: ReactPointerEvent<HTMLDivElement>, index: number) => {
    const h = hold.current;
    if (h.id !== event.pointerId || !h.el) return;
    const far = Math.hypot(event.clientX - h.x, event.clientY - h.y) / h.k;
    const el = h.el;
    hold.current = { ...h, id: -1, el: null };
    el.style.transition = '';
    el.style.translate = '';
    el.style.rotate = '';
    if (!h.moved) return;
    el.dataset.dragged = '1';
    window.setTimeout(() => delete el.dataset.dragged, 0);
    if (far > 80 || h.v > 0.8) next();
    void index;
  };

  const shown = Math.max(1, Math.min(visibleCards, count));
  const dark = theme === 'dark';
  const ease = easing === 'linear' ? 'cubic-bezier(0.4, 0, 0.2, 1)' : `cubic-bezier(0.34, ${(1 + bounce * 1.3).toFixed(2)}, 0.64, 1)`;
  const fan = hover ? 1 + hoverSpread : 1;

  const pose = (slot: number, id: number): CSSProperties => {
    const j = fanned ? Math.min(slot, shown - 1) : 0;
    const fall = dropping === id || rising === id;
    const x = `calc(${(j * cardDistance * fan).toFixed(1)}px + var(--pk-px, 0) * ${(j * parallax * 10).toFixed(2)}px)`;
    const y = `calc(${(-j * verticalDistance * fan + (fall ? height * 1.25 : 0)).toFixed(1)}px + var(--pk-py, 0) * ${(j * parallax * 8).toFixed(2)}px)`;
    return {
      transform: `translate3d(${x}, ${y}, ${(-j * depth * 1.5).toFixed(1)}px) skewY(${skewAmount}deg)`,
      opacity: slot < shown && rising !== id ? 1 : 0,
      filter: j ? `brightness(${(1 - (j / Math.max(1, shown - 1)) * dim * 0.55).toFixed(3)})` : undefined,
      zIndex: dropping === id ? count + 1 : count - slot,
      transition: rising === id ? 'none' : `transform ${dropping === id ? dur * 0.62 : dur}s ${dropping === id ? 'cubic-bezier(0.5, 0, 0.9, 0.4)' : ease}, opacity ${dur * 0.4}s ease, filter ${dur}s ease`,
    };
  };

  return (
    <div
      ref={root}
      data-slot="card-shuffle"
      data-theme={theme}
      className={cn(S.root, className)}
      style={{ width: width + (shown - 1) * cardDistance, height: height + (shown - 1) * verticalDistance + Math.abs(Math.tan((skewAmount * Math.PI) / 180)) * width, maxWidth: '100%' }}
      onPointerMove={track}
      onPointerEnter={() => {
        over.current = true;
        setHover(true);
      }}
      onPointerLeave={() => {
        over.current = false;
        setHover(false);
        root.current?.style.setProperty('--pk-px', '0');
        root.current?.style.setProperty('--pk-py', '0');
      }}
    >
      {tiles.map((tile, id) => {
        const slot = seq.indexOf(id);
        const front = slot === 0;
        return (
          <div
            key={id}
            role="button"
            tabIndex={slot < shown ? 0 : -1}
            aria-label={front ? 'Front card' : `Bring card ${id + 1} to the front`}
            className={S.card}
            onPointerDown={front ? down : undefined}
            onPointerMove={front ? move : undefined}
            onPointerUp={front ? (event) => up(event, id) : undefined}
            onPointerCancel={front ? (event) => up(event, id) : undefined}
            onClick={(event) => {
              if (event.currentTarget.dataset.dragged) return;
              onCardClick?.(id);
              if (front || busy.current) return;
              setOrder((now) => {
                const base = now.length === count ? now : Array.from({ length: count }, (_, i) => i);
                const at = base.indexOf(id);
                const out = [...base.slice(at), ...base.slice(0, at)];
                notify.current?.(out[0]);
                return out;
              });
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                event.currentTarget.click();
              } else if (event.key === 'ArrowRight') next();
              else if (event.key === 'ArrowLeft') prev();
            }}
            style={{
              width,
              height,
              borderRadius: cardRadius,
              color: dark ? '#f4f4f5' : '#18181b',
              background: dark ? '#2b2a33' : '#ffffff',
              border: `1px solid ${dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)'}`,
              boxShadow: dark ? '0 24px 50px -20px rgba(0,0,0,0.7)' : '0 24px 50px -24px rgba(0,0,0,0.35)',
              cursor: front && draggable ? 'grab' : 'pointer',
              willChange: 'transform',
              touchAction: front && draggable ? 'none' : undefined,
              ...pose(slot, id),
            }}
          >
            {tile}
          </div>
        );
      })}
    </div>
  );
}
