'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';

export type CoinStackItem = { id?: string | number; image: string; alt?: string };

export type CoinStackProps = {
  /** Discs to render, top first. Each item: { id?, image, alt? }. */
  items?: CoinStackItem[];
  /** Diameter of each disc, in pixels. */
  size?: number;
  /** Disc tilt in degrees. 0 is a flat circle, 90 is edge-on. */
  tilt?: number;
  /** Vertical separation between adjacent discs, in pixels. */
  stackGap?: number;
  /** Seconds between advances of the active disc. */
  interval?: number;
  /** Seconds for the lift and settle move. */
  transitionDuration?: number;
  /** Pauses the auto-cycle. */
  paused?: boolean;
  /** Color of the disc surface (top face). */
  surfaceColor?: string;
  /** Color of the disc border ring. */
  borderColor?: string;
  /** Border thickness, in pixels. */
  borderWidth?: number;
  className?: string;
  style?: CSSProperties;
  /** Called when the active disc changes. */
  onActiveChange?: (index: number) => void;
};

const art = (a: string, b: string, c: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><path d="M-20 300C80 180 220 160 420 210V420H-20Z" fill="${c}"/><path d="M-20 360C120 260 260 280 420 330V420H-20Z" fill="${c}" opacity=".55"/></svg>`,
  )}`;

const DEFAULT_ITEMS: CoinStackItem[] = [
  { id: 'dome', image: art('#6fb7e6', '#bfe0f2', '#d7e2df'), alt: 'A pale dome under a blue sky' },
  { id: 'ribs', image: art('#e9e4dc', '#b9b2a6', '#f7f5f1'), alt: 'White ribbed forms' },
  { id: 'spires', image: art('#9cc3e8', '#eaf2f8', '#ffffff'), alt: 'White spires against the sky' },
];

const K = {
  root: 'relative mx-auto',
  disc: 'absolute left-0 overflow-hidden rounded-full border-solid will-change-transform motion-reduce:!transition-none',
  image: 'block size-full object-cover transition-opacity motion-reduce:!transition-none',
};

export function CoinStack({
  items = DEFAULT_ITEMS,
  size = 410,
  tilt = 60,
  stackGap = 45,
  interval = 4,
  transitionDuration = 0.9,
  paused = false,
  surfaceColor = 'var(--background)',
  borderColor = 'var(--foreground)',
  borderWidth = 1,
  className,
  style,
  onActiveChange,
}: CoinStackProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(true);
  const changeRef = useRef(onActiveChange);
  const count = items.length;

  useEffect(() => {
    changeRef.current = onActiveChange;
  });

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (paused || !visible || count < 2) return;
    const id = window.setInterval(() => setActive((i) => (i + 1) % count), Math.max(0.2, interval) * 1000);
    return () => window.clearInterval(id);
  }, [paused, visible, count, interval]);

  const shown = count ? active % count : 0;
  useEffect(() => {
    changeRef.current?.(shown);
  }, [shown]);

  const face = size * Math.cos((tilt * Math.PI) / 180);
  const lift = size * 0.28;
  const height = Math.abs(face) + Math.max(0, count - 1) * stackGap + lift + 24;
  const move = `transform ${transitionDuration}s cubic-bezier(0.22, 1, 0.36, 1)`;

  return (
    <div
      ref={rootRef}
      role="group"
      aria-roledescription="carousel"
      className={[K.root, className].filter(Boolean).join(' ')}
      style={{ width: size, maxWidth: '100%', height, ...style }}
    >
      {items.map((item, i) => {
        const y = 12 + lift + Math.abs(face) / 2 - size / 2 + i * stackGap - (i < shown ? lift : 0);
        return (
          <div
            key={item.id ?? i}
            className={K.disc}
            style={{
              top: 0,
              width: size,
              height: size,
              zIndex: count - i,
              background: surfaceColor,
              borderColor,
              borderWidth,
              transform: `translateY(${y}px) rotateX(${tilt}deg)`,
              transition: move,
            }}
          >
            <img
              src={item.image}
              alt={i === shown ? (item.alt ?? '') : ''}
              draggable={false}
              className={K.image}
              style={{ opacity: i === shown ? 1 : 0, transitionDuration: `${transitionDuration * 0.6}s` }}
            />
          </div>
        );
      })}
    </div>
  );
}
