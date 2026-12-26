'use client';

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { Button } from '@/components/pixikit/button';
import { Field } from '@/components/pixikit/field';
import { Popover } from '@/components/pixikit/popover';
import { cn } from '@/lib/utils';

export type SplitPart = {
  /** Names the part in `value` and `locked`. */
  id: string;
  /** Shown in the legend and read by screen readers. */
  label: string;
  /** The part's colour on the bar and in the legend. */
  color: string;
  /** The least the part may hold; shown as a mark on the bar. */
  min?: number;
  /** The most the part may hold; shown as a mark on the bar. */
  max?: number;
  /** A second line under the label in the legend. */
  description?: string;
  /** Explains the part behind a question mark beside its label, on hover, focus or tap. */
  help?: string;
};

export type SplitBarProps = {
  /** The parts, in order, left to right. */
  parts?: SplitPart[];
  /** The whole that is shared out. It never changes. */
  total?: number;
  /** What each part holds by id, for a controlled bar. What is not held is left to assign. */
  value?: Record<string, number>;
  /** The starting shares when uncontrolled. Default: the total shared out equally. */
  defaultValue?: Record<string, number>;
  /** Called with every part's value each time a share changes. */
  onValueChange?: (value: Record<string, number>) => void;
  /** The ids of the locked parts, for a controlled bar. A locked part keeps its value. */
  locked?: string[];
  /** The ids of the parts locked at first when uncontrolled. */
  defaultLocked?: string[];
  /** Called with the locked ids each time a lock changes. */
  onLockedChange?: (locked: string[]) => void;
  /** The distance between values; Shift with an arrow key moves ten of them. */
  step?: number;
  /** Text before every amount, such as a currency sign. */
  prefix?: string;
  /** Shows the bar and the legend as text only: no dividers, no typed amounts, no locks and no Left to assign row. */
  readOnly?: boolean;
  /** Shows each part's share of the total in the legend. */
  showShare?: boolean;
  /** Formats the amounts written as text (the read-only legend and Left to assign); it replaces `prefix` there. */
  formatValue?: (value: number) => string;
  className?: string;
};

const PARTS: SplitPart[] = [
  { id: 'rent', label: 'Rent', color: '#6366f1', min: 600 },
  { id: 'food', label: 'Food', color: '#f59e0b', max: 900 },
  { id: 'savings', label: 'Savings', color: '#10b981', min: 200 },
  { id: 'fun', label: 'Fun', color: '#ec4899' },
];

const S = {
  root: 'flex w-full flex-col gap-5',
  stage: 'relative mb-3',
  bar: 'flex h-10 overflow-hidden rounded-lg bg-[var(--muted)]',
  part: 'h-full min-w-0 shrink-0',
  rest: 'h-full min-w-0 shrink-0 bg-[repeating-linear-gradient(135deg,transparent_0_5px,color-mix(in_oklab,var(--foreground)_10%,transparent)_5px_7px)]',
  handle:
    'group absolute top-1/2 z-10 flex h-[calc(100%+12px)] w-6 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize touch-none items-center justify-center rounded-md border-0 bg-transparent p-0 outline-none data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-40 rtl:translate-x-1/2',
  grip: 'h-full w-1.5 rounded-full border border-solid border-[color-mix(in_oklab,var(--foreground)_30%,var(--border))] bg-[var(--background)] shadow-[0_1px_3px_rgb(0_0_0/0.25)] transition-transform duration-150 group-hover:scale-x-125 group-focus-visible:ring-2 group-focus-visible:ring-[var(--ring)] group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-[var(--background)] group-data-[active=true]:scale-x-125 motion-reduce:transition-none',
  mark: 'pointer-events-none absolute top-full box-border h-2 w-1.5 border-0 border-b-2 border-solid border-[var(--mark)] data-[side=min]:border-s-2 data-[side=max]:border-e-2 data-[side=max]:-translate-x-full rtl:data-[side=max]:translate-x-full',
  legend: 'm-0 grid list-none gap-2 p-0',
  row: 'grid items-center gap-x-3 max-[30rem]:gap-x-2',
  text: 'grid min-w-0',
  title: 'flex min-w-0 items-center gap-1.5',
  note: 'min-w-0 break-words text-xs leading-4 text-[color:var(--muted-foreground)]',
  figure: 'text-end text-sm font-medium tabular-nums text-[color:var(--foreground)]',
  swatch: 'size-3 shrink-0 rounded-full bg-[var(--swatch)]',
  name: 'min-w-0 break-words text-sm font-medium text-[color:var(--foreground)]',
  share: 'min-w-10 text-end text-sm tabular-nums text-[color:var(--muted-foreground)]',
  amount: 'w-28 max-[30rem]:w-21',
  left: 'flex items-baseline justify-between gap-3 border-t border-solid border-[var(--border)] pt-3 text-sm',
  leftLabel: 'text-[color:var(--muted-foreground)]',
  leftValue: 'font-semibold tabular-nums text-[color:var(--foreground)] data-[zero=true]:font-medium data-[zero=true]:text-[color:var(--muted-foreground)]',
};

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const fix = (n: number) => Number(n.toFixed(6));
const decimals = (step: number) => (String(step).split('.')[1] ?? '').length;
const money = new Intl.NumberFormat('en', { maximumFractionDigits: 6 });

const svg = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

// The values, one per part, kept inside each part's limits and the total.
function resolve(parts: SplitPart[], total: number, step: number, given?: Record<string, number>): number[] {
  const snap = (n: number) => Number((Math.round(n / step) * step).toFixed(decimals(step)));
  const low = parts.map((p) => clamp(p.min ?? 0, 0, total));
  const high = parts.map((p) => clamp(p.max ?? total, 0, total));
  let vals: number[];
  if (given) {
    vals = parts.map((p, i) => clamp(snap(given[p.id] ?? 0), low[i], high[i]));
  } else {
    const base = Math.floor(total / Math.max(1, parts.length) / step) * step;
    vals = parts.map((_, i) => clamp(fix(base), low[i], high[i]));
    let rest = fix(total - vals.reduce((a, b) => a + b, 0));
    for (let pass = 0; pass < parts.length && rest >= step; pass++) {
      vals.forEach((v, i) => {
        if (rest >= step && v + step <= high[i]) {
          vals[i] = fix(v + step);
          rest = fix(rest - step);
        }
      });
    }
  }
  let over = fix(vals.reduce((a, b) => a + b, 0) - total);
  for (let i = vals.length - 1; i >= 0 && over > 0; i--) {
    const cut = Math.min(over, vals[i] - low[i]);
    vals[i] = fix(vals[i] - cut);
    over = fix(over - cut);
  }
  return vals;
}

type Drag = { k: number; x: number; base: number[]; lo: number; hi: number; a: number; b: number; width: number; rtl: boolean };

/** One bar shared out between named parts: drag the dividers, lock a part, type an amount, and see what is left to assign. */
export function SplitBar({
  parts = PARTS,
  total: totalProp = 2000,
  value,
  defaultValue,
  onValueChange,
  locked,
  defaultLocked = [],
  onLockedChange,
  step: stepProp = 1,
  prefix,
  readOnly = false,
  showShare = true,
  formatValue,
  className,
}: SplitBarProps) {
  const total = totalProp > 0 ? totalProp : 1;
  const step = stepProp > 0 ? stepProp : 1;
  const n = parts.length;
  const [own, setOwn] = useState(defaultValue);
  const [ownLocked, setOwnLocked] = useState(defaultLocked);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [active, setActive] = useState(-1);
  const bar = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);

  const vals = resolve(parts, total, step, value ?? own);
  const left = fix(total - vals.reduce((a, b) => a + b, 0));
  const all = [...vals, left];
  const low = [...parts.map((p) => clamp(p.min ?? 0, 0, total)), 0];
  const high = [...parts.map((p) => clamp(p.max ?? total, 0, total)), total];
  const lockedIds = locked ?? ownLocked;
  const isLocked = (i: number) => i < n && lockedIds.includes(parts[i].id);

  const snapTo = (x: number) => fix(Math.round(x / step) * step);
  const label = (i: number) => (i < n ? parts[i].label : 'Left to assign');

  // The part left of divider k and the part right of it that trade value; locked parts only slide.
  const link = (k: number) => {
    let a = k;
    while (a >= 0 && isLocked(a)) a--;
    let b = k + 1;
    while (b < n && isLocked(b)) b++;
    return { a, b };
  };

  const range = (base: number[], a: number, b: number) => {
    if (a < 0) return { lo: 0, hi: 0 };
    const hi = Math.min(high[a] - base[a], base[b] - low[b]);
    const lo = -Math.min(base[a] - low[a], high[b] - base[b]);
    return { lo: Math.min(0, lo), hi: Math.max(0, hi) };
  };

  const emit = (next: number[]) => {
    if (next.slice(0, n).every((v, i) => v === vals[i])) return;
    const record = Object.fromEntries(parts.map((p, i) => [p.id, next[i]]));
    if (value === undefined) setOwn(record);
    onValueChange?.(record);
  };

  const shift = (base: number[], a: number, b: number, d: number) => {
    const next = [...base];
    next[a] = fix(next[a] + d);
    next[b] = fix(next[b] - d);
    return next;
  };

  const startDrag = (event: PointerEvent<HTMLButtonElement>, k: number) => {
    const { a, b } = link(k);
    if (event.button !== 0 || a < 0) return;
    const box = bar.current?.getBoundingClientRect();
    if (!box) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const { lo, hi } = range(all, a, b);
    drag.current = { k, x: event.clientX, base: all, lo, hi, a, b, width: box.width || 1, rtl: getComputedStyle(event.currentTarget).direction === 'rtl' };
    setActive(k);
  };

  const moveDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = (event.clientX - d.x) * (d.rtl ? -1 : 1);
    emit(shift(d.base, d.a, d.b, clamp(snapTo((dx / d.width) * total), d.lo, d.hi)));
  };

  const endDrag = () => {
    drag.current = null;
    setActive(-1);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, k: number) => {
    const { a, b } = link(k);
    if (a < 0) return;
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const small = event.shiftKey ? step * 10 : step;
    const big = step * 10;
    const { lo, hi } = range(all, a, b);
    const moves: Record<string, number> = {
      ArrowUp: small,
      ArrowDown: -small,
      ArrowRight: rtl ? -small : small,
      ArrowLeft: rtl ? small : -small,
      PageUp: big,
      PageDown: -big,
      Home: -Infinity,
      End: Infinity,
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    emit(shift(all, a, b, clamp(moves[event.key], lo, hi)));
  };

  const commit = (i: number) => {
    const text = drafts[parts[i].id];
    setDrafts(({ [parts[i].id]: _, ...rest }) => rest);
    if (text === undefined) return;
    const typed = Number(text.replace(/,/g, '').trim());
    if (text.trim() === '' || !Number.isFinite(typed)) return;
    const next = [...all];
    next[i] = clamp(snapTo(typed), low[i], Math.max(low[i], Math.min(high[i], fix(all[i] + left))));
    next[n] = fix(total - next.slice(0, n).reduce((a, b) => a + b, 0));
    emit(next);
  };

  const toggle = (id: string) => {
    const next = lockedIds.includes(id) ? lockedIds.filter((x) => x !== id) : [...lockedIds, id];
    if (locked === undefined) setOwnLocked(next);
    onLockedChange?.(next);
  };

  const pct = (v: number) => (v / total) * 100;
  let start = 0;
  const starts = vals.map((v) => {
    const at = start;
    start = fix(start + v);
    return at;
  });
  const handles = readOnly ? [] : Array.from({ length: left > 0 ? n : n - 1 }, (_, k) => k);
  const text = (v: number) => (formatValue ? formatValue(v) : `${prefix ?? ''}${money.format(v)}`);
  const columns = ['auto', 'minmax(0,1fr)', ...(showShare ? ['auto'] : []), readOnly ? 'auto' : 'auto auto'].join(' ');

  return (
    <div data-slot="split-bar" className={cn(S.root, className)}>
      <div className={S.stage}>
        <div ref={bar} aria-hidden={readOnly || undefined} className={S.bar}>
          {parts.map((p, i) => (
            <div key={p.id} className={S.part} style={{ width: `${pct(vals[i])}%`, backgroundColor: p.color }} />
          ))}
          <div className={S.rest} style={{ width: `${pct(left)}%` }} />
        </div>
        {parts.map((p, i) => {
          if (readOnly) return null;
          const marks: { side: 'min' | 'max'; at: number }[] = [];
          if (p.min && p.min > 0) marks.push({ side: 'min', at: starts[i] + low[i] });
          if (p.max !== undefined && starts[i] + high[i] < total) marks.push({ side: 'max', at: starts[i] + high[i] });
          return marks.map((m) => (
            <span
              key={`${p.id}-${m.side}`}
              aria-hidden
              data-side={m.side}
              className={S.mark}
              style={{ insetInlineStart: `${pct(m.at)}%`, '--mark': p.color } as CSSProperties}
            />
          ));
        })}
        {handles.map((k) => {
          const { a, b } = link(k);
          const { lo, hi } = range(all, a, b);
          const at = fix(all.slice(0, k + 1).reduce((x, y) => x + y, 0));
          return (
            <button
              key={k}
              type="button"
              role="slider"
              aria-label={`${label(k)} and ${label(k + 1)}`}
              aria-orientation="horizontal"
              aria-valuemin={fix(at + lo)}
              aria-valuemax={fix(at + hi)}
              aria-valuenow={at}
              aria-valuetext={`${label(k)} ${all[k]}, ${label(k + 1)} ${all[k + 1]}`}
              aria-disabled={a < 0 || undefined}
              data-disabled={a < 0}
              data-active={active === k}
              className={S.handle}
              style={{ insetInlineStart: `${pct(at)}%` }}
              onPointerDown={(event) => startDrag(event, k)}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onKeyDown={(event) => onKeyDown(event, k)}
            >
              <span className={S.grip} />
            </button>
          );
        })}
      </div>
      <ul className={S.legend}>
        {parts.map((p, i) => {
          const share = Number(pct(vals[i]).toFixed(1));
          return (
            <li key={p.id} className={S.row} style={{ gridTemplateColumns: columns }}>
              <span aria-hidden className={S.swatch} style={{ '--swatch': p.color } as CSSProperties} />
              <span className={S.text}>
                <span className={S.title}>
                  <span className={S.name}>{p.label}</span>
                  {p.help && (
                    <Popover
                      openOn="hover"
                      placement="top"
                      width={240}
                      triggerLook="icon"
                      triggerLabel={`What is ${p.label}?`}
                      trigger={
                        <svg {...svg}>
                          <circle cx="12" cy="12" r="9" />
                          <path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2.3-2.5 3.8M12 17h.01" />
                        </svg>
                      }
                    >
                      {p.help}
                    </Popover>
                  )}
                </span>
                {p.description && <span className={S.note}>{p.description}</span>}
              </span>
              {showShare && <span className={S.share}>{share}%</span>}
              {readOnly ? (
                <span className={S.figure}>{text(vals[i])}</span>
              ) : (
                <div className={S.amount}>
                  <Field
                    label={p.label}
                    labelStyle="hidden"
                    size="sm"
                    prefix={prefix}
                    inputMode="decimal"
                    autoComplete="off"
                    disabled={isLocked(i)}
                    value={drafts[p.id] ?? String(vals[i])}
                    onChange={(event) => setDrafts((d) => ({ ...d, [p.id]: event.target.value }))}
                    onBlur={() => commit(i)}
                    onKeyDown={(event) => event.key === 'Enter' && commit(i)}
                  />
                </div>
              )}
              {!readOnly && (
                <Button
                  variant={isLocked(i) ? 'soft' : 'ghost'}
                  size="xs"
                  shape="square"
                  aria-label={`Lock ${p.label}`}
                  aria-pressed={isLocked(i)}
                  onClick={() => toggle(p.id)}
                  leading={
                    <svg {...svg}>
                      <rect x="5" y="11" width="14" height="9" rx="2" />
                      <path d={isLocked(i) ? 'M8 11V8a4 4 0 0 1 8 0v3' : 'M8 11V8a4 4 0 0 1 7.5-1.9'} />
                    </svg>
                  }
                />
              )}
            </li>
          );
        })}
      </ul>
      {!readOnly && (
        <div className={S.left}>
          <span className={S.leftLabel}>Left to assign</span>
          <output data-zero={left === 0} className={S.leftValue}>
            {text(left)}
          </output>
        </div>
      )}
    </div>
  );
}
