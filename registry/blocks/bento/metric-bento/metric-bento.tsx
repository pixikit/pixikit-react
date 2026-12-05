'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type FocusEvent, type KeyboardEvent, type PointerEvent } from 'react';
import { RollingNumber } from '@/components/pixikit/rolling-number';

export type MetricBentoChart = 'spark' | 'bars' | 'ring' | 'dots' | 'none';

export type MetricBentoTile = {
  /** What the number measures. */
  label: string;
  /** The number. With `ring` and `dots` it is read as a percent from 0 to 100. */
  value: number;
  /** Text before the number, such as a currency sign. */
  prefix?: string;
  /** Text after the number, such as a unit. Add a leading space to set it apart. */
  suffix?: string;
  /** Digits after the decimal point. */
  decimals?: number;
  /** A short line under the number. */
  note?: string;
  /** The small chart under the number. */
  chart?: MetricBentoChart;
  /** The points of `spark` and `bars`. Without it a gentle rise ending at `value` is drawn. */
  series?: number[];
  /** `wide` takes two columns, `tall` takes two rows. */
  span?: 'wide' | 'tall' | 'normal';
};

export type MetricBentoProps = {
  /** The heading above the grid. Leave empty for none. */
  heading?: string;
  /** The line under the heading. Leave empty for none. */
  lead?: string;
  /** The tiles, in reading order. */
  tiles?: MetricBentoTile[];
  /** Rolls each number up from 0 the first time its tile scrolls into view. */
  countOnView?: boolean;
  className?: string;
};

const S = {
  root: '@container relative block w-full min-w-0 text-[color:var(--foreground)]',
  inner: 'mx-auto box-border flex w-full max-w-6xl flex-col gap-8 px-4 py-14 @xl:px-6 @3xl:gap-10 @3xl:py-20',
  head: 'flex max-w-2xl flex-col gap-3',
  title: 'm-0 text-balance text-3xl font-semibold leading-tight tracking-tight @3xl:text-4xl',
  lead: 'm-0 text-pretty text-base text-[color:var(--muted-foreground)]',
  grid: 'm-0 grid list-none auto-rows-[minmax(11.5rem,auto)] grid-flow-dense grid-cols-1 gap-4 p-0 @xl:grid-cols-2 @4xl:grid-cols-4',
  tile: 'relative min-w-0 translate-y-4 opacity-0 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] data-[seen=true]:translate-y-0 data-[seen=true]:opacity-100 motion-reduce:translate-y-0 motion-reduce:transition-none @xl:data-[span=wide]:col-span-2 @xl:data-[span=tall]:row-span-2',
  card: 'relative box-border flex h-full flex-col gap-3 overflow-hidden rounded-xl border border-solid border-[var(--border)] bg-[var(--card)] p-5 outline-none transition-[border-color,box-shadow] duration-300 data-[hot=true]:border-[color-mix(in_oklab,var(--primary)_40%,var(--border))] data-[hot=true]:shadow-[0_10px_30px_-16px_color-mix(in_oklab,var(--primary)_35%,transparent)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none',
  top: 'flex flex-col gap-1',
  label: 'm-0 text-sm font-medium text-[color:var(--muted-foreground)]',
  num: 'm-0 flex items-baseline text-4xl font-semibold leading-[1.1] tracking-tight tabular-nums',
  pre: 'whitespace-pre',
  unit: 'whitespace-pre text-[0.5em] font-medium text-[color:var(--muted-foreground)]',
  note: 'm-0 text-sm text-[color:var(--muted-foreground)]',
  chart: 'relative mt-auto min-h-24 flex-1 [container-type:size] data-[tall=true]:min-h-40',
  plot: 'absolute inset-x-2 bottom-1 top-7 touch-pan-y',
  reveal: 'absolute inset-0',
  svg: 'block size-full overflow-visible',
  area: 'fill-[color-mix(in_oklab,var(--primary)_14%,transparent)] stroke-none',
  line: 'fill-none stroke-[var(--primary)] [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:2] [vector-effect:non-scaling-stroke]',
  guide: 'pointer-events-none absolute inset-y-0 w-px -translate-x-1/2 bg-[var(--border)] opacity-0 transition-opacity duration-150 data-[show=true]:opacity-100 motion-reduce:transition-none',
  probe: 'pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-solid border-[var(--primary)] bg-[var(--card)] opacity-0 transition-opacity duration-150 data-[show=true]:opacity-100 motion-reduce:transition-none',
  dot: 'pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--primary)] shadow-[0_0_0_4px_color-mix(in_oklab,var(--primary)_22%,transparent)]',
  chip: 'pointer-events-none absolute top-0 z-[2] -translate-x-1/2 -translate-y-[130%] whitespace-nowrap rounded-md border border-solid border-[var(--border)] bg-[var(--popover)] px-2 py-0.5 text-xs font-medium tabular-nums text-[color:var(--foreground)] opacity-0 shadow-sm transition-opacity duration-150 data-[show=true]:opacity-100 motion-reduce:transition-none',
  bars: 'absolute inset-0 flex items-end gap-[3%] border-0 border-b border-solid border-[var(--border)]',
  bar: 'h-[var(--h)] min-w-0 flex-1 origin-bottom rounded-t-[3px] bg-[color-mix(in_oklab,var(--primary)_26%,var(--card))] transition-colors duration-150 data-[last=true]:bg-[var(--primary)] data-[on=true]:bg-[color-mix(in_oklab,var(--primary)_62%,var(--card))] data-[last=true]:data-[on=true]:bg-[var(--primary)] motion-reduce:transition-none',
  stage: 'absolute inset-0 flex items-center justify-center text-[length:clamp(9px,min(5cqw,7.5cqh),26px)] text-[color:var(--foreground)]',
  ring: 'size-[9em] -rotate-90',
  groove: 'fill-none stroke-[var(--border)]',
  arc: 'fill-none stroke-[var(--primary)] [stroke-dasharray:1]',
  matrix: 'grid grid-cols-7 gap-[0.7em]',
  pip: 'size-[1em] rounded-full bg-[var(--border)] data-[lit=true]:bg-[var(--primary)]',
  hidden: 'sr-only',
};

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribeCalm(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

const useCalm = () => useSyncExternalStore(subscribeCalm, () => window.matchMedia(QUERY).matches, () => false);

const DEFAULT_TILES: MetricBentoTile[] = [
  { label: 'Requests a day', value: 1284000, note: 'Averaged over 30 days', chart: 'spark', span: 'wide', series: [610000, 690000, 660000, 780000, 740000, 880000, 840000, 990000, 1090000, 1030000, 1180000, 1284000] },
  { label: 'Median response', value: 142, suffix: ' ms', chart: 'bars', series: [190, 176, 182, 165, 170, 158, 161, 150, 146, 142] },
  { label: 'Uptime this quarter', value: 99.98, suffix: '%', decimals: 2, chart: 'ring', span: 'tall', note: 'Measured every minute' },
  { label: 'Teams', value: 2480, note: 'Active this month', chart: 'none' },
  { label: 'Tasks done on time', value: 87, suffix: '%', chart: 'dots' },
  { label: 'Regions', value: 14, note: 'Where data can live', chart: 'none' },
];

const SHAPE = [0.52, 0.6, 0.56, 0.7, 0.66, 0.8, 0.76, 0.9, 0.86, 1];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function seriesOf(tile: MetricBentoTile, cap: number) {
  const own = tile.series && tile.series.length > 1 ? tile.series : SHAPE.map((s) => s * tile.value);
  return own.slice(-cap);
}

/** A smooth path through the points, in a 0 to 100 box. */
function curve(points: { x: number; y: number }[]) {
  return points.reduce((d, p, i) => {
    if (i === 0) return `M${p.x} ${p.y}`;
    const q = points[i - 1];
    const mid = (q.x + p.x) / 2;
    return `${d}C${mid} ${q.y} ${mid} ${p.y} ${p.x} ${p.y}`;
  }, '');
}

function spots(data: number[]) {
  const lo = Math.min(...data);
  const hi = Math.max(...data);
  return data.map((v, i) => ({ x: (i / (data.length - 1)) * 100, y: 92 - ((v - lo) / (hi - lo || 1)) * 84 }));
}

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const SPRING = 'cubic-bezier(0.34, 1.4, 0.5, 1)';

const parts = (root: HTMLElement, name: string) => Array.from(root.querySelectorAll(`[data-part="${name}"]`));

const PLAYERS: Record<MetricBentoChart, (root: HTMLElement) => Animation[]> = {
  spark: (root) => [
    ...parts(root, 'reveal').map((el) =>
      el.animate([{ clipPath: 'inset(-10% 100% -10% -10%)' }, { clipPath: 'inset(-10% -10% -10% -10%)' }], { duration: 1100, easing: EASE, fill: 'backwards' }),
    ),
    ...parts(root, 'dot').map((el) => el.animate([{ opacity: 0, scale: '0' }, { opacity: 1, scale: '1' }], { duration: 400, delay: 950, easing: SPRING, fill: 'backwards' })),
  ],
  bars: (root) =>
    parts(root, 'bar').map((el, i) => el.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 600, delay: i * 60, easing: EASE, fill: 'backwards' })),
  ring: (root) => parts(root, 'arc').map((el) => el.animate([{ strokeDashoffset: 1 }], { duration: 1200, easing: EASE, fill: 'backwards' })),
  dots: (root) =>
    parts(root, 'lit').map((el, i) => el.animate([{ scale: '0.3', opacity: 0.2 }, { scale: '1', opacity: 1 }], { duration: 360, delay: i * 28, easing: SPRING, fill: 'backwards' })),
  none: () => [],
};

/** Counts from 0 to `target` in short steps so the rolling digits stay busy. */
function useCountUp(target: number, run: boolean, instant: boolean, decimals: number) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!run || instant) return;
    const unit = Math.pow(10, decimals);
    let frame = 0;
    let start = 0;
    let sent = -1;
    const step = (now: number) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / 1300);
      const eased = 1 - Math.pow(1 - t, 3);
      const stage = t === 1 ? 99 : Math.floor(eased * 18);
      if (stage !== sent) {
        sent = stage;
        setValue(t === 1 ? target : Math.round(target * eased * unit) / unit);
      }
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, run, instant, decimals]);
  return instant ? target : run ? value : 0;
}

type Reading = { at: number; kb: boolean };

function Tile({ tile, index, countOnView }: { tile: MetricBentoTile; index: number; countOnView: boolean }) {
  const calm = useCalm();
  const item = useRef<HTMLLIElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const runs = useRef<Animation[]>([]);
  const [seen, setSeen] = useState(false);
  const [hot, setHot] = useState(false);
  const [reading, setReading] = useState<Reading | null>(null);

  const chart = tile.chart ?? 'none';
  const decimals = tile.decimals ?? 0;
  const prefix = tile.prefix ?? '';
  const suffix = tile.suffix ?? '';
  const probed = chart === 'spark' || chart === 'bars';
  const data = probed ? seriesOf(tile, chart === 'bars' ? 12 : 40) : [];
  const percent = clamp(tile.value, 0, 100) / 100;
  const shown = seen || calm;
  const rolled = useCountUp(tile.value, seen, calm || !countOnView, decimals);
  const text = (v: number) => `${prefix}${new Intl.NumberFormat('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(v)}${suffix}`;

  useEffect(() => {
    const el = item.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        observer.disconnect();
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const play = useCallback(() => {
    const el = scene.current;
    if (!el || calm) return;
    const list = runs.current;
    list.forEach((run) => run.cancel());
    list.length = 0;
    list.push(...PLAYERS[chart](el));
  }, [chart, calm]);

  useEffect(() => {
    const list = runs.current;
    if (seen) play();
    return () => {
      list.forEach((run) => run.cancel());
      list.length = 0;
    };
  }, [seen, play]);

  const reach = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const f = clamp((event.clientX - rect.left) / (rect.width || 1), 0, 1);
    const at = chart === 'bars' ? Math.min(data.length - 1, Math.floor(f * data.length)) : Math.round(f * (data.length - 1));
    setReading({ at, kb: false });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!probed || data.length < 2) return;
    const from = reading?.at ?? data.length - 1;
    let at = from;
    if (event.key === 'ArrowLeft') at = from - 1;
    else if (event.key === 'ArrowRight') at = from + 1;
    else if (event.key === 'Home') at = 0;
    else if (event.key === 'End') at = data.length - 1;
    else return;
    event.preventDefault();
    setReading({ at: clamp(at, 0, data.length - 1), kb: true });
  };
  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    if (!probed || !event.target.matches(':focus-visible')) return;
    setHot(true);
    play();
    setReading((r) => r ?? { at: data.length - 1, kb: true });
  };
  const onBlur = () => {
    setHot(false);
    setReading(null);
  };

  const pts = chart === 'spark' ? spots(data) : [];
  const at = reading ? clamp(reading.at, 0, data.length - 1) : 0;
  const px = chart === 'bars' ? ((at + 0.5) / data.length) * 100 : (pts[at]?.x ?? 0);
  const last = pts[pts.length - 1];
  const lit = Math.round(35 * percent);

  return (
    <li ref={item} data-seen={shown} data-span={tile.span ?? 'normal'} className={S.tile} style={{ transitionDelay: shown && !calm ? `${index * 60}ms` : '0ms' }}>
      <div
        role="group"
        aria-label={tile.label}
        tabIndex={probed ? 0 : undefined}
        data-hot={hot}
        onPointerEnter={() => {
          setHot(true);
          if (seen) play();
        }}
        onPointerLeave={() => {
          setHot(false);
          setReading(null);
        }}
        onKeyDown={onKeyDown}
        onFocus={onFocus}
        onBlur={onBlur}
        className={S.card}
      >
        <div className={S.top}>
          <p className={S.label}>{tile.label}</p>
          <p className={S.num}>
            {prefix && <span className={S.pre}>{prefix}</span>}
            <RollingNumber value={rolled} fontSize={0} duration={300} formatOptions={{ minimumFractionDigits: decimals, maximumFractionDigits: decimals }} />
            {suffix && <span className={S.unit}>{suffix}</span>}
          </p>
          {tile.note && <p className={S.note}>{tile.note}</p>}
        </div>
        {chart !== 'none' && (
          <div ref={scene} data-tall={tile.span === 'tall'} className={S.chart}>
            {chart === 'spark' && (
              <div className={S.plot} onPointerMove={reach}>
                <div data-part="reveal" className={S.reveal}>
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className={S.svg}>
                    <path d={`${curve(pts)}L100 100L0 100Z`} className={S.area} />
                    <path d={curve(pts)} className={S.line} />
                  </svg>
                </div>
                <span data-part="dot" className={S.dot} style={{ left: `${last.x}%`, top: `${last.y}%` }} />
                <span data-show={!!reading} className={S.guide} style={{ left: `${px}%` }} />
                <span data-show={!!reading} className={S.probe} style={{ left: `${px}%`, top: `${pts[at]?.y ?? 0}%` }} />
                <span aria-hidden="true" data-show={!!reading} className={S.chip} style={{ left: `min(86%, max(14%, ${px}%))` }}>
                  {text(data[at] ?? 0)}
                </span>
              </div>
            )}
            {chart === 'bars' && (
              <div className={S.plot} onPointerMove={reach}>
                <div className={S.bars}>
                  {data.map((v, i) => (
                    <span key={i} data-part="bar" data-last={i === data.length - 1} data-on={reading?.at === i} className={S.bar} style={{ ['--h' as string]: `${Math.max(6, (v / Math.max(...data, 1)) * 100)}%` } as CSSProperties} />
                  ))}
                </div>
                <span aria-hidden="true" data-show={!!reading} className={S.chip} style={{ left: `min(86%, max(14%, ${px}%))` }}>
                  {text(data[at] ?? 0)}
                </span>
              </div>
            )}
            {chart === 'ring' && (
              <div className={S.stage}>
                <svg viewBox="0 0 100 100" aria-hidden="true" className={S.ring}>
                  <circle cx="50" cy="50" r="40" strokeWidth="9" className={S.groove} />
                  <circle data-part="arc" cx="50" cy="50" r="40" pathLength={1} strokeWidth="9" strokeLinecap="round" className={S.arc} style={{ strokeDashoffset: 1 - percent }} />
                </svg>
              </div>
            )}
            {chart === 'dots' && (
              <div className={S.stage}>
                <div aria-hidden="true" className={S.matrix}>
                  {Array.from({ length: 35 }, (_, i) => {
                    const on = (i % 7) * 5 + Math.floor(i / 7) < lit;
                    return <span key={i} data-part={on ? 'lit' : undefined} data-lit={on} className={S.pip} />;
                  })}
                </div>
              </div>
            )}
          </div>
        )}
        <span aria-live="polite" className={S.hidden}>
          {reading?.kb ? `${tile.label}: ${text(data[at] ?? 0)}` : ''}
        </span>
      </div>
    </li>
  );
}

/** A grid of number-led tiles, each with a small chart that draws itself and answers the pointer or the arrow keys. */
export function MetricBento({ heading = 'By the numbers', lead = 'A snapshot of how the platform is used.', tiles = DEFAULT_TILES, countOnView = true, className }: MetricBentoProps) {
  return (
    <section data-slot="bento-metric-bento" className={[S.root, className].filter(Boolean).join(' ')}>
      <div className={S.inner}>
        {(heading || lead) && (
          <header className={S.head}>
            {heading && <h2 className={S.title}>{heading}</h2>}
            {lead && <p className={S.lead}>{lead}</p>}
          </header>
        )}
        <ul className={S.grid}>
          {tiles.map((tile, i) => (
            <Tile key={i} tile={tile} index={i} countOnView={countOnView} />
          ))}
        </ul>
      </div>
    </section>
  );
}
