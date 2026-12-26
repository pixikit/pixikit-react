'use client';

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent, type ReactNode } from 'react';
import { originFor, usePortal, usePosition, usePresence, useDismiss } from '@/lib/pixikit/layer';
import { Command } from '@/components/pixikit/command';
import { Field } from '@/components/pixikit/field';

export type MoneyValue = {
  /** The amount, or null while the box is empty. */
  amount: number | null;
  /** An ISO 4217 code such as `EUR`. */
  currency: string;
};

export type MoneyFieldProps = {
  /** The amount and currency, when you hold the state. */
  value?: MoneyValue;
  /** The amount and currency at first, when the field holds the state. */
  defaultValue?: MoneyValue;
  /** Called with the new amount and currency as they change. */
  onChange?: (value: MoneyValue) => void;
  /** The smallest amount; a lower one is raised to it when the box loses focus or Enter is pressed. */
  min?: number;
  /** The largest amount; a higher one is lowered to it when the box loses focus or Enter is pressed. */
  max?: number;
  /** The ISO 4217 codes to offer. With one code the picker becomes plain text. Default: every currency. */
  currencies?: string[];
  /** A picture for each currency, such as its country's flag, shown in the picker and in the list. */
  currencyIcon?: (currency: string) => ReactNode;
  /** The name of a currency the browser does not know, such as `IRT`. Nothing keeps the browser's name. */
  currencyName?: (currency: string) => string | undefined;
  /** Lets the amount go below zero. */
  allowNegative?: boolean;
  /** A BCP 47 tag for the digits, the separators and the currency names, such as `de-DE`. Default: the browser's. */
  locale?: string;
  /** The text that names the field. */
  label?: string;
  /** Help text under the field. */
  hint?: string;
  /** An error message. It marks the field invalid and is linked to it. */
  error?: string;
  /** The height of the field. */
  size?: 'sm' | 'md' | 'lg';
  /** What shows while the amount is empty. */
  placeholder?: string;
  /** Stops the user from changing the value. */
  disabled?: boolean;
  className?: string;
  id?: string;
};

const S = {
  trigger:
    'inline-flex h-6 cursor-pointer select-none items-center gap-1.5 rounded-md border-0 bg-transparent px-1.5 font-[inherit] text-sm font-medium text-[color:var(--foreground)] outline-none transition-colors duration-150 hover:bg-[var(--muted)] focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ring)] data-[open=true]:bg-[var(--muted)] disabled:cursor-not-allowed motion-reduce:transition-none [@media(pointer:coarse)]:min-h-[2.625rem]',
  icon: 'inline-flex w-5 shrink-0 items-center justify-center [&_svg]:!h-3.5 [&_svg]:!w-auto',
  fixed: 'inline-flex h-6 select-none items-center gap-1.5 px-1.5 text-sm font-medium text-[color:var(--muted-foreground)]',
  chevron: 'size-4 shrink-0 text-[color:var(--muted-foreground)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] data-[open=true]:rotate-180 motion-reduce:transition-none',
  panel:
    'z-[60] box-border max-w-[calc(100vw-1rem)] overflow-hidden rounded-lg border border-solid border-[var(--border)] bg-[var(--popover,var(--card))] [--field:var(--background)] text-sm text-[color:var(--popover-foreground,var(--foreground))] shadow-[0_12px_32px_-8px_rgb(0_0_0/0.18),0_2px_6px_-2px_rgb(0_0_0/0.08)] outline-none transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=open]:duration-[200ms] data-[state=closed]:pointer-events-none data-[state=closed]:opacity-0 data-[state=closed]:duration-[130ms] data-[state=closed]:[transform:scale(0.95)] motion-reduce:transition-none [&>[data-slot=command]]:rounded-none [&>[data-slot=command]]:border-0 [&>[data-slot=command]]:shadow-none [&_[data-slot=command-icon]]:w-5 [&_[data-slot=command-icon]]:opacity-100 [&_[data-slot=command-icon]_svg]:h-3.5 [&_[data-slot=command-icon]_svg]:w-auto',
};

type Draft = { neg: boolean; int: string; frac: string; dec: boolean };

const MAX_INT = 15;

function usePieces(locale: string | undefined, currency: string) {
  return useMemo(() => {
    const plain = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, useGrouping: true }).formatToParts(1234567.5);
    const part = (type: string) => plain.find((p) => p.type === type)?.value;
    const digits = Array.from({ length: 10 }, (_, i) => new Intl.NumberFormat(locale, { useGrouping: false }).format(i));
    const decimal = part('decimal') ?? '.';
    const group = part('group') ?? '';
    const alias = ['.', ','].filter((c) => c !== decimal && c !== group);
    const maxFrac = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
    return { digits, decimal, alias, maxFrac, whole: new Intl.NumberFormat(locale, { maximumFractionDigits: 0, useGrouping: true }) };
  }, [locale, currency]);
}

type Pieces = ReturnType<typeof usePieces>;

// Reads typed or pasted text into a draft; unknown characters are dropped.
function scan(text: string, p: Pieces, allowNegative: boolean): Draft {
  const d: Draft = { neg: false, int: '', frac: '', dec: false };
  for (const ch of text) {
    const digit = p.digits.indexOf(ch);
    const ascii = digit >= 0 ? digit : /^[0-9]$/.test(ch) ? +ch : -1;
    if (ascii >= 0) {
      if (d.dec) d.frac += ascii;
      else d.int += ascii;
    } else if ((ch === p.decimal || p.alias.includes(ch)) && !d.dec && p.maxFrac > 0) d.dec = true;
    else if ((ch === '-' || ch === '\u2212') && allowNegative && !d.int && !d.frac && !d.dec) d.neg = true;
  }
  d.int = d.int.replace(/^0+(?=\d)/, '').slice(0, MAX_INT);
  d.frac = d.frac.slice(0, p.maxFrac);
  return d;
}

const amountOf = (d: Draft): number | null => (d.int || d.frac ? Number(`${d.neg ? '-' : ''}${d.int || '0'}.${d.frac || '0'}`) + 0 : null);

function draftOf(amount: number | null, p: Pieces): Draft {
  if (amount === null || !Number.isFinite(amount)) return { neg: false, int: '', frac: '', dec: false };
  const [int, frac = ''] = Math.abs(amount).toFixed(p.maxFrac).split('.');
  const trimmed = frac.replace(/0+$/, '');
  return { neg: amount < 0, int: int.replace(/^0+(?=\d)/, ''), frac: trimmed, dec: trimmed.length > 0 };
}

function show(d: Draft, p: Pieces): string {
  const whole = d.int || d.dec ? p.whole.format(BigInt(d.int || '0')) : '';
  const frac = d.dec ? p.decimal + [...d.frac].map((c) => p.digits[+c]).join('') : '';
  return d.neg || whole || frac ? `${d.neg ? '-' : ''}${whole}${frac}` : '';
}

const marks = (d: Draft) => (d.neg ? 1 : 0) + (d.int.length || (d.dec ? 1 : 0)) + (d.dec ? 1 : 0) + d.frac.length;

const svg = { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

/** An amount input that formats as you type for the locale and keeps the cursor in place, with a searchable currency picker beside it. The value is `{ amount, currency }`. */
export function MoneyField({
  value: valueProp,
  defaultValue = { amount: null, currency: 'USD' },
  onChange,
  min,
  max,
  currencies,
  currencyIcon,
  currencyName,
  allowNegative = false,
  locale: localeProp,
  label,
  hint,
  error,
  size: boxSize = 'md',
  placeholder,
  disabled = false,
  className,
  id: idProp,
}: MoneyFieldProps) {
  const uid = useId();
  const id = idProp ?? uid;
  const panelId = `${id}-panel`;
  const locale = localeProp || undefined;
  const [inner, setInner] = useState(defaultValue);
  const current = valueProp ?? inner;
  const { amount, currency } = current;
  const pieces = usePieces(locale, currency);
  const [draft, setDraft] = useState(() => draftOf(amount, pieces));
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement | null>(null);
  const anchor = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const caret = useRef<number | null>(null);
  const { mounted, state } = usePresence(open, 130);
  const place = usePortal(true);
  const pos = usePosition(box, panel, { open: mounted, placement: 'bottom-start', offset: 6, matchWidth: true, minWidth: 240 });

  if (amountOf(draft) !== amount) setDraft(draftOf(amount, pieces));
  const text = show(draft, pieces);

  const names = useMemo(() => new Intl.DisplayNames(locale, { type: 'currency' }), [locale]);
  const nameOf = (code: string) => currencyName?.(code) ?? names.of(code);
  const codes = useMemo(() => {
    const all = currencies?.length ? currencies.map((code) => code.toUpperCase()) : Intl.supportedValuesOf('currency');
    if (!all.includes(currency.toUpperCase())) all.push(currency.toUpperCase());
    return all;
  }, [currency, currencies]);

  const emit = (next: MoneyValue) => {
    if (valueProp === undefined) setInner(next);
    if (next.amount !== amount || next.currency !== currency) onChange?.(next);
  };

  // Puts the cursor back after the same number of digits and separators it followed before the text was reformatted.
  useLayoutEffect(() => {
    const el = input.current;
    const wanted = caret.current;
    caret.current = null;
    if (wanted === null || !el || document.activeElement !== el) return;
    let count = 0;
    let at = wanted === 0 ? 0 : el.value.length;
    if (wanted > 0) {
      for (let i = 0; i < el.value.length; i++) {
        const ch = el.value[i];
        if (ch === '-' || ch === pieces.decimal || pieces.digits.includes(ch)) count++;
        if (count === wanted) {
          at = i + 1;
          break;
        }
      }
    }
    el.setSelectionRange(at, at);
  });

  const isMark = (ch: string) => ch === '-' || ch === pieces.decimal || pieces.digits.includes(ch);

  const edit = (event: ChangeEvent<HTMLInputElement>) => {
    const el = event.currentTarget;
    let raw = el.value;
    let at = el.selectionStart ?? raw.length;
    const kind = (event.nativeEvent as InputEvent).inputType;
    // Deleting a separator removes the digit next to it instead.
    if ((kind === 'deleteContentBackward' || kind === 'deleteContentForward') && raw.length === text.length - 1 && !isMark(text[at] ?? '')) {
      let j = -1;
      if (kind === 'deleteContentBackward') {
        for (let i = at - 1; i >= 0 && j < 0; i--) if (isMark(text[i])) j = i;
      } else {
        for (let i = at + 1; i < text.length && j < 0; i++) if (isMark(text[i])) j = i;
      }
      if (j >= 0) {
        raw = text.slice(0, j) + text.slice(j + 1);
        at = kind === 'deleteContentBackward' ? j : at;
      }
    }
    const next = scan(raw, pieces, allowNegative);
    caret.current = marks(scan(raw.slice(0, at), pieces, allowNegative));
    setDraft(next);
    emit({ amount: amountOf(next), currency });
  };

  const settle = () => {
    const raw = amountOf(draft);
    if (raw === null) {
      setDraft(draftOf(null, pieces));
      return;
    }
    let next = raw;
    if (min !== undefined && next < min) next = min;
    if (max !== undefined && next > max) next = max;
    if (next === raw) setDraft({ ...draft, dec: draft.frac.length > 0 });
    else setDraft(draftOf(next, pieces));
    emit({ amount: next, currency });
  };

  const close = () => {
    if (!document.activeElement || document.activeElement === document.body || panel.current?.contains(document.activeElement)) anchor.current?.focus();
    setOpen(false);
  };
  useDismiss(open, close, [panel, anchor]);

  useEffect(() => {
    if (open) panel.current?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
  }, [open, mounted]);

  const choose = (code: string) => {
    const digits = new Intl.NumberFormat('en', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2;
    const frac = draft.frac.slice(0, digits);
    const next = { ...draft, frac, dec: draft.dec && digits > 0 };
    setDraft(next);
    emit({ amount: amountOf(next), currency: code });
    close();
  };

  const icon = currencyIcon && (
    <span aria-hidden="true" className={S.icon}>
      {currencyIcon(currency.toUpperCase())}
    </span>
  );

  const picker = codes.length === 1 ? (
    <span className={S.fixed}>
      {icon}
      {codes[0]}
    </span>
  ) : (
    <button
      ref={anchor}
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={open ? panelId : undefined}
      aria-label={`Currency ${currency}`}
      disabled={disabled}
      data-open={open}
      onClick={(event) => {
        box.current = event.currentTarget.closest<HTMLElement>('[data-slot="field-box"]');
        if (open) close();
        else setOpen(true);
      }}
      className={S.trigger}
    >
      {icon}
      {currency.toUpperCase()}
      <svg {...svg} data-open={open} className={S.chevron}>
        <path d="M4 6.25l4 4 4-4" />
      </svg>
    </button>
  );

  return (
    <>
      <Field
        ref={input}
        id={id}
        label={label}
        hint={hint}
        error={error}
        size={boxSize}
        disabled={disabled}
        className={className}
        leading={picker}
        placeholder={placeholder}
        inputMode="decimal"
        autoComplete="off"
        value={text}
        onChange={edit}
        onBlur={settle}
        onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => event.key === 'Enter' && settle()}
      />
      {place(
        mounted && (
          <div
            ref={panel}
            id={panelId}
            role="dialog"
            aria-label="Currency"
            data-slot="money-field-panel"
            data-state={state}
            onKeyDown={(event) => event.key === 'Tab' && close()}
            className={S.panel}
            style={{ ...pos.style, transformOrigin: originFor(pos.placement) }}
          >
            <Command
              placeholder="Search currency"
              groups={[
                {
                  items: codes.map((code) => ({
                    id: code,
                    label: code,
                    description: nameOf(code),
                    icon: currencyIcon?.(code),
                    keywords: [nameOf(code) ?? ''],
                    onSelect: () => choose(code),
                  })),
                },
              ]}
            />
          </div>
        ),
      )}
    </>
  );
}
