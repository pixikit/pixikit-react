'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';

export type DateRange = { from?: Date; to?: Date };

export type CalendarDisabled = Date[] | ((date: Date) => boolean) | { before?: Date; after?: Date };

export type CalendarProps = {
  /** `single` picks one date, `range` picks a start and an end. */
  mode?: 'single' | 'range';
  /** The picked date, or the picked `{ from, to }` in range mode. */
  selected?: Date | DateRange;
  /** Called with the new pick; in range mode `to` is empty until the second click. */
  onSelect?: (value: Date | DateRange | undefined) => void;
  /** The month on show, when you hold the state. Any date in the month. */
  month?: Date;
  /** The month on show at first, when the calendar holds the state. */
  defaultMonth?: Date;
  /** Called with the first day of the month the user moves to. */
  onMonthChange?: (month: Date) => void;
  /** How many months show; two sit side by side and stack on a narrow container. */
  numberOfMonths?: 1 | 2;
  /** Dates that cannot be picked: a list of dates, a function, or `{ before, after }`. */
  disabled?: CalendarDisabled;
  /** The first day of the week, 0 for Sunday to 6 for Saturday. Default: what the locale uses. */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** A BCP 47 tag for month and weekday names, such as `de` or `fa-IR`. Default: the browser's. */
  locale?: string;
  className?: string;
};

const S = {
  root: 'flex w-fit max-w-full flex-wrap gap-x-8 gap-y-6 text-sm text-[color:var(--foreground)]',
  month: 'w-[17.5rem] max-w-full [@media(pointer:coarse)]:w-[19.25rem]',
  head: 'relative mb-2 flex h-8 items-center justify-center',
  title: 'text-sm font-medium',
  nav: 'absolute top-0 inline-flex size-8 cursor-pointer select-none items-center justify-center rounded-lg border-0 bg-transparent p-0 text-[color:var(--foreground)] transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[var(--muted)] active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] data-[side=start]:start-0 data-[side=end]:end-0 motion-reduce:transition-none motion-reduce:active:scale-100 [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:-inset-y-[6px] [@media(pointer:coarse)]:after:-inset-x-[6px] [@media(pointer:coarse)]:after:content-[""]',
  navIcon: 'size-4 rtl:-scale-x-100',
  grid: 'w-full table-fixed border-collapse',
  dow: 'h-8 p-0 text-center text-xs font-normal text-[color:var(--muted-foreground)]',
  stage: 'min-h-[17rem]',
  cell: 'h-10 p-0 text-center align-middle data-[range=middle]:bg-[color-mix(in_oklab,var(--primary)_14%,transparent)] data-[range=start]:rounded-s-lg data-[range=start]:bg-[color-mix(in_oklab,var(--primary)_14%,transparent)] data-[range=end]:rounded-e-lg data-[range=end]:bg-[color-mix(in_oklab,var(--primary)_14%,transparent)] data-[range=middle]:first:rounded-s-lg data-[range=middle]:last:rounded-e-lg data-[preview]:bg-[color-mix(in_oklab,var(--primary)_8%,transparent)] data-[preview=start]:rounded-s-lg data-[preview=end]:rounded-e-lg data-[preview=middle]:first:rounded-s-lg data-[preview=middle]:last:rounded-e-lg',
  day: 'relative inline-flex size-10 w-full cursor-pointer select-none items-center justify-center rounded-lg border-0 bg-transparent p-0 font-[inherit] text-sm tabular-nums text-[color:var(--foreground)] transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[var(--muted)] active:scale-95 focus-visible:z-[1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ring)] data-[outside=true]:text-[color:var(--muted-foreground)] data-[outside=true]:opacity-60 data-[today=true]:font-semibold data-[today=true]:after:absolute data-[today=true]:after:bottom-1 data-[today=true]:after:size-1 data-[today=true]:after:rounded-full data-[today=true]:after:bg-[var(--primary)] data-[selected=true]:bg-[var(--primary)] data-[selected=true]:text-[color:var(--primary-foreground)] data-[selected=true]:opacity-100 data-[selected=true]:hover:bg-[color-mix(in_oklab,var(--primary)_88%,var(--background))] data-[selected=true]:data-[today=true]:after:bg-[var(--primary-foreground)] data-[ghost=true]:ring-1 data-[ghost=true]:ring-inset data-[ghost=true]:ring-[var(--primary)] data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-35 data-[disabled=true]:hover:bg-transparent data-[disabled=true]:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100 [@media(pointer:coarse)]:min-h-11',
};

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
const addMonths = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1);
const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const monthIndex = (d: Date) => d.getFullYear() * 12 + d.getMonth();
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const isRange = (v: unknown): v is DateRange => !!v && !(v instanceof Date);
const time = (d?: Date) => (d ? startOfDay(d).getTime() : 0);

function firstDayOf(locale?: string): number {
  try {
    const info = new Intl.Locale(locale ?? navigator.language) as Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
    const day = info.getWeekInfo?.().firstDay ?? info.weekInfo?.firstDay;
    if (day) return day % 7;
  } catch {
    /* fall through */
  }
  return 0;
}

function weeksOf(first: Date, start: number) {
  const lead = (first.getDay() - start + 7) % 7;
  const total = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const rows = Math.ceil((lead + total) / 7);
  return Array.from({ length: rows }, (_, r) => Array.from({ length: 7 }, (_, c) => addDays(first, r * 7 + c - lead)));
}

const Chevron = ({ dir }: { dir: 'back' | 'forward' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={S.navIcon}>
    <path d={dir === 'back' ? 'm15 6-6 6 6 6' : 'm9 6 6 6-6 6'} />
  </svg>
);

/** A month grid for picking a date or a date range, with one or two months, arrow-key and PageUp/PageDown movement, disabled dates and a preview of the range under the pointer. */
export function Calendar({
  mode = 'single',
  selected,
  onSelect,
  month: monthProp,
  defaultMonth,
  onMonthChange,
  numberOfMonths = 1,
  disabled,
  weekStartsOn,
  locale,
  className,
}: CalendarProps) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const slide = useRef(0);
  const refocus = useRef<string | null>(null);
  const today = useMemo(() => startOfDay(new Date()), []);

  const seed = isRange(selected) ? selected.from : selected;
  const [inner, setInner] = useState<Date | DateRange | undefined>(selected);
  const selKey = isRange(selected) ? `${time(selected.from)}-${time(selected.to)}` : String(time(selected));
  const [seenKey, setSeenKey] = useState(selKey);
  if (seenKey !== selKey) {
    setSeenKey(selKey);
    setInner(selected);
  }
  const [innerMonth, setInnerMonth] = useState(() => startOfMonth(monthProp ?? defaultMonth ?? seed ?? today));
  const shown = monthProp ? startOfMonth(monthProp) : innerMonth;
  const [focus, setFocus] = useState<Date>(() => seed ?? today);
  const [hover, setHover] = useState<Date | null>(null);

  const start = weekStartsOn ?? firstDayOf(locale);
  const count = numberOfMonths === 2 ? 2 : 1;

  const names = useMemo(() => {
    const title = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' });
    const dow = new Intl.DateTimeFormat(locale, { weekday: 'short' });
    const dowLong = new Intl.DateTimeFormat(locale, { weekday: 'long' });
    const full = new Intl.DateTimeFormat(locale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const num = new Intl.DateTimeFormat(locale, { day: 'numeric' });
    const sun = new Date(2023, 0, 1);
    const days = Array.from({ length: 7 }, (_, i) => addDays(sun, (start + i) % 7));
    return { title, full, num, days: days.map((d) => ({ short: dow.format(d), long: dowLong.format(d) })) };
  }, [locale, start]);

  const blocked = useCallback(
    (d: Date) => {
      if (!disabled) return false;
      if (typeof disabled === 'function') return disabled(d);
      if (Array.isArray(disabled)) return disabled.some((x) => sameDay(x, d));
      const t = time(d);
      return (!!disabled.before && t < time(disabled.before)) || (!!disabled.after && t > time(disabled.after));
    },
    [disabled],
  );

  const goMonth = useCallback(
    (next: Date) => {
      const target = startOfMonth(next);
      if (monthIndex(target) === monthIndex(shown)) return;
      slide.current = monthIndex(target) > monthIndex(shown) ? 1 : -1;
      setInnerMonth(target);
      onMonthChange?.(target);
    },
    [shown, onMonthChange],
  );

  useLayoutEffect(() => {
    const dir = slide.current;
    slide.current = 0;
    if (!dir || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rtl = root.current && getComputedStyle(root.current).direction === 'rtl' ? -1 : 1;
    root.current?.querySelectorAll<HTMLElement>('[data-slide]').forEach((el) =>
      el.animate([{ transform: `translateX(${dir * rtl * 24}px)`, opacity: 0.35 }, { transform: 'translateX(0)', opacity: 1 }], {
        duration: 240,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      }),
    );
  }, [shown]);

  useEffect(() => {
    if (!refocus.current) return;
    const el = root.current?.querySelector<HTMLElement>(`[data-day="${refocus.current}"]`);
    refocus.current = null;
    el?.focus();
  });

  const pick = (d: Date) => {
    if (blocked(d)) return;
    setFocus(d);
    if (monthIndex(d) < monthIndex(shown) || monthIndex(d) > monthIndex(shown) + count - 1) goMonth(d);
    let next: Date | DateRange;
    if (mode === 'range') {
      const cur = isRange(inner) ? inner : {};
      if (cur.from && !cur.to) next = time(d) < time(cur.from) ? { from: d, to: cur.from } : { from: cur.from, to: d };
      else next = { from: d };
    } else next = d;
    setInner(next);
    onSelect?.(next);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const dow = (focus.getDay() - start + 7) % 7;
    let next: Date | null = null;
    switch (event.key) {
      case 'ArrowLeft': next = addDays(focus, rtl ? 1 : -1); break;
      case 'ArrowRight': next = addDays(focus, rtl ? -1 : 1); break;
      case 'ArrowUp': next = addDays(focus, -7); break;
      case 'ArrowDown': next = addDays(focus, 7); break;
      case 'Home': next = addDays(focus, -dow); break;
      case 'End': next = addDays(focus, 6 - dow); break;
      case 'PageUp':
      case 'PageDown': {
        const step = event.key === 'PageUp' ? -1 : 1;
        const base = addMonths(focus, step);
        const last = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
        next = new Date(base.getFullYear(), base.getMonth(), Math.min(focus.getDate(), last));
        break;
      }
      default: return;
    }
    event.preventDefault();
    setFocus(next);
    setHover(next);
    refocus.current = dayKey(next);
    const idx = monthIndex(next);
    if (idx < monthIndex(shown)) goMonth(next);
    else if (idx > monthIndex(shown) + count - 1) goMonth(addMonths(next, 1 - count));
  };

  const range = mode === 'range' && isRange(inner) ? inner : null;
  const preview = range?.from && !range.to && hover && !blocked(hover) && time(hover) !== time(range.from) ? hover : null;
  const spanOf = (d: Date) => {
    if (!range?.from) return undefined;
    const end = range.to ?? preview;
    if (!end) return undefined;
    const flip = time(end) < time(range.from);
    const a = flip ? end : range.from;
    const b = flip ? range.from : end;
    if (time(a) === time(b)) return undefined;
    if (sameDay(d, a)) return 'start';
    if (sameDay(d, b)) return 'end';
    return time(d) > time(a) && time(d) < time(b) ? 'middle' : undefined;
  };

  const months = Array.from({ length: count }, (_, i) => addMonths(shown, i));
  const tabbable = monthIndex(focus) >= monthIndex(shown) && monthIndex(focus) <= monthIndex(shown) + count - 1 ? dayKey(focus) : dayKey(shown);
  const single = mode === 'single' && !isRange(inner) ? inner : undefined;

  return (
    <div ref={root} data-slot="calendar" className={[S.root, className].filter(Boolean).join(' ')} onPointerLeave={() => setHover(null)} onBlur={(event) => !event.currentTarget.contains(event.relatedTarget as Node | null) && setHover(null)}>
      {months.map((first, mi) => {
        const weeks = weeksOf(first, start);
        const titleId = `${uid}-t${mi}`;
        return (
          <div key={mi} className={S.month}>
            <div className={S.head}>
              {mi === 0 && (
                <button type="button" data-side="start" className={S.nav} aria-label="Previous month" onClick={() => goMonth(addMonths(shown, -1))}>
                  <Chevron dir="back" />
                </button>
              )}
              <div id={titleId} className={S.title} aria-live="polite">
                {names.title.format(first)}
              </div>
              {mi === count - 1 && (
                <button type="button" data-side="end" className={S.nav} aria-label="Next month" onClick={() => goMonth(addMonths(shown, 1))}>
                  <Chevron dir="forward" />
                </button>
              )}
            </div>
            <div data-slide className={S.stage}>
            <table role="grid" aria-labelledby={titleId} className={S.grid} onKeyDown={onKeyDown}>
              <thead>
                <tr>
                  {names.days.map((d) => (
                    <th key={d.long} scope="col" abbr={d.long} className={S.dow}>
                      {d.short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {weeks.map((week) => (
                  <tr key={dayKey(week[0])}>
                    {week.map((d) => {
                      const outside = d.getMonth() !== first.getMonth();
                      const hidden = outside && ((mi > 0 && monthIndex(d) < monthIndex(first)) || (mi < count - 1 && monthIndex(d) > monthIndex(first)));
                      if (hidden) return <td key={dayKey(d)} role="presentation" className={S.cell} />;
                      const span = spanOf(d);
                      const chosen = single ? sameDay(single, d) : !!range?.from && (sameDay(d, range.from) || (!!range.to && sameDay(d, range.to)));
                      const off = blocked(d);
                      const key = dayKey(d);
                      return (
                        <td key={key} role="gridcell" aria-selected={chosen || (!!range?.to && span === 'middle') || undefined} data-range={range?.to ? span : undefined} data-preview={range?.to ? undefined : span} className={S.cell}>
                          <button
                            type="button"
                            data-day={key}
                            tabIndex={key === tabbable ? 0 : -1}
                            data-outside={outside}
                            data-today={sameDay(d, today)}
                            data-selected={chosen}
                            data-ghost={!!preview && sameDay(d, preview) ? true : undefined}
                            data-disabled={off}
                            aria-disabled={off || undefined}
                            aria-current={sameDay(d, today) ? 'date' : undefined}
                            aria-label={names.full.format(d)}
                            className={S.day}
                            onClick={() => pick(d)}
                            onPointerEnter={() => setHover(d)}
                            onFocus={() => {
                              setFocus(d);
                              setHover(d);
                            }}
                          >
                            {names.num.format(d)}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}
