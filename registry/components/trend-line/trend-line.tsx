'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';

export type TrendPoint = { label?: string; value: number };

export type TrendLineProps = {
  /** The points, left to right. */
  data?: TrendPoint[];
  /** Color of the line. */
  lineColor?: string;
  /** Color of the dots. */
  dotColor?: string;
  /** Width of the graph. */
  width?: string | number;
  /** Height of the graph in pixels. */
  height?: number;
  /** Seconds the line takes to draw. */
  animationDuration?: number;
  /** Draws the grid behind the line. */
  showGrid?: boolean;
  /** Stroke of the grid lines. */
  gridStyle?: 'solid' | 'dashed' | 'dotted';
  /** Which grid lines are drawn. */
  gridLines?: 'vertical' | 'horizontal' | 'both';
  /** Thickness of the grid lines in pixels. */
  gridLineThickness?: number;
  /** Draws a dot on every point. */
  showDots?: boolean;
  /** Dot size in pixels. */
  dotSize?: number;
  /** A soft glow behind the dot under the pointer. */
  dotHoverGlow?: boolean;
  /** Smooth curve instead of straight segments. */
  curved?: boolean;
  /** Fills the area under the line with a fading color. */
  gradientFade?: boolean;
  /** Thickness of the line in pixels. */
  graphLineThickness?: number;
  /** The tooltip shows the change from the previous point as a percentage. */
  calculatePercentageDifference?: boolean;
  /** Draws the line when the graph scrolls into view. */
  animateOnScroll?: boolean;
  /** With animateOnScroll, draws only the first time it is seen. */
  animateOnce?: boolean;
  className?: string;
};

const DEFAULT_DATA: TrendPoint[] = [
  { label: 'Jan', value: 42 },
  { label: 'Feb', value: 31 },
  { label: 'Mar', value: 64 },
  { label: 'Apr', value: 55 },
  { label: 'May', value: 88 },
  { label: 'Jun', value: 96 },
];

const S = {
  root: 'relative block max-w-full select-none',
  svg: 'block overflow-visible',
  line: 'fill-none transition-[stroke-dashoffset] ease-in-out motion-reduce:transition-none',
  dot: 'cursor-default motion-reduce:!transition-none',
  glow: 'pointer-events-none opacity-0 transition-opacity duration-200 data-[active=true]:opacity-25 motion-reduce:transition-none',
  area: 'transition-opacity ease-in-out motion-reduce:transition-none',
  tip: 'pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1 text-xs text-[var(--foreground)] shadow-sm',
  tipDelta: 'ml-1.5 text-[var(--muted-foreground)]',
};

const PAD = 28;

export function TrendLine({
  data = DEFAULT_DATA,
  lineColor = 'var(--primary)',
  dotColor = 'var(--primary)',
  width = '100%',
  height = 300,
  animationDuration = 2,
  showGrid = true,
  gridStyle = 'solid',
  gridLines = 'both',
  gridLineThickness = 1,
  showDots = true,
  dotSize = 6,
  dotHoverGlow = false,
  curved = true,
  gradientFade = false,
  graphLineThickness = 3,
  calculatePercentageDifference = false,
  animateOnScroll = false,
  animateOnce = true,
  className,
}: TrendLineProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [drawn, setDrawn] = useState(false);
  const [hover, setHover] = useState(-1);
  const gid = useId();
  const sig = data.map((d) => d.value).join(',');

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (!animateOnScroll) {
      let inner = 0;
      const id = requestAnimationFrame(() => {
        setDrawn(false);
        inner = requestAnimationFrame(() => setDrawn(true));
      });
      return () => {
        cancelAnimationFrame(id);
        cancelAnimationFrame(inner);
      };
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setDrawn(true);
        else if (!animateOnce) setDrawn(false);
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [animateOnScroll, animateOnce, sig, animationDuration]);

  const n = data.length;
  const innerW = Math.max(1, w - PAD * 2);
  const innerH = Math.max(1, height - PAD * 2);
  const vals = data.map((d) => d.value);
  const lo = vals.length ? Math.min(...vals) : 0;
  const hi = Math.max(...vals, lo + 1);
  const span = hi - lo || 1;
  const pts = data.map((d, i) => ({
    x: PAD + (n > 1 ? (i / (n - 1)) * innerW : innerW / 2),
    y: PAD + innerH - ((d.value - lo) / span) * innerH * 0.86 - innerH * 0.07,
  }));

  let path = '';
  pts.forEach((p, i) => {
    if (i === 0) path = `M${p.x},${p.y}`;
    else if (curved) {
      const q = pts[i - 1];
      const mx = (q.x + p.x) / 2;
      path += ` C${mx},${q.y} ${mx},${p.y} ${p.x},${p.y}`;
    } else path += ` L${p.x},${p.y}`;
  });
  const area = pts.length ? `${path} L${pts[pts.length - 1].x},${PAD + innerH} L${pts[0].x},${PAD + innerH} Z` : '';

  const dash = gridStyle === 'dashed' ? '6 6' : gridStyle === 'dotted' ? '1 5' : undefined;
  const rows = 5;
  const gridColor = 'color-mix(in oklab, var(--foreground) 12%, transparent)';

  const onMove = (e: ReactPointerEvent) => {
    if (!n) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - box.left;
    let best = 0;
    pts.forEach((p, i) => {
      if (Math.abs(p.x - x) < Math.abs(pts[best].x - x)) best = i;
    });
    setHover(best);
  };

  const tip = hover >= 0 && pts[hover] ? hover : -1;
  const prev = tip > 0 ? data[tip - 1].value : null;
  const delta = tip > 0 && prev ? ((data[tip].value - prev) / Math.abs(prev)) * 100 : null;
  const style: CSSProperties = { width, height };

  return (
    <div ref={rootRef} data-slot="trend-line" className={[S.root, className].filter(Boolean).join(' ')} style={style}>
      {w > 0 && (
        <svg
          className={S.svg}
          width={w}
          height={height}
          viewBox={`0 0 ${w} ${height}`}
          role="img"
          aria-label="Line graph"
          onPointerMove={onMove}
          onPointerLeave={() => setHover(-1)}
        >
          <defs>
            <linearGradient id={`${gid}-fade`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={lineColor} stopOpacity="0.35" />
              <stop offset="100%" stopColor={lineColor} stopOpacity="0" />
            </linearGradient>
          </defs>
          {showGrid && (gridLines === 'horizontal' || gridLines === 'both') &&
            Array.from({ length: rows }, (_, i) => {
              const y = PAD + (i / (rows - 1)) * innerH;
              return <line key={`h${i}`} x1={PAD} x2={w - PAD} y1={y} y2={y} stroke={gridColor} strokeWidth={gridLineThickness} strokeDasharray={dash} strokeLinecap="round" />;
            })}
          {showGrid && (gridLines === 'vertical' || gridLines === 'both') &&
            pts.map((p, i) => <line key={`v${i}`} x1={p.x} x2={p.x} y1={PAD} y2={PAD + innerH} stroke={gridColor} strokeWidth={gridLineThickness} strokeDasharray={dash} strokeLinecap="round" />)}
          {gradientFade && area && (
            <path className={S.area} d={area} fill={`url(#${gid}-fade)`} style={{ opacity: drawn ? 1 : 0, transitionDuration: `${animationDuration}s` }} />
          )}
          {path && (
            <path
              className={S.line}
              d={path}
              pathLength={1}
              stroke={lineColor}
              strokeWidth={graphLineThickness}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={1}
              style={{ strokeDashoffset: drawn ? 0 : 1, transitionDuration: `${animationDuration}s` }}
            />
          )}
          {showDots &&
            pts.map((p, i) => (
              <g key={i}>
                <circle className={S.glow} data-active={dotHoverGlow && tip === i} cx={p.x} cy={p.y} r={dotSize * 2.2} fill={dotColor} />
                <circle
                  className={S.dot}
                  data-active={tip === i}
                  cx={p.x}
                  cy={p.y}
                  r={dotSize / 2}
                  fill={dotColor}
                  style={{
                    opacity: drawn ? 1 : 0,
                    transition: `opacity 300ms ${drawn ? (n > 1 ? i / (n - 1) : 0) * animationDuration * 0.9 : 0}s, transform 200ms`,
                    transformOrigin: `${p.x}px ${p.y}px`,
                    transform: tip === i ? 'scale(1.35)' : 'scale(1)',
                  }}
                />
              </g>
            ))}
        </svg>
      )}
      {tip >= 0 && (
        <div className={S.tip} role="status" style={{ left: pts[tip].x, top: pts[tip].y - dotSize - 6 }}>
          {data[tip].label ? `${data[tip].label}: ` : ''}
          {data[tip].value}
          {calculatePercentageDifference && delta !== null && (
            <span className={S.tipDelta}>
              {delta >= 0 ? '+' : ''}
              {delta.toFixed(1)}%
            </span>
          )}
        </div>
      )}
    </div>
  );
}
