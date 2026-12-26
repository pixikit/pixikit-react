'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

/** The words under each tile. */
export type CountdownLabels = { days: string; hours: string; minutes: string; seconds: string };

export type CountdownProps = {
  /** The moment it counts down to: a Date, a date string or a timestamp in milliseconds. Left out, it counts down from about three and a half days, for previews. */
  to?: Date | string | number;
  /** The words under the tiles, in the page's language: an object, or a list in the order days, hours, minutes, seconds. */
  labels?: CountdownLabels | string[];
  /** A tile for days. Off, the hours run past 24. */
  showDays?: boolean;
  /** Called once when the countdown reaches zero. */
  onComplete?: () => void;
  /** The size of the digits in pixels; the tiles grow with them and shrink to fit a narrow container. */
  fontSize?: number;
  /** The font, as a CSS font-family; `inherit` follows the page. */
  fontFamily?: string;
  className?: string;
};

const LABELS: CountdownLabels = { days: 'days', hours: 'hours', minutes: 'min', seconds: 'sec' };
const SAMPLE_MS = ((3 * 24 + 12) * 60 + 25) * 60_000 + 40_000;
const QUERY = '(prefers-reduced-motion: reduce)';
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

function timeOf(to: Date | string | number | undefined): number | null {
  if (to === undefined) return null;
  const time = to instanceof Date ? to.getTime() : typeof to === 'number' ? to : Date.parse(to);
  return Number.isNaN(time) ? null : time;
}

/** One digit that rolls like an odometer when it changes: the new one comes down as the old one leaves. */
function Digit({ char }: { char: string }) {
  const current = useRef<HTMLSpanElement>(null);
  const leaving = useRef<HTMLSpanElement>(null);
  const previous = useRef(char);
  useIsoLayoutEffect(() => {
    const el = current.current;
    const old = leaving.current;
    if (!el || !old || previous.current === char) return;
    old.textContent = previous.current;
    previous.current = char;
    if (window.matchMedia(QUERY).matches || typeof el.animate !== 'function') {
      old.textContent = '';
      return;
    }
    const timing = { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
    el.animate([{ transform: 'translateY(-100%)' }, { transform: 'none' }], timing);
    old.animate([{ transform: 'none' }, { transform: 'translateY(100%)' }], { ...timing, fill: 'forwards' }).onfinish = () => {
      old.textContent = '';
    };
  }, [char]);
  return (
    <span className="relative inline-block overflow-hidden align-top">
      <span ref={current} className="block">
        {char}
      </span>
      <span ref={leaving} aria-hidden className="absolute inset-x-0 top-0 block" />
    </span>
  );
}

/** Days, hours, minutes and seconds to a date in tiles, each digit rolling as it changes. */
export function Countdown({
  to: target,
  labels = ['days', 'hours', 'min', 'sec'],
  showDays = true,
  onComplete,
  fontSize = 48,
  fontFamily = 'inherit',
  className,
}: CountdownProps) {
  // An empty string counts as left out.
  const to = target === '' ? undefined : target;
  const given = useMemo(() => timeOf(to), [to]);
  // The server and the first paint show a placeholder; the clock starts after mount.
  const sample = useRef<number | null>(null);
  const [left, setLeft] = useState<number | null>(null);
  const [visible, setVisible] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const complete = useRef(onComplete);
  useEffect(() => {
    complete.current = onComplete;
  });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const end = to === undefined ? (sample.current ??= Date.now() + SAMPLE_MS) : given;
    if (end === null) return;
    const update = () => setLeft(Math.max(0, Math.floor((end - Date.now()) / 1000)));
    update();
    const remaining = end - Date.now();
    if (remaining <= 0) return;
    // Off screen it only wakes to finish.
    if (!visible) {
      const timer = setTimeout(update, Math.min(remaining + 50, 2 ** 31 - 1));
      return () => clearTimeout(timer);
    }
    const timer = setInterval(update, 250);
    return () => clearInterval(timer);
  }, [to, given, visible]);

  const fired = useRef<number | null>(null);
  useEffect(() => {
    const end = to === undefined ? sample.current : given;
    if (left !== 0 || end === null || fired.current === end) return;
    fired.current = end;
    complete.current?.();
  }, [left, to, given]);

  const word = (key: keyof CountdownLabels, i: number) =>
    (Array.isArray(labels) ? labels[i] : labels[key]) || LABELS[key];
  const s = left ?? 0;
  const units: [number, string][] = showDays
    ? [
        [Math.floor(s / 86400), word('days', 0)],
        [Math.floor((s % 86400) / 3600), word('hours', 1)],
      ]
    : [[Math.floor(s / 3600), word('hours', 1)]];
  units.push([Math.floor((s % 3600) / 60), word('minutes', 2)], [s % 60, word('seconds', 3)]);

  const style = {
    '--pk-countdown-size': `${fontSize}px`,
    ...(fontFamily && fontFamily !== 'inherit' ? { fontFamily } : {}),
  } as CSSProperties;

  return (
    <div
      data-slot="countdown"
      role="timer"
      className={cn('flex w-full justify-center [container-type:inline-size]', className)}
      style={style}
    >
      <div className="flex gap-[0.2em] text-[length:min(var(--pk-countdown-size),10.5cqi)]">
      {units.map(([value, label], i) => {
        const chars = left === null ? '--' : String(value).padStart(2, '0');
        return (
          <div
            key={units.length - i}
            className="flex min-w-[1.9em] flex-col items-center gap-[0.14em] overflow-hidden rounded-[0.24em] border border-border bg-card px-[0.32em] pt-[0.3em] pb-[0.24em]"
          >
            <span className="leading-none font-medium text-foreground tabular-nums">
              {Array.from(chars, (char, i) => (
                <Digit key={chars.length - i} char={char} />
              ))}
            </span>
            <span className="text-[length:max(12px,0.27em)] leading-tight text-muted-foreground">{label}</span>
          </div>
        );
      })}
      </div>
    </div>
  );
}
