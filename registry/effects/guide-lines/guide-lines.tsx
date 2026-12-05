'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export type GuideLinesProps = {
  /** Content shown inside the frame. */
  children?: ReactNode;
  /** Width of the frame between the outer vertical lines, in px. It shrinks to fit narrow containers. */
  width?: number;
  /** Columns inside the frame. 1 gives the two outer lines, 3 adds two more between them. */
  columns?: number;
  /** Bands between horizontal lines. 1 gives a top and a bottom line. */
  rows?: number;
  /** Distance of the first and last horizontal line from the top and bottom, in px. */
  inset?: number;
  /** Line colour. */
  lineColor?: string;
  /** Line thickness, in px. */
  lineWidth?: number;
  /** Line style. */
  lineStyle?: 'solid' | 'dashed' | 'dotted';
  /** Draws the vertical lines. */
  showVertical?: boolean;
  /** Draws the horizontal lines. */
  showHorizontal?: boolean;
  /** `bleed` runs the horizontal lines across the whole container, `frame` stops them at the outer vertical lines. */
  horizontal?: 'bleed' | 'frame';
  /** Marks every crossing with a dot. */
  dots?: boolean;
  /** Dot size, in px. */
  dotSize?: number;
  /** Dot colour. */
  dotColor?: string;
  /** Dot shape. */
  dotShape?: 'circle' | 'square' | 'plus';
  /** Fades the lines out toward the container edges. */
  fade?: boolean;
  /** Length of the fade, in px. */
  fadeSize?: number;
  /** Draws the lines in when the frame scrolls into view. */
  draw?: boolean;
  /** Seconds each line takes to draw. */
  duration?: number;
  /** Seconds between one line starting and the next. */
  stagger?: number;
  /** Smallest height of the container, in px. */
  minHeight?: number;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'block w-full overflow-hidden',
  inner: 'relative size-full',
  layer: 'pointer-events-none absolute inset-0',
  frame: 'pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2',
  vline: 'absolute inset-y-0 origin-top border-0 border-l transition-transform ease-out motion-reduce:transition-none',
  hline: 'absolute origin-left border-0 border-t transition-transform ease-out motion-reduce:transition-none',
  dot: 'absolute transition-[transform,opacity] ease-out motion-reduce:transition-none',
  content: 'relative mx-auto flex flex-col justify-center',
};

/** Thin layout lines with a dot at every crossing, framing the content between them. */
export function GuideLines({
  children,
  width = 940,
  columns = 1,
  rows = 1,
  inset = 48,
  lineColor = 'var(--border)',
  lineWidth = 1,
  lineStyle = 'solid',
  showVertical = true,
  showHorizontal = true,
  horizontal = 'bleed',
  dots = true,
  dotSize = 4,
  dotColor = 'var(--foreground)',
  dotShape = 'circle',
  fade = false,
  fadeSize = 80,
  draw = false,
  duration = 0.8,
  stagger = 0.08,
  minHeight = 320,
  className = '',
  style,
}: GuideLinesProps) {
  const root = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const shown = !draw || seen;

  useEffect(() => {
    if (!draw) return;
    const el = root.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      queueMicrotask(() => setSeen(true));
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [draw]);

  const cols = Math.max(1, Math.round(columns));
  const bands = Math.max(1, Math.round(rows));
  const xs = Array.from({ length: cols + 1 }, (_, i) => i / cols);
  const ys = Array.from({ length: bands + 1 }, (_, i) => i / bands);
  const frameWidth = `min(${width}px, calc(100% - ${dotSize + 2}px))`;
  const left = (t: number) => `calc((100% - ${lineWidth}px) * ${t})`;
  const top = (t: number) => `calc(${inset}px + (100% - ${inset * 2 + lineWidth}px) * ${t})`;
  const time = (delay: number) => ({ transitionDuration: `${draw ? duration : 0}s`, transitionDelay: `${draw ? delay : 0}s` });
  const fadeX = fade ? `linear-gradient(to right, transparent, #000 ${fadeSize}px, #000 calc(100% - ${fadeSize}px), transparent)` : undefined;
  const fadeY = fade ? `linear-gradient(to bottom, transparent, #000 ${fadeSize}px, #000 calc(100% - ${fadeSize}px), transparent)` : undefined;
  const dotLook: CSSProperties =
    dotShape === 'plus'
      ? {
          width: dotSize * 2 + lineWidth,
          height: dotSize * 2 + lineWidth,
          backgroundImage: `linear-gradient(${dotColor}, ${dotColor}), linear-gradient(${dotColor}, ${dotColor})`,
          backgroundSize: `100% ${lineWidth}px, ${lineWidth}px 100%`,
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }
      : { width: dotSize, height: dotSize, backgroundColor: dotColor, borderRadius: dotShape === 'circle' ? '50%' : 0 };

  const hlines = ys.map((t, i) => (
    <span
      key={i}
      className={S.hline}
      style={{ top: top(t), left: 0, right: 0, borderTopWidth: lineWidth, borderTopStyle: lineStyle, borderColor: lineColor, transform: shown ? 'scaleX(1)' : 'scaleX(0)', ...time((cols + 1 + i) * stagger) }}
    />
  ));

  return (
    <div ref={root} className={[S.root, className].filter(Boolean).join(' ')} style={{ minHeight, ...style }}>
      <div className={S.inner} style={{ minHeight: 'inherit' }}>
      {showHorizontal && horizontal === 'bleed' && (
        <div aria-hidden="true" className={S.layer} style={{ maskImage: fadeX, WebkitMaskImage: fadeX }}>
          {hlines}
        </div>
      )}
      <div aria-hidden="true" className={S.frame} style={{ width: frameWidth }}>
        {showVertical && (
          <div className={S.layer} style={{ maskImage: fadeY, WebkitMaskImage: fadeY }}>
            {xs.map((t, i) => (
              <span
                key={i}
                className={S.vline}
                style={{ left: left(t), borderLeftWidth: lineWidth, borderLeftStyle: lineStyle, borderColor: lineColor, transform: shown ? 'scaleY(1)' : 'scaleY(0)', ...time(i * stagger) }}
              />
            ))}
          </div>
        )}
        {showHorizontal && horizontal === 'frame' && <div className={S.layer}>{hlines}</div>}
        {dots &&
          xs.map((x, i) =>
            ys.map((y, j) => (
              <span
                key={`${i}-${j}`}
                className={S.dot}
                style={{
                  left: `calc((100% - ${lineWidth}px) * ${x} + ${lineWidth / 2}px)`,
                  top: `calc(${inset + lineWidth / 2}px + (100% - ${inset * 2 + lineWidth}px) * ${y})`,
                  marginLeft: -(dotLook.width as number) / 2,
                  marginTop: -(dotLook.height as number) / 2,
                  opacity: shown ? 1 : 0,
                  transform: shown ? 'scale(1)' : 'scale(0)',
                  transitionDuration: `${draw ? 0.3 : 0}s`,
                  transitionDelay: `${draw ? duration * 0.6 + (i + j) * stagger : 0}s`,
                  ...dotLook,
                }}
              />
            )),
          )}
      </div>
      {children != null && (
        <div className={S.content} style={{ width: frameWidth, minHeight, padding: `${inset}px 0` }}>
          {children}
        </div>
      )}
      </div>
    </div>
  );
}
