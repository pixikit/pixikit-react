'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';

export type GlideGridItem = { src: string; alt?: string };

export type GlideGridProps = {
  /** The images; they repeat until count is filled. */
  items?: GlideGridItem[];
  /** How many tiles the grid holds; the items repeat to fill it. */
  count?: number;
  /** Tiles per row. */
  columns?: number;
  /** Drag the grid around with momentum. */
  enableDrag?: boolean;
  /** Move the grid with the mouse wheel or trackpad. */
  enableWheel?: boolean;
  /** Resistance when dragging past the edge, from 0 to 1; higher resists more. */
  edgeResistance?: number;
  /** Seconds the tiles take to appear. */
  introDuration?: number;
  /** Called when a tile is clicked. */
  onItemClick?: (item: GlideGridItem, index: number) => void;
  className?: string;
  /** Class for the grid element. */
  gridClassName?: string;
  /** Class for every tile. */
  itemClassName?: string;
  /** Pixels the grid may be dragged past its edges before it stops. */
  boundsPadding?: { x: number; y: number };
  /** 'absolute' fills the nearest positioned parent; 'fixed' fills the window. */
  containerMode?: 'fixed' | 'absolute';
  /** Scale of the whole grid. */
  scale?: number;
  /** Space between tiles, in viewport width percent. */
  gap?: number;
  /** Seconds the wheel movement takes to settle; higher is slower and smoother. */
  wheelSmoothing?: number;
};

const swatch = (i: number) => {
  const hue = (i * 53 + 10) % 360;
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 60% 66%)"/><stop offset="1" stop-color="hsl(${(hue + 50) % 360} 55% 36%)"/></linearGradient></defs><rect width="200" height="200" fill="url(#g)"/><circle cx="${60 + (i % 4) * 28}" cy="${80 + (i % 3) * 18}" r="38" fill="hsl(${hue} 80% 90% / .5)"/></svg>`,
  )}`;
};
const DEFAULT_ITEMS: GlideGridItem[] = Array.from({ length: 12 }, (_, i) => ({ src: swatch(i), alt: `Gradient tile ${i + 1}` }));
const DEFAULT_BOUNDS = { x: 200, y: 100 };

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const S = {
  root: 'inset-0 cursor-grab touch-none select-none overflow-hidden outline-none data-[mode=absolute]:absolute data-[mode=fixed]:fixed data-[dragging=true]:cursor-grabbing data-[draggable=false]:cursor-default',
  grid: 'absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 will-change-transform',
  column: 'flex flex-col',
  item: 'group relative block aspect-square cursor-pointer appearance-none border-0 bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)] motion-reduce:!transition-none',
  image: 'pointer-events-none block size-full max-w-none object-cover transition-transform duration-300 ease-in-out group-hover:scale-105 motion-reduce:transition-none',
};

export function GlideGrid({
  items = DEFAULT_ITEMS,
  count = 60,
  columns = 10,
  enableDrag = true,
  enableWheel = false,
  edgeResistance = 0.9,
  introDuration = 0.5,
  onItemClick,
  className,
  gridClassName,
  itemClassName,
  boundsPadding = DEFAULT_BOUNDS,
  containerMode = 'absolute',
  scale = 0.6,
  gap = 6,
  wheelSmoothing = 1,
}: GlideGridProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const clickRef = useRef(onItemClick);
  const [ready, setReady] = useState(false);

  const cols = Math.max(1, Math.round(columns));
  const base = items.length ? items : DEFAULT_ITEMS;
  const total = Math.max(1, Math.round(count));
  const rows = Math.ceil(total / cols);
  const tile = (100 / 9 / 0.6) * scale;
  const space = gap * scale;
  const padX = boundsPadding.x;
  const padY = boundsPadding.y;

  useEffect(() => {
    clickRef.current = onItemClick;
  }, [onItemClick]);

  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const grid = gridRef.current;
    if (!root || !grid) return;
    const still = calm();
    const pos = { x: 0, y: 0 };
    const tgt = { x: 0, y: 0 };
    const vel = { x: 0, y: 0 };
    let dragging = false;
    let moved = 0;
    let last = { x: 0, y: 0, t: 0 };
    let limX = 0;
    let limY = 0;
    let raf = 0;
    let prev = performance.now();

    const measure = () => {
      limX = Math.max(0, (grid.offsetWidth - root.clientWidth) / 2 + padX);
      limY = Math.max(0, (grid.offsetHeight - root.clientHeight) / 2 + padY);
    };
    const clampTo = (v: number, lim: number) => Math.min(lim, Math.max(-lim, v));
    const apply = () => {
      grid.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0)`;
    };
    const drag = (axis: 'x' | 'y', delta: number, lim: number) => {
      const out = Math.abs(pos[axis]) >= lim && Math.sign(delta) === Math.sign(pos[axis]);
      pos[axis] += out ? delta * (1 - edgeResistance) : delta;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const f = dt * 60;
      if (!dragging) {
        if (!still && (Math.abs(vel.x) > 0.05 || Math.abs(vel.y) > 0.05)) {
          drag('x', vel.x * f, limX);
          drag('y', vel.y * f, limY);
          vel.x *= Math.pow(0.91, f);
          vel.y *= Math.pow(0.91, f);
          tgt.x = pos.x;
          tgt.y = pos.y;
        } else {
          vel.x = 0;
          vel.y = 0;
          const k = still ? 1 : 1 - Math.exp(-dt / Math.max(0.03, wheelSmoothing / 3));
          pos.x += (tgt.x - pos.x) * k;
          pos.y += (tgt.y - pos.y) * k;
        }
        const homeX = clampTo(pos.x, limX);
        const homeY = clampTo(pos.y, limY);
        if (homeX !== pos.x || homeY !== pos.y) {
          const k = still ? 1 : 1 - Math.pow(0.85, f);
          pos.x += (homeX - pos.x) * k;
          pos.y += (homeY - pos.y) * k;
          tgt.x = pos.x;
          tgt.y = pos.y;
        }
      }
      apply();
      raf = requestAnimationFrame(tick);
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      tgt.x = clampTo(tgt.x - e.deltaX, limX);
      tgt.y = clampTo(tgt.y - e.deltaY, limY);
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true;
      moved = 0;
      vel.x = 0;
      vel.y = 0;
      last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      root.dataset.dragging = 'true';
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 6 && !root.hasPointerCapture(e.pointerId)) root.setPointerCapture(e.pointerId);
      drag('x', dx, limX);
      drag('y', dy, limY);
      vel.x = vel.x * 0.4 + dx * 0.6;
      vel.y = vel.y * 0.4 + dy * 0.6;
      last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      tgt.x = pos.x;
      tgt.y = pos.y;
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      delete root.dataset.dragging;
      if (e.timeStamp - last.t > 90) {
        vel.x = 0;
        vel.y = 0;
      }
    };
    const onClickCapture = (e: MouseEvent) => {
      if (moved > 6) {
        e.stopPropagation();
        e.preventDefault();
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    ro.observe(grid);
    if (enableWheel) root.addEventListener('wheel', onWheel, { passive: false });
    if (enableDrag) {
      root.addEventListener('pointerdown', onDown);
      root.addEventListener('pointermove', onMove);
      root.addEventListener('pointerup', onUp);
      root.addEventListener('pointercancel', onUp);
      root.addEventListener('click', onClickCapture, true);
    }
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      root.removeEventListener('wheel', onWheel);
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerup', onUp);
      root.removeEventListener('pointercancel', onUp);
      root.removeEventListener('click', onClickCapture, true);
    };
  }, [enableDrag, enableWheel, edgeResistance, wheelSmoothing, scale, padX, padY, cols, rows, gap, total]);

  const gridStyle: CSSProperties = { columnGap: `${space}vw` };
  const midC = (cols - 1) / 2;
  const midR = (rows - 1) / 2;
  const far = Math.hypot(midC, midR) || 1;

  return (
    <div ref={rootRef} data-slot="glide-grid" data-mode={containerMode} data-draggable={enableDrag} role="region" aria-label="Image grid" className={`${S.root} ${className ?? ''}`}>
      <div ref={gridRef} className={`${S.grid} ${gridClassName ?? ''}`} style={gridStyle}>
        {Array.from({ length: cols }, (_, c) => (
          <div key={c} className={S.column} style={{ rowGap: `${space}vw`, marginTop: c % 2 ? `${space * 2}vw` : undefined }}>
            {Array.from({ length: Math.max(0, Math.ceil((total - c) / cols)) }, (_, r) => {
              const i = r * cols + c;
              const item = base[(i + r * 3) % base.length];
              const dist = Math.hypot(c - midC, r - midR) / far;
              const delay = (dist * introDuration * 0.5).toFixed(2);
              const tileStyle: CSSProperties = {
                width: `${tile}vw`,
                ...(ready
                  ? { opacity: 1, transform: 'scale(1)', transition: `opacity ${introDuration}s ease ${delay}s, transform ${introDuration}s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s` }
                  : { opacity: 0, transform: 'scale(0.5)' }),
              };
              const img = <img src={item.src} alt={item.alt ?? ''} draggable={false} className={S.image} />;
              return onItemClick ? (
                <button key={i} type="button" className={`${S.item} ${itemClassName ?? ''}`} style={tileStyle} onClick={() => clickRef.current?.(item, i)}>
                  {img}
                </button>
              ) : (
                <div key={i} className={`${S.item} ${itemClassName ?? ''}`} style={tileStyle}>
                  {img}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
