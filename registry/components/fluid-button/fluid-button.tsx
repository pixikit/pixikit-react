'use client';

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';

export type FluidButtonProps = {
  /** The label as plain text. */
  label?: string;
  /** Custom label content; replaces `label`. */
  children?: ReactNode;
  /** Renders a link instead of a button. */
  href?: string;
  /** `fill` shows the moving colours across the whole pill, `border` only as a thin rim, `outline` is a plain bordered pill. */
  variant?: 'fill' | 'border' | 'outline';
  /** What hover does: `swap` turns a fill into a rim and a rim into a fill, `none` leaves it alone. */
  hoverEffect?: 'swap' | 'none';
  /** The colours that drift through the pill, one blob each. */
  colors?: string[];
  /** The colour under the blobs and of the cover that leaves only the rim. */
  baseColor?: string;
  /** Label colour. */
  textColor?: string;
  /** Rim thickness of the border variant, and border width of the outline variant, in px. */
  borderWidth?: number;
  /** Diameter of each colour blob, in px. */
  blobSize?: number;
  /** Blur of the blobs, in px. */
  blur?: number;
  /** How far a blob may drift from the centre, in px. */
  range?: number;
  /** Seconds a blob takes to reach its next spot. */
  speed?: number;
  /** Seconds the cover takes to fade in or out on hover. */
  hoverDuration?: number;
  /** Button height, in px. */
  height?: number;
  /** Space left and right of the label, in px. */
  paddingX?: number;
  /** Corner radius, in px. */
  radius?: number;
  /** Label size, in px. */
  fontSize?: number;
  /** A soft light across the right side of the pill. */
  sheen?: boolean;
  /** Border colour of the outline variant at rest. */
  outlineColor?: string;
  /** Text colour of the outline variant, and its border colour on hover and focus. */
  outlineHoverColor?: string;
  /** Stretches the button to its container's width. */
  fullWidth?: boolean;
  /** Stops the colours where they are. */
  paused?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  ariaLabel?: string;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'group/fb relative inline-flex cursor-pointer select-none items-center justify-center overflow-hidden whitespace-nowrap border-solid font-normal leading-none no-underline outline-none transition-[border-color,opacity,transform] duration-300 focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 data-[full=true]:flex data-[full=true]:w-full data-[variant=outline]:border-[var(--fb-outline)] data-[variant=outline]:hover:border-[var(--fb-outline-hover)] data-[variant=outline]:focus-visible:border-[var(--fb-outline-hover)] motion-reduce:transition-none',
  stage: 'pointer-events-none absolute inset-0 flex items-center justify-center transition-transform ease-out motion-reduce:transition-none',
  blob: 'absolute rounded-full transition-transform ease-in-out will-change-transform motion-reduce:transition-none',
  cover: 'pointer-events-none absolute transition-[opacity,transform,filter] ease-out motion-reduce:transition-none',
  sheen: 'pointer-events-none absolute inset-0 bg-[radial-gradient(105%_135%_at_65%_50%,transparent_27%,rgba(217,217,217,0.3))]',
  label: 'relative inline-flex items-center gap-2',
};

const DEFAULT_COLORS = ['#02defc', '#7ffe00', '#fdf301', '#f66315', '#fc0197', '#fe9efb'];

// Evenly spread starting spots, so the first paint and reduced motion already look mixed.
const startSpot = (index: number, count: number, range: number) => {
  const angle = (index / Math.max(1, count)) * Math.PI * 2 + 0.6;
  return [Math.cos(angle) * range * 0.55, Math.sin(angle) * range * 0.55];
};

/** A pill button filled, or rimmed, with slowly drifting colours that swap on hover. */
export function FluidButton({
  label = 'Get started',
  children,
  href,
  variant = 'fill',
  hoverEffect = 'swap',
  colors = DEFAULT_COLORS,
  baseColor = 'var(--foreground)',
  textColor = 'var(--background)',
  borderWidth = 2,
  blobSize = 100,
  blur = 12,
  range = 100,
  speed = 2,
  hoverDuration = 0.5,
  height = 46,
  paddingX = 25,
  radius = 25,
  fontSize = 15,
  sheen = true,
  outlineColor = 'var(--border)',
  outlineHoverColor = 'var(--foreground)',
  fullWidth = false,
  paused = false,
  disabled = false,
  type = 'button',
  ariaLabel,
  onClick,
  className = '',
  style,
}: FluidButtonProps) {
  const root = useRef<HTMLElement | null>(null);
  const blobs = useRef<(HTMLSpanElement | null)[]>([]);
  const [hovered, setHovered] = useState(false);
  const fluid = variant !== 'outline';
  const swapped = hoverEffect === 'swap' && hovered && !disabled;
  // The cover hides the fill and leaves the rim.
  const covered = variant === 'border' ? !swapped : swapped;
  const scale = covered ? 1.1 : variant === 'border' ? 0.8 : 1;

  // Every blob gets a new random spot each beat; the CSS transition carries it there.
  useEffect(() => {
    if (!fluid) return;
    const el = root.current;
    if (!el) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const place = (random: boolean) => {
      blobs.current.forEach((blob, index) => {
        if (!blob) return;
        const [x, y] = random ? [(Math.random() * 2 - 1) * range, (Math.random() * 2 - 1) * range] : startSpot(index, colors.length, range);
        blob.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      });
    };
    place(false);
    if (still || paused) return;
    let timer = 0;
    const start = () => {
      window.clearInterval(timer);
      place(true);
      timer = window.setInterval(() => place(true), Math.max(0.2, speed) * 1000);
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) start();
      else window.clearInterval(timer);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [fluid, paused, range, speed, colors.length]);

  const rootStyle = {
    height,
    padding: `0 ${paddingX}px`,
    borderRadius: radius,
    fontSize,
    color: fluid ? textColor : outlineHoverColor,
    backgroundColor: fluid ? baseColor : 'transparent',
    borderWidth: variant === 'outline' ? borderWidth : 0,
    '--fb-outline': outlineColor,
    '--fb-outline-hover': outlineHoverColor,
    ...style,
  } as CSSProperties;

  const content = (
    <>
      {fluid && (
        <span aria-hidden="true" className={S.stage} style={{ transform: `scale(${scale})`, transitionDuration: `${hoverDuration}s` }}>
          {colors.map((color, index) => (
            <span
              key={index}
              ref={(node) => {
                blobs.current[index] = node;
              }}
              className={S.blob}
              style={{ width: blobSize, height: blobSize, backgroundColor: color, filter: `blur(${blur}px)`, transitionDuration: `${Math.max(0.2, speed)}s` }}
            />
          ))}
        </span>
      )}
      {fluid && sheen && <span aria-hidden="true" className={S.sheen} style={{ borderRadius: radius }} />}
      {fluid && (
        <span
          aria-hidden="true"
          className={S.cover}
          style={{
            inset: borderWidth,
            borderRadius: radius,
            backgroundColor: baseColor,
            opacity: covered ? 1 : 0,
            transform: covered ? 'scale(1)' : 'scale(0.95)',
            filter: covered ? 'blur(0px)' : 'blur(10px)',
            transitionDuration: `${hoverDuration}s`,
          }}
        />
      )}
      <span className={S.label}>{children ?? label}</span>
    </>
  );

  const shared = {
    className: [S.root, className].filter(Boolean).join(' '),
    style: rootStyle,
    'data-variant': variant,
    'data-full': fullWidth,
    'aria-label': ariaLabel,
    onPointerEnter: () => setHovered(true),
    onPointerLeave: () => setHovered(false),
    onFocus: () => setHovered(true),
    onBlur: () => setHovered(false),
    onClick,
  };

  if (href && !disabled) {
    return (
      <a
        ref={(node) => {
          root.current = node;
        }}
        href={href}
        {...shared}
      >
        {content}
      </a>
    );
  }
  return (
    <button
      ref={(node) => {
        root.current = node;
      }}
      type={type}
      disabled={disabled}
      {...shared}
    >
      {content}
    </button>
  );
}
