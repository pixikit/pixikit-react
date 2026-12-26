'use client';

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode, type RefObject } from 'react';
import {
  originFor,
  useControlledOpen,
  useDismiss,
  usePortal,
  usePosition,
  usePresence,
  type Placement,
} from '@/lib/pixikit/layer';
import { ScrollArea } from '@/components/pixikit/scroll-area';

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
  /** Makes the row open a submenu of these entries beside it, on hover and with ArrowRight or Enter. The row shows a chevron and takes no shortcut or check. */
  items?: MenuEntry[];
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
    'inline-flex h-9 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-solid border-[var(--border)] bg-[var(--background)] px-3 font-[inherit] text-sm font-medium text-[color:var(--foreground)] outline-none transition-colors duration-150 hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[state=open]:bg-[var(--muted)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  panel:
    'z-[60] box-border max-w-[calc(100vw-1rem)] overflow-hidden rounded-xl border border-solid border-[var(--border)] bg-[var(--popover,var(--card))] text-sm text-[color:var(--popover-foreground,var(--foreground))] shadow-[0_12px_32px_-8px_rgb(0_0_0/0.18),0_2px_6px_-2px_rgb(0_0_0/0.08)] transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=open]:duration-[200ms] data-[state=closed]:pointer-events-none data-[state=closed]:opacity-0 data-[state=closed]:duration-[130ms] data-[state=closed]:[transform:scale(0.94)] motion-reduce:transition-none',
  header: 'border-b border-solid border-[var(--border)] px-3 py-2.5',
  scroll: 'max-h-[min(24rem,calc(100vh-1rem))]',
  list: 'relative box-border p-1',
  menu: 'outline-none',
  mark: 'pointer-events-none absolute inset-x-1 top-0 rounded-md bg-[var(--muted)] opacity-0 transition-opacity duration-150 data-[on=true]:opacity-100 data-[tone=danger]:bg-[color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_12%,transparent)] data-[glide=true]:transition-[opacity,transform,height,background-color] data-[glide=true]:duration-[220ms] data-[glide=true]:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:!transition-none',
  item: 'relative z-[1] flex min-h-8 w-full cursor-pointer select-none items-center gap-2 rounded-md border-0 bg-transparent px-2 py-1.5 text-left font-[inherit] text-sm text-[color:var(--foreground)] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)] aria-disabled:cursor-not-allowed aria-disabled:opacity-45 data-[tone=danger]:text-[color:color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_80%,var(--foreground))] [@media(pointer:coarse)]:min-h-11',
  icon: 'inline-flex size-4 shrink-0 items-center justify-center opacity-70 [&_svg]:size-4',
  text: 'min-w-0 flex-1 break-words',
  shortcut: 'ml-4 shrink-0 font-[inherit] text-xs tabular-nums tracking-wide text-[color:var(--muted-foreground)]',
  chevron: 'size-4 shrink-0 text-[color:var(--muted-foreground)] rtl:-scale-x-100',
  check: 'size-4 shrink-0',
  tick: '[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[on=true]:[stroke-dashoffset:0] motion-reduce:transition-none',
  group: 'px-2 pb-1 pt-2 text-xs font-medium text-[color:var(--muted-foreground)]',
  line: 'm-1 h-px bg-[var(--border)]',
};

const isItem = (entry: MenuEntry): entry is MenuItem => !('type' in entry);

type Start = { current: 'first' | 'last' | 'none' };

type Tree = {
  width: number;
  className?: string;
  /** Runs a chosen row and closes the whole menu when `closeOnSelect` is on. */
  choose: (item: MenuItem) => void;
  /** Closes the whole menu. */
  dismiss: () => void;
  rootPanel: RefObject<HTMLElement | null>;
  rootAnchor: RefObject<HTMLElement | null>;
};

type Sub = { id: string; open: boolean; placement: Placement; kick: number };

type MenuListProps = {
  items: MenuEntry[];
  id: string;
  labelledBy: string;
  /** Whether the list is open; it focuses its first or last row when it opens, as `start` says. */
  open: boolean;
  start: Start;
  /** Changes to ask an open list to move focus to its first row again. */
  kick?: number;
  tree: Tree;
  /** Set on a submenu: called for ArrowLeft, which closes it. */
  onBack?: () => void;
};

/** The rows of one menu level: highlight, keys, typeahead and the submenu a row may open. */
function MenuList({ items, id, labelledBy, open, start, kick = 0, tree, onBack }: MenuListProps) {
  const list = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const rows = useRef<(HTMLButtonElement | null)[]>([]);
  const typed = useRef({ text: '', at: 0 });
  const [active, setActive] = useState(-1);
  const [mark, setMark] = useState({ y: 0, h: 0, danger: false, on: false, glide: false });
  const [sub, setSub] = useState<Sub | null>(null);
  const subStart = useRef<Start['current']>('none') as Start;
  const subAnchor = useRef<HTMLElement | null>(null);
  const timer = useRef(0);
  const pending = useRef(-1);
  const hasIcons = items.some((entry) => isItem(entry) && entry.icon);
  const subIndex = sub ? items.findIndex((entry) => isItem(entry) && entry.id === sub.id) : -1;
  const subItem = subIndex >= 0 ? (items[subIndex] as MenuItem) : undefined;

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
    const box = scroller.current;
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
  }, [open, kick, start, enabled, activate, clear]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const stop = () => {
    window.clearTimeout(timer.current);
    timer.current = 0;
  };

  const openSub = (i: number, mode: 'first' | 'none') => {
    const entry = items[i];
    const el = rows.current[i];
    if (!entry || !isItem(entry) || !entry.items || entry.disabled || !el) return;
    subAnchor.current = el;
    subStart.current = mode;
    const rtl = list.current ? getComputedStyle(list.current).direction === 'rtl' : false;
    setSub((prev) =>
      prev && prev.id === entry.id && prev.open
        ? { ...prev, kick: mode === 'first' ? prev.kick + 1 : prev.kick }
        : { id: entry.id, open: true, placement: rtl ? 'left-start' : 'right-start', kick: 0 },
    );
  };

  const closeSub = (focusRow: boolean) => {
    stop();
    setSub((prev) => (prev?.open ? { ...prev, open: false } : prev));
    if (focusRow && subIndex >= 0) rows.current[subIndex]?.focus({ preventScroll: true });
  };

  const settle = () => {
    timer.current = 0;
    const i = pending.current;
    closeSub(false);
    if (i < 0) return;
    activate(i, false);
    openSub(i, 'none');
  };

  const hover = (i: number, entry: MenuItem) => {
    if (entry.disabled) return;
    if (sub?.open && sub.id !== entry.id) {
      pending.current = i;
      if (!timer.current) timer.current = window.setTimeout(settle, 150);
      return;
    }
    stop();
    if (active !== i) activate(i);
    if (entry.items && !(sub?.open && sub.id === entry.id)) {
      pending.current = i;
      timer.current = window.setTimeout(settle, 100);
    }
  };

  const choose = (item: MenuItem, event: MouseEvent<HTMLButtonElement>, i: number) => {
    if (item.disabled) return;
    if (item.items) {
      openSub(i, event.detail === 0 ? 'first' : 'none');
      return;
    }
    tree.choose(item);
  };

  const typeahead = (key: string, now: number) => {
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
    if ((event.target as HTMLElement).closest('[role="menu"]') !== list.current) return;
    const found = enabled();
    const at = found.indexOf(active);
    const rtl = list.current ? getComputedStyle(list.current).direction === 'rtl' : false;
    let next: number | undefined;
    if (event.key === 'ArrowDown') next = found[(at + 1) % found.length];
    else if (event.key === 'ArrowUp') next = found[at <= 0 ? found.length - 1 : at - 1];
    else if (event.key === 'Home') next = found[0];
    else if (event.key === 'End') next = found[found.length - 1];
    else if (event.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
      const entry = items[active];
      if (entry && isItem(entry) && entry.items && !entry.disabled) {
        event.preventDefault();
        openSub(active, 'first');
      }
      return;
    } else if (event.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
      if (!onBack) return;
      event.preventDefault();
      onBack();
      return;
    } else if (event.key === 'Tab') {
      tree.dismiss();
      return;
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && (event.key !== ' ' || typed.current.text)) {
      event.preventDefault();
      typeahead(event.key, event.timeStamp);
      return;
    } else return;
    event.preventDefault();
    if (next === undefined) return;
    if (sub?.open && next !== subIndex) closeSub(false);
    activate(next);
  };

  return (
    <ScrollArea className={S.scroll} viewportClassName={S.list} viewportRef={scroller}>
      <div
        ref={list}
        id={id}
        role="menu"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        onPointerLeave={() => {
          if (sub?.open) return;
          clear();
          list.current?.focus({ preventScroll: true });
        }}
        className={S.menu}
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
          const checkable = entry.items === undefined && entry.checked !== undefined;
          const nested = entry.items !== undefined;
          const expanded = nested && !!sub?.open && sub.id === entry.id;
          return (
            <button
              key={entry.id}
              ref={(node) => {
                rows.current[i] = node;
              }}
              id={`${id}-item-${i}`}
              type="button"
              role={checkable ? 'menuitemcheckbox' : 'menuitem'}
              aria-checked={checkable ? entry.checked : undefined}
              aria-haspopup={nested ? 'menu' : undefined}
              aria-expanded={nested ? expanded : undefined}
              aria-controls={expanded ? `${id}-sub-${i}` : undefined}
              aria-disabled={entry.disabled || undefined}
              tabIndex={-1}
              data-tone={entry.tone ?? 'default'}
              data-active={active === i}
              onClick={(event) => choose(entry, event, i)}
              onPointerMove={() => hover(i, entry)}
              onFocus={() => active !== i && activate(i, false)}
              className={S.item}
            >
              {hasIcons && (
                <span aria-hidden="true" className={S.icon}>
                  {entry.icon}
                </span>
              )}
              <span className={S.text}>{entry.label}</span>
              {!nested && entry.shortcut && <kbd className={S.shortcut}>{entry.shortcut}</kbd>}
              {nested && (
                <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={S.chevron}>
                  <path d="M6 3.5l4.5 4.5L6 12.5" />
                </svg>
              )}
              {checkable && (
                <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={S.check}>
                  <path d="M3.5 8.5l3 3 6-7" pathLength={1} data-on={entry.checked} className={S.tick} />
                </svg>
              )}
            </button>
          );
        })}
        {sub && subItem?.items && (
          <Submenu
            key={sub.id}
            id={`${id}-sub-${subIndex}`}
            labelledBy={`${id}-item-${subIndex}`}
            items={subItem.items}
            open={sub.open}
            placement={sub.placement}
            kick={sub.kick}
            anchor={subAnchor}
            start={subStart}
            tree={tree}
            onEnter={stop}
            onBack={() => closeSub(true)}
          />
        )}
      </div>
    </ScrollArea>
  );
}

type SubmenuProps = {
  items: MenuEntry[];
  id: string;
  labelledBy: string;
  open: boolean;
  placement: Placement;
  kick: number;
  anchor: RefObject<HTMLElement | null>;
  start: Start;
  tree: Tree;
  onEnter: () => void;
  onBack: () => void;
};

/** A menu level opened from a row, beside it, with the same highlight and motion as its parent. */
function Submenu({ items, id, labelledBy, open, placement, kick, anchor, start, tree, onEnter, onBack }: SubmenuProps) {
  const panel = useRef<HTMLDivElement>(null);
  const { mounted, state } = usePresence(open, 130);
  const pos = usePosition(anchor, panel, { open: mounted, placement, offset: 2 });
  // Escape closes this level only; a press outside closes the whole menu.
  useDismiss(open, onBack, [panel], { outside: false });
  const latest = useRef(tree);
  useEffect(() => {
    latest.current = tree;
  });
  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      const { rootPanel, rootAnchor, dismiss } = latest.current;
      if (target && (rootPanel.current?.contains(target) || rootAnchor.current?.contains(target))) return;
      dismiss();
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);
  if (!mounted) return null;
  return (
    <div
      ref={panel}
      data-slot="menu-panel"
      data-state={state}
      onPointerEnter={onEnter}
      className={[S.panel, tree.className].filter(Boolean).join(' ')}
      style={{ ...pos.style, width: tree.width, transformOrigin: originFor(pos.placement) }}
    >
      <MenuList items={items} id={id} labelledBy={labelledBy} open={open} start={start} kick={kick} tree={tree} onBack={onBack} />
    </div>
  );
}

/** An action menu on a trigger button. Arrow keys, Home, End and typing move the highlight, which slides between rows; Escape closes and returns focus to the trigger. A row with `items` opens a submenu. */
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
  const start = useRef<'first' | 'last' | 'none'>('none');
  const { mounted, state } = usePresence(open, 130);
  const place = usePortal(portal);
  const pos = usePosition(anchor, panel, { open: mounted, placement, offset });

  const close = () => {
    const current = document.activeElement;
    if (!current || current === document.body || panel.current?.contains(current)) anchor.current?.focus();
    setOpen(false);
  };
  useDismiss(open, close, [panel, anchor]);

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

  const tree: Tree = { width, className, choose: select, dismiss: close, rootPanel: panel, rootAnchor: anchor };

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
            <MenuList items={items} id={`${uid}-menu`} labelledBy={`${uid}-trigger`} open={open} start={start} tree={tree} />
          </div>
        ),
      )}
    </span>
  );
}
