'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

export type ShareRingProps = {
  /** The name of each slice, in order. */
  labels?: string[];
  /** The value of each slice, in the order of the labels. */
  values?: (number | string)[];
  /** A second line under each name in the legend, in the order of the labels. */
  descriptions?: string[];
  /** The color of each slice. Default: `--chart-1` to `--chart-5`. */
  colors?: string[];
  /** The words under the total in the hole. */
  totalLabel?: string;
  /** How the total and the values are written, as `Intl.NumberFormat` options such as `{ style: 'currency', currency: 'USD' }`. Default: whole numbers. */
  valueFormat?: Intl.NumberFormatOptions;
  /** Shows the total in the hole. */
  showTotal?: boolean;
  /** Shows the legend rows under the ring. */
  showLegend?: boolean;
  /** Writes the percentage on each slice that is wide enough. */
  showLabels?: boolean;
  /** A ring with a hole; off gives a pie. */
  hole?: boolean;
  /** The widest the ring gets, in pixels. It shrinks with its container. */
  size?: number;
  /** Thickness of the ring in pixels, at full size. */
  thickness?: number;
  /** How far a slice moves outward as it lands and on hover, as a share of the radius. */
  explode?: number;
  /** The gap between slices, in degrees. */
  gap?: number;
  /** The angle the first slice starts at, in degrees; -90 is the top. */
  startAngle?: number;
  /** Seconds each slice takes to sweep. */
  growDuration?: number;
  /** Seconds between one slice starting and the next. */
  stagger?: number;
  /** Plays only the first time it scrolls into view. */
  once?: boolean;
  /** The name of the chart for screen readers. */
  label?: string;
  /** Content for the middle of the hole, such as a percent. It replaces the total, so the ring can stand for one value: two slices, a value and the rest. */
  children?: ReactNode;
  className?: string;
};

const TONES = ['oklch(0.62 0.19 260)', 'oklch(0.7 0.15 160)', 'oklch(0.76 0.16 75)', 'oklch(0.62 0.22 300)', 'oklch(0.66 0.2 20)'];
const QUERY = '(prefers-reduced-motion: reduce)';

const S = {
  root: 'flex w-full min-w-0 flex-col gap-5 text-[color:var(--foreground)]',
  svg: 'block h-auto w-full select-none overflow-visible rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ring)]',
  slice: 'cursor-default transition-opacity duration-200 data-[dim=true]:opacity-40 motion-reduce:transition-none',
  sliceLabel: 'pointer-events-none fill-white font-bold tabular-nums',
  total: 'pointer-events-none fill-[var(--foreground)] font-extrabold tabular-nums',
  totalLabel: 'pointer-events-none fill-[var(--muted-foreground)] font-medium',
  legend: 'm-0 flex list-none flex-col p-0',
  row: 'flex cursor-default items-center gap-3 border-0 border-t border-solid border-[var(--border)] px-1 py-2.5 text-sm transition-opacity duration-200 first:border-t-0 data-[dim=true]:opacity-45 motion-reduce:transition-none',
  dot: 'size-3 shrink-0 rounded-[4px]',
  name: 'min-w-0 flex-1 break-words font-semibold',
  text: 'flex min-w-0 flex-1 flex-col',
  line: 'min-w-0 break-words font-semibold',
  sub: 'min-w-0 break-words text-xs text-[color:var(--muted-foreground)]',
  frame: 'relative',
  centre: 'pointer-events-none absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center text-center',
  share: 'font-bold tabular-nums text-[color:var(--muted-foreground)]',
  sr: 'sr-only',
};

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (t: number, at: number, span: number) => 1 - (1 - clamp((t - at) / Math.max(0.001, span))) ** 3;
const write = (value: number, options?: Intl.NumberFormatOptions) =>
  new Intl.NumberFormat('en-US', options).format(options ? value : Math.round(value));
const point = (r: number, deg: number) => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];

function slicePath(r: number, inner: number, from: number, to: number) {
  const large = to - from > 180 ? 1 : 0;
  const [x0, y0] = point(r, from);
  const [x1, y1] = point(r, to);
  if (inner <= 0) return `M0 0L${x0} ${y0}A${r} ${r} 0 ${large} 1 ${x1} ${y1}Z`;
  const [x2, y2] = point(inner, to);
  const [x3, y3] = point(inner, from);
  return `M${x0} ${y0}A${r} ${r} 0 ${large} 1 ${x1} ${y1}L${x2} ${y2}A${inner} ${inner} 0 ${large} 0 ${x3} ${y3}Z`;
}

function useClock(total: number, once: boolean, key: string) {
  const ref = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const still = window.matchMedia(QUERY).matches;
    let raf = 0;
    let from = 0;
    let done = false;
    const tick = (now: number) => {
      if (!from) from = now;
      const s = Math.min(total, (now - from) / 1000);
      setT(s);
      if (s < total) raf = requestAnimationFrame(tick);
      else done = true;
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        cancelAnimationFrame(raf);
        if (entry.isIntersecting) {
          if (still) setT(total);
          else if (!done) {
            from = 0;
            raf = requestAnimationFrame(tick);
          }
        } else if (!once) {
          done = false;
          setT(0);
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [total, once, key]);
  return { ref, t };
}

/** A ring or pie chart: slices sweep in one after another when it scrolls into view, the total counts up in the hole, and hovering a slice or a legend row brings it forward with its value. */
export function ShareRing({
  labels = ['Instagram', 'TikTok', 'LinkedIn', 'X'],
  values = [4820, 3910, 2140, 1260],
  descriptions,
  colors = [],
  totalLabel = 'Total reach',
  valueFormat,
  showTotal = true,
  showLegend = true,
  showLabels = false,
  hole = true,
  size = 360,
  thickness = 46,
  explode = 0.04,
  gap = 1.4,
  startAngle = -90,
  growDuration = 0.85,
  stagger = 0.3,
  once = false,
  label = 'Share of reach',
  children,
  className,
}: ShareRingProps) {
  const parts = labels.map((name, i) => ({
    name,
    value: Math.max(0, Number(values[i]) || 0),
    color: colors.length ? colors[i % colors.length] : `var(--chart-${(i % 5) + 1}, ${TONES[i % 5]})`,
  }));
  const n = parts.length;
  const sweepEnd = Math.max(0, n - 1) * stagger + growDuration;
  const end = Math.max(sweepEnd, 0.3 + Math.max(0, n - 1) * stagger + 0.4) + 0.05;
  const { ref, t } = useClock(end, once, `${values.join(',')}|${labels.length}|${hole}|${startAngle}|${gap}`);
  const [active, setActive] = useState(-1);

  const sum = parts.reduce((all, part) => all + part.value, 0);
  const total = sum || 1;
  const r = 100;
  const inner = hole ? Math.max(0, r - (thickness / Math.max(1, size)) * 200) : 0;
  const pad = explode * r * 2.2 + 3;
  const box = r + pad;
  const settled = t >= end;
  const shown = active >= 0 && active < n ? active : -1;
  const counted = ease(t, 0, sweepEnd);
  const format = (value: number) => write(value, valueFormat);
  const share = (value: number) => Math.round((value / total) * 100);
  const sub = shown >= 0 ? `${parts[shown].name} · ${share(parts[shown].value)}%` : totalLabel;

  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (!n) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') setActive((shown + 1) % n);
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') setActive((shown - 1 + n) % n);
    else if (event.key === 'Escape') setActive(-1);
    else return;
    event.preventDefault();
  };

  const slices = parts.map((part, i) => {
    const span = (part.value / total) * 360;
    const before = parts.slice(0, i).reduce((all, other) => all + other.value, 0);
    const from = startAngle + (before / total) * 360 + gap / 2;
    const grow = ease(t, i * stagger, growDuration);
    const to = from + Math.max(0, span - gap) * grow;
    const mid = from + (span - gap) / 2;
    const push = explode * r * (Math.sin(Math.PI * clamp(grow)) * 2.2 + (shown === i ? 1.6 : 0));
    const [dx, dy] = point(push, mid);
    const [lx, ly] = point(inner > 0 ? (r + inner) / 2 : r * 0.62, mid);
    return { ...part, span, from, to, grow, dx, dy, lx, ly };
  });

  return (
    <div ref={ref} data-slot="share-ring" className={[S.root, className].filter(Boolean).join(' ')} style={{ maxWidth: size }}>
      <div className={S.frame}>
        <svg
          className={S.svg}
          viewBox={`${-box} ${-box} ${box * 2} ${box * 2}`}
          role="img"
          aria-label={label}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(-1)}
          onPointerLeave={() => setActive(-1)}
        >
          {slices.map((part, i) => (
            <g
              key={i}
              className={S.slice}
              data-dim={shown >= 0 && shown !== i}
              data-active={shown === i}
              transform={`translate(${part.dx} ${part.dy})`}
              style={{ transition: settled ? 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms' : undefined }}
              opacity={part.grow > 0 ? undefined : 0}
              onPointerEnter={() => setActive(i)}
            >
              <path d={slicePath(r, inner, part.from, Math.max(part.from + 0.01, part.to))} fill={part.color} />
              {showLabels && part.span > 24 && (
                <text className={S.sliceLabel} x={part.lx} y={part.ly + 4.5} textAnchor="middle" fontSize={12.5} opacity={clamp(part.grow * 2 - 1)}>
                  {share(part.value)}%
                </text>
              )}
            </g>
          ))}
          {showTotal && hole && inner > 30 && children === undefined && (
            <>
              <text className={S.total} x={0} y={sub ? inner * 0.05 : inner * 0.14} textAnchor="middle" fontSize={inner * 0.4} letterSpacing="-0.04em">
                {shown >= 0 ? format(parts[shown].value) : format(sum * counted)}
              </text>
              {sub && (
                <text className={S.totalLabel} x={0} y={inner * 0.36} textAnchor="middle" fontSize={inner * 0.15}>
                  {sub}
                </text>
              )}
            </>
          )}
        </svg>
        {hole && children !== undefined && inner > 0 && (
          <div className={S.centre} style={{ width: `${(inner / box) * 100}%`, height: `${(inner / box) * 100}%` }}>
            {children}
          </div>
        )}
      </div>
      {showLegend && (
        <ul className={S.legend} aria-hidden="true" onPointerLeave={() => setActive(-1)}>
          {parts.map((part, i) => {
            const rise = ease(t, 0.2 + i * stagger, 0.4);
            return (
              <li
                key={i}
                className={S.row}
                data-dim={shown >= 0 && shown !== i}
                data-active={shown === i}
                style={settled ? undefined : { opacity: rise, transform: `translateY(${(1 - rise) * 10}px)` }}
                onPointerEnter={() => setActive(i)}
              >
                <span className={S.dot} style={{ background: part.color }} />
                {descriptions?.[i] ? (
                  <span className={S.text}>
                    <span className={S.line}>{part.name}</span>
                    <span className={S.sub}>{descriptions[i]}</span>
                  </span>
                ) : (
                  <span className={S.name}>{part.name}</span>
                )}
                <span className={S.share}>{share(part.value)}%</span>
              </li>
            );
          })}
        </ul>
      )}
      <div className={S.sr} role="status" aria-live="polite">
        {shown >= 0 ? `${parts[shown].name}: ${format(parts[shown].value)}, ${share(parts[shown].value)}%` : ''}
      </div>
      <table className={S.sr}>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Value</th>
            <th scope="col">Share</th>
          </tr>
        </thead>
        <tbody>
          {parts.map((part, i) => (
            <tr key={i}>
              <th scope="row">{descriptions?.[i] ? `${part.name}, ${descriptions[i]}` : part.name}</th>
              <td>{format(part.value)}</td>
              <td>{share(part.value)}%</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{totalLabel || 'Total'}</th>
            <td>{format(sum)}</td>
            <td>100%</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
