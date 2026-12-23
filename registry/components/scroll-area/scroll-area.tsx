'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type Ref, type UIEvent } from 'react';

export type ScrollAreaProps = {
  children?: ReactNode;
  /** Which directions scroll. */
  orientation?: 'vertical' | 'horizontal' | 'both';
  /** When the bar shows: `hover` while the pointer is over the area or it scrolls, `scroll` only while it scrolls, `auto` whenever the content overflows, `always` the same with the track drawn. */
  type?: 'hover' | 'scroll' | 'auto' | 'always';
  /** How long the bar stays after the pointer leaves or scrolling stops, in ms. */
  hideDelay?: number;
  /** The thumb thickness, in px; it grows slightly under the pointer. */
  size?: number;
  /** The gap between the bar and the edge, in px. */
  inset?: number;
  /** A fixed height, in px or any CSS length. */
  height?: number | string;
  /** The height the area grows to before it scrolls, in px or any CSS length. */
  maxHeight?: number | string;
  className?: string;
  /** Classes for the scrolling element, such as padding or a layout. */
  viewportClassName?: string;
  /** The scrolling element, for scrolling it from code. */
  viewportRef?: Ref<HTMLDivElement>;
  /** Called when the content scrolls. */
  onScroll?: (event: UIEvent<HTMLDivElement>) => void;
  /** Names the area; it then takes focus and keyboard scrolling as a region. */
  ariaLabel?: string;
};

const S = {
  root: 'relative flex min-h-0 min-w-0 flex-col',
  viewport: 'min-h-0 flex-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-[var(--ring)]',
  y: 'overflow-y-auto overflow-x-hidden',
  x: 'overflow-x-auto overflow-y-hidden',
  both: 'overflow-auto',
  track:
    'absolute z-10 touch-none select-none rounded-full opacity-0 transition-[opacity,background-color] duration-150 pointer-events-none motion-reduce:transition-none data-[show=true]:pointer-events-auto data-[show=true]:opacity-100 data-[show=true]:hover:bg-[color-mix(in_oklab,var(--border)_45%,transparent)] data-[groove=true]:bg-[color-mix(in_oklab,var(--border)_45%,transparent)]',
  thumb:
    'absolute rounded-full bg-[color-mix(in_oklab,var(--muted-foreground)_45%,transparent)] duration-150 hover:bg-[color-mix(in_oklab,var(--muted-foreground)_70%,transparent)] data-[drag=true]:bg-[color-mix(in_oklab,var(--foreground)_55%,transparent)] motion-reduce:transition-none',
  thumbY: 'end-0 top-0 transition-[background-color,width] w-[var(--sa-size)] hover:w-[calc(var(--sa-size)+2px)] data-[drag=true]:w-[calc(var(--sa-size)+2px)]',
  thumbX: 'bottom-0 left-0 transition-[background-color,height] h-[var(--sa-size)] hover:h-[calc(var(--sa-size)+2px)] data-[drag=true]:h-[calc(var(--sa-size)+2px)]',
};

const MIN_THUMB = 24;
const GROW = 2;

type Axis = 'y' | 'x';

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function fit(scrollSize: number, clientSize: number, offset: number, track: number) {
  const max = scrollSize - clientSize;
  const over = max > 1 && track > 0;
  if (!over) return { over: false, len: 0, pos: 0, max: 0, free: 0 };
  const len = Math.min(track, Math.max(MIN_THUMB, (track * clientSize) / scrollSize));
  const free = track - len;
  const progress = Math.min(1, Math.max(0, offset / max));
  return { over, len, pos: progress * free, max, free };
}

/** A scroll container with its own thin overlay scrollbar. The content scrolls natively, so wheel, touch, keyboard, focus and find-in-page keep working; only the bar is drawn here. */
export function ScrollArea({
  children,
  orientation = 'vertical',
  type = 'hover',
  hideDelay = 600,
  size = 8,
  inset = 2,
  height,
  maxHeight,
  className,
  viewportClassName,
  viewportRef,
  onScroll,
  ariaLabel,
}: ScrollAreaProps) {
  const view = useRef<HTMLDivElement | null>(null);
  const trackY = useRef<HTMLDivElement>(null);
  const trackX = useRef<HTMLDivElement>(null);
  const thumbY = useRef<HTMLDivElement>(null);
  const thumbX = useRef<HTMLDivElement>(null);
  const drag = useRef<{ axis: Axis; start: number; from: number } | null>(null);
  const scrollTimer = useRef<number | undefined>(undefined);
  const hoverTimer = useRef<number | undefined>(undefined);
  const [over, setOver] = useState({ y: false, x: false });
  const [hover, setHover] = useState(false);
  const [scrolling, setScrolling] = useState(false);
  const [dragging, setDragging] = useState<Axis | null>(null);

  const withY = orientation !== 'horizontal';
  const withX = orientation !== 'vertical';
  const thickness = size + GROW;

  const update = useCallback(() => {
    const el = view.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === 'rtl';
    const y = withY && trackY.current ? fit(el.scrollHeight, el.clientHeight, el.scrollTop, trackY.current.clientHeight) : null;
    const x = withX && trackX.current ? fit(el.scrollWidth, el.clientWidth, rtl ? -el.scrollLeft : el.scrollLeft, trackX.current.clientWidth) : null;
    if (y && thumbY.current) {
      thumbY.current.style.height = `${y.len}px`;
      thumbY.current.style.transform = `translate3d(0, ${y.pos}px, 0)`;
    }
    if (x && thumbX.current && trackX.current) {
      thumbX.current.style.width = `${x.len}px`;
      thumbX.current.style.transform = `translate3d(${rtl ? x.free - x.pos : x.pos}px, 0, 0)`;
    }
    const next = { y: !!y?.over, x: !!x?.over };
    setOver((prev) => (prev.y === next.y && prev.x === next.x ? prev : next));
  }, [withY, withX]);

  useLayoutEffect(update);
  useLayoutEffect(update, [over.y, over.x, size, inset]);

  useEffect(() => {
    const el = view.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    const watch = () => {
      ro.disconnect();
      ro.observe(el);
      Array.from(el.children).forEach((child) => ro.observe(child));
    };
    watch();
    const mo = new MutationObserver(() => {
      watch();
      update();
    });
    mo.observe(el, { childList: true });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, [update]);

  useEffect(
    () => () => {
      window.clearTimeout(scrollTimer.current);
      window.clearTimeout(hoverTimer.current);
    },
    [],
  );

  const setRefs = useCallback(
    (node: HTMLDivElement | null) => {
      view.current = node;
      if (typeof viewportRef === 'function') viewportRef(node);
      else if (viewportRef) viewportRef.current = node;
    },
    [viewportRef],
  );

  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    update();
    setScrolling(true);
    window.clearTimeout(scrollTimer.current);
    scrollTimer.current = window.setTimeout(() => setScrolling(false), hideDelay);
    onScroll?.(event);
  };

  const enter = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    window.clearTimeout(hoverTimer.current);
    setHover(true);
  };
  const leave = () => {
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setHover(false), hideDelay);
  };

  const awake = type === 'always' || type === 'auto' || scrolling || dragging !== null || (type === 'hover' && hover);
  const show = (axis: Axis) => (axis === 'y' ? over.y : over.x) && awake;

  const startDrag = (axis: Axis) => (event: PointerEvent<HTMLDivElement>) => {
    const el = view.current;
    if (!el || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const rtl = getComputedStyle(el).direction === 'rtl';
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { axis, start: axis === 'y' ? event.clientY : event.clientX, from: axis === 'y' ? el.scrollTop : rtl ? -el.scrollLeft : el.scrollLeft };
    setDragging(axis);
  };

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const el = view.current;
    const state = drag.current;
    if (!el || !state) return;
    const rtl = getComputedStyle(el).direction === 'rtl';
    if (state.axis === 'y' && trackY.current) {
      const m = fit(el.scrollHeight, el.clientHeight, el.scrollTop, trackY.current.clientHeight);
      if (m.free > 0) el.scrollTop = state.from + ((event.clientY - state.start) * m.max) / m.free;
    } else if (state.axis === 'x' && trackX.current) {
      const m = fit(el.scrollWidth, el.clientWidth, state.from, trackX.current.clientWidth);
      if (m.free > 0) {
        const next = state.from + (((event.clientX - state.start) * (rtl ? -1 : 1)) * m.max) / m.free;
        el.scrollLeft = rtl ? -next : next;
      }
    }
  };

  const endDrag = () => {
    drag.current = null;
    setDragging(null);
  };

  const page = (axis: Axis) => (event: PointerEvent<HTMLDivElement>) => {
    const el = view.current;
    const thumb = (axis === 'y' ? thumbY : thumbX).current;
    if (!el || !thumb || event.target !== event.currentTarget || event.button !== 0) return;
    event.stopPropagation();
    const at = thumb.getBoundingClientRect();
    const behavior = reduced() ? 'auto' : 'smooth';
    if (axis === 'y') {
      const dir = event.clientY < at.top ? -1 : event.clientY > at.bottom ? 1 : 0;
      el.scrollBy({ top: dir * el.clientHeight * 0.875, behavior });
    } else {
      const dir = event.clientX < at.left ? -1 : event.clientX > at.right ? 1 : 0;
      el.scrollBy({ left: dir * el.clientWidth * 0.875, behavior });
    }
  };

  const rootStyle: CSSProperties = { height, maxHeight };
  const mode = orientation === 'vertical' ? S.y : orientation === 'horizontal' ? S.x : S.both;
  const region = ariaLabel ? { role: 'region', tabIndex: 0, 'aria-label': ariaLabel } : {};

  return (
    <div data-slot="scroll-area" onPointerEnter={enter} onPointerLeave={leave} className={[S.root, className].filter(Boolean).join(' ')} style={rootStyle}>
      <div
        ref={setRefs}
        data-slot="scroll-area-viewport"
        onScroll={handleScroll}
        className={[S.viewport, mode, viewportClassName].filter(Boolean).join(' ')}
        {...region}
      >
        {children}
      </div>
      {withY && (
        <div
          ref={trackY}
          aria-hidden="true"
          data-show={show('y')}
          data-groove={type === 'always' && over.y}
          onPointerDown={page('y')}
          className={S.track}
          style={{ top: inset, bottom: inset + (withX && over.x ? thickness : 0), insetInlineEnd: inset, width: thickness }}
        >
          <div
            ref={thumbY}
            data-drag={dragging === 'y'}
            onPointerDown={startDrag('y')}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className={`${S.thumb} ${S.thumbY}`}
            style={{ '--sa-size': `${size}px` } as CSSProperties}
          />
        </div>
      )}
      {withX && (
        <div
          ref={trackX}
          aria-hidden="true"
          data-show={show('x')}
          data-groove={type === 'always' && over.x}
          onPointerDown={page('x')}
          className={S.track}
          style={{ bottom: inset, insetInlineStart: inset, insetInlineEnd: inset + (withY && over.y ? thickness : 0), height: thickness }}
        >
          <div
            ref={thumbX}
            data-drag={dragging === 'x'}
            onPointerDown={startDrag('x')}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className={`${S.thumb} ${S.thumbX}`}
            style={{ '--sa-size': `${size}px` } as CSSProperties}
          />
        </div>
      )}
    </div>
  );
}
