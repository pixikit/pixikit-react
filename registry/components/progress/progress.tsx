'use client';

import { useEffect, useId, useRef, useState } from 'react';

export type ProgressProps = {
  /** How far along it is; leave it out for a bar that keeps sliding. */
  value?: number;
  /** The value that means done. */
  max?: number;
  /** Names the bar, shown above it. */
  label?: string;
  /** Shows the percent, counting along with the bar. */
  showValue?: boolean;
  /** Text shown in place of the percent, and read as the value by screen readers, such as "3 of 5 steps". */
  valueText?: string;
  /** How thick the bar is. */
  size?: 'sm' | 'md' | 'lg';
  /** The colour of the fill. */
  tone?: 'neutral' | 'success' | 'info' | 'warning' | 'danger';
  /** Any CSS colour for the fill; it replaces the tone's colour. */
  color?: string;
  /** Names of the steps, shown under the bar; the ones reached stand out. */
  stages?: string[];
  /** Milliseconds the fill takes to move to a new value. */
  duration?: number;
  className?: string;
};

const S = {
  root: 'flex w-full min-w-0 flex-col gap-2 text-sm',
  head: 'flex items-baseline justify-between gap-3',
  label: 'font-medium text-[color:var(--foreground)]',
  value: 'ml-auto tabular-nums text-[color:var(--muted-foreground)]',
  track: 'relative w-full overflow-hidden rounded-full bg-[var(--muted)] data-[size=sm]:h-1 data-[size=md]:h-2 data-[size=lg]:h-3',
  fill: 'absolute inset-y-0 left-0 rounded-full data-[tone=neutral]:bg-[var(--foreground)] data-[tone=success]:bg-[var(--success,oklch(0.6_0.15_155))] data-[tone=info]:bg-[var(--info,oklch(0.6_0.15_250))] data-[tone=warning]:bg-[var(--warning,oklch(0.72_0.16_70))] data-[tone=danger]:bg-[var(--destructive,oklch(0.58_0.2_27))] data-[indeterminate=true]:w-2/5',
  stages: 'm-0 flex list-none justify-between gap-2 p-0 text-xs',
  stage: 'text-[color:var(--muted-foreground)] transition-colors duration-300 data-[reached=true]:font-medium data-[reached=true]:text-[color:var(--foreground)] motion-reduce:transition-none',
};

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Counts from the number on screen to `target`, so the bar and its text stay in step. */
function useTween(target: number, duration: number) {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const span = calm() ? 0 : duration;
    const first = from.current;
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const t = span > 0 ? Math.min(1, (now - start) / span) : 1;
      const next = t === 1 ? target : first + (target - first) * (1 - Math.pow(1 - t, 3));
      from.current = next;
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return shown;
}

/** A bar that shows how far a task has come, or that one is under way. */
export function Progress({
  value,
  max = 100,
  label,
  showValue = false,
  valueText,
  size = 'md',
  tone = 'neutral',
  color,
  stages,
  duration = 500,
  className,
}: ProgressProps) {
  const labelId = useId();
  const fill = useRef<HTMLDivElement>(null);
  const indeterminate = value === undefined;
  const top = max > 0 ? max : 100;
  const target = indeterminate ? 0 : Math.min(top, Math.max(0, value));
  const shown = useTween(target, duration);
  const percent = (shown / top) * 100;

  useEffect(() => {
    const el = fill.current;
    if (!indeterminate || !el || calm()) return;
    const slide = el.animate([{ transform: 'translateX(-100%)' }, { transform: 'translateX(250%)' }], {
      duration: 1400,
      iterations: Infinity,
      easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
    });
    return () => slide.cancel();
  }, [indeterminate]);

  const reached = stages ? stages.map((_, i) => percent / 100 >= (stages.length > 1 ? i / (stages.length - 1) : 0) - 0.0001) : [];
  const current = reached.lastIndexOf(true);

  return (
    <div data-slot="progress" className={[S.root, className].filter(Boolean).join(' ')}>
      {(label || valueText || (showValue && !indeterminate)) && (
        <div className={S.head}>
          {label && (
            <span id={labelId} className={S.label}>
              {label}
            </span>
          )}
          {(valueText || (showValue && !indeterminate)) && (
            <span aria-hidden="true" className={S.value}>
              {valueText ?? `${Math.round(percent)}%`}
            </span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-labelledby={label ? labelId : undefined}
        aria-label={label ? undefined : 'Progress'}
        aria-valuemin={0}
        aria-valuemax={top}
        aria-valuenow={indeterminate ? undefined : target}
        aria-valuetext={valueText ?? (indeterminate ? undefined : `${Math.round((target / top) * 100)}%`)}
        data-size={size}
        className={S.track}
      >
        <div
          ref={fill}
          data-tone={tone}
          data-indeterminate={indeterminate}
          className={S.fill}
          style={{ ...(indeterminate ? null : { width: `${percent}%` }), ...(color ? { backgroundColor: color } : null) }}
        />
      </div>
      {stages && stages.length > 0 && (
        <ol className={S.stages}>
          {stages.map((stage, i) => (
            <li key={`${stage}-${i}`} data-reached={reached[i]} aria-current={i === current ? 'step' : undefined} className={S.stage}>
              {stage}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
