'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

export type LinkGridItem = {
  name: string;
  text: string;
  group: string;
  /** Picture in the card's chip. Defaults to nothing. */
  glyph?: ReactNode;
  /** Makes the name a link. */
  href?: string;
  /** Whether it starts connected. */
  connected?: boolean;
};

export type LinkGridProps = {
  /** The heading of the section. Leave empty for none. */
  heading?: string;
  /** The line under the heading. Leave empty for none. */
  lead?: string;
  /** The integrations, one card each; the filter chips come from their groups. */
  items?: LinkGridItem[];
  /** Label of the chip that shows every group. */
  allLabel?: string;
  /** Placeholder and label of the search field. */
  searchPlaceholder?: string;
  /** Shown when nothing matches. */
  emptyText?: string;
  /** Label of the button on a card that is not connected. */
  connectLabel?: string;
  /** Label of the button on a card that is connected. */
  connectedLabel?: string;
  /** The line that announces the result count; {n} is the number. */
  countLabel?: string;
  /** Show the search field. */
  searchable?: boolean;
  /** Columns in a wide container. */
  columns?: 2 | 3 | 4;
  /** Called with the card's name and its new state when a button is pressed. */
  onConnectChange?: (name: string, connected: boolean) => void;
  className?: string;
};

const S = {
  root: '@container relative block w-full min-w-0 text-[color:var(--foreground)]',
  inner: 'mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-14 @[720px]:gap-10 @[720px]:px-8 @[720px]:py-20',
  head: 'mx-auto flex max-w-2xl flex-col items-center gap-3 text-center',
  title: 'm-0 text-balance text-3xl font-semibold tracking-tight @[720px]:text-4xl',
  lead: 'm-0 text-pretty text-base text-[color:var(--muted-foreground)]',
  bar: 'flex flex-col gap-3 @[720px]:flex-row @[720px]:items-center @[720px]:justify-between',
  chips:
    'relative flex flex-wrap gap-1 self-start rounded-xl border border-solid border-[var(--border)] bg-[var(--card)] [--field:var(--background)] p-1',
  marker:
    'pointer-events-none absolute left-0 top-0 rounded-lg bg-[color-mix(in_oklab,var(--primary)_12%,var(--background))] opacity-0 shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--primary)_30%,var(--border))] data-[ready=true]:opacity-100 data-[ready=true]:transition-[transform,width,height] data-[ready=true]:duration-300 data-[ready=true]:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:!transition-none',
  chip: 'relative z-[1] cursor-pointer rounded-lg border-0 bg-transparent px-3 py-1.5 font-[inherit] text-sm font-medium text-[color:var(--muted-foreground)] outline-none transition-colors duration-200 hover:text-[color:var(--foreground)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[active=true]:text-[color:var(--primary)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  tools: 'flex items-center gap-3',
  field: 'relative flex min-w-0 flex-1 items-center @[720px]:w-64 @[720px]:flex-none',
  glass: 'pointer-events-none absolute left-3 size-4 text-[color:var(--muted-foreground)] [fill:none] [stroke:currentColor] [stroke-width:2] [stroke-linecap:round]',
  input:
    'h-9 w-full min-w-0 rounded-lg border border-solid border-[var(--border)] bg-[var(--field,var(--card))] pl-9 pr-3 font-[inherit] text-sm text-[color:var(--foreground)] outline-none placeholder:text-[color:var(--muted-foreground)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] [@media(pointer:coarse)]:min-h-11',
  count: 'm-0 shrink-0 whitespace-nowrap text-sm tabular-nums text-[color:var(--muted-foreground)]',
  grid: 'relative grid grid-cols-1 gap-3 @[480px]:grid-cols-2 @[768px]:grid-cols-[repeat(var(--lg-cols),minmax(0,1fr))]',
  card: 'relative flex flex-col gap-3 rounded-xl border border-solid border-[var(--border)] bg-[var(--card)] [--field:var(--background)] p-4 transition-[background-color,border-color] duration-300 hover:border-[color-mix(in_oklab,var(--foreground)_22%,var(--border))] data-[on=true]:bg-[color-mix(in_oklab,var(--primary)_5%,var(--card))] data-[leaving=true]:pointer-events-none data-[leaving=true]:absolute motion-reduce:transition-none',
  trace: 'pointer-events-none absolute inset-0 size-full overflow-visible',
  line: '[width:calc(100%_-_1.5px)] [height:calc(100%_-_1.5px)] [fill:none] [stroke:var(--primary)] [stroke-width:1.5] [stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] data-[on=true]:[stroke-dashoffset:0] motion-reduce:!transition-none',
  top: 'flex min-w-0 items-center gap-3',
  glyph:
    'inline-flex size-10 shrink-0 items-center justify-center rounded-lg border border-solid border-[var(--border)] bg-[var(--background)] text-[color:var(--foreground)] transition-colors duration-300 data-[on=true]:text-[color:var(--primary)] [&>svg]:size-5 motion-reduce:transition-none',
  body: 'flex min-w-0 flex-col',
  name: '[overflow-wrap:anywhere] rounded-sm text-sm font-medium text-[color:var(--foreground)] no-underline outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
  text: 'm-0 text-pretty text-sm text-[color:var(--muted-foreground)]',
  foot: 'flex items-center justify-between gap-2',
  group: 'text-xs text-[color:var(--muted-foreground)]',
  button:
    'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-solid border-[var(--border)] bg-[var(--background)] px-3 font-[inherit] text-sm font-medium text-[color:var(--foreground)] outline-none transition-[background-color,border-color,color] duration-300 hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[on=true]:border-[color-mix(in_oklab,var(--primary)_35%,var(--border))] data-[on=true]:bg-[color-mix(in_oklab,var(--primary)_12%,var(--background))] data-[on=true]:text-[color:var(--primary)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  mark: 'size-4 shrink-0 overflow-visible [fill:none] [stroke:currentColor] [stroke-width:2] [stroke-linecap:round] [stroke-linejoin:round]',
  plus: 'origin-[12px_12px] transition-[opacity,transform] duration-300 data-[on=true]:rotate-90 data-[on=true]:scale-50 data-[on=true]:opacity-0 motion-reduce:transition-none',
  tick: '[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-300 data-[on=true]:[stroke-dashoffset:0] data-[on=true]:delay-100 motion-reduce:transition-none',
  labels: 'grid',
  label: 'col-start-1 row-start-1 transition-[opacity,transform] duration-200 data-[show=false]:translate-y-1 data-[show=false]:opacity-0 motion-reduce:transition-none',
  empty: 'col-span-full flex min-h-40 items-center justify-center rounded-xl border border-dashed border-[var(--border)] p-8 text-sm text-[color:var(--muted-foreground)]',
  hidden: 'absolute -m-px size-px overflow-hidden whitespace-nowrap border-0 p-0 [clip:rect(0,0,0,0)]',
};

type Box = { x: number; y: number };

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const QUERY = '(prefers-reduced-motion: reduce)';

const subscribeCalm = (notify: () => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};
const readCalm = () => window.matchMedia(QUERY).matches;
const readCalmOnServer = () => false;

const glyph = (children: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const DEFAULT_ITEMS: LinkGridItem[] = [
  {
    name: 'Murmur',
    text: 'Send updates to a team channel.',
    group: 'Chat',
    connected: true,
    glyph: glyph(
      <>
        <circle cx="12" cy="12" r="8" />
        <path d="M8 12h.01M12 12h.01M16 12h.01" />
      </>,
    ),
  },
  {
    name: 'Nestwire',
    text: 'Post new orders to a shared inbox.',
    group: 'Chat',
    glyph: glyph(
      <>
        <path d="M4 8l8-4 8 4-8 4z" />
        <path d="M4 12l8 4 8-4" />
      </>,
    ),
  },
  {
    name: 'Quillchat',
    text: 'Reply to customers from one thread.',
    group: 'Chat',
    glyph: glyph(
      <>
        <rect x="4" y="5" width="16" height="11" rx="3" />
        <path d="M9 20l3-4" />
      </>,
    ),
  },
  {
    name: 'Cratebox',
    text: 'Keep exports and uploads in one place.',
    group: 'Storage',
    glyph: glyph(
      <>
        <rect x="4" y="6" width="16" height="13" rx="2" />
        <path d="M4 11h16M10 15h4" />
      </>,
    ),
  },
  {
    name: 'Driftvault',
    text: 'Back up files on a schedule.',
    group: 'Storage',
    connected: true,
    glyph: glyph(
      <>
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="3" />
      </>,
    ),
  },
  {
    name: 'Shelfmark',
    text: 'Sync folders with your workspace.',
    group: 'Storage',
    glyph: glyph(
      <>
        <path d="M5 5h14M5 12h14M5 19h14" />
        <circle cx="9" cy="12" r="1.5" />
      </>,
    ),
  },
  {
    name: 'Tallypay',
    text: 'Take card payments at checkout.',
    group: 'Payments',
    glyph: glyph(
      <>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 8v8M9.5 10.5h5" />
      </>,
    ),
  },
  {
    name: 'Coinloft',
    text: 'Send invoices and track what is paid.',
    group: 'Payments',
    glyph: glyph(
      <>
        <rect x="3" y="7" width="18" height="12" rx="3" />
        <path d="M3 11h18" />
      </>,
    ),
  },
  {
    name: 'Petalpay',
    text: 'Split payouts between sellers.',
    group: 'Payments',
    glyph: glyph(
      <>
        <path d="M12 4c4 3 4 9 0 16-4-7-4-13 0-16z" />
        <path d="M5 12h14" />
      </>,
    ),
  },
  {
    name: 'Gaugely',
    text: 'Watch key numbers on one dial.',
    group: 'Analytics',
    glyph: glyph(
      <>
        <path d="M4 17a8 8 0 0 1 16 0" />
        <path d="M12 17l4-5" />
      </>,
    ),
  },
  {
    name: 'Trailscope',
    text: 'Follow a visitor from first click to sale.',
    group: 'Analytics',
    glyph: glyph(
      <>
        <path d="M4 18l5-6 4 3 7-9" />
        <circle cx="20" cy="6" r="1.5" />
      </>,
    ),
  },
  {
    name: 'Quartzmetrics',
    text: 'Share weekly reports with the team.',
    group: 'Analytics',
    glyph: glyph(
      <>
        <path d="M12 3l8 6-3 11H7L4 9z" />
        <path d="M12 3v17" />
      </>,
    ),
  },
];

const filterItems = (items: LinkGridItem[], group: string, query: string) => {
  const needle = query.trim().toLowerCase();
  return items.filter(
    (item) =>
      (!group || item.group === group) &&
      (!needle || item.name.toLowerCase().includes(needle) || item.text.toLowerCase().includes(needle)),
  );
};

/** An integrations directory: filter chips and a search field over a grid of cards that shuffle into place. */
export function LinkGrid({
  heading = 'Works with the tools you already use',
  lead = 'Pick a group or search, then connect what you need.',
  items = DEFAULT_ITEMS,
  allLabel = 'All',
  searchPlaceholder = 'Search integrations',
  emptyText = 'No integration matches',
  connectLabel = 'Connect',
  connectedLabel = 'Connected',
  countLabel = '{n} integrations',
  searchable = true,
  columns = 3,
  onConnectChange,
  className,
}: LinkGridProps) {
  const calm = useSyncExternalStore(subscribeCalm, readCalm, readCalmOnServer);
  const [group, setGroup] = useState('');
  const [query, setQuery] = useState('');
  const [leaving, setLeaving] = useState<string[]>([]);
  const [conn, setConn] = useState<Record<string, boolean>>({});

  const gridEl = useRef<HTMLDivElement>(null);
  const chipsEl = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const chipEls = useRef<(HTMLButtonElement | null)[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const cards = useRef(new Map<string, HTMLElement>());
  const spots = useRef(new Map<string, Box>());
  const exiting = useRef(new Map<string, Animation>());
  const ready = useRef(false);

  const groups = Array.from(new Set(items.map((item) => item.group)));
  const tabs = ['', ...groups];
  const active = groups.includes(group) ? group : '';
  const visible = filterItems(items, active, query);
  const visibleNames = new Set(visible.map((item) => item.name));
  const rendered = items.filter((item) => visibleNames.has(item.name) || leaving.includes(item.name));
  const activeIndex = tabs.indexOf(active);
  const key = `${visible.map((item) => item.name).join('\u0001')}|${leaving.join('\u0001')}`;
  const isOn = (item: LinkGridItem) => conn[item.name] ?? item.connected ?? false;

  const change = (nextGroup: string, nextQuery: string) => {
    if (!calm) {
      const next = new Set(filterItems(items, nextGroup, nextQuery).map((item) => item.name));
      const gone = visible.filter((item) => !next.has(item.name)).map((item) => item.name);
      setLeaving((prev) => Array.from(new Set([...prev.filter((name) => !next.has(name)), ...gone])));
    }
    setGroup(nextGroup);
    setQuery(nextQuery);
  };

  const toggle = (item: LinkGridItem) => {
    const next = !isOn(item);
    setConn((prev) => ({ ...prev, [item.name]: next }));
    onConnectChange?.(item.name, next);
  };

  const onChipKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = tabs.length - 1;
    let next = index;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = index === last ? 0 : index + 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = index === 0 ? last : index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    else return;
    event.preventDefault();
    change(tabs[next], query);
    chipEls.current[next]?.focus();
  };

  const onRootKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== '/' || !searchable) return;
    const target = event.target as HTMLElement;
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;
    event.preventDefault();
    input.current?.focus();
  };

  useLayoutEffect(() => {
    const el = marker.current;
    const chip = chipEls.current[activeIndex];
    if (!el || !chip) return;
    const place = () => {
      el.style.width = `${chip.offsetWidth}px`;
      el.style.height = `${chip.offsetHeight}px`;
      el.style.transform = `translate(${chip.offsetLeft}px, ${chip.offsetTop}px)`;
    };
    place();
    const frame = requestAnimationFrame(() => el.setAttribute('data-ready', 'true'));
    const observer = new ResizeObserver(place);
    if (chipsEl.current) observer.observe(chipsEl.current);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [activeIndex, tabs.length]);

  useLayoutEffect(() => {
    const before = spots.current;
    const after = new Map<string, Box>();
    let entering = 0;
    cards.current.forEach((el, name) => {
      if (el.dataset.leaving === 'true') {
        if (calm || exiting.current.has(name)) return;
        const spot = before.get(name);
        if (spot) {
          el.style.left = `${spot.x}px`;
          el.style.top = `${spot.y}px`;
          el.style.width = `${el.dataset.w}px`;
          el.style.height = `${el.dataset.h}px`;
        }
        const exit = el.animate(
          [
            { opacity: 1, transform: 'scale(1)' },
            { opacity: 0, transform: 'scale(0.94)' },
          ],
          { duration: 220, easing: EASE, fill: 'forwards' },
        );
        exiting.current.set(name, exit);
        exit.onfinish = () => {
          exiting.current.delete(name);
          setLeaving((prev) => prev.filter((item) => item !== name));
        };
        return;
      }
      exiting.current.get(name)?.cancel();
      exiting.current.delete(name);
      el.style.left = '';
      el.style.top = '';
      el.style.width = '';
      el.style.height = '';
      el.dataset.w = String(el.offsetWidth);
      el.dataset.h = String(el.offsetHeight);
      const here = { x: el.offsetLeft, y: el.offsetTop };
      after.set(name, here);
      if (calm || !ready.current) return;
      const was = before.get(name);
      if (!was) {
        el.animate(
          [
            { opacity: 0, transform: 'scale(0.94)' },
            { opacity: 1, transform: 'scale(1)' },
          ],
          { duration: 320, delay: Math.min(entering, 8) * 30, easing: EASE, fill: 'backwards' },
        );
        entering += 1;
      } else if (was.x !== here.x || was.y !== here.y) {
        el.animate(
          [{ transform: `translate(${was.x - here.x}px, ${was.y - here.y}px)` }, { transform: 'translate(0, 0)' }],
          { duration: 380, easing: EASE },
        );
      }
    });
    spots.current = after;
    ready.current = true;
  }, [key, calm]);

  useEffect(() => {
    const el = gridEl.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      const next = new Map<string, Box>();
      cards.current.forEach((card, name) => {
        if (card.dataset.leaving === 'true') return;
        card.dataset.w = String(card.offsetWidth);
        card.dataset.h = String(card.offsetHeight);
        next.set(name, { x: card.offsetLeft, y: card.offsetTop });
      });
      spots.current = next;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      data-slot="integrations-link-grid"
      className={[S.root, className].filter(Boolean).join(' ')}
      onKeyDown={onRootKey}
    >
      <div className={S.inner}>
        {heading || lead ? (
          <div className={S.head}>
            {heading ? <h2 className={S.title}>{heading}</h2> : null}
            {lead ? <p className={S.lead}>{lead}</p> : null}
          </div>
        ) : null}
        <div className={S.bar}>
          <div ref={chipsEl} role="radiogroup" aria-label={heading || allLabel} className={S.chips}>
            <span ref={marker} aria-hidden="true" className={S.marker} />
            {tabs.map((tab, index) => (
              <button
                key={tab || '\u0000all'}
                ref={(el) => {
                  chipEls.current[index] = el;
                }}
                type="button"
                role="radio"
                aria-checked={index === activeIndex}
                tabIndex={index === activeIndex ? 0 : -1}
                data-active={index === activeIndex}
                className={S.chip}
                onClick={() => change(tab, query)}
                onKeyDown={(event) => onChipKey(event, index)}
              >
                {tab || allLabel}
              </button>
            ))}
          </div>
          <div className={S.tools}>
            {searchable ? (
              <div role="search" className={S.field}>
                <svg viewBox="0 0 24 24" aria-hidden="true" className={S.glass}>
                  <circle cx="11" cy="11" r="6.5" />
                  <path d="M16 16l4 4" />
                </svg>
                <input
                  ref={input}
                  type="text"
                  value={query}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  autoComplete="off"
                  spellCheck={false}
                  className={S.input}
                  onChange={(event) => change(active, event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape' && query) {
                      event.preventDefault();
                      event.stopPropagation();
                      change(active, '');
                    }
                  }}
                />
              </div>
            ) : null}
            <p role="status" aria-live="polite" className={S.count}>
              {countLabel.replace('{n}', String(visible.length))}
            </p>
          </div>
        </div>
        <div ref={gridEl} className={S.grid} style={{ '--lg-cols': columns } as CSSProperties}>
          {rendered.map((item) => {
            const on = isOn(item);
            const gone = !visibleNames.has(item.name);
            return (
              <div
                key={item.name}
                ref={(el) => {
                  if (el) cards.current.set(item.name, el);
                  else cards.current.delete(item.name);
                }}
                data-on={on}
                data-leaving={gone}
                aria-hidden={gone || undefined}
                className={S.card}
              >
                <svg aria-hidden="true" className={S.trace}>
                  <rect x={0.75} y={0.75} rx={11.25} pathLength={1} data-on={on} className={S.line} />
                </svg>
                <div className={S.top}>
                  <span data-on={on} className={S.glyph}>
                    {item.glyph}
                  </span>
                  <div className={S.body}>
                    {item.href ? (
                      <a href={item.href} className={S.name}>
                        {item.name}
                      </a>
                    ) : (
                      <span className={S.name}>{item.name}</span>
                    )}
                    <p className={S.text}>{item.text}</p>
                  </div>
                </div>
                <div className={S.foot}>
                  <span className={S.group}>{item.group}</span>
                  <button type="button" data-on={on} className={S.button} onClick={() => toggle(item)} tabIndex={gone ? -1 : undefined}>
                    <svg viewBox="0 0 24 24" aria-hidden="true" className={S.mark}>
                      <path d="M12 5v14M5 12h14" data-on={on} className={S.plus} />
                      <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} data-on={on} className={S.tick} />
                    </svg>
                    <span className={S.labels}>
                      <span data-show={!on} aria-hidden={on} className={S.label}>
                        {connectLabel}
                      </span>
                      <span data-show={on} aria-hidden={!on} className={S.label}>
                        {connectedLabel}
                      </span>
                    </span>
                    <span className={S.hidden}>{item.name}</span>
                  </button>
                </div>
              </div>
            );
          })}
          {visible.length === 0 ? <p className={S.empty}>{emptyText}</p> : null}
        </div>
      </div>
    </div>
  );
}
