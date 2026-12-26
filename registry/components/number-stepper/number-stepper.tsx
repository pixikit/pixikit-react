'use client';

import { useState, type CSSProperties, type KeyboardEvent } from 'react';
import { cn } from '@/lib/utils';

export type NumberStepperProps = {
  /** The number, when you hold the state. */
  value?: number;
  /** The number at first, when the stepper holds the state. */
  defaultValue?: number;
  /** Called with each new number, already kept between min and max and on a step. */
  onValueChange?: (value: number) => void;
  /** The lowest number; the minus button is off there. */
  min?: number;
  /** The highest number; the plus button is off there. */
  max?: number;
  /** How far one press or arrow key moves, counted from min. */
  step?: number;
  /** `sm` is 32px tall, `md` 40px. */
  size?: 'sm' | 'md';
  /** Room for this many digits at least, so the width stays when min or max change. */
  digits?: number;
  /** Turns the whole stepper off. */
  disabled?: boolean;
  /** The id of the text box, for a `label` of your own. */
  id?: string;
  /** What screen readers call the number. */
  ariaLabel?: string;
  /** The name of the minus button. */
  decreaseLabel?: string;
  /** The name of the plus button. */
  increaseLabel?: string;
  className?: string;
};

const PAGE = 10;

const S = {
  root: 'inline-flex items-center gap-1 text-foreground',
  button:
    'inline-flex size-[var(--ns-size)] shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-lg border border-border bg-card p-0 text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-card motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11',
  input:
    'm-0 h-[var(--ns-size)] w-[var(--ns-width)] rounded-lg border border-border bg-[var(--field,var(--card))] p-0 text-center text-base font-semibold tabular-nums text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm [@media(pointer:coarse)]:min-h-11',
};

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const decimals = (n: number) => (String(n).split('.')[1] ?? '').length;

/** A number with a minus and a plus button: press, type or use the arrow keys. */
export function NumberStepper({
  value,
  defaultValue = 1,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  size = 'md',
  digits = 1,
  disabled = false,
  id,
  ariaLabel = 'Quantity',
  decreaseLabel = 'Decrease',
  increaseLabel = 'Increase',
  className,
}: NumberStepperProps) {
  const [own, setOwn] = useState(defaultValue);
  const [draft, setDraft] = useState<string | null>(null);
  const [lastDefault, setLastDefault] = useState(defaultValue);
  if (defaultValue !== lastDefault) {
    setLastDefault(defaultValue);
    setOwn(defaultValue);
  }
  const unit = step > 0 ? step : 1;
  const places = Math.max(decimals(unit), decimals(min));
  const snap = (n: number) =>
    Number(clamp(min + Math.round((n - min) / unit) * unit, min, max).toFixed(places));
  const current = snap(value ?? own);

  const commit = (n: number) => {
    const next = snap(n);
    if (next === current) return;
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  const move = (by: number) => {
    setDraft(null);
    commit(current + by);
  };

  // The typed text stays as typed until the box loses focus; a valid number counts at once.
  const onType = (text: string) => {
    const clean = text.replace(places ? /[^\d.-]/g : /[^\d-]/g, '');
    setDraft(clean);
    const n = Number(clean);
    if (clean !== '' && Number.isFinite(n) && n >= min) commit(n);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const moves: Record<string, number> = {
      ArrowUp: unit,
      ArrowDown: -unit,
      PageUp: unit * PAGE,
      PageDown: -unit * PAGE,
    };
    if (event.key in moves) {
      event.preventDefault();
      move(moves[event.key]);
    } else if (event.key === 'Enter') setDraft(null);
  };

  const chars = Math.max(digits, String(min).length, String(max).length) + (places ? places + 1 : 0);
  const style = {
    '--ns-size': size === 'sm' ? '2rem' : '2.5rem',
    '--ns-width': `calc(${chars}ch + 1.75rem)`,
  } as CSSProperties;

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      data-slot="number-stepper"
      className={cn(S.root, className)}
      style={style}
    >
      <button
        type="button"
        aria-label={decreaseLabel}
        disabled={disabled || current <= min}
        onClick={() => move(-unit)}
        className={S.button}
      >
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden="true">
          <path d="M3 8h10" />
        </svg>
      </button>
      <input
        id={id}
        type="text"
        inputMode={places ? 'decimal' : 'numeric'}
        autoComplete="off"
        role="spinbutton"
        aria-label={ariaLabel}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={current}
        value={draft ?? String(current)}
        disabled={disabled}
        onChange={(event) => onType(event.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => setDraft(null)}
        className={S.input}
      />
      <button
        type="button"
        aria-label={increaseLabel}
        disabled={disabled || current >= max}
        onClick={() => move(unit)}
        className={S.button}
      >
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden="true">
          <path d="M8 3v10M3 8h10" />
        </svg>
      </button>
    </div>
  );
}
