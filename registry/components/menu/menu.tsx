'use client';

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import {
  originFor,
  useControlledOpen,
  useDismiss,
  usePortal,
  usePosition,
  usePresence,
  type Placement,
} from '@/lib/pixikit/layer';

export type MenuItem = {
  /** Names the item; unique in the menu. */
  id: string;
  label: string;
  /** A small icon before the label. */
  icon?: ReactNode;
  /** A key hint shown at the end of the row, such as `Ctrl D`. */
  shortcut?: string;
  /** `danger` colours the row for a destructive action. */
  tone?: 'default' | 'danger';
  disabled?: boolean;
  /** Makes the row a checkbox item; the check draws in when it is true. */
  checked?: boolean;
  /** Called when the row is chosen. */
  onSelect?: () => void;
};

export type MenuSeparator = { type: 'separator' };

export type MenuLabel = {
  type: 'label';
  /** A small heading for the rows after it. */
  label: string;
};

export type MenuEntry = MenuItem | MenuSeparator | MenuLabel;

export type MenuProps = {
  /** What the trigger button shows. The button is owned by the menu. */
  trigger?: ReactNode;
  /** The rows, separators and labels, in order. */
  items: MenuEntry[];
  /** Whether the menu is open, when you hold the state. */
  open?: boolean;
  /** Whether the menu is open at first, when the menu holds the state. */
  defaultOpen?: boolean;
  /** Called with the next open state. */
  onOpenChange?: (open: boolean) => void;
  /** Where the menu sits around the trigger; it flips when there is no room. */
  placement?: Placement;
  /** Gap in px between the trigger and the menu. */
  offset?: number;
  /** Content above the rows, such as an account name. */
  header?: ReactNode;
  /** Width of the menu in px. */
  width?: number;
  /** Closes the menu after a row is chosen. */
  closeOnSelect?: boolean;
  /** Renders the menu in a portal on the page body; turn off to keep it inline. */
  portal?: boolean;
  /** Extra classes for the menu panel. */
  className?: string;
  /** Extra classes for the trigger button. */
  triggerClassName?: string;
};

const S = {
  root: 'inline-flex',
  trigger:
    'inline-flex h-9 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-solid border-[var(--border)] bg-[var(--background)] px-3 font-[inherit] text-sm font-medium text-[color:var(--foreground)] outline-none transition-colors duration-150 hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[state=open]:bg-[var(--muted)] motion-reduce:transition-none',
  panel:
    'z-[60] box-border max-w-[calc(100vw-1rem)] overflow-hidden rounded-xl border border-solid border-[var(--border)] bg-[var(--popover,var(--card))] text-sm text-[color:var(--popover-foreground,var(--foreground))] shadow-[0_12px_32px_-8px_rgb(0_0_0/0.18),0_2px_6px_-2px_rgb(0_0_0/0.08)] transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=open]:duration-[200ms] data-[state=closed]:pointer-events-none data-[state=closed]:opacity-0 data-[state=closed]:duration-[130ms] data-[state=closed]:[transform:scale(0.94)] motion-reduce:transition-none',
  header: 'border-b border-solid border-[var(--border)] px-3 py-2.5',
  list: 'relative box-border max-h-[min(24rem,calc(100vh-1rem))] overflow-y-auto p-1 outline-none',
  mark: 'pointer-events-none absolute inset-x-1 top-0 rounded-md bg-[var(--muted)] opacity-0 transition-opacity duration-150 data-[on=true]:opacity-100 data-[tone=danger]:bg-[color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_12%,transparent)] data-[glide=true]:transition-[opacity,transform,height,background-color] data-[glide=true]:duration-[220ms] data-[glide=true]:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:!transition-none',
  item: 'relative z-[1] flex h-8 w-full cursor-pointer select-none items-center gap-2 rounded-md border-0 bg-transparent px-2 text-left font-[inherit] text-sm text-[color:var(--foreground)] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)] aria-disabled:cursor-not-allowed aria-disabled:opacity-45 data-[tone=danger]:text-[color:var(--destructive,oklch(0.58_0.2_27))]',
  icon: 'inline-flex size-4 shrink-0 items-center justify-center opacity-70 [&_svg]:size-4',
  text: 'min-w-0 flex-1 truncate',
  shortcut: 'ml-4 shrink-0 font-[inherit] text-xs tabular-nums tracking-wide text-[color:var(--muted-foreground)]',
  check: 'size-4 shrink-0',
  tick: '[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[on=true]:[stroke-dashoffset:0] motion-reduce:transition-none',
  group: 'px-2 pb-1 pt-2 text-xs font-medium text-[color:var(--muted-foreground)]',
  line: 'm-1 h-px bg-[var(--border)]',
};

const isItem = (entry: MenuEntry): entry is MenuItem => !('type' in entry);

/** An action menu on a trigger button. Arrow keys, Home, End and typing move the highlight, which slides between rows; Escape closes and returns focus to the trigger. */
export function Menu({
  trigger = 'Menu',
  items,
  open: openProp,
  defaultOpen,
  onOpenChange,
  placement = 'bottom-start',
  offset = 6,
  header,
  width = 224,
  closeOnSelect = true,
  portal = true,
  className,
  triggerClassName,
}: MenuProps) {
  const uid = useId();
  const [open, setOpen] = useControlledOpen(openProp, defaultOpen, onOpenChange);
  const anchor = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const rows = useRef<(HTMLButtonElement | null)[]>([]);
  const start = useRef<'first' | 'last' | 'none'>('none');
  const typed = useRef({ text: '', at: 0 });
  const [active, setActive] = useState(-1);
  const [mark, setMark] = useState({ y: 0, h: 0, danger: false, on: false, glide: false });
  const { mounted, state } = usePresence(open, 130);
  const place = usePortal(portal);
  const pos = usePosition(anchor, panel, { open: mounted, placement, offset });
  const hasIcons = items.some((entry) => isItem(entry) && entry.icon);

  const enabled = useCallback(
    () => rows.current.flatMap((el, i) => (el && el.getAttribute('aria-disabled') !== 'true' ? [i] : [])),
    [],
  );

  const activate = useCallback((i: number, focus = true) => {
    const el = rows.current[i];
    if (!el) return;
    setActive(i);
    setMark((prev) => ({ y: el.offsetTop, h: el.offsetHeight, danger: el.dataset.tone === 'danger', on: true, glide: prev.on }));
    if (!focus) return;
    el.focus({ preventScroll: true });
    const box = list.current;
    if (!box) return;
    if (el.offsetTop < box.scrollTop) box.scrollTop = el.offsetTop - 4;
    else if (el.offsetTop + el.offsetHeight > box.scrollTop + box.clientHeight) {
      box.scrollTop = el.offsetTop + el.offsetHeight - box.clientHeight + 4;
    }
  }, []);

  const clear = useCallback(() => {
    setActive(-1);
    setMark((prev) => ({ ...prev, on: false, glide: false }));
  }, []);

  const close = () => {
    const current = document.activeElement;
    if (!current || current === document.body || panel.current?.contains(current)) anchor.current?.focus();
    setOpen(false);
  };
  useDismiss(open, close, [panel, anchor]);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      const found = enabled();
      const first = start.current === 'last' ? found[found.length - 1] : found[0];
      if (start.current !== 'none' && first !== undefined) activate(first);
      else {
        clear();
        list.current?.focus({ preventScroll: true });
      }
      start.current = 'none';
    });
    return () => cancelAnimationFrame(frame);
  }, [open, enabled, activate, clear]);

  const select = (item: MenuItem) => {
    if (item.disabled) return;
    item.onSelect?.();
    if (closeOnSelect) {
      anchor.current?.focus();
      setOpen(false);
    }
  };

  const onTriggerClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (!open) start.current = event.detail === 0 ? 'first' : 'none';
    setOpen(!open);
  };

  const onTriggerKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    start.current = event.key === 'ArrowDown' ? 'first' : 'last';
    if (!open) setOpen(true);
  };

  const typeahead = (key: string) => {
    const now = Date.now();
    const buffer = typed.current;
    buffer.text = now - buffer.at > 700 ? key : buffer.text + key;
    buffer.at = now;
    const found = enabled();
    const at = found.indexOf(active);
    const from = buffer.text.length === 1 ? at + 1 : Math.max(at, 0);
    const order = [...found.slice(from), ...found.slice(0, from)];
    const hit = order.find((i) => {
      const entry = items[i];
      return entry && isItem(entry) && entry.label.toLowerCase().startsWith(buffer.text.toLowerCase());
    });
    if (hit !== undefined) activate(hit);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const found = enabled();
    const at = found.indexOf(active);
    let next: number | undefined;
    if (event.key === 'ArrowDown') next = found[(at + 1) % found.length];
    else if (event.key === 'ArrowUp') next = found[at <= 0 ? found.length - 1 : at - 1];
    else if (event.key === 'Home') next = found[0];
    else if (event.key === 'End') next = found[found.length - 1];
    else if (event.key === 'Tab') {
      close();
      return;
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && (event.key !== ' ' || typed.current.text)) {
      event.preventDefault();
      typeahead(event.key);
      return;
    } else return;
    event.preventDefault();
    if (next !== undefined) activate(next);
  };

  return (
    <span data-slot="menu" className={S.root}>
      <button
        ref={anchor}
        id={`${uid}-trigger`}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? `${uid}-menu` : undefined}
        data-state={open ? 'open' : 'closed'}
        onClick={onTriggerClick}
        onKeyDown={onTriggerKey}
        className={[S.trigger, triggerClassName].filter(Boolean).join(' ')}
      >
        {trigger}
      </button>
      {place(
        mounted && (
          <div
            ref={panel}
            data-slot="menu-panel"
            data-state={state}
            className={[S.panel, className].filter(Boolean).join(' ')}
            style={{ ...pos.style, width, transformOrigin: originFor(pos.placement) }}
          >
            {header && <div className={S.header}>{header}</div>}
            <div
              ref={list}
              id={`${uid}-menu`}
              role="menu"
              aria-labelledby={`${uid}-trigger`}
              tabIndex={-1}
              onKeyDown={onKeyDown}
              onPointerLeave={() => {
                clear();
                list.current?.focus({ preventScroll: true });
              }}
              className={S.list}
            >
              <span
                aria-hidden="true"
                data-on={mark.on}
                data-glide={mark.glide}
                data-tone={mark.danger ? 'danger' : 'default'}
                className={S.mark}
                style={{ height: mark.h, transform: `translateY(${mark.y}px)` }}
              />
              {items.map((entry, i) => {
                if (!isItem(entry)) {
                  return entry.type === 'separator' ? (
                    <div key={`separator-${i}`} role="separator" className={S.line} />
                  ) : (
                    <div key={`label-${i}`} role="presentation" className={S.group}>
                      {entry.label}
                    </div>
                  );
                }
                const checkable = entry.checked !== undefined;
                return (
                  <button
                    key={entry.id}
                    ref={(node) => {
                      rows.current[i] = node;
                    }}
                    type="button"
                    role={checkable ? 'menuitemcheckbox' : 'menuitem'}
                    aria-checked={checkable ? entry.checked : undefined}
                    aria-disabled={entry.disabled || undefined}
                    tabIndex={-1}
                    data-tone={entry.tone ?? 'default'}
                    data-active={active === i}
                    onClick={() => select(entry)}
                    onPointerMove={() => active !== i && !entry.disabled && activate(i)}
                    onFocus={() => active !== i && activate(i, false)}
                    className={S.item}
                  >
                    {hasIcons && (
                      <span aria-hidden="true" className={S.icon}>
                        {entry.icon}
                      </span>
                    )}
                    <span className={S.text}>{entry.label}</span>
                    {entry.shortcut && <kbd className={S.shortcut}>{entry.shortcut}</kbd>}
                    {checkable && (
                      <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={S.check}>
                        <path d="M3.5 8.5l3 3 6-7" pathLength={1} data-on={entry.checked} className={S.tick} />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ),
      )}
    </span>
  );
}
