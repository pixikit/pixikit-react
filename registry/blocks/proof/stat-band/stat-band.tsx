'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { RollingNumber } from '@/components/pixikit/rolling-number';

export type StatBandItem = {
  /** The number. */
  value: number;
  /** Text before the number, such as a currency sign. */
  prefix?: string;
  /** Text after the number, such as a unit. */
  suffix?: string;
  /** Digits after the decimal point. */
  decimals?: number;
  /** What the number measures. */
  label: string;
  /** A line revealed under the label on hover or focus. */
  note?: string;
};

export type StatBandProps = {
  /** The heading above the band. Leave empty for none. */
  heading?: string;
  /** The stats, three or four read best. */
  stats?: StatBandItem[];
  /** `row` puts the stats in one row with thin dividers; `grid` shows them as cards, two per row. */
  layout?: 'row' | 'grid';
  /** Aligns each stat and the heading. */
  align?: 'left' | 'center';
  /** Shows a short bar above each number that grows as the number counts. */
  accent?: boolean;
  /** Counts each number up from 0 the first time the band scrolls into view. */
  countOnView?: boolean;
  className?: string;
};

const S = {
  root: '@container relative block w-full min-w-0 text-[color:var(--foreground)]',
  inner: 'mx-auto box-border flex w-full max-w-6xl flex-col gap-8 px-4 py-14 @xl:px-6 @3xl:gap-10 @3xl:py-20',
  title: 'm-0 text-balance text-3xl font-semibold leading-tight tracking-tight data-[align=center]:text-center @3xl:text-4xl',
  list: 'm-0 grid list-none grid-cols-1 gap-4 p-0 data-[layout=row]:gap-0 @[26rem]:grid-cols-2 data-[layout=row]:@[54rem]:grid-cols-[repeat(var(--n),minmax(0,1fr))]',
  stat: 'relative flex min-w-0 flex-col gap-1 rounded-lg px-4 py-6 outline-none transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[align=center]:items-center data-[align=center]:text-center data-[layout=grid]:rounded-xl data-[layout=grid]:border data-[layout=grid]:border-solid data-[layout=grid]:border-[var(--border)] data-[layout=grid]:bg-[var(--card)] data-[layout=grid]:p-5 data-[on=true]:[transform:translateY(-2px)] data-[dim=true]:opacity-60 focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none',
  hrule: 'pointer-events-none absolute left-0 top-0 hidden h-px w-full bg-[var(--border)] [clip-path:inset(0_100%_0_0)] transition-[clip-path] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] data-[seen=true]:[clip-path:inset(0)] @max-[26rem]:data-[start=false]:block motion-reduce:transition-none',
  vrule: 'pointer-events-none absolute left-0 top-0 hidden h-full w-px bg-[var(--border)] [clip-path:inset(0_0_100%_0)] transition-[clip-path] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] data-[seen=true]:[clip-path:inset(0)] @[26rem]:data-[odd=true]:block @[54rem]:data-[start=false]:block motion-reduce:transition-none',
  bar: 'mb-2 block h-1 w-8 rounded-full bg-[var(--primary)] [transform-origin:left] [transform:scaleX(0)] transition-[transform] duration-[1300ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[seen=true]:[transform:scaleX(1)] motion-reduce:transition-none',
  num: 'm-0 flex items-baseline text-[length:clamp(2.25rem,4.4cqi,3.75rem)] font-semibold leading-[1.1] tracking-tight tabular-nums',
  pre: 'whitespace-pre',
  unit: 'whitespace-pre text-[0.6em] font-medium text-[color:var(--muted-foreground)]',
  label: 'm-0 text-sm font-medium text-[color:var(--muted-foreground)]',
  drawer: 'grid grid-rows-[0fr] transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[on=true]:grid-rows-[1fr] motion-reduce:transition-none',
  clip: 'min-h-0 overflow-hidden',
  note: 'm-0 pt-1 text-sm text-[color:var(--muted-foreground)] opacity-0 transition-opacity duration-300 data-[on=true]:opacity-100 motion-reduce:transition-none',
};

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribeCalm(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

const useCalm = () => useSyncExternalStore(subscribeCalm, () => window.matchMedia(QUERY).matches, () => false);

const DEFAULT_STATS: StatBandItem[] = [
  { value: 120, suffix: '+', label: 'Teams onboarded', note: 'Across 14 countries' },
  { value: 4.8, suffix: '/5', decimals: 1, label: 'Average rating', note: 'From post-launch surveys' },
  { value: 98, suffix: '%', label: 'Tasks done on time', note: 'Measured over the last quarter' },
  { value: 24, suffix: 'h', label: 'Median setup time', note: 'From signup to the first result' },
];

const STEP = 120;

/** Counts from 0 to `target` after `delay` ms, in short steps so the rolling digits stay busy. */
function useCountUp(target: number, run: boolean, instant: boolean, decimals: number, delay: number) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!run || instant) return;
    const unit = Math.pow(10, decimals);
    let frame = 0;
    let start = -1;
    let sent = -1;
    const step = (now: number) => {
      if (start < 0) start = now + delay;
      const t = Math.min(1, Math.max(0, (now - start) / 1300));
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
  }, [target, run, instant, decimals, delay]);
  return instant ? target : run ? value : 0;
}

type StatProps = {
  stat: StatBandItem;
  index: number;
  seen: boolean;
  instant: boolean;
  layout: 'row' | 'grid';
  align: 'left' | 'center';
  accent: boolean;
  active: number | null;
  onActive: (index: number | null) => void;
};

function Stat({ stat, index, seen, instant, layout, align, accent, active, onActive }: StatProps) {
  const decimals = stat.decimals ?? 0;
  const delay = index * STEP;
  const rolled = useCountUp(stat.value, seen, instant, decimals, delay);
  const on = active === index;
  const ruled = { transitionDelay: instant ? '0ms' : `${delay}ms` };
  const mark = { 'data-seen': seen, 'data-start': index === 0, 'data-odd': index % 2 === 1, 'aria-hidden': true, style: ruled } as const;

  return (
    <li
      data-align={align}
      data-layout={layout}
      data-on={on}
      data-dim={active !== null && !on}
      tabIndex={stat.note ? 0 : undefined}
      className={S.stat}
      onPointerEnter={() => onActive(index)}
      onPointerLeave={() => onActive(null)}
      onFocus={() => onActive(index)}
      onBlur={() => onActive(null)}
    >
      {layout === 'row' && (
        <>
          <span {...mark} className={S.hrule} />
          <span {...mark} className={S.vrule} />
        </>
      )}
      {accent && <span aria-hidden="true" data-seen={seen} className={S.bar} style={ruled} />}
      <p className={S.num}>
        {stat.prefix && <span className={S.pre}>{stat.prefix}</span>}
        <RollingNumber value={rolled} fontSize={0} duration={300} formatOptions={{ minimumFractionDigits: decimals, maximumFractionDigits: decimals }} />
        {stat.suffix && <span className={S.unit}>{stat.suffix}</span>}
      </p>
      <p className={S.label}>{stat.label}</p>
      {stat.note && (
        <div data-on={on} className={S.drawer}>
          <div className={S.clip}>
            <p data-on={on} className={S.note}>
              {stat.note}
            </p>
          </div>
        </div>
      )}
    </li>
  );
}

/** A strip of large numbers with labels that count up when it scrolls into view and reveal a note on hover or focus. */
export function StatBand({ heading = '', stats = DEFAULT_STATS, layout = 'row', align = 'center', accent = true, countOnView = true, className }: StatBandProps) {
  const calm = useCalm();
  const list = useRef<HTMLUListElement>(null);
  const [seen, setSeen] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const instant = calm || !countOnView;

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        observer.disconnect();
      },
      { threshold: 0.3 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section data-slot="proof-stat-band" className={[S.root, className].filter(Boolean).join(' ')}>
      <div className={S.inner}>
        {heading && (
          <h2 data-align={align} className={S.title}>
            {heading}
          </h2>
        )}
        <ul ref={list} data-layout={layout} className={S.list} style={{ ['--n' as string]: stats.length }}>
          {stats.map((stat, i) => (
            <Stat key={i} stat={stat} index={i} seen={seen || instant} instant={instant} layout={layout} align={align} accent={accent} active={active} onActive={setActive} />
          ))}
        </ul>
      </div>
    </section>
  );
}
