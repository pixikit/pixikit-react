'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';

export type TickRailProps = {
  /** Labels rendered as the list of sidebar entries. */
  items?: string[];
  /** Color items and markers shift toward as the cursor gets close. */
  accentColor?: string;
  /** Resting color of the item labels. */
  textColor?: string;
  /** Resting color of the leading marker lines. */
  markerColor?: string;
  /** Show the zero-padded index before each label. */
  showIndex?: boolean;
  /** Show the marker lines and short ticks beside each item. */
  showMarker?: boolean;
  /** Vertical distance in pixels within which the cursor influences an item. */
  proximityRadius?: number;
  /** Maximum horizontal shift in pixels the label slides at full proximity. */
  maxShift?: number;
  /** Curve mapping cursor distance to the proximity effect. */
  falloff?: 'linear' | 'smooth' | 'sharp';
  /** Length in pixels of the marker line; the in-between ticks scale from this too. */
  markerLength?: number;
  /** Gap in pixels between the labels and the markers. */
  markerGap?: number;
  /** Length of the in-between ticks as a fraction of markerLength. */
  tickScale?: number;
  /** When true, the in-between ticks also grow with cursor proximity. */
  scaleTick?: boolean;
  /** Vertical gap between items in pixels. */
  itemGap?: number;
  /** Font size of the labels in rem. */
  fontSize?: number;
  /** Transition duration in milliseconds for the proximity response. */
  smoothing?: number;
  /** Index of the item selected on mount. */
  defaultActive?: number | null;
  /** Called when an item is clicked; the clicked item also becomes active. */
  onItemClick?: (index: number, label: string) => void;
  className?: string;
};

const DEFAULT_ITEMS = ['Overview', 'Components', 'Animations', 'Backgrounds', 'Showcase', 'Playground', 'Templates', 'Changelog'];

const S = {
  root: 'relative m-0 inline-flex list-none flex-col p-0',
  row: 'relative flex items-center',
  marker: 'block h-px shrink-0 origin-left motion-reduce:!transition-none',
  tick: 'pointer-events-none absolute left-0 h-px origin-left motion-reduce:!transition-none',
  item: 'flex cursor-pointer items-baseline gap-2.5 border-0 bg-transparent p-0 text-left leading-[1.25] outline-none focus-visible:underline motion-reduce:!transition-none',
  index: 'font-mono text-[0.85em] tabular-nums',
};

const CURVES = {
  linear: (p: number) => p,
  smooth: (p: number) => p * p * (3 - 2 * p),
  sharp: (p: number) => p * p * p,
};

export function TickRail({
  items = DEFAULT_ITEMS,
  accentColor = '#A855F7',
  textColor = 'var(--muted-foreground)',
  markerColor = 'color-mix(in srgb, var(--muted-foreground) 55%, transparent)',
  showIndex = true,
  showMarker = true,
  proximityRadius = 100,
  maxShift = 30,
  falloff = 'smooth',
  markerLength = 60,
  markerGap = 0,
  tickScale = 0.5,
  scaleTick = true,
  itemGap = 20,
  fontSize = 1.1,
  smoothing = 100,
  defaultActive = null,
  onItemClick,
  className = '',
}: TickRailProps) {
  const root = useRef<HTMLUListElement>(null);
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const ticks = useRef<(HTMLSpanElement | null)[]>([]);
  const pointer = useRef<number | null>(null);
  const [active, setActive] = useState<number | null>(defaultActive);
  const [focused, setFocused] = useState<number | null>(null);

  // Writes each row's closeness to the pointer as --p, in layout px so an ancestor scale does not skew it.
  const apply = useCallback(() => {
    const curve = CURVES[falloff];
    const near = (centre: number) => (pointer.current === null ? 0 : curve(Math.max(0, 1 - Math.abs(pointer.current - centre) / Math.max(1, proximityRadius))));
    rows.current.forEach((row, index) => {
      if (!row) return;
      const p = index === active || index === focused ? 1 : near(row.offsetTop + row.offsetHeight / 2);
      row.style.setProperty('--p', p.toFixed(3));
      const tick = ticks.current[index];
      if (tick) tick.style.setProperty('--p', (scaleTick ? near(row.offsetTop + row.offsetHeight + itemGap / 2) : 0).toFixed(3));
    });
  }, [falloff, proximityRadius, active, focused, scaleTick, itemGap]);

  useEffect(apply, [apply, items]);

  const track = (clientY: number) => {
    const el = root.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    pointer.current = (clientY - rect.top) / (rect.height / el.offsetHeight || 1);
    apply();
  };

  const ease = `${Math.max(0, smoothing)}ms ease-out`;
  const tint = (from: string) => `color-mix(in srgb, ${accentColor} min(100%, calc(var(--p, 0) * 180%)), ${from})`;

  return (
    <ul
      ref={root}
      className={`${S.root} ${className}`}
      style={{ gap: itemGap, fontSize: `${fontSize}rem` } as CSSProperties}
      onPointerMove={(event) => track(event.clientY)}
      onPointerLeave={() => {
        pointer.current = null;
        apply();
      }}
    >
      {items.map((label, index) => (
        <li
          key={index}
          ref={(node) => {
            rows.current[index] = node;
          }}
          className={S.row}
        >
          {showMarker ? (
            <span style={{ width: markerLength, marginRight: markerGap, flex: 'none' }}>
              <span className={S.marker} style={{ width: markerLength, background: tint(markerColor), scale: 'calc(0.7 + var(--p, 0) * 0.3) 1', transition: `scale ${ease}, background-color ${ease}` }} />
            </span>
          ) : null}
          {showMarker && index < items.length - 1 ? (
            <span
              ref={(node) => {
                ticks.current[index] = node;
              }}
              aria-hidden="true"
              className={S.tick}
              style={{ top: `calc(100% + ${itemGap / 2}px)`, width: markerLength * tickScale, background: tint(markerColor), scale: 'calc(0.7 + var(--p, 0) * 0.3) 1', transition: `scale ${ease}, background-color ${ease}` }}
            />
          ) : null}
          <button
            type="button"
            className={S.item}
            aria-current={active === index ? 'true' : undefined}
            style={{ color: tint(textColor), translate: `calc(var(--p, 0) * ${maxShift}px) 0`, transition: `translate ${ease}, color ${ease}`, font: 'inherit' }}
            onFocus={() => setFocused(index)}
            onBlur={() => setFocused(null)}
            onClick={() => {
              setActive(index);
              onItemClick?.(index, label);
            }}
          >
            {showIndex ? <span className={S.index}>{String(index + 1).padStart(2, '0')}</span> : null}
            {label}
          </button>
        </li>
      ))}
    </ul>
  );
}
