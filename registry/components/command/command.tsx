'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Dialog } from '@/components/pixikit/dialog';
import { ScrollArea } from '@/components/pixikit/scroll-area';
import { Kbd } from '@/components/pixikit/kbd';
import { Spinner } from '@/components/pixikit/spinner';
import { useControlledOpen } from '@/lib/pixikit/layer';

export type CommandItem = {
  /** Names the item; unique in the list. */
  id: string;
  label: string;
  /** A second line under the label. */
  description?: string;
  /** A small icon before the label. */
  icon?: ReactNode;
  /** Keys shown as keycaps at the end of the row, joined with `+`, such as `mod+K`. */
  shortcut?: string;
  /** Extra words the default filter also matches. */
  keywords?: string[];
  disabled?: boolean;
  /** Called when the row is chosen. */
  onSelect: () => void;
};

export type CommandGroup = {
  /** A small heading for the group; leave it out for a group without one. */
  label?: string;
  items: CommandItem[];
};

export type CommandProps = {
  /** The groups of commands, in order, with a separator between them. */
  groups: CommandGroup[];
  /** The hint in the search box; it also names the box for screen readers. */
  placeholder?: string;
  /** What shows when nothing matches. */
  emptyText?: string;
  /** Shows a spinner row under the results. */
  loading?: boolean;
  /** Decides whether an item matches the query; the default is a case-insensitive match on the label and keywords. */
  filter?: (item: CommandItem, query: string) => boolean;
  /** The search text, when you hold the state. */
  value?: string;
  /** Called with the search text as it changes. */
  onValueChange?: (query: string) => void;
  className?: string;
};

export type CommandDialogProps = CommandProps & {
  /** Whether the dialog is open, when you hold the state. */
  open?: boolean;
  /** Called with the next open state. */
  onOpenChange?: (open: boolean) => void;
  /** A shortcut that toggles the dialog from anywhere, such as `mod+j`. */
  hotkey?: string;
};

const S = {
  root: 'box-border flex w-full flex-col overflow-hidden rounded-xl border border-solid border-[var(--border)] bg-[var(--popover,var(--card))] text-sm text-[color:var(--popover-foreground,var(--foreground))] shadow-[0_12px_32px_-8px_rgb(0_0_0/0.18),0_2px_6px_-2px_rgb(0_0_0/0.08)]',
  bar: 'flex h-12 shrink-0 items-center gap-2 border-b border-solid border-[var(--border)] px-3 text-[color:var(--muted-foreground)] transition-colors duration-150 focus-within:border-[var(--ring)] motion-reduce:transition-none',
  search: 'size-4 shrink-0',
  input: 'm-0 h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-[color:var(--foreground)] outline-none placeholder:text-[color:var(--muted-foreground)] [@media(pointer:coarse)]:text-[16px]',
  scroll: 'max-h-[min(20rem,60vh)]',
  list: 'relative box-border overscroll-contain p-1',
  mark: 'pointer-events-none absolute inset-x-1 top-0 rounded-md bg-[var(--muted)] opacity-0 transition-opacity duration-150 data-[on=true]:opacity-100 data-[glide=true]:transition-[opacity,transform,height] data-[glide=true]:duration-[220ms] data-[glide=true]:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:!transition-none',
  heading: 'px-2 pb-1 pt-2 text-xs font-medium text-[color:var(--muted-foreground)]',
  line: 'm-1 h-px bg-[var(--border)]',
  option: 'relative z-[1] flex min-h-9 w-full cursor-pointer select-none items-center gap-2 rounded-md px-2 py-1.5 text-start text-sm text-[color:var(--foreground)] aria-disabled:cursor-not-allowed aria-disabled:opacity-45 [@media(pointer:coarse)]:min-h-11',
  icon: 'inline-flex size-4 shrink-0 items-center justify-center opacity-70 [&_svg]:size-4',
  text: 'grid min-w-0 flex-1',
  label: 'min-w-0 break-words',
  description: 'min-w-0 break-words text-xs leading-4 text-[color:var(--muted-foreground)]',
  hit: 'bg-transparent font-semibold text-[color:var(--foreground)]',
  keys: 'ms-3 shrink-0',
  status: 'flex items-center justify-center gap-2 px-2 py-6 text-sm text-[color:var(--muted-foreground)] data-[row=true]:border-t data-[row=true]:border-solid data-[row=true]:border-[var(--border)] data-[row=true]:py-2.5',
  dialogBody: '-mx-5 -mt-4 [&>[data-slot=command]]:rounded-none [&>[data-slot=command]]:border-0 [&>[data-slot=command]]:shadow-none',
};

const defaultFilter = (item: CommandItem, query: string) => {
  const q = query.toLowerCase();
  return [item.label, ...(item.keywords ?? [])].some((text) => text.toLowerCase().includes(q));
};

function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  const at = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark className={S.hit}>{text.slice(at, at + q.length)}</mark>
      {text.slice(at + q.length)}
    </>
  );
}

/** A search box over a list of commands in groups. Typing filters and highlights the match; arrow keys, Home, End and Enter drive a highlight that slides between rows. */
export function Command({
  groups,
  placeholder = 'Search commands',
  emptyText = 'No results found',
  loading = false,
  filter = defaultFilter,
  value,
  onValueChange,
  className,
}: CommandProps) {
  const uid = useId();
  const listId = `${uid}-list`;
  const [inner, setInner] = useState('');
  const query = value ?? inner;
  const [activeId, setActiveId] = useState<string | null>(null);
  const [mark, setMark] = useState({ y: 0, h: 0, on: false, glide: false });
  const list = useRef<HTMLDivElement>(null);
  const rows = useRef<(HTMLDivElement | null)[]>([]);
  const lastKey = useRef('');

  const shown = useMemo(() => {
    const q = query.trim();
    return groups.map((group) => ({ ...group, items: q ? group.items.filter((item) => filter(item, q)) : group.items })).filter((group) => group.items.length > 0);
  }, [groups, query, filter]);
  const flat = shown.flatMap((group) => group.items);
  const key = flat.map((item) => item.id).join('\u0000');
  const found = flat.findIndex((item) => item.id === activeId && !item.disabled);
  const active = found >= 0 ? found : flat.findIndex((item) => !item.disabled);

  const move = useCallback((to: number) => {
    const next = flat[to];
    if (next) setActiveId(next.id);
  }, [flat]);

  useLayoutEffect(() => {
    const el = rows.current[active];
    if (!el) {
      setMark((prev) => (prev.on ? { ...prev, on: false, glide: false } : prev));
      return;
    }
    const same = lastKey.current === key;
    lastKey.current = key;
    setMark((prev) => ({ y: el.offsetTop, h: el.offsetHeight, on: true, glide: prev.on && same }));
    const box = list.current;
    if (!box) return;
    if (el.offsetTop < box.scrollTop + 4) box.scrollTop = Math.max(0, el.offsetTop - 4);
    else if (el.offsetTop + el.offsetHeight > box.scrollTop + box.clientHeight) {
      box.scrollTop = el.offsetTop + el.offsetHeight - box.clientHeight + 4;
    }
  }, [active, key]);

  const change = (next: string) => {
    if (value === undefined) setInner(next);
    onValueChange?.(next);
    setActiveId(null);
  };

  const enabled = flat.flatMap((item, i) => (item.disabled ? [] : [i]));

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    const at = enabled.indexOf(active);
    let next: number | undefined;
    if (event.key === 'ArrowDown') next = enabled[(at + 1) % enabled.length];
    else if (event.key === 'ArrowUp') next = enabled[at <= 0 ? enabled.length - 1 : at - 1];
    else if (event.key === 'Home') next = enabled[0];
    else if (event.key === 'End') next = enabled[enabled.length - 1];
    else if (event.key === 'Enter') {
      event.preventDefault();
      flat[active]?.onSelect();
      return;
    } else return;
    event.preventDefault();
    if (next !== undefined) move(next);
  };

  const starts = shown.map((_, gi) => shown.slice(0, gi).reduce((n, g) => n + g.items.length, 0));
  return (
    <div data-slot="command" className={[S.root, className].filter(Boolean).join(' ')}>
      <div className={S.bar}>
        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={S.search}>
          <circle cx="7" cy="7" r="4.25" />
          <path d="M10.25 10.25L13 13" />
        </svg>
        <input
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label={placeholder}
          aria-activedescendant={flat[active] ? `${uid}-option-${active}` : undefined}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder={placeholder}
          value={query}
          onChange={(event) => change(event.target.value)}
          onKeyDown={onKeyDown}
          className={S.input}
        />
      </div>
      <div hidden={flat.length === 0}>
        <ScrollArea className={S.scroll} viewportClassName={S.list} viewportRef={list}>
          <div id={listId} role="listbox" aria-label={placeholder}>
            <span aria-hidden="true" data-on={mark.on} data-glide={mark.glide} className={S.mark} style={{ height: mark.h, transform: `translateY(${mark.y}px)` }} />
            {shown.map((group, gi) => {
              const headingId = `${uid}-group-${gi}`;
              const options = group.items.map((item, ii) => {
                const i = starts[gi] + ii;
                return (
                  <div
                    key={item.id}
                    ref={(node) => {
                      rows.current[i] = node;
                    }}
                    id={`${uid}-option-${i}`}
                    role="option"
                    aria-selected={active === i}
                    aria-disabled={item.disabled || undefined}
                    onClick={() => !item.disabled && item.onSelect()}
                    onPointerMove={() => active !== i && !item.disabled && move(i)}
                    className={S.option}
                  >
                    {flat.some((entry) => entry.icon) && (
                      <span aria-hidden="true" data-slot="command-icon" className={S.icon}>
                        {item.icon}
                      </span>
                    )}
                    <span className={S.text}>
                      <span className={S.label}>
                        <Highlight text={item.label} query={query} />
                      </span>
                      {item.description && <span className={S.description}>{item.description}</span>}
                    </span>
                    {item.shortcut && (
                      <span aria-hidden="true" className={S.keys}>
                        <Kbd keys={item.shortcut.split('+')} />
                      </span>
                    )}
                  </div>
                );
              });
              return (
                <div key={`group-${gi}`}>
                  {gi > 0 && <div role="presentation" className={S.line} />}
                  {group.label ? (
                    <div role="group" aria-labelledby={headingId}>
                      <div id={headingId} role="presentation" className={S.heading}>
                        {group.label}
                      </div>
                      {options}
                    </div>
                  ) : (
                    options
                  )}
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </div>
      {loading && (
        <div role="status" data-row={flat.length > 0} className={S.status}>
          <Spinner size="sm" label="Loading" />
          <span aria-hidden="true">Loading</span>
        </div>
      )}
      {!loading && flat.length === 0 && (
        <div role="status" className={S.status}>
          {emptyText}
        </div>
      )}
    </div>
  );
}

const isApple = () => /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);

/** True when the keydown event matches a shortcut such as `mod+j`. */
function matches(event: globalThis.KeyboardEvent, hotkey: string) {
  const parts = hotkey.toLowerCase().split('+');
  const key = parts[parts.length - 1];
  const mods = parts.slice(0, -1);
  const mod = isApple() ? event.metaKey : event.ctrlKey;
  return (
    event.key.toLowerCase() === key &&
    mods.includes('mod') === mod &&
    mods.includes('shift') === event.shiftKey &&
    (mods.includes('alt') || mods.includes('option')) === event.altKey &&
    (isApple() ? event.ctrlKey : event.metaKey) === false
  );
}

/** The same search and command list inside a dialog, with an optional shortcut that opens and closes it from anywhere. Choosing a row runs it and closes the dialog. */
export function CommandDialog({ open: openProp, onOpenChange, hotkey, groups, placeholder = 'Search commands', ...rest }: CommandDialogProps) {
  const [open, setOpen] = useControlledOpen(openProp, undefined, onOpenChange);
  const body = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hotkey) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (!matches(event, hotkey)) return;
      event.preventDefault();
      setOpen(!open);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [hotkey, open, setOpen]);

  useEffect(() => {
    if (open) body.current?.closest('[role="dialog"]')?.setAttribute('aria-label', placeholder);
  });

  const wrapped = groups.map((group) => ({
    ...group,
    items: group.items.map((item) => ({
      ...item,
      onSelect: () => {
        item.onSelect();
        setOpen(false);
      },
    })),
  }));

  return (
    <Dialog open={open} onOpenChange={setOpen} size="lg" showClose={false}>
      <div ref={body} className={S.dialogBody}>
        <Command {...rest} groups={wrapped} placeholder={placeholder} />
      </div>
    </Dialog>
  );
}
