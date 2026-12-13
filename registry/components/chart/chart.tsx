'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';

export type ChartSeries = {
  /** The row field this series reads. */
  key: string;
  /** The name shown in the legend and the tooltip. */
  label: string;
  /** Any CSS color. Default: `--chart-1` to `--chart-5`, then a built-in tone. */
  color?: string;
};

export type ChartProps = {
  /** Bars, a line, or a line with a filled area. */
  type?: 'bar' | 'line' | 'area';
  /** One object per x position. */
  data: Record<string, unknown>[];
  /** The row field that names each x position. */
  xKey: string;
  /** What to draw: one entry per row field. */
  series: ChartSeries[];
  /** Stacks the series instead of putting them side by side (bar) or on top of each other (area). */
  stacked?: boolean;
  /** Smooth curves instead of straight segments (line and area). */
  curved?: boolean;
  /** Height in px; the width fills the container. */
  height?: number;
  /** Formats a value for the y ticks, the tooltip and the screen reader table. */
  valueFormat?: (value: number) => string;
  /** The name of the chart for screen readers. */
  label?: string;
  className?: string;
};

const TONES = ['oklch(0.62 0.19 260)', 'oklch(0.7 0.15 160)', 'oklch(0.76 0.16 75)', 'oklch(0.62 0.22 300)', 'oklch(0.66 0.2 20)'];

const S = {
  root: 'relative block w-full min-w-0 select-none text-[color:var(--foreground)]',
  svg: 'block overflow-visible rounded-md outline-none [touch-action:pan-y] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ring)]',
  tick: 'fill-[var(--muted-foreground)] text-[11px] tabular-nums',
  reveal: 'transition-[width] duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
  bar: 'transition-transform duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
  guide: 'pointer-events-none transition-opacity duration-150 motion-reduce:transition-none',
  tip: 'pointer-events-none absolute z-10 min-w-[8rem] rounded-lg border border-solid border-[var(--border)] bg-[var(--popover,var(--card))] px-3 py-2 text-xs text-[color:var(--popover-foreground,var(--foreground))] opacity-0 shadow-[0_8px_24px_-8px_rgb(0_0_0/0.2)] transition-opacity duration-150 data-[on=true]:opacity-100 motion-reduce:transition-none',
  tipHead: 'mb-1.5 font-medium',
  tipRow: 'flex items-center gap-2 py-0.5',
  dot: 'size-2 shrink-0 rounded-full',
  tipName: 'flex-1 text-[color:var(--muted-foreground)]',
  tipValue: 'font-medium tabular-nums',
  legend: 'm-0 mt-3 flex list-none flex-wrap justify-center gap-x-4 gap-y-1.5 p-0 text-xs text-[color:var(--muted-foreground)]',
  legendItem: 'inline-flex items-center gap-1.5',
};

const MARGIN = { top: 12, right: 12, bottom: 28 };

function niceTicks(lo: number, hi: number, want = 4) {
  const span = hi - lo || 1;
  const raw = span / want;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * mag >= raw) ?? 10) * mag;
  const from = Math.floor(lo / step) * step;
  const to = Math.ceil(hi / step) * step;
  const out: number[] = [];
  for (let v = from; v <= to + step / 2; v += step) out.push(Math.round(v / step) * step);
  return out;
}

type Pt = { x: number; y: number };

function trace(points: Pt[], curved: boolean, first: 'M' | 'L') {
  return points
    .map((p, i) => {
      if (i === 0) return `${first}${p.x},${p.y}`;
      if (!curved) return `L${p.x},${p.y}`;
      const q = points[i - 1];
      const mx = (q.x + p.x) / 2;
      return `C${mx},${q.y} ${mx},${p.y} ${p.x},${p.y}`;
    })
    .join(' ');
}

function barPath(x: number, y: number, w: number, h: number, up: boolean) {
  const r = Math.min(4, w / 2, h);
  if (h <= 0) return '';
  if (up) return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
  return `M${x},${y}V${y + h - r}Q${x},${y + h} ${x + r},${y + h}H${x + w - r}Q${x + w},${y + h} ${x + w},${y + h - r}V${y}Z`;
}

const defaultFormat = (value: number) => new Intl.NumberFormat().format(value);

/** A bar, line or area chart drawn as plain SVG: grid, y ticks, x labels, a legend for several series and a tooltip that follows the pointer or the arrow keys. It draws in the first time it is seen. */
export function Chart({
  type = 'bar',
  data,
  xKey,
  series,
  stacked = false,
  curved = true,
  height = 240,
  valueFormat = defaultFormat,
  label = 'Chart',
  className,
}: ChartProps) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [seen, setSeen] = useState(false);
  const [done, setDone] = useState(false);
  const [active, setActive] = useState(-1);
  const [spot, setSpot] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { threshold: 0.25 });
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!seen) return;
    const id = window.setTimeout(() => setDone(true), 1100);
    return () => window.clearTimeout(id);
  }, [seen]);

  useEffect(() => {
    if (active < 0) return;
    const off = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) {
        setActive(-1);
        setSpot(null);
      }
    };
    document.addEventListener('pointerdown', off);
    return () => document.removeEventListener('pointerdown', off);
  }, [active]);

  const colors = series.map((s, i) => s.color ?? `var(--chart-${(i % 5) + 1}, ${TONES[i % 5]})`);
  const n = data.length;
  const val = (row: Record<string, unknown>, key: string) => Number(row[key]) || 0;
  const stack = stacked && type !== 'line' && series.length > 1;

  // Per row and series: the value's start and end on the y axis.
  const spans = data.map((row) => {
    let pos = 0;
    let neg = 0;
    return series.map((s) => {
      const v = val(row, s.key);
      if (!stack) return { a: 0, b: v, v };
      if (v >= 0) {
        const a = pos;
        pos += v;
        return { a, b: pos, v };
      }
      const a = neg;
      neg += v;
      return { a, b: neg, v };
    });
  });
  const all = spans.flatMap((r) => r.flatMap((c) => [c.a, c.b]));
  const lo = Math.min(0, ...all);
  const hi = Math.max(0, ...all);
  const ticks = niceTicks(lo, hi === lo ? lo + 1 : hi);
  const top = ticks[ticks.length - 1];
  const bottom = ticks[0];

  const labels = ticks.map(valueFormat);
  const left = Math.max(...labels.map((t) => t.length), 1) * 6.6 + 16;
  const innerW = Math.max(1, w - left - MARGIN.right);
  const innerH = Math.max(1, height - MARGIN.top - MARGIN.bottom);
  const bw = innerW / Math.max(n, 1);
  const px = (i: number) => left + (i + 0.5) * bw;
  const py = (v: number) => MARGIN.top + innerH - ((v - bottom) / (top - bottom || 1)) * innerH;
  const base = py(0);

  const xNames = data.map((row) => String(row[xKey] ?? ''));
  const longest = Math.max(...xNames.map((t) => t.length), 1) * 6.6 + 12;
  const every = Math.max(1, Math.ceil(longest / bw));

  const at = (event: ReactPointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left;
    const rootBox = root.current?.getBoundingClientRect();
    if (!rootBox || x < left - 4 || x > w - MARGIN.right + 4) return;
    setActive(Math.min(n - 1, Math.max(0, Math.floor((x - left) / bw))));
    setSpot({ x: event.clientX - rootBox.left, y: event.clientY - rootBox.top });
  };

  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    const keys: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };
    const flip = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1;
    let next = active;
    if (event.key in keys) next = active < 0 ? (keys[event.key] * flip > 0 ? 0 : n - 1) : Math.min(n - 1, Math.max(0, active + keys[event.key] * flip));
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = n - 1;
    else if (event.key === 'Escape') {
      setActive(-1);
      setSpot(null);
      return;
    } else return;
    event.preventDefault();
    setActive(next);
    setSpot(null);
  };

  const shown = active >= 0 && active < n ? active : -1;
  const tipX = shown >= 0 ? (spot ? spot.x : px(shown)) : 0;
  const tipY = shown >= 0 ? (spot ? Math.min(Math.max(spot.y, 52), height - 52) : MARGIN.top + 56) : 0;
  const flipTip = tipX > w / 2;
  const reveal = seen ? w : 0;
  const clip = `${uid}-clip`;

  const lineOf = (si: number) => data.map((_, i) => ({ x: px(i), y: py(spans[i][si].b) }));
  const lowerOf = (si: number) => data.map((_, i) => ({ x: px(i), y: py(spans[i][si].a) }));

  return (
    <div ref={root} data-slot="chart" className={[S.root, className].filter(Boolean).join(' ')}>
      {w > 0 && (
        <svg
          className={S.svg}
          width={w}
          height={height}
          viewBox={`0 0 ${w} ${height}`}
          role="img"
          aria-label={label}
          tabIndex={0}
          onPointerMove={at}
          onPointerDown={at}
          onPointerLeave={(event) => {
            if (event.pointerType !== 'touch') {
              setActive(-1);
              setSpot(null);
            }
          }}
          onKeyDown={onKeyDown}
          onBlur={() => {
            setActive(-1);
            setSpot(null);
          }}
        >
          <defs>
            <clipPath id={clip}>
              <rect className={done ? undefined : S.reveal} x={0} y={0} width={reveal} height={height} />
            </clipPath>
            {type === 'area' &&
              series.map((s, si) => (
                <linearGradient key={s.key} id={`${uid}-fill${si}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={colors[si]} stopOpacity={stack ? 0.55 : 0.32} />
                  <stop offset="100%" stopColor={colors[si]} stopOpacity={stack ? 0.3 : 0.02} />
                </linearGradient>
              ))}
          </defs>
          {ticks.map((t, i) => (
            <g key={t}>
              <line x1={left} x2={w - MARGIN.right} y1={py(t)} y2={py(t)} stroke="color-mix(in oklab, var(--foreground) 10%, transparent)" strokeWidth={1} />
              <text className={S.tick} x={left - 8} y={py(t)} textAnchor="end" dominantBaseline="middle">
                {labels[i]}
              </text>
            </g>
          ))}
          <line x1={left} x2={w - MARGIN.right} y1={base} y2={base} stroke="color-mix(in oklab, var(--foreground) 22%, transparent)" strokeWidth={1} />
          {xNames.map((name, i) =>
            i % every === 0 ? (
              <text key={i} className={S.tick} x={px(i)} y={height - 8} textAnchor="middle">
                {name}
              </text>
            ) : null,
          )}
          {shown >= 0 && type === 'bar' && (
            <rect className={S.guide} x={left + shown * bw} y={MARGIN.top} width={bw} height={innerH} rx={6} fill="color-mix(in oklab, var(--foreground) 7%, transparent)" />
          )}
          {shown >= 0 && type !== 'bar' && (
            <line className={S.guide} x1={px(shown)} x2={px(shown)} y1={MARGIN.top} y2={MARGIN.top + innerH} stroke="color-mix(in oklab, var(--foreground) 28%, transparent)" strokeWidth={1} strokeDasharray="3 3" />
          )}
          {type === 'bar' &&
            data.map((_, i) => {
              const group = stack ? bw * 0.6 : Math.min(bw * 0.72, 48 * series.length);
              const each = stack ? group : (group - (series.length - 1) * 3) / series.length;
              const lastUp = stack ? spans[i].reduce((k, c, si) => (c.v > 0 ? si : k), -1) : -1;
              const lastDown = stack ? spans[i].reduce((k, c, si) => (c.v < 0 ? si : k), -1) : -1;
              return spans[i].map((c, si) => {
                const x = stack ? px(i) - group / 2 : px(i) - group / 2 + si * (each + 3);
                const up = c.v >= 0;
                const y1 = py(Math.max(c.a, c.b));
                const h = Math.abs(py(c.a) - py(c.b));
                const round = !stack || (up ? si === lastUp : si === lastDown);
                const d = round ? barPath(x, y1, each, h, up) : `M${x},${y1}h${each}v${h}h${-each}Z`;
                return (
                  <path
                    key={`${i}-${si}`}
                    className={S.bar}
                    d={d}
                    fill={colors[si]}
                    opacity={shown >= 0 && shown !== i ? 0.55 : 1}
                    style={{
                      transformOrigin: `${x}px ${base}px`,
                      transform: seen ? 'scaleY(1)' : 'scaleY(0)',
                      transitionDelay: seen ? `${Math.min(i * 40, 400)}ms` : '0ms',
                    }}
                  />
                );
              });
            })}
          {type !== 'bar' && (
            <g clipPath={`url(#${clip})`}>
              {[...series.keys()].map((si) => {
                const upper = lineOf(si);
                const line = trace(upper, curved, 'M');
                const area = type === 'area' ? `${line} ${trace(stack && si > 0 ? lowerOf(si).reverse() : [{ x: upper[upper.length - 1].x, y: base }, { x: upper[0].x, y: base }], stack && si > 0 ? curved : false, 'L')}Z` : '';
                return (
                  <g key={series[si].key}>
                    {area && n > 0 && <path d={area} fill={`url(#${uid}-fill${si})`} />}
                    {n > 0 && <path d={line} fill="none" stroke={colors[si]} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />}
                    {n === 1 && <circle cx={upper[0].x} cy={upper[0].y} r={3.5} fill={colors[si]} />}
                  </g>
                );
              })}
            </g>
          )}
          {shown >= 0 &&
            type !== 'bar' &&
            series.map((s, si) => <circle key={s.key} cx={px(shown)} cy={py(spans[shown][si].b)} r={4.5} fill={colors[si]} stroke="var(--background)" strokeWidth={2} />)}
        </svg>
      )}
      {series.length > 1 && (
        <ul className={S.legend}>
          {series.map((s, si) => (
            <li key={s.key} className={S.legendItem}>
              <span className={S.dot} style={{ background: colors[si] }} aria-hidden="true" />
              {s.label}
            </li>
          ))}
        </ul>
      )}
      <div
        aria-hidden="true"
        data-on={shown >= 0}
        className={S.tip}
        style={{ left: tipX, top: tipY, transform: `translate(${flipTip ? 'calc(-100% - 14px)' : '14px'}, -50%)` }}
      >
        {shown >= 0 && (
          <>
            <div className={S.tipHead}>{xNames[shown]}</div>
            {series.map((s, si) => (
              <div key={s.key} className={S.tipRow}>
                <span className={S.dot} style={{ background: colors[si] }} />
                <span className={S.tipName}>{s.label}</span>
                <span className={S.tipValue}>{valueFormat(spans[shown][si].v)}</span>
              </div>
            ))}
          </>
        )}
      </div>
      <div className="sr-only" role="status" aria-live="polite">
        {shown >= 0 ? `${xNames[shown]}: ${series.map((s, si) => `${s.label} ${valueFormat(spans[shown][si].v)}`).join(', ')}` : ''}
      </div>
      <table className="sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">{xKey}</th>
            {series.map((s) => (
              <th key={s.key} scope="col">
                {s.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr key={i}>
              <th scope="row">{xNames[i]}</th>
              {series.map((s) => (
                <td key={s.key}>{valueFormat(val(row, s.key))}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
