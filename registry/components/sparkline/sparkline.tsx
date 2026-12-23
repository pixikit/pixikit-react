'use client';

import { useEffect, useId, useMemo, useRef, type CSSProperties } from 'react';

export type SparklineProps = {
  /** The points, oldest first. */
  data?: number[];
  /** Width: a number is px, a string any CSS length. */
  width?: number | string;
  /** Height: a number is px, a string any CSS length. */
  height?: number | string;
  /** `auto` is green when the last point is at or above the first, red when below. Any other text is a CSS colour. */
  tone?: 'auto' | 'neutral' | 'success' | 'destructive' | (string & {});
  /** Thickness of the line in pixels. */
  strokeWidth?: number;
  /** Smooth curve instead of straight segments. */
  curved?: boolean;
  /** Fills the area under the line with a fading colour. */
  fill?: boolean;
  /** A dot on the last point. */
  dot?: boolean;
  /** Draws the line from left to right on first show; reduced motion skips it. */
  animate?: boolean;
  /** Names the chart for screen readers. Without it the chart is hidden from them. */
  label?: string;
  className?: string;
};

const DEFAULT_DATA = [12, 14, 13, 17, 16, 21, 24];

const S = {
  root: 'relative inline-block shrink-0 box-border align-middle leading-none text-[color:var(--pk-sp,var(--muted-foreground))] data-[dot=true]:pr-[3px]',
  plot: 'relative block size-full',
  draw: 'absolute inset-0',
  svg: 'block size-full overflow-visible',
  dot: 'pointer-events-none absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current',
};

const H = 32;
const INSET = 0.1;

const TONES: Record<string, string> = {
  neutral: 'var(--muted-foreground)',
  success: 'var(--success, oklch(0.6 0.15 155))',
  destructive: 'var(--destructive, oklch(0.58 0.2 27))',
};

/** Points in a 100 by 32 box, and the line through them. */
function shape(data: number[], curved: boolean) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min;
  const y = (v: number) => H * (INSET + (1 - (span ? (v - min) / span : 0.5)) * (1 - INSET * 2));
  const points = (data.length === 1 ? [data[0], data[0]] : data).map((v, i, all) => ({ x: (i / (all.length - 1)) * 100, y: y(v) }));
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))];
  let line = `M${points[0].x},${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = at(i);
    const b = at(i + 1);
    if (!curved) {
      line += ` L${b.x},${b.y}`;
      continue;
    }
    const c1 = { x: a.x + (b.x - at(i - 1).x) / 6, y: Math.max(0, Math.min(H, a.y + (b.y - at(i - 1).y) / 6)) };
    const c2 = { x: b.x - (at(i + 2).x - a.x) / 6, y: Math.max(0, Math.min(H, b.y - (at(i + 2).y - a.y) / 6)) };
    line += ` C${c1.x},${c1.y} ${c2.x},${c2.y} ${b.x},${b.y}`;
  }
  return { line, area: `${line} L100,${H} L0,${H} Z`, end: points[points.length - 1] };
}

/** A bare mini trend line for a table cell or a stat: no axes, no padding, no tooltip. */
export function Sparkline({
  data = DEFAULT_DATA,
  width = 56,
  height = 18,
  tone = 'auto',
  strokeWidth = 1.5,
  curved = true,
  fill = false,
  dot = false,
  animate = false,
  label,
  className,
}: SparklineProps) {
  const id = useId().replace(/:/g, '');
  const draw = useRef<HTMLSpanElement>(null);
  const key = data.join(',');
  const clean = useMemo(() => data.filter((v) => Number.isFinite(v)), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const drawn = useMemo(() => (clean.length ? shape(clean, curved) : null), [clean, curved]);

  useEffect(() => {
    if (!animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    draw.current?.animate([{ clipPath: 'inset(-8px 100% -8px 0)' }, { clipPath: 'inset(-8px 0 -8px 0)' }], {
      duration: 700,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    });
  }, [animate, key]);

  const rising = clean.length < 2 || clean[clean.length - 1] >= clean[0];
  const color = tone === 'auto' ? (rising ? TONES.success : TONES.destructive) : (TONES[tone] ?? tone);
  const style = { width, height, ['--pk-sp' as string]: color } as CSSProperties;
  const named = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true as const };

  return (
    <span data-slot="sparkline" data-dot={dot && !!drawn} {...named} className={[S.root, className].filter(Boolean).join(' ')} style={style}>
      <span className={S.plot}>
        {drawn && (
          <span ref={draw} className={S.draw}>
            <svg viewBox={`0 0 100 ${H}`} preserveAspectRatio="none" className={S.svg} focusable="false">
              {fill && (
                <>
                  <defs>
                    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="currentColor" stopOpacity="0.28" />
                      <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d={drawn.area} fill={`url(#${id})`} />
                </>
              )}
              <path d={drawn.line} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            </svg>
            {dot && <span className={S.dot} style={{ left: `${drawn.end.x}%`, top: `${(drawn.end.y / H) * 100}%` }} />}
          </span>
        )}
      </span>
    </span>
  );
}
