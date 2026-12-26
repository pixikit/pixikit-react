'use client';

import { isValidElement, useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type CardStackProps = {
  /** The cards in the stack, top first. Images fill the card automatically, any other content works too. */
  cards?: ReactNode[];
  /** How the cards behind sit. Fan tilts them out from a corner, cascade offsets them diagonally, deck stacks them upward and pile scatters them like loose photos. */
  layout?: 'fan' | 'cascade' | 'deck' | 'pile';
  /** How many cards show, counting the top one. The rest wait hidden at the back. */
  visible?: number;
  /** How far the cards behind fan, offset or scatter, from 0 for a neat stack to 1 for a wide one. */
  spread?: number;
  /** How much smaller and darker each card behind gets, from 0 for none to 1 for a strong recede. */
  depth?: number;
  /** Corner radius of the cards in pixels. */
  radius?: number;
  /** Width of a border around each card in pixels, like the edge of a printed photo. */
  frame?: number;
  /** Color of the frame around each card. */
  frameColor?: string;
  /** Gives every card a soft drop shadow. */
  shadow?: boolean;
  /** How far the top card leans in 3D while it is dragged, in degrees. It tilts around the point you hold and leans into fast moves. Use 0 to keep it flat. */
  tilt?: number;
  /** How far in pixels the top card has to be dragged before it goes to the back. A quick flick works too. */
  threshold?: number;
  /** Speed of every animation, from 0.5 for slow and soft to 2 for fast and snappy. */
  speed?: number;
  /** Clicking the top card also sends it to the back. */
  sendToBackOnClick?: boolean;
  /** Cycles through the cards on its own. */
  autoplay?: boolean;
  /** Time in milliseconds between automatic cycles. */
  autoplayDelay?: number;
  /** Pauses autoplay while the pointer is over the stack. */
  pauseOnHover?: boolean;
  /** Called with the index of the new top card whenever the stack moves. */
  onChange?: (index: number) => void;
  /** Our older name for threshold. When set, it is used as the drag distance instead. */
  sensitivity?: number;
  /** Gives every card a small random turn on top of the layout. */
  randomRotation?: boolean;
  /** Width of the stack, and of every card in it, in pixels. */
  cardWidth?: number;
  /** Height of the stack, and of every card in it, in pixels. */
  cardHeight?: number;
  /** Extra horizontal offset in pixels for each card behind, added to the layout. Negative moves left. */
  spreadX?: number;
  /** Extra vertical offset in pixels for each card behind, added to the layout. Negative moves up. */
  spreadY?: number;
  /** CSS timing function of the card moves, such as ease-out or cubic-bezier(0.3, 1.25, 0.5, 1). */
  ease?: string;
  /** Blur of the card shadow in pixels. Needs shadow. */
  shadowBlur?: number;
  /** Strength of the card shadow, from 0 for none to 1 for the full shadow. Needs shadow. */
  shadowOpacity?: number;
  /** Background of a card, seen behind transparent content. */
  cardColor?: string;
  /** Opacity of the cards, from 0 to 1. */
  opacity?: number;
  /** Extra scale lost by each card behind, on top of depth. */
  depthScale?: number;
  /** Opacity lost by each card behind, from 0 to 1. */
  depthOpacity?: number;
  /** Extra class names for the root element. */
  className?: string;
  /** Extra class names for every card. */
  cardClassName?: string;
  /** Inline styles for the root element. */
  style?: CSSProperties;
};

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const S = {
  root: 'relative touch-none select-none [perspective:900px]',
  card: 'absolute inset-0 overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:!transition-none',
};

const scene = (sky: string, ground: string, wall: string, roof: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 240' preserveAspectRatio='xMidYMid slice'><defs><linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop stop-color='${sky}'/><stop offset='1' stop-color='#fff' stop-opacity='.75'/></linearGradient></defs><rect width='240' height='240' fill='url(#s)'/><circle cx='196' cy='44' r='34' fill='${roof}' opacity='.5'/><circle cx='40' cy='70' r='46' fill='${ground}' opacity='.55'/><rect y='176' width='240' height='64' fill='${ground}'/><rect x='70' y='104' width='108' height='78' fill='${wall}'/><path d='M58 108l66-52 66 52z' fill='${roof}'/><rect x='112' y='136' width='24' height='46' fill='${roof}'/><rect x='82' y='124' width='20' height='24' fill='#fff' opacity='.85'/><rect x='146' y='124' width='20' height='24' fill='#fff' opacity='.85'/></svg>`,
  )}`;
const PHOTOS = [
  scene('#c9d7a6', '#a7b96a', '#f4f1ea', '#7a3b33'),
  scene('#b9c4d8', '#8a7a66', '#8c4a3c', '#2f4a7a'),
  scene('#f2c6a0', '#c58a5a', '#e9dccb', '#4a5a4c'),
  scene('#a9c8e6', '#6f9a78', '#d9d2c4', '#3c3a44'),
].map((src, i) => <img key={i} src={src} alt={`Sample house ${i + 1}`} />);
const PILE = [[-11, 6.6, 2.6], [8.5, 2.9, 6.7], [3.7, 6.2, 3.8], [7.8, 1.4, 14]];
const SCATTER = [0, 0.7, -0.5, 0.9, -0.8, 0.4, -0.3, 0.6];

/** A stack of cards to drag, flick or click through; the top card leans in 3D and slides to the back. */
export function CardStack({
  cards,
  layout = 'fan',
  visible = 4,
  spread = 0.5,
  depth = 0.5,
  radius = 16,
  frame = 0,
  frameColor = '#ffffff',
  shadow = true,
  tilt = 30,
  threshold = 90,
  speed = 1,
  sendToBackOnClick = false,
  autoplay = false,
  autoplayDelay = 3000,
  pauseOnHover = false,
  onChange,
  sensitivity,
  randomRotation = false,
  cardWidth = 230,
  cardHeight = 230,
  spreadX = 0,
  spreadY = 0,
  ease = 'cubic-bezier(0.3, 1.25, 0.5, 1)',
  shadowBlur = 30,
  shadowOpacity = 1,
  cardColor = '#18181b',
  opacity = 1,
  depthScale = 0,
  depthOpacity = 0,
  className = '',
  cardClassName = '',
  style,
}: CardStackProps) {
  const root = useRef<HTMLDivElement>(null);
  const list = cards?.length ? cards : PHOTOS;
  const count = list.length;
  const [order, setOrder] = useState<number[]>(() => list.map((_, i) => i));
  const [leaving, setLeaving] = useState(-1);
  const hold = useRef({ id: -1, x: 0, y: 0, t: 0, vx: 0, vy: 0, lx: 0, ly: 0, moved: false, k: 1, gx: 50, gy: 50, el: null as HTMLElement | null });
  const paused = useRef(false);
  const notify = useRef(onChange);
  useEffect(() => {
    notify.current = onChange;
  }, [onChange]);
  const seq = order.length === count ? order : list.map((_, i) => i);
  const dur = 0.5 / Math.max(0.1, speed);

  const sendBack = useCallback(() => {
    setOrder((prev) => {
      const now = prev.length === count ? prev : Array.from({ length: count }, (_, i) => i);
      if (now.length < 2) return now;
      const next = [...now.slice(1), now[0]];
      if (!calm()) {
        setLeaving(now[0]);
        window.setTimeout(() => setLeaving((v) => (v === now[0] ? -1 : v)), dur * 450);
      }
      notify.current?.(next[0]);
      return next;
    });
  }, [count, dur]);

  useEffect(() => {
    if (!autoplay || count < 2 || calm()) return;
    const timer = window.setInterval(() => {
      if (!(pauseOnHover && paused.current) && hold.current.id < 0 && !document.hidden) sendBack();
    }, Math.max(300, autoplayDelay));
    return () => window.clearInterval(timer);
  }, [autoplay, autoplayDelay, pauseOnHover, count, sendBack]);

  const down = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = event.currentTarget;
    const box = el.getBoundingClientRect();
    const host = root.current;
    const k = (host ? host.getBoundingClientRect().width / (host.offsetWidth || 1) : 1) || 1;
    hold.current = { id: event.pointerId, x: event.clientX, y: event.clientY, t: performance.now(), vx: 0, vy: 0, lx: event.clientX, ly: event.clientY, moved: false, k, gx: ((event.clientX - box.left) / (box.width || 1)) * 100, gy: ((event.clientY - box.top) / (box.height || 1)) * 100, el };
    el.setPointerCapture(event.pointerId);
    el.style.transition = 'none';
    el.style.transformOrigin = `${hold.current.gx.toFixed(1)}% ${hold.current.gy.toFixed(1)}%`;
  };
  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    const h = hold.current;
    if (h.id !== event.pointerId || !h.el) return;
    const now = performance.now();
    const dt = Math.max(1, now - h.t);
    h.vx = h.vx * 0.6 + ((event.clientX - h.lx) / dt) * 0.4;
    h.vy = h.vy * 0.6 + ((event.clientY - h.ly) / dt) * 0.4;
    h.lx = event.clientX;
    h.ly = event.clientY;
    h.t = now;
    const dx = (event.clientX - h.x) / h.k;
    const dy = (event.clientY - h.y) / h.k;
    if (Math.hypot(dx, dy) > 4) h.moved = true;
    const lean = (v: number) => Math.max(-tilt, Math.min(tilt, v * 22));
    h.el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 40px) rotateX(${(-lean(h.vy) - (dy / 12) * (tilt / 30)).toFixed(2)}deg) rotateY(${(lean(h.vx) + (dx / 12) * (tilt / 30)).toFixed(2)}deg) rotate(${(dx / 26).toFixed(2)}deg)`;
  };
  const up = (event: ReactPointerEvent<HTMLDivElement>) => {
    const h = hold.current;
    if (h.id !== event.pointerId || !h.el) return;
    const dist = Math.hypot(event.clientX - h.x, event.clientY - h.y) / h.k;
    const flick = Math.hypot(h.vx, h.vy) > 0.7 && dist > 24;
    const el = h.el;
    hold.current = { ...h, id: -1, el: null };
    el.style.transition = '';
    el.style.transform = '';
    el.style.transformOrigin = '';
    if (dist > (sensitivity ?? threshold) || flick || (!h.moved && sendToBackOnClick)) sendBack();
  };

  const pose = (slot: number, id: number): CSSProperties => {
    const j = Math.min(slot, Math.max(0, visible - 1));
    const extra = randomRotation ? SCATTER[id % SCATTER.length] * 5 : 0;
    const scale = 1 - j * (depth * (layout === 'deck' ? 0.1 : layout === 'fan' ? 0.03 : 0.07) + depthScale);
    let t = '';
    let origin = '50% 50%';
    if (layout === 'fan') {
      origin = '0% 100%';
      t = `rotate(${(j * spread * 7 + extra).toFixed(2)}deg)`;
    } else if (layout === 'cascade') {
      t = `translate3d(${(-j * spread * 28).toFixed(1)}px, ${(-j * spread * 28).toFixed(1)}px, 0) rotate(${extra}deg)`;
    } else if (layout === 'deck') {
      t = `translate3d(0, ${(-j * spread * 43.5).toFixed(1)}px, 0) rotate(${extra}deg)`;
    } else {
      const [px, py, pr] = PILE[Math.min(slot, PILE.length - 1)];
      const k = spread * 2;
      t = `translate3d(${(px * k).toFixed(1)}px, ${(py * k).toFixed(1)}px, 0) rotate(${(pr * k + extra).toFixed(2)}deg)`;
    }
    return {
      transform: `translate3d(${(j * spreadX).toFixed(1)}px, ${(j * spreadY).toFixed(1)}px, 0) ${t} scale(${scale.toFixed(3)})`,
      transformOrigin: origin,
      filter: j ? `brightness(${(1 - j * depth * 0.2).toFixed(3)})` : undefined,
      opacity: slot < visible ? opacity * Math.max(0, 1 - j * depthOpacity) : 0,
      zIndex: leaving === id ? count + 1 : count - slot,
      pointerEvents: slot === 0 ? 'auto' : 'none',
    };
  };

  return (
    <div
      ref={root}
      data-slot="card-stack"
      role="group"
      aria-roledescription="card stack"
      className={cn(S.root, className)}
      style={{ width: cardWidth, height: cardHeight, maxWidth: '100%', ...style }}
      onPointerEnter={() => {
        paused.current = true;
      }}
      onPointerLeave={() => {
        paused.current = false;
      }}
    >
      {list.map((card, id) => {
        const slot = seq.indexOf(id);
        const top = slot === 0;
        const image = isValidElement(card) && card.type === 'img';
        return (
          <div
            key={id}
            tabIndex={top ? 0 : -1}
            role={top ? 'button' : undefined}
            aria-label={top ? 'Top card, press Enter to send it to the back' : undefined}
            aria-hidden={!top}
            className={cn(S.card, cardClassName)}
            onPointerDown={top ? down : undefined}
            onPointerMove={top ? move : undefined}
            onPointerUp={top ? up : undefined}
            onPointerCancel={top ? up : undefined}
            onKeyDown={(event) => {
              if (!top || (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'ArrowRight')) return;
              event.preventDefault();
              sendBack();
            }}
            style={{
              borderRadius: radius,
              border: frame ? `${frame}px solid ${frameColor}` : undefined,
              background: cardColor,
              boxShadow: shadow ? `0 14px ${shadowBlur}px -10px rgba(0,0,0,${(0.45 * shadowOpacity).toFixed(3)}), 0 3px 8px rgba(0,0,0,${(0.2 * shadowOpacity).toFixed(3)})` : undefined,
              cursor: top ? 'grab' : 'default',
              transition: `transform ${dur}s ${ease}, opacity ${dur * 0.6}s ease, filter ${dur}s ease`,
              willChange: 'transform',
              ...pose(slot, id),
            }}
          >
            <div style={{ width: '100%', height: '100%', display: 'grid' }} data-fill={image || undefined}>
              {image ? <span style={{ display: 'contents' }}>{wrap(card)}</span> : card}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function wrap(card: ReactNode) {
  if (!isValidElement<{ style?: CSSProperties; draggable?: boolean }>(card)) return card;
  const { style, ...rest } = card.props;
  return <img {...rest} draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', pointerEvents: 'none', ...style }} />;
}
