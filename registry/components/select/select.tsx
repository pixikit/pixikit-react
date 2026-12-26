'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { originFor, useDismiss, usePortal, usePosition, usePresence } from '@/lib/pixikit/layer';
import { ScrollArea } from '@/components/pixikit/scroll-area';

export type SelectOption = {
  /** The value the select reports and posts. */
  value: string;
  label: string;
  /** A second line under the label in the list. */
  description?: string;
  /** A small icon before the label, in the list and in the box. */
  icon?: ReactNode;
  disabled?: boolean;
  /** Options with the same group are listed under one heading. */
  group?: string;
};

export type SelectProps = {
  /** The choices, in order. */
  options: SelectOption[];
  /** The chosen value, when you hold the state. */
  value?: string;
  /** The chosen value at first, when the select holds the state. */
  defaultValue?: string;
  /** Called with the new value. */
  onValueChange?: (value: string) => void;
  /** What shows while nothing is chosen. */
  placeholder?: string;
  /** The height of the box. */
  size?: 'sm' | 'md' | 'lg';
  /** `ghost` drops the border and fill at rest, for a select that sits inside a toolbar or header. */
  variant?: 'outline' | 'ghost';
  /** The text that names the field. */
  label?: string;
  /** A name for the box when there is no `label`, read by screen readers. */
  ariaLabel?: string;
  /** Help text under the field. */
  hint?: string;
  /** An error message. It marks the field invalid and is linked to it. */
  error?: string;
  /** Stops the user from changing the value. */
  disabled?: boolean;
  /** Posts the value under this name in a form, through a hidden input. */
  name?: string;
  /** Uses a styled native select with the same look, for simple forms and phones. */
  native?: boolean;
  /** The narrowest the list may get in px, for a small box with long choices. It is never narrower than the box. */
  menuWidth?: number;
  className?: string;
  id?: string;
};

const BOX =
  'box-border flex w-full items-center rounded-lg border border-solid border-[var(--border)] bg-[var(--field,var(--card))] text-sm text-[color:var(--foreground)] outline-none transition-[border-color,box-shadow,background-color] duration-200 data-[size=sm]:h-8 data-[size=md]:h-10 data-[size=lg]:h-12 data-[tone=error]:border-[var(--destructive,oklch(0.58_0.2_27))] data-[tone=none]:focus-visible:border-[var(--ring)] data-[tone=none]:data-[open=true]:border-[var(--ring)] focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ring)_30%,transparent)] data-[open=true]:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ring)_30%,transparent)] data-[tone=error]:focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_30%,transparent)] data-[tone=error]:data-[open=true]:shadow-[0_0_0_3px_color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_30%,transparent)] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none data-[variant=ghost]:border-transparent data-[variant=ghost]:bg-transparent data-[variant=ghost]:hover:bg-[color-mix(in_oklab,var(--muted)_50%,var(--field,var(--card)))] data-[variant=ghost]:data-[tone=none]:focus-visible:border-transparent data-[variant=ghost]:data-[tone=none]:data-[open=true]:border-transparent';

const S = {
  root: 'flex w-full min-w-0 flex-col',
  label: 'mb-1.5 text-sm font-medium leading-5 text-[color:var(--foreground)] data-[disabled=true]:opacity-60',
  trigger: `${BOX} cursor-pointer select-none gap-2 px-3 text-start font-[inherit] hover:bg-[color-mix(in_oklab,var(--muted)_50%,var(--field,var(--card)))] [@media(pointer:coarse)]:min-h-11`,
  native: `${BOX} m-0 min-w-0 cursor-pointer appearance-none py-0 pe-9 ps-3 font-[inherit] data-[empty=true]:text-[color:var(--muted-foreground)] [@media(pointer:coarse)]:text-[16px] [@media(pointer:coarse)]:min-h-11`,
  nativeWrap: 'relative flex w-full min-w-0',
  nativeChevron: 'pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-[color:var(--muted-foreground)]',
  value: 'flex min-w-0 flex-1 items-center gap-2 data-[empty=true]:text-[color:var(--muted-foreground)]',
  text: 'min-w-0 truncate',
  icon: 'inline-flex size-4 shrink-0 items-center justify-center text-[color:var(--muted-foreground)] [&_svg]:size-4',
  chevron: 'size-4 shrink-0 text-[color:var(--muted-foreground)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] data-[open=true]:rotate-180 motion-reduce:transition-none',
  panel:
    'z-[60] box-border max-w-[calc(100vw-1rem)] overflow-hidden rounded-lg border border-solid border-[var(--border)] bg-[var(--popover,var(--card))] [--field:var(--background)] text-sm text-[color:var(--popover-foreground,var(--foreground))] shadow-[0_12px_32px_-8px_rgb(0_0_0/0.18),0_2px_6px_-2px_rgb(0_0_0/0.08)] transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=open]:duration-[200ms] data-[state=closed]:pointer-events-none data-[state=closed]:opacity-0 data-[state=closed]:duration-[130ms] data-[state=closed]:[transform:scale(0.95)] motion-reduce:transition-none',
  scroll: 'max-h-[min(18rem,calc(100vh-1rem))]',
  list: 'relative box-border p-1',
  listbox: 'outline-none',
  mark: 'pointer-events-none absolute inset-x-1 top-0 rounded-md bg-[var(--muted)] opacity-0 transition-opacity duration-150 data-[on=true]:opacity-100 data-[glide=true]:transition-[opacity,transform,height] data-[glide=true]:duration-[220ms] data-[glide=true]:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:!transition-none',
  heading: 'px-2 pb-1 pt-2 text-xs font-medium text-[color:var(--muted-foreground)]',
  option: 'relative z-[1] flex min-h-8 w-full cursor-pointer select-none items-center gap-2 rounded-md px-2 py-1.5 text-start text-sm text-[color:var(--foreground)] aria-disabled:cursor-not-allowed aria-disabled:opacity-45 [@media(pointer:coarse)]:min-h-11',
  optionText: 'grid min-w-0 flex-1',
  description: 'min-w-0 break-words text-xs leading-4 text-[color:var(--muted-foreground)]',
  check: 'size-4 shrink-0',
  tick: '[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[on=true]:[stroke-dashoffset:0] motion-reduce:transition-none',
  message: 'min-w-0 text-sm leading-5 text-[color:var(--muted-foreground)] data-[on=true]:mt-1.5 data-[tone=error]:text-[color:color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_80%,var(--foreground))]',
};

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const Chevron = ({ className, open }: { className: string; open?: boolean }) => (
  <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" data-open={open} className={className}>
    <path d="M4 6.25l4 4 4-4" />
  </svg>
);

/** Picks one option from a list as a form field: a styled native select, or a custom list with icons, descriptions and groups that opens under the box and moves a highlight with the arrow keys. */
export function Select({
  options,
  value: valueProp,
  defaultValue,
  onValueChange,
  placeholder = 'Select an option',
  size = 'md',
  variant = 'outline',
  label,
  ariaLabel,
  hint,
  error,
  disabled = false,
  name,
  native = false,
  menuWidth,
  className,
  id: idProp,
}: SelectProps) {
  const uid = useId();
  const id = idProp ?? uid;
  const labelId = `${id}-label`;
  const valueId = `${id}-value`;
  const messageId = `${id}-message`;
  const listId = `${id}-list`;
  const [inner, setInner] = useState(defaultValue ?? '');
  const value = valueProp ?? inner;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [mark, setMark] = useState({ y: 0, h: 0, on: false, glide: false });
  const anchor = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const rows = useRef<(HTMLDivElement | null)[]>([]);
  const typed = useRef({ text: '', at: 0 });
  const start = useRef<number | 'selected'>('selected');
  const message = useRef<HTMLDivElement>(null);
  const { mounted, state } = usePresence(open, 130);
  const place = usePortal(true);
  const pos = usePosition(anchor, panel, { open: mounted, placement: 'bottom-start', offset: 6, matchWidth: true, minWidth: menuWidth });
  const tone = error ? 'error' : 'none';

  const sections = useMemo(() => {
    const order: (string | undefined)[] = [];
    const buckets = new Map<string | undefined, SelectOption[]>();
    for (const option of options) {
      if (!buckets.has(option.group)) {
        buckets.set(option.group, []);
        order.push(option.group);
      }
      buckets.get(option.group)?.push(option);
    }
    return order.map((group) => ({ group, items: buckets.get(group) ?? [] }));
  }, [options]);
  const flat = useMemo(() => sections.flatMap((section) => section.items), [sections]);
  const chosen = options.find((option) => option.value === value);
  const selected = flat.findIndex((option) => option.value === value);

  const pick = (next: string) => {
    if (valueProp === undefined) setInner(next);
    onValueChange?.(next);
  };

  useEffect(() => {
    const el = message.current;
    if (!error || !el || calm()) return;
    const run = el.animate(
      [
        { opacity: 0, transform: 'translateY(-6px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
    return () => run.cancel();
  }, [error]);

  const latest = useRef({ flat, selected });
  useEffect(() => {
    latest.current = { flat, selected };
  });

  const enabled = useCallback(() => latest.current.flat.flatMap((option, i) => (option.disabled ? [] : [i])), []);

  const activate = useCallback((i: number) => {
    const el = rows.current[i];
    if (!el) return;
    setActive(i);
    setMark((prev) => ({ y: el.offsetTop, h: el.offsetHeight, on: true, glide: prev.on }));
    const box = list.current;
    if (!box) return;
    if (el.offsetTop < box.scrollTop) box.scrollTop = el.offsetTop - 4;
    else if (el.offsetTop + el.offsetHeight > box.scrollTop + box.clientHeight) {
      box.scrollTop = el.offsetTop + el.offsetHeight - box.clientHeight + 4;
    }
  }, []);

  useEffect(() => {
    if (!open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset when the list closes
      setActive(-1);
      setMark((prev) => (prev.on ? { y: 0, h: 0, on: false, glide: false } : prev));
      return;
    }
    const frame = requestAnimationFrame(() => {
      const found = enabled();
      const { flat: all, selected: current } = latest.current;
      const first = start.current === 'selected' ? (current >= 0 && !all[current]?.disabled ? current : found[0]) : start.current;
      if (first !== undefined) activate(first);
      start.current = 'selected';
    });
    return () => cancelAnimationFrame(frame);
  }, [open, mounted, enabled, activate]);

  const close = () => setOpen(false);
  useDismiss(open, close, [panel, anchor]);

  const choose = (i: number) => {
    const option = flat[i];
    if (!option || option.disabled) return;
    pick(option.value);
    setOpen(false);
  };

  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (event.detail === 0) return;
    setOpen(!open);
  };

  const typeahead = (key: string) => {
    const now = Date.now();
    const buffer = typed.current;
    buffer.text = now - buffer.at > 700 ? key : buffer.text + key;
    buffer.at = now;
    const found = enabled();
    const at = found.indexOf(open ? active : selected);
    const from = buffer.text.length === 1 ? at + 1 : Math.max(at, 0);
    const order = [...found.slice(from), ...found.slice(0, from)];
    const hit = order.find((i) => latest.current.flat[i]?.label.toLowerCase().startsWith(buffer.text.toLowerCase()));
    if (hit === undefined) return;
    if (open) activate(hit);
    else {
      start.current = hit;
      setOpen(true);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const found = enabled();
    const at = found.indexOf(active);
    const { key } = event;
    if (key === 'Tab') {
      if (open) setOpen(false);
      return;
    }
    if (key === 'Enter' || key === ' ') {
      if (key === ' ' && typed.current.text && Date.now() - typed.current.at < 700) {
        event.preventDefault();
        typeahead(key);
        return;
      }
      event.preventDefault();
      if (open && active >= 0) choose(active);
      else setOpen(!open);
      return;
    }
    if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Home' || key === 'End') {
      event.preventDefault();
      if (!open) {
        start.current = key === 'End' ? (found[found.length - 1] ?? 'selected') : key === 'Home' ? (found[0] ?? 'selected') : 'selected';
        setOpen(true);
        return;
      }
      let next: number | undefined;
      if (key === 'ArrowDown') next = found[(at + 1) % found.length];
      else if (key === 'ArrowUp') next = found[at <= 0 ? found.length - 1 : at - 1];
      else if (key === 'Home') next = found[0];
      else next = found[found.length - 1];
      if (next !== undefined) activate(next);
      return;
    }
    if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      typeahead(key);
    }
  };

  const described = hint || error ? messageId : undefined;
  const text = error ?? hint;

  const head = label && (
    <label id={labelId} htmlFor={id} data-disabled={disabled} className={S.label}>
      {label}
    </label>
  );
  const foot = (
    <div ref={message} id={messageId} aria-live="polite" data-on={!!text} data-tone={tone} className={S.message}>
      {text}
    </div>
  );

  if (native) {
    return (
      <div data-slot="select" className={[S.root, className].filter(Boolean).join(' ')}>
        {head}
        <div className={S.nativeWrap}>
          <select
            id={id}
            name={name}
            value={value}
            disabled={disabled}
            data-size={size}
            data-variant={variant}
            data-tone={tone}
            data-empty={chosen === undefined}
            aria-label={label ? undefined : ariaLabel}
            aria-invalid={error ? true : undefined}
            aria-describedby={described}
            onChange={(event) => pick(event.target.value)}
            className={S.native}
          >
            {chosen === undefined && (
              <option value="" disabled hidden>
                {placeholder}
              </option>
            )}
            {sections.map((section) =>
              section.group !== undefined ? (
                <optgroup key={`group-${section.group}`} label={section.group}>
                  {section.items.map((option) => (
                    <option key={option.value} value={option.value} disabled={option.disabled}>
                      {option.label}
                    </option>
                  ))}
                </optgroup>
              ) : (
                section.items.map((option) => (
                  <option key={option.value} value={option.value} disabled={option.disabled}>
                    {option.label}
                  </option>
                ))
              ),
            )}
          </select>
          <Chevron className={S.nativeChevron} />
        </div>
        {foot}
      </div>
    );
  }

  let index = -1;
  return (
    <div data-slot="select" className={[S.root, className].filter(Boolean).join(' ')}>
      {head}
      <button
        ref={anchor}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && active >= 0 ? `${id}-option-${active}` : undefined}
        aria-label={label ? undefined : ariaLabel}
        aria-labelledby={label ? `${labelId} ${valueId}` : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={described}
        disabled={disabled}
        data-size={size}
        data-variant={variant}
        data-tone={tone}
        data-open={open}
        onClick={onClick}
        onKeyDown={onKeyDown}
        className={S.trigger}
      >
        <span id={valueId} data-empty={!chosen} className={S.value}>
          {chosen?.icon && (
            <span aria-hidden="true" className={S.icon}>
              {chosen.icon}
            </span>
          )}
          <span className={S.text}>{chosen?.label ?? placeholder}</span>
        </span>
        <Chevron className={S.chevron} open={open} />
      </button>
      {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
      {foot}
      {place(
        mounted && (
          <div
            ref={panel}
            data-slot="select-panel"
            data-state={state}
            onMouseDown={(event) => event.preventDefault()}
            className={S.panel}
            style={{ ...pos.style, transformOrigin: originFor(pos.placement) }}
          >
            <ScrollArea className={S.scroll} viewportClassName={S.list} viewportRef={list}>
              <div id={listId} role="listbox" aria-label={label ? undefined : ariaLabel} aria-labelledby={label ? labelId : undefined} tabIndex={-1} className={S.listbox}>
                <span aria-hidden="true" data-on={mark.on} data-glide={mark.glide} className={S.mark} style={{ height: mark.h, transform: `translateY(${mark.y}px)` }} />
                {sections.map((section, gi) => {
                  const rowsOf = section.items.map((option) => {
                    index += 1;
                    const i = index;
                    return (
                      <div
                        key={option.value}
                        ref={(node) => {
                          rows.current[i] = node;
                        }}
                        id={`${id}-option-${i}`}
                        role="option"
                        aria-selected={option.value === value}
                        aria-disabled={option.disabled || undefined}
                        onClick={() => choose(i)}
                        onPointerMove={() => active !== i && !option.disabled && activate(i)}
                        className={S.option}
                      >
                        {flat.some((o) => o.icon) && (
                          <span aria-hidden="true" className={S.icon}>
                            {option.icon}
                          </span>
                        )}
                        <span className={S.optionText}>
                          <span className={S.text}>{option.label}</span>
                          {option.description && <span className={S.description}>{option.description}</span>}
                        </span>
                        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={S.check}>
                          <path d="M3.5 8.5l3 3 6-7" pathLength={1} data-on={option.value === value} className={S.tick} />
                        </svg>
                      </div>
                    );
                  });
                  if (section.group === undefined) return rowsOf;
                  const headingId = `${id}-group-${gi}`;
                  return (
                    <div key={`group-${section.group}`} role="group" aria-labelledby={headingId}>
                      <div id={headingId} role="presentation" className={S.heading}>
                        {section.group}
                      </div>
                      {rowsOf}
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          </div>
        ),
      )}
    </div>
  );
}
