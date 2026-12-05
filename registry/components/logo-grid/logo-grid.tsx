'use client';

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';

export type LogoGridItem = {
  /** Name shown in the cell corner. */
  label: string;
  /** The logo: an inline SVG or an image. */
  logo: ReactNode;
  /** Makes the cell a link. */
  href?: string;
};

export type LogoGridProps = {
  /** The cells. Eight made-up marks show when left out. */
  items?: LogoGridItem[];
  /** Heading centred above the grid. Leave empty for none. */
  heading?: string;
  /** Most cells per row; the grid drops columns when it gets narrow. */
  columns?: number;
  /** Narrowest a cell may get before the grid drops a column, in px. */
  minCellWidth?: number;
  /** Widest the grid grows, in px. */
  width?: number;
  /** Logo size, in px. */
  logoSize?: number;
  /** How much the logo grows on hover. */
  hoverScale?: number;
  /** Most the logo tilts toward the pointer, in degrees. */
  tilt?: number;
  /** How far the logo lifts off its glow on hover, in px. */
  depth?: number;
  /** Distance of the viewer for the tilt, in px; smaller is stronger. */
  perspective?: number;
  /** Soft blurred copies of the logo behind it. */
  glow?: boolean;
  /** Strength of the glow, 0 to 1. */
  glowOpacity?: number;
  /** Logos start blurred and sharpen when the grid scrolls into view. */
  blurIn?: boolean;
  /** Seconds the hover takes. */
  duration?: number;
  /** Draws hairlines between the cells. */
  dividers?: boolean;
  /** Hairline colour. */
  borderColor?: string;
  /** Cell fill. */
  backgroundColor?: string;
  /** Label colour at rest. */
  labelColor?: string;
  /** Label colour on hover. */
  labelHoverColor?: string;
  /** Label size, in px. */
  labelSize?: number;
  /** Space between the label and the cell corner, in px. */
  labelPadding?: number;
  /** Shows the labels. */
  showLabels?: boolean;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'mx-auto block w-full',
  heading: 'm-0 text-center text-2xl font-semibold',
  grid: 'grid',
  cell: 'group/lg relative flex aspect-square items-center justify-center text-inherit no-underline outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)]',
  label: 'absolute left-0 top-0 leading-none text-[color:var(--pk-lg-label)] transition-colors duration-[250ms] group-hover/lg:text-[color:var(--pk-lg-label-hover)] group-focus-visible/lg:text-[color:var(--pk-lg-label-hover)] motion-reduce:transition-none',
  stage: 'pointer-events-none flex items-center justify-center',
  tilt: 'relative transition-transform duration-100 ease-out [transform-style:preserve-3d] motion-reduce:transition-none',
  layer: 'absolute inset-0 flex items-center justify-center transition-[transform,filter,opacity] ease-out [transform:translateZ(0px)_scale(1)] group-hover/lg:[transform:translateZ(var(--pk-lg-z))_scale(var(--pk-lg-scale))] motion-reduce:transition-none [&>img]:size-full [&>img]:object-contain [&>svg]:size-full',
};

const mark = (color: string, shape: ReactNode) => (
  <svg viewBox="0 0 48 48" fill={color} aria-hidden="true">
    {shape}
  </svg>
);

const SAMPLE: LogoGridItem[] = [
  { label: 'Northwind', logo: mark('#6d5efc', <path d="M24 4l18 34H6L24 4zm0 12l-8 16h16l-8-16z" fillRule="evenodd" />) },
  { label: 'Lumen', logo: mark('#f59e0b', <path d="M24 6a18 18 0 100 36 18 18 0 000-36zm0 9a9 9 0 110 18 9 9 0 010-18z" fillRule="evenodd" />) },
  { label: 'Tessel', logo: mark('#10b981', <path d="M6 6h16v16H6zM26 6h16v16H26zM6 26h16v16H6zM30 30h8v8h-8z" />) },
  { label: 'Quill', logo: mark('#ef4444', <path d="M40 6C22 8 10 20 8 42l8-8c12 0 22-10 24-28zM18 30l10-10" />) },
  { label: 'Harbor', logo: mark('#0ea5e9', <path d="M6 30c6 0 6-6 12-6s6 6 12 6 6-6 12-6v8c-6 0-6 6-12 6s-6-6-12-6-6 6-12 6zM6 16c6 0 6-6 12-6s6 6 12 6 6-6 12-6v8c-6 0-6 6-12 6s-6-6-12-6-6 6-12 6z" />) },
  { label: 'Fable', logo: mark('#ec4899', <path d="M24 5l5.5 13.5L43 24l-13.5 5.5L24 43l-5.5-13.5L5 24l13.5-5.5L24 5z" />) },
  { label: 'Orbit', logo: mark('#8b5cf6', <path d="M24 16a8 8 0 110 16 8 8 0 010-16zM4 24c0-4 9-8 20-8v3c-9 0-16 3-16 5s7 5 16 5 16-3 16-5c0-1-1.500-2-4-3l1.500-2.500C41.500 20 44 22 44 24c0 4-9 8-20 8S4 28 4 24z" />) },
  { label: 'Cinder', logo: mark('#f97316', <path d="M8 40V8h14a10 10 0 017 17 10 10 0 01-5 15H8zm8-20h6a3 3 0 000-6h-6v6zm0 12h8a3 3 0 000-6h-8v6z" fillRule="evenodd" />) },
];

const LAYERS = [
  { blur: 8, opacity: 0.15, z: -0.5 },
  { blur: 4, opacity: 0.2, z: 0 },
  { blur: 2, opacity: 0.5, z: 0.5 },
  { blur: 0, opacity: 1, z: 1 },
];

/** A grid of logos that lift off a soft glow and tilt toward the pointer. */
export function LogoGrid({
  items = SAMPLE,
  heading = '',
  columns = 4,
  minCellWidth = 140,
  width = 938,
  logoSize = 73,
  hoverScale = 1.15,
  tilt = 19,
  depth = 50,
  perspective = 600,
  glow = true,
  glowOpacity = 1,
  blurIn = true,
  duration = 0.3,
  dividers = true,
  borderColor = 'var(--border)',
  backgroundColor = 'var(--background)',
  labelColor = 'var(--muted-foreground)',
  labelHoverColor = 'var(--foreground)',
  labelSize = 16,
  labelPadding = 15,
  showLabels = true,
  className = '',
  style,
}: LogoGridProps) {
  const root = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const sharp = !blurIn || seen;

  useEffect(() => {
    if (!blurIn) return;
    const el = root.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [blurIn]);

  // Ratios of the cell box, so the tilt is right under a scaled ancestor too.
  const onMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch') return;
    const cell = event.currentTarget;
    const target = cell.querySelector<HTMLElement>('[data-tilt]');
    if (!target) return;
    const rect = cell.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    target.style.transform = `rotateX(${(-y * tilt).toFixed(2)}deg) rotateY(${(x * tilt).toFixed(2)}deg)`;
  };
  const onLeave = (event: PointerEvent<HTMLElement>) => {
    const target = event.currentTarget.querySelector<HTMLElement>('[data-tilt]');
    if (target) target.style.transform = 'rotateX(0deg) rotateY(0deg)';
  };

  const layers = glow ? LAYERS : LAYERS.slice(-1);

  return (
    <div
      ref={root}
      className={[S.root, className].filter(Boolean).join(' ')}
      style={{ maxWidth: width, ['--pk-lg-label' as string]: labelColor, ['--pk-lg-label-hover' as string]: labelHoverColor, ['--pk-lg-scale' as string]: hoverScale, ...style }}
    >
      {heading && (
        <h2 className={S.heading} style={{ marginBottom: 28 }}>
          {heading}
        </h2>
      )}
      <div
        className={S.grid}
        style={{
          gridTemplateColumns: `repeat(auto-fit, minmax(max(${minCellWidth}px, calc(100% / ${Math.max(1, columns)} - 1px)), 1fr))`,
          gap: dividers ? 1 : 0,
          backgroundColor: dividers ? borderColor : undefined,
        }}
      >
        {items.map((item, index) => {
          const Tag = item.href ? 'a' : 'div';
          return (
            <Tag key={index} href={item.href} className={S.cell} style={{ backgroundColor }} onPointerMove={onMove} onPointerLeave={onLeave}>
              {showLabels && (
                <span className={S.label} style={{ padding: labelPadding, fontSize: labelSize }}>
                  {item.label}
                </span>
              )}
              <span className={S.stage} style={{ perspective }}>
                <span data-tilt="" className={S.tilt} style={{ width: logoSize, height: logoSize }}>
                  {layers.map((layer, depthIndex) => {
                    const top = depthIndex === layers.length - 1;
                    return (
                      <span
                        key={depthIndex}
                        aria-hidden={top && !showLabels ? undefined : true}
                        className={S.layer}
                        style={
                          {
                            '--pk-lg-z': `${layer.z * depth}px`,
                            filter: `blur(${sharp ? layer.blur : layer.blur + 14}px)`,
                            opacity: sharp ? (top ? 1 : layer.opacity * glowOpacity) : 0,
                            transitionDuration: `${duration}s, ${blurIn ? 0.9 : duration}s, ${blurIn ? 0.9 : duration}s`,
                            transitionDelay: `0s, ${blurIn ? index * 0.06 : 0}s, ${blurIn ? index * 0.06 : 0}s`,
                          } as CSSProperties
                        }
                      >
                        {item.logo}
                      </span>
                    );
                  })}
                </span>
              </span>
            </Tag>
          );
        })}
      </div>
    </div>
  );
}
