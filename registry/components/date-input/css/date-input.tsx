'use client';

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { originFor, tabbables, useDismiss, usePortal, usePosition, usePresence } from '@/lib/pixikit/layer';
import { Calendar } from '@/components/pixikit/calendar';
import { Popover } from '@/components/pixikit/popover';
import './date-input.css';

export type DateInputProps = {
  /** The value as an ISO string without a time zone: `2026-03-08`, `2026-03-08T14:30` or `14:30`. An empty string is no value. */
  value?: string;
  /** The value at first, when the input holds the state. */
  defaultValue?: string;
  /** Called with the new ISO string, or an empty string when cleared. */
  onChange?: (value: string) => void;
  /** `date` picks a day, `datetime` a day and a time, `time` only a time. */
  mode?: 'date' | 'datetime' | 'time';
  /** The earliest value, as an ISO string in the same form as `value`. */
  min?: string;
  /** The latest value, as an ISO string in the same form as `value`. */
  max?: string;
  /** Adds a Clear button to the panel. */
  clearable?: boolean;
  /** `field` shows a box with the value; `button` shows a compact button with the value. */
  triggerStyle?: 'field' | 'button';
  /** The height of the box when `triggerStyle` is `field`. */
  size?: 'sm' | 'md' | 'lg';
  /** What shows while nothing is picked. */
  placeholder?: string;
  /** A BCP 47 tag for the shown value, month names, weekdays and the 12 or 24 hour clock, such as `de` or `fa-IR`. Default: the browser's. */
  locale?: string;
  /** The text that names the field. */
  label?: string;
  /** Help text under the field. */
  hint?: string;
  /** An error message. It marks the field invalid and is linked to it. */
  error?: string;
  /** Stops the user from changing the value. */
  disabled?: boolean;
  /** Posts the ISO value under this name in a form, through a hidden input. */
  name?: string;
  className?: string;
  id?: string;
};

type Mode = NonNullable<DateInputProps['mode']>;

const S = {
  root: 'pk-date-input',
  label: 'pk-date-input__label',
  trigger: 'pk-date-input__trigger',
  icon: 'pk-date-input__icon',
  text: 'pk-date-input__text',
  panel: 'pk-date-input__panel',
  body: 'pk-date-input__body',
  time: 'pk-date-input__time',
  seg: 'pk-date-input__seg',
  colon: 'pk-date-input__colon',
  period: 'pk-date-input__period',
  periodBtn: 'pk-date-input__period-btn',
  foot: 'pk-date-input__foot',
  clear: 'pk-date-input__button pk-date-input__button--clear',
  done: 'pk-date-input__button pk-date-input__button--done',
  message: 'pk-date-input__message',
  lock: 'pk-date-input__lock',
};

const pad = (n: number) => String(n).padStart(2, '0');
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

function parse(value: string | undefined, mode: Mode): Date | undefined {
  if (!value) return undefined;
  if (mode === 'time') {
    const t = /^(\d{1,2}):(\d{2})/.exec(value);
    if (!t) return undefined;
    const d = startOfDay(new Date());
    d.setHours(Math.min(+t[1], 23), Math.min(+t[2], 59));
    return d;
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(value);
  if (!m) return undefined;
  const d = new Date(+m[1], +m[2] - 1, +m[3], mode === 'datetime' ? +(m[4] ?? 0) : 0, mode === 'datetime' ? +(m[5] ?? 0) : 0);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

function format(d: Date, mode: Mode) {
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (mode === 'time') return time;
  const day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return mode === 'datetime' ? `${day}T${time}` : day;
}

const svg = { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

const Icon = ({ mode }: { mode: Mode }) =>
  mode === 'time' ? (
    <svg {...svg} className={S.icon}>
      <circle cx="8" cy="8" r="5.5" />
      <path d="M8 4.75V8l2.25 1.5" />
    </svg>
  ) : (
    <svg {...svg} className={S.icon}>
      <rect x="2.5" y="3.5" width="11" height="10" rx="2" />
      <path d="M2.5 6.75h11M5.5 2v2.5M10.5 2v2.5" />
    </svg>
  );

function Segment({ label, value, min, max, onCommit }: { label: string; value: number; min: number; max: number; onCommit: (n: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    const n = parseInt(draft ?? '', 10);
    if (!Number.isNaN(n)) onCommit(clamp(n, min, max));
    setDraft(null);
  };
  const step = (dir: 1 | -1) => {
    const next = value + dir;
    onCommit(next > max ? min : next < min ? max : next);
  };
  return (
    <input
      aria-label={label}
      inputMode="numeric"
      autoComplete="off"
      maxLength={2}
      value={draft ?? pad(value)}
      className={S.seg}
      onChange={(event) => setDraft(event.target.value.replace(/\D/g, ''))}
      onFocus={(event) => event.target.select()}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') commit();
        else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
          event.preventDefault();
          setDraft(null);
          step(event.key === 'ArrowUp' ? 1 : -1);
        }
      }}
    />
  );
}

/** Picks a date, a date and time, or a time as a form field: a box or a compact button that opens a calendar and a time row, with a min and max and an ISO value. */
export function DateInput({
  value: valueProp,
  defaultValue = '',
  onChange,
  mode = 'date',
  min,
  max,
  clearable = false,
  triggerStyle = 'field',
  size = 'md',
  placeholder,
  locale: localeProp,
  label,
  hint,
  error,
  disabled = false,
  name,
  className,
  id: idProp,
}: DateInputProps) {
  const uid = useId();
  const id = idProp ?? uid;
  const labelId = `${id}-label`;
  const valueId = `${id}-value`;
  const messageId = `${id}-message`;
  const panelId = `${id}-panel`;
  const [inner, setInner] = useState(defaultValue);
  const value = valueProp ?? inner;
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLSpanElement>(null);
  const { mounted, state } = usePresence(open, 130);
  const place = usePortal(true);
  const pos = usePosition(anchor, panel, { open: mounted, placement: 'bottom-start', offset: 6 });
  const tone = error ? 'error' : 'none';
  const locale = localeProp || undefined;

  const date = parse(value, mode);
  const lo = parse(min, mode);
  const hi = parse(max, mode);
  const hour12 = useMemo(() => new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hour12 ?? false, [locale]);
  const shown = useMemo(
    () => new Intl.DateTimeFormat(locale, mode === 'time' ? { timeStyle: 'short' } : mode === 'date' ? { dateStyle: 'medium' } : { dateStyle: 'medium', timeStyle: 'short' }),
    [locale, mode],
  );
  const empty = placeholder || (mode === 'time' ? 'Select a time' : mode === 'datetime' ? 'Select date and time' : 'Select a date');
  const text = date ? shown.format(date) : empty;

  const emit = (next: Date | undefined) => {
    let at = next;
    if (at && lo && at < lo) at = lo;
    if (at && hi && at > hi) at = hi;
    const iso = at ? format(at, mode) : '';
    if (valueProp === undefined) setInner(iso);
    if (iso !== value) onChange?.(iso);
  };

  const focusTrigger = () => (anchor.current ?? wrap.current?.querySelector<HTMLButtonElement>('[aria-haspopup]'))?.focus();
  const close = () => {
    const active = document.activeElement;
    if (!active || active === document.body || panel.current?.contains(active) || wrap.current?.contains(active)) focusTrigger();
    setOpen(false);
  };
  useDismiss(open, close, [panel, anchor]);

  useEffect(() => {
    const el = panel.current;
    if (open && el) (tabbables(el)[0] ?? el).focus({ preventScroll: true });
  }, [open, mounted]);

  const onPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !panel.current) return;
    const items = tabbables(panel.current);
    const edge = event.shiftKey ? items[0] : items[items.length - 1];
    if (!edge || document.activeElement === edge || document.activeElement === panel.current) close();
  };

  const today = startOfDay(new Date());
  const pick = (day: Date) => {
    emit(new Date(day.getFullYear(), day.getMonth(), day.getDate(), date?.getHours() ?? 0, date?.getMinutes() ?? 0));
    if (mode === 'date') close();
  };
  const setClock = (hours: number, minutes: number) => {
    const base = date ?? (mode === 'time' ? today : lo ? startOfDay(lo) : today);
    emit(new Date(base.getFullYear(), base.getMonth(), base.getDate(), hours, minutes));
  };

  const clock = date ?? today;
  const h24 = clock.getHours();
  const pm = h24 >= 12;
  const disabledDays = { before: lo ? startOfDay(lo) : undefined, after: hi ? startOfDay(hi) : undefined };

  const body = (
    <div className={S.body}>
      {mode !== 'time' && (
        <Calendar
          mode="single"
          selected={date}
          onSelect={(next) => next instanceof Date && pick(next)}
          defaultMonth={date ?? (lo && lo > today ? lo : today)}
          disabled={disabledDays}
          locale={locale}
        />
      )}
      {mode !== 'date' && (
        <div role="group" aria-label="Time" className={S.time}>
          {hour12 ? (
            <Segment label="Hour" value={h24 % 12 || 12} min={1} max={12} onCommit={(n) => setClock((n % 12) + (pm ? 12 : 0), clock.getMinutes())} />
          ) : (
            <Segment label="Hour" value={h24} min={0} max={23} onCommit={(n) => setClock(n, clock.getMinutes())} />
          )}
          <span aria-hidden="true" className={S.colon}>
            :
          </span>
          <Segment label="Minute" value={clock.getMinutes()} min={0} max={59} onCommit={(n) => setClock(h24, n)} />
          {hour12 && (
            <div role="group" aria-label="Period" className={S.period}>
              {['AM', 'PM'].map((period, i) => (
                <button key={period} type="button" aria-pressed={pm === (i === 1)} className={S.periodBtn} onClick={() => setClock((h24 % 12) + i * 12, clock.getMinutes())}>
                  {period}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {((clearable && value) || mode !== 'date') && (
        <div className={S.foot}>
          {clearable && value && (
            <button
              type="button"
              className={S.clear}
              onClick={() => {
                emit(undefined);
                close();
              }}
            >
              Clear
            </button>
          )}
          {mode !== 'date' && (
            <button type="button" className={S.done} onClick={close}>
              Done
            </button>
          )}
        </div>
      )}
    </div>
  );

  const described = error || hint ? messageId : undefined;
  const note = error ?? hint;

  return (
    <div data-slot="date-input" className={[S.root, className].filter(Boolean).join(' ')}>
      {label && (
        <div id={labelId} data-disabled={disabled} className={S.label}>
          {label}
        </div>
      )}
      {triggerStyle === 'button' ? (
        <span ref={wrap} aria-describedby={described} data-disabled={disabled} inert={disabled || undefined} className={S.lock}>
          <Popover
            open={open}
            onOpenChange={setOpen}
            placement="bottom-start"
            trigger={
              <>
                <Icon mode={mode} />
                <span>{text}</span>
              </>
            }
          >
            {body}
          </Popover>
        </span>
      ) : (
        <button
          ref={anchor}
          id={id}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          aria-labelledby={label ? `${labelId} ${valueId}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={described}
          disabled={disabled}
          data-size={size}
          data-tone={tone}
          data-open={open}
          onClick={() => (open ? close() : setOpen(true))}
          className={S.trigger}
        >
          <Icon mode={mode} />
          <span id={valueId} data-empty={!date} className={S.text}>
            {text}
          </span>
        </button>
      )}
      {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
      {note && (
        <div id={messageId} data-tone={tone} className={S.message} role={error ? 'alert' : undefined}>
          {note}
        </div>
      )}
      {triggerStyle === 'field' &&
        place(
          mounted && (
            <div
              ref={panel}
              id={panelId}
              role="dialog"
              aria-label={label ?? 'Choose a value'}
              tabIndex={-1}
              data-slot="date-input-panel"
              data-state={state}
              onKeyDown={onPanelKeyDown}
              className={S.panel}
              style={{ ...pos.style, transformOrigin: originFor(pos.placement) }}
            >
              {body}
            </div>
          ),
        )}
    </div>
  );
}
