'use client';

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { originFor, tabbables, useDismiss, usePortal, usePosition, usePresence } from '@/lib/pixikit/layer';
import { Calendar } from '@/components/pixikit/calendar';
import { Popover } from '@/components/pixikit/popover';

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

const BOX =
  'box-border flex w-full items-center rounded-lg border border-solid border-[var(--border)] bg-[var(--field,var(--card))] text-sm text-[color:var(--foreground)] outline-none transition-[border-color,box-shadow,background-color] duration-200 data-[size=sm]:h-8 data-[size=md]:h-10 data-[size=lg]:h-12 data-[tone=error]:border-[var(--destructive,oklch(0.58_0.2_27))] data-[tone=none]:focus-visible:border-[var(--ring)] data-[tone=none]:data-[open=true]:border-[var(--ring)] focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ring)_30%,transparent)] data-[open=true]:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ring)_30%,transparent)] data-[tone=error]:focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_30%,transparent)] data-[tone=error]:data-[open=true]:shadow-[0_0_0_3px_color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_30%,transparent)] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none';

const BUTTON =
  'inline-flex h-8 cursor-pointer select-none items-center justify-center rounded-md border border-solid px-3 font-[inherit] text-sm font-medium outline-none transition-colors duration-150 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] motion-reduce:transition-none';

const S = {
  root: 'flex w-full min-w-0 flex-col',
  label: 'mb-1.5 text-sm font-medium leading-5 text-[color:var(--foreground)] data-[disabled=true]:opacity-60',
  trigger: `${BOX} cursor-pointer select-none gap-2 px-3 text-start font-[inherit] hover:bg-[color-mix(in_oklab,var(--muted)_50%,var(--field,var(--card)))] [@media(pointer:coarse)]:min-h-11`,
  icon: 'size-4 shrink-0 text-[color:var(--muted-foreground)]',
  text: 'min-w-0 flex-1 truncate data-[empty=true]:text-[color:var(--muted-foreground)]',
  panel:
    'z-[60] box-border max-w-[calc(100vw-1rem)] rounded-lg border border-solid border-[var(--border)] bg-[var(--popover,var(--card))] [--field:var(--background)] p-3 text-sm text-[color:var(--popover-foreground,var(--foreground))] shadow-[0_12px_32px_-8px_rgb(0_0_0/0.18),0_2px_6px_-2px_rgb(0_0_0/0.08)] outline-none transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=open]:duration-[200ms] data-[state=closed]:pointer-events-none data-[state=closed]:opacity-0 data-[state=closed]:duration-[130ms] data-[state=closed]:[transform:scale(0.95)] motion-reduce:transition-none',
  body: 'grid justify-items-center gap-3',
  time: 'flex items-center justify-center gap-1.5',
  seg: 'm-0 box-border h-9 w-12 rounded-md border border-solid border-[var(--border)] bg-[var(--field,var(--card))] p-0 text-center font-[inherit] text-sm tabular-nums text-[color:var(--foreground)] outline-none focus:border-[var(--ring)] focus:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ring)_30%,transparent)] [@media(pointer:coarse)]:min-h-11',
  colon: 'select-none text-[color:var(--muted-foreground)]',
  period: 'ms-1 inline-flex overflow-hidden rounded-md border border-solid border-[var(--border)]',
  periodBtn:
    'h-9 cursor-pointer border-0 bg-transparent px-2.5 font-[inherit] text-sm text-[color:var(--foreground)] outline-none transition-colors duration-150 hover:bg-[var(--muted)] focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ring)] aria-pressed:bg-[var(--primary)] aria-pressed:text-[color:var(--primary-foreground)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  foot: 'flex w-full items-center justify-between gap-2',
  clear: `${BUTTON} border-transparent bg-transparent text-[color:var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[color:var(--foreground)] [@media(pointer:coarse)]:min-h-11`,
  done: `${BUTTON} ms-auto border-transparent bg-[var(--primary)] text-[color:var(--primary-foreground)] hover:bg-[color-mix(in_oklab,var(--primary)_88%,var(--background))] [@media(pointer:coarse)]:min-h-11`,
  message: 'mt-1.5 min-w-0 text-sm leading-5 text-[color:var(--muted-foreground)] data-[tone=error]:text-[color:color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_80%,var(--foreground))]',
  lock: 'inline-flex data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-60',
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
