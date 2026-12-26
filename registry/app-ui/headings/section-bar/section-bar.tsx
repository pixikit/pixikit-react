'use client';

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent, type ReactNode } from 'react';

export type SectionTab = {
  /** What `tab` and `onTabChange` name the tab by. */
  id: string;
  label: string;
  /** A quiet number after the label. */
  count?: number;
};

export type SectionBarProps = {
  /** The heading text. */
  title?: string;
  /** A line of quiet text under the title. */
  description?: string;
  /** A quiet number after the title; it rolls when it changes. */
  count?: number;
  /** A small label after the title. */
  badge?: string;
  /** Buttons or links on the right side. */
  actions?: ReactNode;
  /** Tabs under the title, or on its row. */
  tabs?: SectionTab[];
  /** The open tab's id, when you hold the state. */
  tab?: string;
  /** The tab open at first, when the bar holds the state. */
  defaultTab?: string;
  /** Called with the id of the tab the user opens. */
  onTabChange?: (id: string) => void;
  /** `below` puts the tabs under the title, `inline` on the title's row. */
  tabsPlacement?: 'below' | 'inline';
  /** Shows a search field; it folds into an icon when the bar is narrow. */
  search?: boolean;
  /** The search text, when you hold the state. */
  searchValue?: string;
  /** Called with the search text as it changes. */
  onSearchChange?: (value: string) => void;
  /** Placeholder, and the name screen readers read for the field. */
  searchPlaceholder?: string;
  /** Draws a line along the bottom edge. */
  divider?: boolean;
  /** `card` pads the bar and boxes it, for the heading of a card. */
  surface?: 'plain' | 'card';
  /** Which heading element the title is: h2, h3 or h4. */
  level?: 2 | 3 | 4;
  className?: string;
};

const S = {
  root: 'relative box-border flex w-full min-w-0 flex-col gap-3 text-[color:var(--foreground)] data-[surface=card]:rounded-xl data-[surface=card]:border data-[surface=card]:border-solid data-[surface=card]:border-[var(--border)] data-[surface=card]:bg-[var(--card)] data-[surface=card]:[--field:var(--background)] data-[surface=card]:p-4 data-[surface=plain]:data-[divider=true]:border-b data-[surface=plain]:data-[divider=true]:border-solid data-[surface=plain]:data-[divider=true]:border-b-[var(--border)] data-[surface=plain]:data-[divider=true]:pb-3 data-[surface=plain]:data-[divider=true]:data-[tabs=below]:pb-0',
  row: 'flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3',
  head: 'flex min-w-0 flex-[1_1_14rem] flex-col gap-0.5',
  line: 'flex min-w-0 items-center gap-2',
  title: 'm-0 min-w-0 truncate text-base font-semibold leading-6 tracking-tight',
  count:
    'relative inline-flex h-5 shrink-0 items-center overflow-hidden text-sm tabular-nums leading-5 text-[color:var(--muted-foreground)]',
  badge:
    'inline-flex h-5 shrink-0 items-center rounded-full border border-solid border-[var(--border)] bg-[var(--muted)] px-2 text-xs font-medium leading-none text-[color:var(--muted-foreground)]',
  description: 'm-0 text-sm leading-5 text-[color:var(--muted-foreground)]',
  tools: 'flex min-w-0 shrink-0 flex-wrap items-center gap-2 data-[narrow=true]:w-full data-[narrow=true]:shrink',
  search:
    'relative h-8 max-w-full overflow-hidden rounded-md border border-solid border-[var(--border)] bg-[var(--field,var(--card))] text-[color:var(--muted-foreground)] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-within:ring-2 focus-within:ring-[var(--ring)] data-[compact=true]:w-8 data-[compact=false]:w-56 data-[narrow=true]:data-[compact=false]:flex-1 data-[narrow=true]:data-[compact=false]:basis-40 motion-reduce:transition-none',
  glass: 'pointer-events-none absolute left-2 top-1/2 -translate-y-1/2',
  field:
    'absolute inset-0 box-border h-full w-full border-0 bg-transparent py-0 pl-8 pr-2 font-[inherit] text-sm text-[color:var(--foreground)] outline-none placeholder:text-[color:var(--muted-foreground)] data-[compact=true]:cursor-pointer data-[compact=true]:text-transparent data-[compact=true]:placeholder:text-transparent [&::-webkit-search-cancel-button]:hidden',
  strip:
    'relative min-w-0 overflow-x-auto [scrollbar-width:none] data-[line=true]:shadow-[inset_0_-1px_0_var(--border)] data-[tabs=below]:data-[divider=true]:-mb-px data-[tabs=inline]:flex-[0_1_auto] [&::-webkit-scrollbar]:hidden',
  list: 'relative inline-flex min-w-full items-stretch gap-5 align-top',
  mark: 'pointer-events-none absolute left-0 top-0 rounded-full bg-[var(--foreground)] motion-reduce:!transition-none',
  tab: 'relative z-[1] inline-flex h-10 shrink-0 cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-sm border-0 bg-transparent px-0.5 font-[inherit] text-sm font-medium text-[color:var(--muted-foreground)] outline-none transition-colors duration-200 hover:text-[color:var(--foreground)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)] data-[active=true]:text-[color:var(--foreground)] motion-reduce:transition-none',
  quiet: 'text-xs font-normal tabular-nums text-[color:var(--muted-foreground)]',
};

const NARROW = 520;
const LINE = 2;
const SMOOTH = 'cubic-bezier(0.22, 1, 0.36, 1)';

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Box = { x: number; w: number; y: number };

/** A number that rolls up or down when it changes. */
function Roll({ value, className }: { value: number; className: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef(value);
  useEffect(() => {
    const before = last.current;
    last.current = value;
    if (before === value || calm()) return;
    const from = value > before ? 70 : -70;
    ref.current?.animate(
      [
        { transform: `translateY(${from}%)`, opacity: 0 },
        { transform: 'translateY(0)', opacity: 1 },
      ],
      { duration: 320, easing: SMOOTH },
    );
  }, [value]);
  return (
    <span className={className}>
      <span ref={ref}>{value}</span>
    </span>
  );
}

/** The heading of a section or card: title, count, badge, tabs with a sliding marker, a search that folds to an icon, and actions that wrap when the bar is narrow. */
export function SectionBar({
  title = 'Members',
  description,
  count,
  badge,
  actions,
  tabs,
  tab,
  defaultTab,
  onTabChange,
  tabsPlacement = 'below',
  search = false,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search',
  divider = false,
  surface = 'plain',
  level = 2,
  className,
}: SectionBarProps) {
  const Heading = `h${level}` as 'h2';
  const root = useRef<HTMLElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const [narrow, setNarrow] = useState(false);
  const [inner, setInner] = useState(defaultTab ?? tabs?.[0]?.id);
  const [typed, setTyped] = useState('');
  const [focused, setFocused] = useState(false);
  const [box, setBox] = useState<Box | null>(null);
  const [moving, setMoving] = useState(false);

  const all = tabs ?? [];
  const wanted = tab ?? inner;
  const index = Math.max(0, all.findIndex((item) => item.id === wanted));
  const open = all[index]?.id;
  const placement = tabsPlacement === 'inline' && !narrow ? 'inline' : 'below';
  const text = searchValue ?? typed;
  const compact = narrow && !focused && text === '';
  const shape = all.map((item) => `${item.id}:${item.label}:${item.count ?? ''}`).join('\u0001');

  const measure = useCallback(() => {
    const el = items.current[index];
    if (!el) return;
    const next = { x: el.offsetLeft, w: el.offsetWidth, y: el.offsetTop + el.offsetHeight - LINE };
    setBox((prev) => (prev && prev.x === next.x && prev.w === next.w && prev.y === next.y ? prev : next));
  }, [index]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setNarrow(el.clientWidth < NARROW));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    measure();
    const el = list.current;
    if (!el) return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    // The first placement must not animate.
    const frame = requestAnimationFrame(() => setMoving(true));
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [measure, shape, placement]);

  useEffect(() => {
    const el = items.current[index];
    const outer = strip.current;
    if (!el || !outer) return;
    const left = el.offsetLeft - 24;
    const right = el.offsetLeft + el.offsetWidth + 24;
    const to = left < outer.scrollLeft ? left : right > outer.scrollLeft + outer.clientWidth ? right - outer.clientWidth : null;
    if (to !== null) outer.scrollTo({ left: to, behavior: calm() ? 'auto' : 'smooth' });
  }, [index]);

  const pick = (id: string) => {
    if (id === open) return;
    if (tab === undefined) setInner(id);
    onTabChange?.(id);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    const edge = event.key === 'Home' ? 0 : event.key === 'End' ? all.length - 1 : -1;
    if (!step && edge < 0) return;
    event.preventDefault();
    const next = edge >= 0 ? edge : (index + step + all.length) % all.length;
    pick(all[next].id);
    items.current[next]?.focus();
  };

  const onType = (event: ChangeEvent<HTMLInputElement>) => {
    if (searchValue === undefined) setTyped(event.target.value);
    onSearchChange?.(event.target.value);
  };

  const onFieldKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Escape') return;
    if (text !== '') {
      if (searchValue === undefined) setTyped('');
      onSearchChange?.('');
    } else event.currentTarget.blur();
  };

  const strap = tabs && tabs.length > 0 && (
    <div
      ref={strip}
      data-tabs={placement}
      data-divider={divider}
      data-line={!divider && placement === 'below'}
      className={S.strip}
    >
      <div ref={list} role="tablist" aria-label={`${title} sections`} onKeyDown={onKeyDown} className={S.list}>
        <span
          aria-hidden="true"
          className={S.mark}
          style={{
            width: box?.w ?? 0,
            height: LINE,
            transform: `translate(${box?.x ?? 0}px, ${box?.y ?? 0}px)`,
            opacity: box ? 1 : 0,
            transition: moving ? `transform 320ms ${SMOOTH}, width 320ms ${SMOOTH}` : 'none',
          }}
        />
        {all.map((item, i) => (
          <button
            key={item.id}
            ref={(node) => {
              items.current[i] = node;
            }}
            type="button"
            role="tab"
            aria-selected={i === index}
            tabIndex={i === index ? 0 : -1}
            data-active={i === index}
            onClick={() => pick(item.id)}
            className={S.tab}
          >
            {item.label}
            {item.count !== undefined && <Roll value={item.count} className={S.quiet} />}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <header
      ref={root}
      data-slot="section-bar"
      data-surface={surface}
      data-divider={divider}
      data-tabs={strap ? placement : 'none'}
      className={[S.root, className].filter(Boolean).join(' ')}
    >
      <div className={S.row}>
        <div className={S.head}>
          <div className={S.line}>
            <Heading className={S.title}>{title}</Heading>
            {count !== undefined && <Roll value={count} className={S.count} />}
            {badge && <span className={S.badge}>{badge}</span>}
          </div>
          {description && <p className={S.description}>{description}</p>}
        </div>
        {placement === 'inline' && strap}
        {(search || actions) && (
          <div data-narrow={narrow} className={S.tools}>
            {search && (
              <div data-compact={compact} data-narrow={narrow} className={S.search}>
                <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" width="16" height="16" className={S.glass}>
                  <circle cx="7" cy="7" r="4.25" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M10.25 10.25L13 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                <input
                  type="search"
                  aria-label={searchPlaceholder}
                  placeholder={searchPlaceholder}
                  value={text}
                  data-compact={compact}
                  onChange={onType}
                  onKeyDown={onFieldKey}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  className={S.field}
                />
              </div>
            )}
            {actions}
          </div>
        )}
      </div>
      {placement === 'below' && strap}
    </header>
  );
}
