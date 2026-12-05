'use client';

import { Children, isValidElement, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactElement, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type PaperFolderProps = {
  /** What the folder holds, up to 6. Each item can be a string, { title, description }, { image, title, alt }, { content } or a React element. */
  items?: PaperFolderItem[];
  /** Your own items as children. Each child becomes one page in the folder. */
  children?: ReactNode;
  /** flap stands the folder up and drops the front flap open. book lays it flat and swings the cover over like a book. */
  mode?: 'flap' | 'book';
  /** Material of the folder. glass turns the front into refracting glass that shows the pages inside. */
  variant?: 'solid' | 'glass' | 'matte';
  /** How the items are laid out once the folder is open. */
  layout?: 'spread' | 'stack' | 'row';
  /** Color of the folder. Shades are derived from it. */
  color?: string;
  /** Color of the pages. */
  paperColor?: string;
  /** Text on the tab. The tab grows to fit it. */
  label?: string;
  /** Where the tab sits along the top edge. */
  tabPosition?: 'left' | 'center' | 'right';
  /** Opens the folder on click, or while the cursor is over it. */
  openOn?: 'click' | 'hover';
  /** Controls the folder from outside. Leave it out to let the folder manage itself. */
  open?: boolean;
  /** Starts the folder open. */
  defaultOpen?: boolean;
  /** Called when the folder opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Called when an item is clicked while the folder is open or after it was dragged out. */
  onItemClick?: (item: PaperFolderItem, index: number) => void;
  /** Called when a dragged item is let go, with whether it landed back in the folder. */
  onItemDrop?: (item: PaperFolderItem, index: number, inside: boolean) => void;
  /** Lets people drag items out of the folder, leave them anywhere and drop them back in. */
  draggable?: boolean;
  /** Clicking an item brings it up close. Click it again, press Escape or click away to put it back. */
  zoomOnClick?: boolean;
  /** Teases the items out on hover. In flap mode the page under the cursor rises highest. */
  peek?: boolean;
  /** Plays an entrance when the folder scrolls into view: the pages drop in and the folder closes over them. */
  intro?: boolean;
  /** Scale of the whole folder. */
  size?: number;
  /** How much the glass front blurs what is behind it, from 0 for clear glass to 1. Used by the glass variant. */
  frost?: number;
  /** How much the folder tilts toward the cursor, from 0 to 1.5. */
  tilt?: number;
  /** Speed of every animation. */
  speed?: number;
  /** How much the flap, cover and pages overshoot as they settle, from 0 to 1. */
  bounce?: number;
  /** Closes the folder on a click outside it or on Escape. */
  closeOnOutsideClick?: boolean;
  /** Tunes the shadows for dark or light pages. */
  theme?: 'dark' | 'light';
  /** Extra class names for the container. */
  className?: string;
  /** Inline styles for the container. */
  style?: CSSProperties;
};

const S = {
  root: 'relative select-none',
  stage: 'absolute left-1/2 bottom-0 origin-bottom',
  piece: 'absolute cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring',
  page: 'absolute left-1/2 overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-ring',
};

export type PaperFolderItem = string | { title: string; description?: string } | { image: string; title?: string; alt?: string } | { content: ReactNode } | ReactElement;

const FLAP = [224, 196];
const BOOK = [180, 252];
const PW = 120;
const PH = 147;
const DOCS: PaperFolderItem[] = ['Brand guidelines', 'Launch plan', 'Moodboard'];
const TURN = [-0.5, 2.7, -1.6, 2, -2.5, 1.5];
// where each page rests while the folder is closed: x, top, turn
const SLOT = [[36, 42, 3], [-38, 34, -3.5], [0, 26, 0.5], [18, 38, -2], [-20, 30, 2], [8, 24, -1]];

const bar = (width: string, top: number, height = 5): CSSProperties => ({ width, height, marginTop: top, borderRadius: 3, background: 'color-mix(in srgb, currentColor 14%, transparent)' });

function Sheet({ item }: { item: PaperFolderItem }) {
  if (isValidElement(item)) return item;
  if (typeof item === 'object' && 'content' in item) return <>{item.content}</>;
  if (typeof item === 'object' && 'image' in item) {
    return (
      <>
        <img src={item.image} alt={item.alt ?? item.title ?? ''} draggable={false} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
        {item.title && <span style={{ position: 'absolute', left: 10, bottom: 8, right: 10, fontSize: 10, fontWeight: 600, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>{item.title}</span>}
      </>
    );
  }
  const title = typeof item === 'string' ? item : item.title;
  const text = typeof item === 'string' ? undefined : item.description;
  return (
    <div style={{ padding: '14px 13px' }}>
      <div style={{ fontSize: 11, fontWeight: 700, lineHeight: 1.25 }}>{title}</div>
      {text ? (
        <div style={{ marginTop: 8, fontSize: 8.5, lineHeight: 1.5, opacity: 0.65 }}>{text}</div>
      ) : (
        <>
          <div style={bar('92%', 12)} />
          <div style={bar('84%', 5)} />
          <div style={bar('88%', 5)} />
          <div style={{ ...bar('100%', 9, 40), borderRadius: 5 }} />
          <div style={bar('80%', 10)} />
          <div style={bar('56%', 5)} />
        </>
      )}
    </div>
  );
}

/** A folder that teases its pages on hover, opens on click and lets each page be dragged out or brought close. */
export function PaperFolder({
  items,
  children,
  mode = 'flap',
  variant = 'solid',
  layout = 'spread',
  color = '#3d8bff',
  paperColor = '#ffffff',
  label,
  tabPosition = 'right',
  openOn = 'click',
  open,
  defaultOpen = false,
  onOpenChange,
  onItemClick,
  onItemDrop,
  draggable = true,
  zoomOnClick = true,
  peek = true,
  intro = true,
  size = 1,
  frost = 0.25,
  tilt = 0.5,
  speed = 1,
  bounce = 0.4,
  closeOnOutsideClick = true,
  theme = 'dark',
  className = '',
  style,
}: PaperFolderProps) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const kids = Children.toArray(children).filter(isValidElement) as ReactElement[];
  const pages = (kids.length ? kids : items ?? DOCS).slice(0, 6);
  const [own, setOwn] = useState(defaultOpen);
  const [hot, setHot] = useState(-1);
  const [over, setOver] = useState(false);
  const [zoom, setZoom] = useState(-1);
  const [entered, setEntered] = useState(!intro);
  const [out, setOut] = useState<Record<number, [number, number]>>({});
  const [held, setHeld] = useState(-1);
  const grab = useRef({ index: -1, x: 0, y: 0, ox: 0, oy: 0, moved: false, k: 1 });
  const isOpen = open ?? own;
  const book = mode === 'book';
  const [W, H] = book ? BOOK : FLAP;

  const change = (next: boolean) => {
    if (next === isOpen) return;
    if (open === undefined) setOwn(next);
    if (!next) setZoom(-1);
    onOpenChange?.(next);
  };

  useEffect(() => {
    const el = root.current;
    if (!el || entered) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      queueMicrotask(() => setEntered(true));
      return;
    }
    let timer = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      timer = window.setTimeout(() => setEntered(true), 120);
      io.disconnect();
    });
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, [entered]);

  useEffect(() => {
    if (!isOpen && zoom < 0) return;
    const onDown = (event: PointerEvent) => {
      if (root.current?.contains(event.target as Node)) return;
      if (zoom >= 0) setZoom(-1);
      else if (closeOnOutsideClick && open === undefined) setOwn(false);
      if (zoom < 0 && closeOnOutsideClick && isOpen) onOpenChange?.(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (zoom >= 0) setZoom(-1);
      else if (closeOnOutsideClick) {
        if (open === undefined) setOwn(false);
        onOpenChange?.(false);
      }
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, zoom, closeOnOutsideClick, open, onOpenChange]);

  const lean = (event: ReactPointerEvent<HTMLDivElement>) => {
    const el = root.current;
    const inner = stage.current;
    if (!el || !inner) return;
    const box = el.getBoundingClientRect();
    const nx = Math.max(-1, Math.min(1, ((event.clientX - box.left) / (box.width || 1)) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, ((event.clientY - box.top) / (box.height || 1)) * 2 - 1));
    inner.style.setProperty('--pk-rx', `${(-ny * tilt * 7).toFixed(2)}deg`);
    inner.style.setProperty('--pk-ry', `${(nx * tilt * 9).toFixed(2)}deg`);
    if (!isOpen && peek && !book) {
      const slot = Math.round(((nx + 1) / 2) * (pages.length - 1));
      setHot(Math.max(0, Math.min(pages.length - 1, slot)));
    }
  };
  const rest = () => {
    stage.current?.style.setProperty('--pk-rx', '0deg');
    stage.current?.style.setProperty('--pk-ry', '0deg');
    setHot(-1);
    setOver(false);
    if (openOn === 'hover' && grab.current.index < 0) change(false);
  };

  const pick = (event: ReactPointerEvent<HTMLDivElement>, index: number) => {
    if (!isOpen && !out[index]) return;
    const el = root.current;
    const k = ((el ? el.getBoundingClientRect().width / (el.offsetWidth || 1) : 1) || 1) * size;
    const [ox, oy] = out[index] ?? [0, 0];
    grab.current = { index, x: event.clientX, y: event.clientY, ox, oy, moved: false, k };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.stopPropagation();
  };
  const drag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const g = grab.current;
    if (g.index < 0) return;
    const dx = (event.clientX - g.x) / g.k;
    const dy = (event.clientY - g.y) / g.k;
    if (!g.moved && Math.hypot(dx, dy) < 5) return;
    if (!draggable) return;
    g.moved = true;
    if (zoom >= 0) setZoom(-1);
    setHeld(g.index);
    setOut((prev) => ({ ...prev, [g.index]: [g.ox + dx, g.oy + dy] }));
  };
  const drop = (event: ReactPointerEvent<HTMLDivElement>) => {
    const g = grab.current;
    if (g.index < 0) return;
    const index = g.index;
    grab.current = { ...g, index: -1 };
    setHeld(-1);
    const item = pages[index];
    if (!g.moved) {
      onItemClick?.(item, index);
      if (zoomOnClick) setZoom((z) => (z === index ? -1 : index));
      return;
    }
    const box = stage.current?.getBoundingClientRect();
    const inside = Boolean(box && event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top - box.height * 0.2 && event.clientY <= box.bottom);
    if (inside) setOut(({ [index]: _gone, ...keep }) => keep);
    onItemDrop?.(item, index, inside);
  };

  const dur = 0.55 / Math.max(0.1, speed);
  const ease = `cubic-bezier(0.34, ${(1 + bounce * 1.1).toFixed(2)}, 0.64, 1)`;
  const move = `transform ${dur}s ${ease}, opacity ${dur * 0.6}s ease, box-shadow ${dur}s ease`;
  const n = pages.length;
  const dark = theme === 'dark';
  const back = `color-mix(in srgb, ${color} 80%, #000)`;
  const face = variant === 'matte' ? color : `linear-gradient(180deg, color-mix(in srgb, ${color} 86%, #fff), ${color} 55%, color-mix(in srgb, ${color} 90%, #000))`;
  const glass = variant === 'glass';
  const shadow = dark ? 'rgba(0,0,0,0.55)' : 'rgba(0,0,0,0.25)';
  const lift = !isOpen && over && peek ? 1 : 0;
  const tabSide: CSSProperties = tabPosition === 'left' ? { left: 17 } : tabPosition === 'center' ? { left: '50%', transform: 'translateX(-50%)' } : { right: 17 };

  const place = (i: number) => {
    const mid = (n - 1) / 2;
    const off = out[i];
    if (zoom === i) return `translate3d(-50%, ${-H * 0.3}px, 0) rotate(0deg) scale(1.7)`;
    if (off && !isOpen) return `translate3d(calc(-50% + ${off[0]}px), ${off[1] - H * 0.5}px, 0) rotate(${TURN[i]}deg)`;
    if (!entered) return `translate3d(calc(-50% + ${(i - mid) * 22}px), ${-H * 1.5}px, 0) rotate(${TURN[i] * 2}deg)`;
    if (isOpen && book) {
      // pages lie across the open spread, first page on the right
      const [dx, dy] = off ?? [0, 0];
      return `translate3d(calc(-50% + ${(mid - i) * Math.min(108, 300 / n) + dx}px), ${64 + [10, -13, 5, -8, 8, -4][i] + dy}px, 0) rotate(${[4, -5, 3, -3, 4, -2][i]}deg) scale(0.94)`;
    }
    if (isOpen) {
      const [dx, dy] = off ?? [0, 0];
      const x = layout === 'stack' ? (i - mid) * 16 : (i - mid) * (layout === 'row' ? PW + 10 : Math.min(130, 400 / n));
      const y = layout === 'stack' ? -70 - i * 6 : layout === 'spread' ? -58 + (i - mid) * 10 : -56;
      const r = layout === 'row' ? 0 : layout === 'stack' ? TURN[i] * 1.6 : TURN[i];
      return `translate3d(calc(-50% + ${x + dx}px), ${y + dy}px, 0) rotate(${r}deg)`;
    }
    const [sx, sy, sr] = SLOT[i] ?? [0, 26, 0];
    if (book) return `translate3d(calc(-50% + ${25 - i * 4 + lift * (10 + i * 5)}px), ${57 + (i ? 4 : 0)}px, 0) rotate(${[1.4, -1.1, 0.6, -0.8, 1, -0.5][i] + lift * (i + 1) * 1.5}deg) scale(1.22)`;
    return `translate3d(calc(-50% + ${sx}px), ${sy - lift * (hot === i ? 30 : 10)}px, 0) rotate(${sr}deg)`;
  };

  const flap = book
    ? `translateX(${isOpen ? W / 2 : 0}px) perspective(1400px) rotateY(${isOpen ? -180 : lift ? -14 : 0}deg)`
    : `perspective(700px) rotateX(${isOpen || !entered ? -62 : lift ? -14 : 0}deg)`;

  return (
    <div
      ref={root}
      data-slot="paper-folder"
      data-open={isOpen || undefined}
      className={cn(S.root, className)}
      style={{ width: W * size, height: H * size, ...style }}
      onPointerMove={lean}
      onPointerEnter={() => {
        setOver(true);
        if (openOn === 'hover') change(true);
      }}
      onPointerLeave={rest}
    >
      <div ref={stage} className={S.stage} style={{ width: W, height: H, marginLeft: -W / 2, transform: `scale(${size}) perspective(900px) rotateX(var(--pk-rx, 0deg)) rotateY(var(--pk-ry, 0deg))`, transition: `transform ${dur * 0.5}s ease-out` }}>
        <div
          role="button"
          tabIndex={0}
          aria-expanded={isOpen}
          aria-label={label ? `${label} folder` : 'PaperFolder'}
          className={S.piece}
          onClick={() => openOn === 'click' && change(!isOpen)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            change(!isOpen);
          }}
          style={{ inset: 0, top: 20, borderRadius: book ? '0 12px 12px 0' : '12px 12px 14px 14px', background: book ? `linear-gradient(90deg, color-mix(in srgb, ${color} 70%, #000), color-mix(in srgb, ${color} 92%, #000) 9%)` : back, boxShadow: `0 18px 34px -16px ${shadow}`, transform: book ? `translateX(${isOpen ? W / 2 : 0}px)` : undefined, transition: `transform ${dur}s ${ease}` }}
        >
          {(
            <span style={{ position: 'absolute', bottom: '100%', marginBottom: -1, ...tabSide, height: 20, display: 'flex', alignItems: 'stretch', color: '#fff', fontSize: 10.5, fontWeight: 600, whiteSpace: 'nowrap' }}>
              <svg aria-hidden width="30" height="20" viewBox="0 0 30 20" style={{ display: 'block', marginRight: -0.5, fill: back }}>
                <path d="M0 20C15 20 15 0 30 0V20Z" />
              </svg>
              <span style={{ minWidth: 30, display: 'grid', placeItems: 'center', background: back }}>{label}</span>
              <svg aria-hidden width="30" height="20" viewBox="0 0 30 20" style={{ display: 'block', marginLeft: -0.5, fill: back, transform: 'scaleX(-1)' }}>
                <path d="M0 20C15 20 15 0 30 0V20Z" />
              </svg>
            </span>
          )}
        </div>
        {pages.map((item, i) => (
          <div
            key={i}
            role={isOpen ? 'button' : undefined}
            tabIndex={isOpen ? 0 : undefined}
            className={S.page}
            onPointerDown={(event) => pick(event, i)}
            onPointerMove={drag}
            onPointerUp={drop}
            onPointerCancel={drop}
            onKeyDown={(event) => {
              if (!isOpen || (event.key !== 'Enter' && event.key !== ' ')) return;
              event.preventDefault();
              onItemClick?.(item, i);
              if (zoomOnClick) setZoom((z) => (z === i ? -1 : i));
            }}
            style={{
              top: 0,
              width: PW,
              height: PH,
              borderRadius: 8,
              background: paperColor,
              color: '#18181b',
              transform: place(i),
              opacity: entered ? 1 : 0,
              transition: held === i ? 'none' : `${move}${entered ? '' : ''}`,
              transitionDelay: held === i ? '0s' : `${(isOpen ? i : n - 1 - i) * 0.04 / Math.max(0.1, speed)}s`,
              boxShadow: isOpen || out[i] ? `0 14px 30px -12px ${shadow}, 0 0 0 1px rgba(0,0,0,0.05)` : '0 2px 6px rgba(0,0,0,0.18)',
              zIndex: zoom === i ? 30 : held === i ? 20 : isOpen || out[i] ? 10 + i : Math.max(1, 3 - i),
              cursor: isOpen || out[i] ? (draggable ? 'grab' : 'pointer') : 'default',
              pointerEvents: isOpen || out[i] ? 'auto' : 'none',
              touchAction: 'none',
            }}
          >
            <Sheet item={item} />
          </div>
        ))}
        <div
          aria-hidden
          onClick={() => openOn === 'click' && change(!isOpen)}
          className={S.piece}
          style={{
            left: 0,
            right: 0,
            bottom: 0,
            top: book ? 20 : undefined,
            height: book ? undefined : '63%',
            borderRadius: book ? '0 12px 12px 0' : '12px 12px 14px 14px',
            background: glass ? `linear-gradient(180deg, color-mix(in srgb, ${color} 14%, rgba(255,255,255,0.62)), color-mix(in srgb, ${color} 30%, rgba(255,255,255,0.34)))` : face,
            backdropFilter: glass ? `blur(${frost * 10}px) saturate(1.4)` : undefined,
            WebkitBackdropFilter: glass ? `blur(${frost * 10}px) saturate(1.4)` : undefined,
            border: glass ? '1px solid rgba(255,255,255,0.5)' : undefined,
            boxShadow: glass ? 'inset 3px 0 7px -3px rgba(255,90,170,0.7), inset -3px 0 7px -3px rgba(90,150,255,0.7), inset 0 1px 0 rgba(255,255,255,0.5)' : variant === 'matte' ? undefined : 'inset 0 1px 0 rgba(255,255,255,0.28)',
            transformOrigin: book ? 'left center' : 'center bottom',
            transform: flap,
            transition: `transform ${dur}s ${ease}`,
            zIndex: 5,
          }}
        />
      </div>
    </div>
  );
}
