'use client';

import { useEffect, useId, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { Tooltip } from '@/components/pixikit/tooltip';
import { Skeleton } from '@/components/pixikit/skeleton';
import './pulse-stats.css';

export type PulseStat = {
  id: string;
  label: string;
  /** A number counts up and is written with `format`; text is shown as it is, with no count. */
  value: number | string;
  /** A small icon before the label. */
  icon?: ReactNode;
  /** Help text in a tooltip on the label; the label becomes focusable so the tip opens from the keyboard. */
  hint?: string;
  /** A chip beside the label, such as "Fits" or "Hard". */
  tag?: { label: string; tone: 'good' | 'bad' | 'flat' };
  /** The value one period earlier; the change is worked out from it. */
  previous?: number;
  /** The points of the small chart, oldest first. */
  trend?: number[];
  /** Currency, percent and decimals, as for `Intl.NumberFormat`. */
  format?: Intl.NumberFormatOptions;
  /** Which direction is good news. Default `up`. */
  better?: 'up' | 'down';
  /** A quiet line under the figure, such as "Across all networks". */
  note?: ReactNode;
  /** A change you give yourself, such as +612 in 30 days. A number is written with `format` and a sign, and its tone follows `better`. */
  change?: { value: number | ReactNode; label?: string; tone?: 'good' | 'bad' | 'flat' };
};

export type PulseStatsProps = {
  /** The figures, in order. */
  stats?: PulseStat[];
  /** `cards` gives each figure its own card, `joined` one card with dividers, `plain` no frame. */
  surface?: 'cards' | 'joined' | 'plain';
  /** The narrowest a figure may get before the row wraps, in px. */
  minColumnWidth?: number;
  /** The language the numbers are written in, as for `Intl.NumberFormat`. */
  locale?: string;
  /** Milliseconds a number takes to count to its value. */
  duration?: number;
  /** Shows the small chart of each figure that has a `trend`. */
  showTrend?: boolean;
  /** Shows placeholders while the figures load. */
  loading?: boolean;
  /** The size of the figure: `lg` is larger. */
  size?: 'md' | 'lg';
  /** `tile` puts each icon in a small tinted square. */
  iconStyle?: 'plain' | 'tile';
  /** Lets long labels take more lines, with the figures of a row kept level; without it they are cut to one. */
  wrapLabels?: boolean;
  /** The words after a change, for screen readers, e.g. "from last month". */
  compareLabel?: string;
  className?: string;
};

const S = {
  root: 'pk-pulse-stats',
  cell: 'pk-pulse-stats__cell',
  head: 'pk-pulse-stats__head',
  label: 'pk-pulse-stats__label',
  labelIcon: 'pk-pulse-stats__label-icon',
  labelText: 'pk-pulse-stats__label-text',
  hint: 'pk-pulse-stats__hint',
  chips: 'pk-pulse-stats__chips',
  value: 'pk-pulse-stats__value',
  delta: 'pk-pulse-stats__delta',
  arrow: 'pk-pulse-stats__arrow',
  shift: 'pk-pulse-stats__shift',
  shiftLabel: 'pk-pulse-stats__shift-label',
  note: 'pk-pulse-stats__note',
  chart: 'pk-pulse-stats__chart',
  draw: 'pk-pulse-stats__draw',
  svg: 'pk-pulse-stats__svg',
  dot: 'pk-pulse-stats__dot',
  guide: 'pk-pulse-stats__guide',
  tip: 'pk-pulse-stats__tip',
  boneLabel: 'pk-pulse-stats__bone-label',
  boneValue: 'pk-pulse-stats__bone-value',
  boneChart: 'pk-pulse-stats__bone-chart',
  hidden: 'pk-pulse-stats__hidden',
};

const DEFAULT_STATS: PulseStat[] = [
  { id: 'revenue', label: 'Revenue', value: 48210, previous: 43980, trend: [31, 34, 33, 38, 41, 40, 45, 48], format: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 } },
  { id: 'orders', label: 'Orders', value: 1284, previous: 1190, trend: [90, 96, 94, 101, 99, 108, 112, 118] },
  { id: 'refunds', label: 'Refund rate', value: 0.021, previous: 0.027, trend: [30, 29, 31, 27, 26, 24, 23, 21], format: { style: 'percent', maximumFractionDigits: 1 }, better: 'down' },
];

const H = 32;
const PAD = 3;

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Counts from the number on screen to `target`. */
function useCountUp(target: number, duration: number) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const span = calm() ? 0 : duration;
    const start = performance.now();
    const first = from.current;
    let frame = requestAnimationFrame(function tick(now) {
      const t = span > 0 ? Math.min(1, (now - start) / span) : 1;
      const next = t === 1 ? target : first + (target - first) * (1 - Math.pow(1 - t, 4));
      from.current = next;
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return shown;
}

/** A smooth line through the points, in a 100 by 32 box. */
function curve(trend: number[]) {
  const min = Math.min(...trend);
  const max = Math.max(...trend);
  const points = trend.map((v, i) => ({
    x: trend.length > 1 ? (i / (trend.length - 1)) * 100 : 50,
    y: PAD + (1 - (v - min) / (max - min || 1)) * (H - PAD * 2),
  }));
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))];
  let line = `M${points[0].x},${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = at(i);
    const b = at(i + 1);
    const c1 = { x: a.x + (b.x - at(i - 1).x) / 6, y: a.y + (b.y - at(i - 1).y) / 6 };
    const c2 = { x: b.x - (at(i + 2).x - a.x) / 6, y: b.y - (at(i + 2).y - a.y) / 6 };
    line += ` C${c1.x},${c1.y} ${c2.x},${c2.y} ${b.x},${b.y}`;
  }
  return { points, line, area: `${line} L100,${H} L0,${H} Z` };
}

function Trend({ trend, tone, format }: { trend: number[]; tone: string; format: (n: number) => string }) {
  const id = useId().replace(/:/g, '');
  const draw = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const key = trend.join(',');
  const { points, line, area } = useMemo(() => curve(trend), [key]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (calm()) return;
    draw.current?.animate([{ clipPath: 'inset(-8px 100% -8px 0)' }, { clipPath: 'inset(-8px 0 -8px 0)' }], {
      duration: 900,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    });
  }, [key]);

  const onMove = (event: PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / (rect.width || 1)));
    setHover(Math.round(ratio * (trend.length - 1)));
  };

  const shown = points[hover ?? points.length - 1];
  const place = { left: `${shown.x}%`, top: `${(shown.y / H) * 100}%` };

  return (
    <dd aria-hidden="true" data-tone={tone} onPointerMove={onMove} onPointerLeave={() => setHover(null)} className={S.chart}>
      <div ref={draw} className={S.draw}>
        <svg viewBox={`0 0 100 ${H}`} preserveAspectRatio="none" className={S.svg}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="currentColor" stopOpacity="0.22" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={area} fill={`url(#${id})`} />
          <path d={line} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {hover !== null && <span className={S.guide} style={{ left: place.left }} />}
        <span className={S.dot} style={place} />
      </div>
      {hover !== null && (
        <span className={S.tip} style={{ left: place.left }}>
          {format(trend[hover])}
        </span>
      )}
    </dd>
  );
}

function Stat({
  stat,
  surface,
  locale,
  duration,
  showTrend,
  compareLabel,
  wrapLabels,
  size,
  iconStyle,
}: {
  stat: PulseStat;
  surface: string;
  locale: string;
  duration: number;
  showTrend: boolean;
  compareLabel: string;
  wrapLabels: boolean;
  size: string;
  iconStyle: string;
}) {
  const numeric = typeof stat.value === 'number';
  const count = typeof stat.value === 'number' ? stat.value : 0;
  const shown = useCountUp(count, duration);
  const optionsKey = JSON.stringify(stat.format ?? {});
  const formatter = useMemo(() => new Intl.NumberFormat(locale, stat.format), [locale, optionsKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const percent = useMemo(() => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }), [locale]);

  // Whole numbers stay whole while they count.
  const ratio = stat.format?.style === 'percent';
  const digits = (stat.format?.maximumFractionDigits ?? (Number.isInteger(count) && !ratio ? 0 : 2)) + (ratio ? 2 : 0);
  const rounded = Math.round(shown * 10 ** digits) / 10 ** digits;

  const change = numeric && stat.previous ? (count - stat.previous) / Math.abs(stat.previous) : null;
  const direction = change === null || Math.abs(change) < 0.0005 ? 'flat' : change > 0 ? 'up' : 'down';
  const tone = direction === 'flat' ? 'flat' : direction === (stat.better ?? 'up') ? 'good' : 'bad';

  const given = stat.change;
  const givenNumber = typeof given?.value === 'number' ? given.value : null;
  const signed = useMemo(() => new Intl.NumberFormat(locale, { ...stat.format, signDisplay: 'exceptZero' }), [locale, optionsKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const givenDirection = givenNumber === null || givenNumber === 0 ? 'flat' : givenNumber > 0 ? 'up' : 'down';
  const givenTone = given?.tone ?? (givenDirection === 'flat' ? 'flat' : givenDirection === (stat.better ?? 'up') ? 'good' : 'bad');

  return (
    <div data-surface={surface} className={S.cell}>
      <div data-wrap={wrapLabels || undefined} className={S.head}>
        <dt data-rich={stat.icon || stat.hint ? true : undefined} data-wrap={wrapLabels || undefined} className={S.label}>
          {stat.icon && (
            <span aria-hidden="true" data-style={iconStyle} className={S.labelIcon}>
              {stat.icon}
            </span>
          )}
          {stat.icon || stat.hint ? (
            <span data-wrap={wrapLabels || undefined} className={S.labelText}>
              {stat.hint ? (
                <Tooltip content={stat.hint}>
                  <span tabIndex={0} className={S.hint}>
                    {stat.label}
                  </span>
                </Tooltip>
              ) : (
                stat.label
              )}
            </span>
          ) : (
            stat.label
          )}
        </dt>
        {(stat.tag || change !== null) && (
          <div className={stat.tag ? S.chips : undefined} style={stat.tag ? undefined : { display: 'contents' }}>
            {stat.tag && (
              <dd data-tone={stat.tag.tone} className={S.delta}>
                {stat.tag.label}
              </dd>
            )}
            {change !== null && (
              <dd data-tone={tone} className={S.delta}>
                <svg aria-hidden="true" viewBox="0 0 12 12" fill="none" data-direction={direction} className={S.arrow}>
                  <path d="M6 9.5v-7M2.75 5.5 6 2.25 9.25 5.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span aria-hidden="true">{percent.format(Math.abs(change))}</span>
                <span className={S.hidden}>
                  {direction === 'flat' ? 'No change' : `${direction === 'up' ? 'Up' : 'Down'} ${percent.format(Math.abs(change))}`} {compareLabel}
                </span>
              </dd>
            )}
          </div>
        )}
      </div>
      {typeof stat.value === 'string' ? (
        <dd data-size={size} className={S.value}>
          {stat.value}
        </dd>
      ) : (
        <dd data-size={size} className={S.value}>
          <span aria-hidden="true">{formatter.format(rounded)}</span>
          <span className={S.hidden}>{formatter.format(stat.value)}</span>
        </dd>
      )}
      {given && (
        <dd className={S.shift}>
          <span data-tone={givenTone} className={S.delta}>
            {givenNumber !== null && (
              <svg aria-hidden="true" viewBox="0 0 12 12" fill="none" data-direction={givenDirection} className={S.arrow}>
                <path d="M6 9.5v-7M2.75 5.5 6 2.25 9.25 5.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
            <span>{givenNumber !== null ? signed.format(givenNumber) : given.value}</span>
          </span>
          {given.label && <span className={S.shiftLabel}>{given.label}</span>}
        </dd>
      )}
      {stat.note && <dd className={S.note}>{stat.note}</dd>}
      {showTrend && stat.trend && stat.trend.length > 1 && <Trend trend={stat.trend} tone={change === null && given ? givenTone : tone} format={(n) => formatter.format(n)} />}
    </div>
  );
}

/** Headline figures that count to their value, with the change from the period before and a small chart you can read point by point. */
export function PulseStats({
  stats = DEFAULT_STATS,
  surface = 'cards',
  minColumnWidth = 220,
  locale = 'en-US',
  duration = 900,
  showTrend = true,
  loading = false,
  compareLabel = 'from the period before',
  wrapLabels = true,
  size = 'md',
  iconStyle = 'plain',
  className,
}: PulseStatsProps) {
  return (
    <dl
      data-slot="pulse-stats"
      data-surface={surface}
      aria-busy={loading || undefined}
      className={[S.root, className].filter(Boolean).join(' ')}
      style={{
        gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${minColumnWidth}px), 1fr))`,
        ['--pk-ps-good' as string]: 'var(--success, oklch(0.6 0.15 155))',
        ['--pk-ps-bad' as string]: 'var(--destructive, oklch(0.58 0.2 27))',
      }}
    >
      {loading
        ? stats.map((stat) => (
            <div key={stat.id} data-surface={surface} className={S.cell}>
              <Skeleton width="45%" height={14} className={S.boneLabel} />
              <Skeleton width="70%" height={size === 'lg' ? 36 : 28} className={S.boneValue} />
              {showTrend && stat.trend && stat.trend.length > 1 && <Skeleton shape="block" height={40} className={S.boneChart} />}
            </div>
          ))
        : stats.map((stat) => (
            <Stat key={stat.id} stat={stat} surface={surface} locale={locale} duration={duration} showTrend={showTrend} compareLabel={compareLabel} wrapLabels={wrapLabels} size={size} iconStyle={iconStyle} />
          ))}
    </dl>
  );
}
