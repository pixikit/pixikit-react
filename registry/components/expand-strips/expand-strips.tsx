'use client';

import { useState, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type ExpandStripsItem = { image: string; label?: string; link?: string; alt?: string };

export type ExpandStripsProps = {
  /** The panels: an image, and optionally a label, a link and alt text. */
  items?: ExpandStripsItem[];
  /** The panel that is open on load, counting from 0. */
  defaultIndex?: number;
  /** Color of the bar beside the caption and of the focus ring. */
  accentColor?: string;
  /** Color of the gradient under the caption and of the dimming on closed panels. */
  overlayColor?: string;
  /** Color of the caption text. */
  textColor?: string;
  /** Drains the color from closed panels; the open one keeps it. */
  grayscale?: boolean;
  /** Shows the caption on the open panel. */
  showLabels?: boolean;
  /** How long a panel takes to open or close, in seconds. */
  duration?: number;
  /** The easing of every transition, by its common name. */
  ease?: 'power1.out' | 'power2.out' | 'power3.out' | 'power4.out' | 'expo.out' | 'back.out' | 'power2.inOut' | 'sine.inOut' | 'none';
  /** How far the image drifts inside its panel as panels resize; 0 turns it off. */
  parallax?: number;
  /** How far closed panels turn away in 3D, in degrees. */
  tilt?: number;
  /** The delay between the caption bar and its text, in seconds. */
  stagger?: number;
  /** What opens a panel with a mouse. Focus and tap always open it. */
  trigger?: 'hover' | 'click';
  /** The height of the row in pixels (the width of the column when vertical). */
  height?: number;
  /** The space between panels, in pixels. */
  gap?: number;
  /** The corner radius of each panel, in pixels. */
  radius?: number;
  /** The share of the row the open panel takes, from 0.2 to 0.9. */
  expandRatio?: number;
  /** Lays the panels out as a row or as a column. */
  orientation?: 'horizontal' | 'vertical';
  className?: string;
};

const EASE = {
  'power1.out': 'cubic-bezier(0.5, 1, 0.89, 1)',
  'power2.out': 'cubic-bezier(0.33, 1, 0.68, 1)',
  'power3.out': 'cubic-bezier(0.22, 1, 0.36, 1)',
  'power4.out': 'cubic-bezier(0.16, 1, 0.3, 1)',
  'expo.out': 'cubic-bezier(0.19, 1, 0.22, 1)',
  'back.out': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  'power2.inOut': 'cubic-bezier(0.65, 0, 0.35, 1)',
  'sine.inOut': 'cubic-bezier(0.37, 0, 0.63, 1)',
  none: 'linear',
};

const scene = (i: number) => {
  const h = (i * 47 + 200) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h} 70% 58%)"/><stop offset=".6" stop-color="hsl(${(h + 40) % 360} 80% 76%)"/><stop offset="1" stop-color="hsl(${(h + 70) % 360} 85% 84%)"/></linearGradient></defs><rect width="800" height="1000" fill="url(#s)"/><circle cx="${260 + (i % 3) * 140}" cy="${320 + (i % 2) * 80}" r="86" fill="#fff" fill-opacity=".8"/><path d="M0 640Q200 520 400 620T800 580V1000H0Z" fill="hsl(${(h + 20) % 360} 45% 42%)"/><path d="M0 760Q250 640 480 740T800 700V1000H0Z" fill="hsl(${(h + 10) % 360} 50% 30%)"/><path d="M0 880Q300 780 520 860T800 840V1000H0Z" fill="hsl(${h} 55% 18%)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const DEFAULT_ITEMS: ExpandStripsItem[] = ['Canyon', 'Ridgeline', 'Falls', 'Harbor', 'Skyline'].map(
  (label, i) => ({ image: scene(i), label }),
);

/** A row of image panels: the hovered, focused or tapped one opens wide and shows its caption while the rest narrow, tilt and dim. */
export function ExpandStrips({
  items = DEFAULT_ITEMS,
  defaultIndex = 2,
  accentColor = '#ffffff',
  overlayColor = '#060010',
  textColor = '#ffffff',
  grayscale = true,
  showLabels = true,
  duration = 0.6,
  ease = 'power3.out',
  parallax = 0.5,
  tilt = 8,
  stagger = 0.06,
  trigger = 'hover',
  height = 460,
  gap = 10,
  radius = 16,
  expandRatio = 0.52,
  orientation = 'horizontal',
  className,
}: ExpandStripsProps) {
  const [picked, setPicked] = useState(defaultIndex);
  const count = items.length;
  const active = Math.min(Math.max(0, picked), Math.max(0, count - 1));
  const vertical = orientation === 'vertical';
  const ratio = Math.min(0.9, Math.max(0.2, expandRatio));
  const grow = count > 1 ? (ratio / (1 - ratio)) * (count - 1) : 1;
  const move = `${duration}s ${EASE[ease]}`;
  const late = duration * 0.35;

  return (
    <div
      role="list"
      aria-label="Image gallery"
      data-slot="expand-strips"
      className={cn('flex w-full max-w-full [perspective:1200px]', className)}
      style={
        {
          flexDirection: vertical ? 'column' : 'row',
          height: vertical ? Math.max(height, count * 96) : height,
          width: vertical ? height : undefined,
          gap,
          '--ag-accent': accentColor,
          '--ag-overlay': overlayColor,
          '--ag-text': textColor,
        } as CSSProperties
      }
    >
      {items.map((item, i) => {
        const open = i === active;
        const side = Math.sign(i - active);
        const Tag = item.link ? 'a' : 'div';
        return (
          <Tag
            key={i}
            role="listitem"
            href={item.link}
            tabIndex={0}
            aria-label={item.alt ?? item.label}
            aria-current={open || undefined}
            onPointerEnter={(event) => {
              if (trigger === 'hover' && event.pointerType === 'mouse') setPicked(i);
            }}
            onFocus={() => setPicked(i)}
            onClick={(event) => {
              if (!open && item.link) event.preventDefault();
              setPicked(i);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') setPicked(i);
            }}
            className={'relative block min-h-0 min-w-0 cursor-pointer overflow-hidden outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ag-accent)] motion-reduce:!transition-none'}
            style={{
              flex: `${open ? grow : 1} 1 0%`,
              borderRadius: radius,
              transform: open ? 'none' : vertical ? `rotateX(${-side * tilt}deg)` : `rotateY(${side * tilt}deg)`,
              transition: `flex-grow ${move}, transform ${move}`,
            }}
          >
            <img
              src={item.image}
              alt={item.alt ?? ''}
              draggable={false}
              className={'absolute left-1/2 top-1/2 max-w-none select-none object-cover motion-reduce:!transition-none'}
              style={{
                width: vertical ? '100%' : `max(100%, ${Math.round(height * 0.92)}px)`,
                height: vertical ? `max(100%, ${Math.round(height * 0.92)}px)` : '100%',
                transform: `translate(-50%, -50%) translate${vertical ? 'Y' : 'X'}(${open ? 0 : side * parallax * 28}px) scale(${open ? 1 : 1 + parallax * 0.08})`,
                filter: !open && grayscale ? 'grayscale(1)' : 'none',
                transition: `transform ${move}, filter ${move}`,
              }}
            />
            <span
              aria-hidden
              className={'absolute inset-0 bg-[var(--ag-overlay)] motion-reduce:!transition-none'}
              style={{ opacity: open ? 0 : 0.42, transition: `opacity ${move}` }}
            />
            <span
              aria-hidden
              className={'absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(to_top,var(--ag-overlay),transparent)] motion-reduce:!transition-none'}
              style={{ opacity: open && showLabels && item.label ? 0.8 : 0, transition: `opacity ${move}` }}
            />
            {showLabels && item.label && (
              <span className={'absolute bottom-5 left-5 flex items-center gap-2.5 whitespace-nowrap text-[17px] font-semibold leading-none text-[var(--ag-text)]'}>
                <span
                  aria-hidden
                  className={'block h-5 w-[3px] origin-bottom rounded-full bg-[var(--ag-accent)] motion-reduce:!transition-none'}
                  style={{
                    transform: `scaleY(${open ? 1 : 0})`,
                    transition: `transform ${duration * 0.6}s ${EASE[ease]} ${open ? late : 0}s`,
                  }}
                />
                <span
                  className={'block motion-reduce:!transition-none'}
                  style={{
                    opacity: open ? 1 : 0,
                    transform: `translateX(${open ? 0 : -8}px)`,
                    transition: `opacity ${duration * 0.6}s ease ${open ? late + stagger : 0}s, transform ${duration * 0.6}s ${EASE[ease]} ${open ? late + stagger : 0}s`,
                  }}
                >
                  {item.label}
                </span>
              </span>
            )}
          </Tag>
        );
      })}
    </div>
  );
}
