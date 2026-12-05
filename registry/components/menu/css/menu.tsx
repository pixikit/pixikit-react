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
import './menu.css';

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
  root: 'pk-menu',
  trigger: 'pk-menu__trigger',
  panel: 'pk-menu__panel',
  header: 'pk-menu__header',
  list: 'pk-menu__list',
  mark: 'pk-menu__mark',
  item: 'pk-menu__item',
  icon: 'pk-menu__icon',
  text: 'pk-menu__text',
  shortcut: 'pk-menu__shortcut',
  check: 'pk-menu__check',
  tick: 'pk-menu__tick',
  group: 'pk-menu__group',
  line: 'pk-menu__line',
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
