'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

export type MasonryItem = {
  id: string | number;
  img: string;
  width?: number;
  height?: number;
  title?: string;
  description?: string;
  alt?: string;
  url?: string;
  span?: number;
};

export type MasonryProps = {
  /** The tiles. Give width and height to lay out at once, otherwise the image is measured; span makes a tile cover more columns. */
  items?: MasonryItem[];
  /** The column count. Auto fits as many columns of columnWidth as the container allows. */
  columns?: 'auto' | number;
  /** The target column width for auto columns, in pixels. */
  columnWidth?: number;
  /** Space between tiles, in pixels. */
  gap?: number;
  /** Corner radius of the tiles, in pixels. */
  radius?: number;
  /** Where tiles come from as they appear. */
  animateFrom?: 'bottom' | 'top' | 'left' | 'right' | 'center' | 'random' | 'none';
  /** Delay between tiles appearing, in seconds. */
  stagger?: number;
  /** Length of the motion that moves tiles in and between places, in seconds. */
  duration?: number;
  /** How much the tiles overshoot as they settle, from 0 to 0.9. */
  bounce?: number;
  /** Tiles sharpen from a blur as they appear. */
  blurToFocus?: boolean;
  /** Tiles appear as they scroll into view instead of all at once. */
  revealOnScroll?: boolean;
  /** Zoom the image, lift the tile, or tilt it toward the cursor. */
  hoverEffect?: 'zoom' | 'lift' | 'tilt' | 'none';
  /** Fades the other tiles while one is hovered. */
  focusOnHover?: boolean;
  /** When the title and description show over a tile. */
  captions?: 'hover' | 'always' | 'none';
  /** How far images drift inside their tiles as the page scrolls, from 0 to 1. */
  parallax?: number;
  /** Clicking a tile opens it full size; arrow keys move between images and Escape closes. */
  lightbox?: boolean;
  /** Drag tiles with a mouse to reorder them; the grid reflows around the tile as it moves. */
  draggable?: boolean;
  /** Called when a tile is clicked. Call event.preventDefault() to skip the lightbox or link. */
  onItemClick?: (item: MasonryItem, index: number, event: ReactMouseEvent) => void;
  /** Called with the new order after a drag. */
  onReorder?: (items: MasonryItem[]) => void;
  className?: string;
  style?: CSSProperties;
};

const scene = (i: number) => {
  const h = (i * 43 + 200) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h} 70% 58%)"/><stop offset=".6" stop-color="hsl(${(h + 40) % 360} 80% 76%)"/><stop offset="1" stop-color="hsl(${(h + 70) % 360} 85% 84%)"/></linearGradient></defs><rect width="600" height="800" fill="url(#s)"/><circle cx="${190 + (i % 3) * 110}" cy="${230 + (i % 2) * 70}" r="62" fill="#fff" fill-opacity=".8"/><path d="M0 520Q150 430 300 500T600 470V800H0Z" fill="hsl(${(h + 20) % 360} 45% 42%)"/><path d="M0 610Q190 520 360 590T600 560V800H0Z" fill="hsl(${(h + 10) % 360} 50% 30%)"/><path d="M0 700Q220 620 390 680T600 660V800H0Z" fill="hsl(${h} 55% 18%)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const NAMES = ['North ridge', 'Still water', 'First light', 'Salt flats', 'High pass', 'Low tide', 'Tall grass', 'Blue hour', 'Open road', 'Late snow', 'Warm stone', 'Quiet bay'];
const HEIGHTS = [900, 750, 800, 660, 520, 850, 720, 680, 950, 600, 780, 640];
const DEFAULT_ITEMS: MasonryItem[] = NAMES.map((title, i) => ({ id: i + 1, img: scene(i), width: 600, height: HEIGHTS[i], title }));

const FROM = {
  bottom: [0, 90],
  top: [0, -90],
  left: [-90, 0],
  right: [90, 0],
  center: [0, 0],
  none: [0, 0],
};

/** A masonry grid whose tiles spring into place, zoom on hover, reorder by drag and open in a lightbox. */
export function Masonry({
  items = DEFAULT_ITEMS,
  columns = 'auto',
  columnWidth = 240,
  gap = 12,
  radius = 12,
  animateFrom = 'bottom',
  stagger = 0.05,
  duration = 0.6,
  bounce = 0.15,
  blurToFocus = true,
  revealOnScroll = true,
  hoverEffect = 'zoom',
  focusOnHover = false,
  captions = 'hover',
  parallax = 0,
  lightbox = true,
  draggable = true,
  onItemClick,
  onReorder,
  className,
  style,
}: MasonryProps) {
  const root = useRef<HTMLDivElement>(null);
  const tiles = useRef(new Map<string | number, HTMLDivElement>());
  const [width, setWidth] = useState(0);
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const [order, setOrder] = useState<(string | number)[] | null>(null);
  const [shown, setShown] = useState<Record<string, number>>({});
  const [hovered, setHovered] = useState<string | number | null>(null);
  const [dragId, setDragId] = useState<string | number | null>(null);
  const [open, setOpen] = useState(-1);
  const drag = useRef({ id: null as string | number | null, x: 0, y: 0, ox: 0, oy: 0, moved: false, done: false });
  const opener = useRef<HTMLElement | null>(null);

  const list = useMemo(() => {
    if (!order) return items;
    const byId = new Map(items.map((item) => [item.id, item]));
    const kept = order.map((id) => byId.get(id)).filter((item): item is MasonryItem => !!item);
    return kept.length === items.length ? kept : items;
  }, [items, order]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const cols = Math.max(1, columns === 'auto' ? Math.floor((width + gap) / (columnWidth + gap)) || 1 : Math.round(columns));
  const colW = width > 0 ? (width - gap * (cols - 1)) / cols : 0;

  const layout = useMemo(() => {
    const tops = new Array<number>(cols).fill(0);
    const boxes = new Map<string | number, { x: number; y: number; w: number; h: number }>();
    for (const item of list) {
      const span = Math.min(cols, Math.max(1, item.span ?? 1));
      let at = 0;
      let best = Infinity;
      for (let c = 0; c <= cols - span; c++) {
        const top = Math.max(...tops.slice(c, c + span));
        if (top < best - 0.5) {
          best = top;
          at = c;
        }
      }
      const w = colW * span + gap * (span - 1);
      const ratio = item.width && item.height ? item.height / item.width : (ratios[String(item.id)] ?? 1.2);
      const h = w * ratio;
      boxes.set(item.id, { x: at * (colW + gap), y: best, w, h });
      for (let c = at; c < at + span; c++) tops[c] = best + h + gap;
    }
    return { boxes, height: Math.max(0, Math.max(...tops) - gap) };
  }, [list, cols, colW, gap, ratios]);

  // Tiles appear all at once, or as each scrolls into view.
  useEffect(() => {
    if (!width) return;
    const reveal = (ids: (string | number)[]) =>
      setShown((prev) => {
        const next = { ...prev };
        let order = 0;
        for (const id of ids) if (!(String(id) in next)) next[String(id)] = order++;
        return next;
      });
    if (!revealOnScroll || animateFrom === 'none' || typeof IntersectionObserver === 'undefined') {
      reveal(list.map((item) => item.id));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        const ids = entries.filter((e) => e.isIntersecting).map((e) => (e.target as HTMLElement).dataset.id ?? '');
        if (ids.length) reveal(ids);
        entries.forEach((e) => e.isIntersecting && io.unobserve(e.target));
      },
      { threshold: 0.05 },
    );
    tiles.current.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [width > 0, list.length, revealOnScroll, animateFrom]);

  // Images drift inside their tiles as the page scrolls.
  useEffect(() => {
    if (parallax <= 0) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      tiles.current.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const t = (rect.top + rect.height / 2 - vh / 2) / vh;
        el.style.setProperty('--drift', `${(-t * parallax * 14).toFixed(2)}%`);
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, [parallax, list.length]);

  const close = useCallback(() => {
    setOpen(-1);
    opener.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (open < 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') setOpen((i) => (i + 1) % list.length);
      else if (e.key === 'ArrowLeft') setOpen((i) => (i - 1 + list.length) % list.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, list.length, close]);

  const scaleOf = () => {
    const el = root.current;
    return el && el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1;
  };

  const down = (e: ReactPointerEvent<HTMLDivElement>, id: string | number) => {
    drag.current = { id, x: e.clientX, y: e.clientY, ox: 0, oy: 0, moved: false, done: false };
    if (!draggable || e.pointerType !== 'mouse' || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>, id: string | number) => {
    const d = drag.current;
    if (hoverEffect === 'tilt' && d.id === null) {
      const rect = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty('--rx', `${(((e.clientY - rect.top) / rect.height - 0.5) * -10).toFixed(2)}deg`);
      e.currentTarget.style.setProperty('--ry', `${(((e.clientX - rect.left) / rect.width - 0.5) * 10).toFixed(2)}deg`);
    }
    if (d.id !== id || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const k = scaleOf();
    d.ox = (e.clientX - d.x) / k;
    d.oy = (e.clientY - d.y) / k;
    if (!d.moved && Math.hypot(d.ox, d.oy) < 6) return;
    if (!d.moved) {
      d.moved = true;
      setDragId(id);
    }
    const el = e.currentTarget;
    el.style.setProperty('--dx', `${d.ox.toFixed(1)}px`);
    el.style.setProperty('--dy', `${d.oy.toFixed(1)}px`);
    const host = root.current;
    if (!host) return;
    const rect = host.getBoundingClientRect();
    const px = (e.clientX - rect.left) / k;
    const py = (e.clientY - rect.top) / k;
    for (const item of list) {
      if (item.id === id) continue;
      const b = layout.boxes.get(item.id);
      if (!b || px < b.x || px > b.x + b.w || py < b.y || py > b.y + b.h) continue;
      const ids = list.map((it) => it.id);
      const from = ids.indexOf(id);
      const to = ids.indexOf(item.id);
      const me = layout.boxes.get(id);
      ids.splice(from, 1);
      ids.splice(to, 0, id);
      if (me) {
        d.x += (b.x - me.x) * k;
        d.y += (b.y - me.y) * k;
        d.ox = (e.clientX - d.x) / k;
        d.oy = (e.clientY - d.y) / k;
        el.style.setProperty('--dx', `${d.ox.toFixed(1)}px`);
        el.style.setProperty('--dy', `${d.oy.toFixed(1)}px`);
      }
      setOrder(ids);
      break;
    }
  };
  const up = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (d.moved) {
      d.done = true;
      e.currentTarget.style.setProperty('--dx', '0px');
      e.currentTarget.style.setProperty('--dy', '0px');
      setDragId(null);
      onReorder?.(list);
    }
    d.id = null;
  };

  const activate = (e: ReactMouseEvent, item: MasonryItem, index: number) => {
    if (drag.current.done) {
      drag.current.done = false;
      return;
    }
    onItemClick?.(item, index, e);
    if (e.defaultPrevented) return;
    if (lightbox) {
      opener.current = e.currentTarget as HTMLElement;
      setOpen(index);
    } else if (item.url) window.open(item.url, '_blank', 'noopener');
  };

  const spring = `cubic-bezier(0.3, ${(1 + bounce * 1.8).toFixed(2)}, 0.5, 1)`;
  const current = open >= 0 ? list[open] : null;

  return (
    <div
      ref={root}
      role="list"
      data-slot="masonry"
      className={cn('relative w-full', className)}
      style={{ height: layout.height || undefined, ...style }}
    >
      {width > 0 &&
        list.map((item, index) => {
          const box = layout.boxes.get(item.id);
          if (!box) return null;
          const key = String(item.id);
          const seen = key in shown;
          const dragging = dragId === item.id;
          const from = animateFrom === 'random' ? [[0, 90], [0, -90], [-90, 0], [90, 0]][index % 4] : FROM[animateFrom];
          const delay = seen ? (shown[key] ?? 0) * stagger : 0;
          const lit = hovered === item.id;
          const caption = captions !== 'none' && (item.title || item.description);
          return (
            <div
              key={item.id}
              ref={(el) => {
                if (el) tiles.current.set(item.id, el);
                else tiles.current.delete(item.id);
              }}
              data-id={item.id}
              role="listitem"
              tabIndex={0}
              aria-label={item.alt ?? item.title}
              onPointerDown={(e) => down(e, item.id)}
              onPointerMove={(e) => move(e, item.id)}
              onPointerUp={up}
              onPointerCancel={up}
              onPointerEnter={() => setHovered(item.id)}
              onPointerLeave={() => setHovered((h) => (h === item.id ? null : h))}
              onClick={(e) => activate(e, item, index)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.currentTarget.click();
                }
              }}
              className={'absolute left-0 top-0 cursor-pointer select-none outline-none [perspective:800px] motion-reduce:!transition-none'}
              style={{
                width: box.w,
                height: box.h,
                zIndex: dragging ? 30 : lit ? 2 : 1,
                transform: `translate3d(calc(${box.x.toFixed(1)}px + var(--dx, 0px)), calc(${box.y.toFixed(1)}px + var(--dy, 0px)), 0)`,
                transition: dragging ? 'none' : `transform ${duration}s ${spring}, opacity 0.3s ease`,
                opacity: focusOnHover && hovered !== null && !lit ? 0.4 : 1,
                touchAction: 'pan-y',
              }}
            >
              <div
                className={'relative size-full overflow-hidden bg-muted motion-reduce:!transition-none'}
                style={{
                  borderRadius: radius,
                  opacity: seen ? 1 : 0,
                  filter: !seen && blurToFocus ? 'blur(14px)' : 'blur(0px)',
                  transform: !seen
                    ? `translate(${from[0]}px, ${from[1]}px) scale(${animateFrom === 'center' ? 0.7 : 1})`
                    : dragging
                      ? 'scale(1.04)'
                      : lit && hoverEffect === 'lift'
                        ? 'translateY(-6px)'
                        : lit && hoverEffect === 'tilt'
                          ? 'rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))'
                          : 'none',
                  boxShadow: dragging ? '0 24px 48px -12px rgb(0 0 0 / 0.45)' : lit && hoverEffect === 'lift' ? '0 16px 32px -12px rgb(0 0 0 / 0.35)' : 'none',
                  transition: `transform ${seen && !dragging && lit ? 0.25 : duration}s ${spring} ${delay}s, opacity ${duration * 0.8}s ease ${delay}s, filter ${duration}s ease ${delay}s, box-shadow 0.25s ease`,
                }}
              >
                <img
                  src={item.img}
                  alt={item.alt ?? ''}
                  draggable={false}
                  onLoad={(e) => {
                    const img = e.currentTarget;
                    if (!(item.width && item.height) && img.naturalWidth) {
                      setRatios((prev) => (prev[key] ? prev : { ...prev, [key]: img.naturalHeight / img.naturalWidth }));
                    }
                  }}
                  className={'absolute left-0 w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'}
                  style={{
                    top: parallax > 0 ? '-8%' : 0,
                    height: parallax > 0 ? '116%' : '100%',
                    transform: `translateY(var(--drift, 0%)) scale(${lit && hoverEffect === 'zoom' && !dragging ? 1.07 : 1})`,
                  }}
                />
                {caption && (
                  <span
                    className={'pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-0.5 bg-[linear-gradient(to_top,rgb(0_0_0/0.65),transparent)] px-3 pb-3 pt-10 text-white transition-opacity duration-300 motion-reduce:transition-none'}
                    style={{ opacity: captions === 'always' || lit ? 1 : 0 }}
                  >
                    {item.title && <span className={'text-xs font-semibold leading-tight'}>{item.title}</span>}
                    {item.description && <span className={'text-[12px] leading-tight opacity-80'}>{item.description}</span>}
                  </span>
                )}
              </div>
              <span aria-hidden className={'pointer-events-none absolute -inset-0.5 hidden rounded-[inherit] ring-2 ring-ring [div:focus-visible>&]:block'} style={{ borderRadius: radius + 2 }} />
            </div>
          );
        })}
      {current &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={current.title ?? 'Image'}
            onClick={close}
            className={'fixed inset-0 z-[1000] flex flex-col items-center justify-center gap-3 bg-black/85 p-6 text-white'}
          >
            <img
              src={current.img}
              alt={current.alt ?? current.title ?? ''}
              onClick={(e) => e.stopPropagation()}
              className={'max-h-[80vh] max-w-full object-contain'}
              style={{ borderRadius: radius }}
            />
            <div className={'flex items-center gap-3 text-xs'} onClick={(e) => e.stopPropagation()}>
              {current.title && <span className={'font-medium opacity-80'}>{current.title}</span>}
              {current.url && (
                <a href={current.url} target="_blank" rel="noreferrer" className={'font-semibold text-white underline-offset-4 hover:underline'}>
                  Open ↗
                </a>
              )}
              <button type="button" autoFocus onClick={close} className={'cursor-pointer rounded-md px-2 py-1 [@media(pointer:coarse)]:min-h-11 font-semibold text-white outline-none ring-1 ring-white/30 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white'}>
                Close
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
