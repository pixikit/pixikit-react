'use client';

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { Menu, type MenuEntry, type MenuItem } from '@/components/pixikit/menu';
import { Sheet } from '@/components/pixikit/sheet';
import { Tooltip } from '@/components/pixikit/tooltip';

export type RailNavItem = {
  /** What `current` and `onNavigate` name the item by. */
  id: string;
  label: string;
  /** Where the link points; a plain click still calls `onNavigate`. */
  href?: string;
  /** A small icon; without one the first letter of the label is shown. */
  icon?: ReactNode;
  /** A number shown as a badge. */
  count?: number;
};

export type RailGroupItem = {
  id: string;
  label: string;
  href?: string;
  /** The letter shown in the item's chip. Default: the first letter of the label. */
  initial?: string;
};

export type RailGroup = {
  /** The heading of the list. */
  title: string;
  items: RailGroupItem[];
};

export type RailUser = {
  name: string;
  /** A second line under the name, such as a role or a handle. */
  detail?: string;
  /** An image address; without one the initials are shown. */
  avatar?: string;
};

export type RailShellProps = {
  /** The main links, in order. */
  nav: RailNavItem[];
  /** Secondary labelled lists under the main links, such as teams. */
  groups?: RailGroup[];
  /** The id of the current page, when you hold the state. */
  current?: string;
  /** The id of the current page at first, when the shell holds the state. */
  defaultCurrent?: string;
  /** Called with the id of the item the user picks. */
  onNavigate?: (id: string) => void;
  /** The logo or name at the top of the sidebar. Put the mark first: it is what stays when the sidebar narrows. */
  brand?: ReactNode;
  /** The signed-in person. */
  user?: RailUser;
  /** The rows of the menu the user block opens. */
  userMenu?: MenuEntry[];
  /** Shows a search button with its shortcut hint. */
  search?: boolean;
  /** Called when the search button is pressed or Cmd or Ctrl plus K is used inside the shell. */
  onSearch?: () => void;
  /** Extra controls next to the search, such as a notifications button. */
  actions?: ReactNode;
  /** The page. */
  children?: ReactNode;
  /** Keeps the mobile drawer, menus and tooltips inside the shell instead of on the page. */
  contained?: boolean;
  /** The height of the shell: px or any CSS length. It fills this, never the window. */
  height?: number | string;
  /** Whether the sidebar is narrowed to an icon rail, when you hold the state. */
  collapsed?: boolean;
  /** Whether the sidebar starts narrowed, when the shell holds the state. */
  defaultCollapsed?: boolean;
  /** Called with the next collapsed state. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Remembers the collapsed state in local storage under this key. */
  persistKey?: string;
  /** Adds a top bar for the search, the actions and the user menu; without it the user sits at the bottom of the sidebar. */
  header?: boolean;
  /** The sidebar surface: the page colour, muted, or inverted. */
  tone?: 'plain' | 'muted' | 'inverted';
  /** Centres the page in a maximum width. */
  contentWidth?: 'full' | 'contained';
  /** Below this width in px the sidebar leaves the layout and opens as a drawer. */
  breakpoint?: number;
  className?: string;
};

const S = {
  root: 'relative isolate box-border flex w-full min-w-0 overflow-hidden rounded-xl border border-solid border-[var(--border)] bg-[var(--background)] text-sm text-[color:var(--foreground)] [--pk-fg:var(--foreground)] [--pk-dim:var(--muted-foreground)] [--pk-line:var(--border)] [--pk-pill:var(--muted)] [--pk-hover:color-mix(in_oklab,var(--muted)_55%,transparent)]',
  skip: 'absolute left-3 top-3 z-[60] rounded-lg bg-[var(--foreground)] px-3 py-2 text-sm font-medium text-[color:var(--background)] no-underline outline-none transition-transform duration-150 [transform:translateY(-250%)] focus:[transform:none] focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none',
  side: 'relative z-[2] flex shrink-0 flex-col border-0 border-r border-solid border-[color:var(--pk-line)] bg-[var(--background)] text-[color:var(--pk-fg)] data-[ready=true]:transition-[width] data-[ready=true]:duration-[280ms] data-[ready=true]:ease-[cubic-bezier(0.22,1,0.36,1)] data-[tone=muted]:bg-[var(--muted)] data-[tone=muted]:[--pk-pill:var(--background)] data-[tone=muted]:[--pk-hover:color-mix(in_oklab,var(--background)_55%,transparent)] data-[tone=inverted]:bg-[var(--foreground)] data-[tone=inverted]:[--pk-fg:var(--background)] data-[tone=inverted]:[--pk-dim:color-mix(in_oklab,var(--background)_62%,transparent)] data-[tone=inverted]:[--pk-line:color-mix(in_oklab,var(--background)_18%,transparent)] data-[tone=inverted]:[--pk-pill:color-mix(in_oklab,var(--background)_18%,transparent)] data-[tone=inverted]:[--pk-hover:color-mix(in_oklab,var(--background)_10%,transparent)] motion-reduce:transition-none',
  inner: 'flex h-full min-h-0 w-full flex-col overflow-hidden',
  head: 'flex h-14 shrink-0 items-center px-3',
  brand: 'flex min-w-0 flex-1 items-center gap-2.5 overflow-hidden whitespace-nowrap pl-1.5 text-sm font-semibold',
  toggle:
    'absolute -right-3 top-[1.125rem] z-[3] inline-flex size-6 cursor-pointer items-center justify-center rounded-full border border-solid border-[var(--border)] bg-[var(--background)] p-0 text-[color:var(--muted-foreground)] shadow-[0_1px_3px_rgb(0_0_0/0.12)] outline-none transition-colors duration-150 hover:text-[color:var(--foreground)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none [&_svg]:size-3.5 [&_svg]:transition-transform [&_svg]:duration-[280ms] [&_svg]:[transform:rotate(0deg)] data-[collapsed=true]:[&_svg]:[transform:rotate(180deg)] motion-reduce:[&_svg]:transition-none',
  finder: 'shrink-0 px-3 pb-2',
  search:
    'relative box-border inline-flex h-9 w-full min-w-0 cursor-pointer items-center overflow-hidden whitespace-nowrap rounded-lg border border-solid border-[color:var(--pk-line)] bg-transparent p-0 text-left font-[inherit] text-sm text-[color:var(--pk-dim)] outline-none transition-colors duration-150 hover:bg-[var(--pk-hover)] hover:text-[color:var(--pk-fg)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[place=bar]:w-64 data-[place=bar]:max-w-[40%] data-[place=icon]:w-9 data-[place=icon]:justify-center motion-reduce:transition-none',
  kbd: 'ml-auto mr-2 shrink-0 rounded border border-solid border-[color:var(--pk-line)] px-1 font-[inherit] text-[11px] leading-4 tabular-nums transition-opacity duration-200 data-[collapsed=true]:opacity-0 motion-reduce:transition-none',
  scroll: 'relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden [scrollbar-width:thin]',
  mark: 'pointer-events-none absolute top-0 rounded-lg bg-[var(--pk-pill)] data-[glide=true]:transition-[transform,height] data-[glide=true]:duration-[320ms] data-[glide=true]:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:!transition-none',
  list: 'm-0 grid list-none grid-cols-[minmax(0,1fr)] gap-0.5 p-0',
  section: 'mt-4',
  heading: 'relative m-0 flex h-7 items-center px-2 text-xs font-medium text-[color:var(--pk-dim)]',
  caption: 'truncate whitespace-nowrap transition-opacity duration-200 data-[collapsed=true]:opacity-0 motion-reduce:transition-none',
  rule: 'pointer-events-none absolute inset-x-2 top-1/2 h-px bg-[var(--pk-line)] opacity-0 transition-opacity duration-200 data-[collapsed=true]:opacity-100 motion-reduce:transition-none',
  item: 'relative z-[1] box-border flex h-9 w-full min-w-0 cursor-pointer select-none items-center overflow-hidden whitespace-nowrap rounded-lg border-0 bg-transparent p-0 text-left font-[inherit] text-sm font-medium text-[color:var(--pk-dim)] no-underline outline-none transition-colors duration-150 hover:bg-[var(--pk-hover)] hover:text-[color:var(--pk-fg)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)] data-[current=true]:text-[color:var(--pk-fg)] data-[current=true]:hover:bg-transparent motion-reduce:transition-none',
  glyph: 'relative grid h-full w-10 shrink-0 place-items-center [&_svg]:size-[18px] data-[place=icon]:w-full data-[place=bar]:w-9',
  chip: 'grid size-6 place-items-center rounded-md bg-[color-mix(in_oklab,var(--pk-fg)_12%,transparent)] text-xs font-semibold leading-none text-[color:var(--pk-fg)]',
  label:
    'min-w-0 flex-1 truncate pr-2 transition-[opacity,transform] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[collapsed=true]:pointer-events-none data-[collapsed=true]:opacity-0 data-[collapsed=true]:[transform:translateX(-8px)] motion-reduce:transition-none',
  badge:
    'mr-2 inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--pk-fg)_12%,transparent)] px-1.5 text-[11px] font-medium leading-none tabular-nums text-[color:var(--pk-fg)] data-[collapsed=true]:absolute data-[collapsed=true]:right-0.5 data-[collapsed=true]:top-0.5 data-[collapsed=true]:mr-0 data-[collapsed=true]:h-4 data-[collapsed=true]:min-w-4 data-[collapsed=true]:bg-[var(--primary)] data-[collapsed=true]:px-1 data-[collapsed=true]:text-[10px] data-[collapsed=true]:text-[color:var(--primary-foreground)]',
  foot: 'grid shrink-0 gap-2 border-0 border-t border-solid border-[color:var(--pk-line)] p-3',
  tools: 'flex flex-wrap items-center gap-1 text-[color:var(--pk-fg)] data-[collapsed=true]:flex-col',
  user: 'inline-flex min-w-0 text-[color:var(--pk-fg)] data-[place=foot]:w-full data-[place=drawer]:w-full [&>[data-slot=menu]]:w-full [&>[data-slot=menu]>button]:h-auto [&>[data-slot=menu]>button]:w-full [&>[data-slot=menu]>button]:min-w-0 [&>[data-slot=menu]>button]:justify-start [&>[data-slot=menu]>button]:gap-0 [&>[data-slot=menu]>button]:overflow-hidden [&>[data-slot=menu]>button]:rounded-lg [&>[data-slot=menu]>button]:border-0 [&>[data-slot=menu]>button]:bg-transparent [&>[data-slot=menu]>button]:p-1 [&>[data-slot=menu]>button]:text-left [&>[data-slot=menu]>button]:text-[color:var(--pk-fg)] [&>[data-slot=menu]>button:hover]:bg-[var(--pk-hover)] [&>[data-slot=menu]>button[data-state=open]]:bg-[var(--pk-hover)] data-[place=bar]:[&>[data-slot=menu]>button]:size-9 data-[place=bar]:[&>[data-slot=menu]>button]:justify-center data-[place=bar]:[&>[data-slot=menu]>button]:rounded-full data-[place=bar]:[&>[data-slot=menu]>button]:p-0',
  row: 'flex min-w-0 flex-1 items-center gap-2.5',
  face: 'grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--pk-fg)_14%,transparent)] text-xs font-semibold text-[color:var(--pk-fg)] [&_img]:size-full [&_img]:object-cover',
  who: 'grid min-w-0 flex-1 text-left leading-tight transition-opacity duration-200 data-[collapsed=true]:opacity-0 motion-reduce:transition-none',
  name: 'truncate text-sm font-medium',
  detail: 'truncate text-xs font-normal text-[color:var(--pk-dim)]',
  caret: 'mr-1 size-4 shrink-0 text-[color:var(--pk-dim)] transition-opacity duration-200 data-[collapsed=true]:opacity-0 motion-reduce:transition-none',
  account: 'grid leading-tight',
  handle: 'text-xs text-[color:var(--muted-foreground)]',
  column: 'flex min-w-0 flex-1 flex-col',
  bar: 'flex h-14 shrink-0 items-center gap-3 border-0 border-b border-solid border-[var(--border)] px-4 data-[compact=true]:h-12 data-[compact=true]:gap-2 data-[compact=true]:px-2',
  crumb: 'min-w-0 flex-1 truncate text-sm font-semibold',
  burger:
    'inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent p-0 text-[color:var(--foreground)] outline-none transition-colors duration-150 hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none [&_svg]:size-5',
  main: 'min-h-0 flex-1 overflow-y-auto outline-none',
  page: 'box-border w-full p-6 data-[compact=true]:p-4 data-[width=contained]:mx-auto data-[width=contained]:max-w-5xl',
  drawer: 'flex min-h-full flex-col gap-3 pb-3 [--pk-fg:var(--foreground)] [--pk-dim:var(--muted-foreground)] [--pk-line:var(--border)] [--pk-pill:var(--muted)] [--pk-hover:color-mix(in_oklab,var(--muted)_55%,transparent)]',
  drawuser: 'mt-auto grid gap-1 border-0 border-t border-solid border-[var(--border)] pt-3',
  hidden: 'sr-only',
};

const subscribe = () => () => {};
const useKeyHint = () =>
  useSyncExternalStore(
    subscribe,
    () => (/Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘K' : 'Ctrl K'),
    () => '⌘K',
  );

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');

const isRow = (entry: MenuEntry): entry is MenuItem => !('type' in entry);

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

function Magnifier() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" {...stroke}>
      <circle cx="7" cy="7" r="4.5" />
      <path d="M10.5 10.5L14 14" />
    </svg>
  );
}

function Chevron() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" {...stroke}>
      <path d="M10 3.5L5.5 8l4.5 4.5" />
    </svg>
  );
}

function Burger() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20" {...stroke}>
      <path d="M3 6h14M3 10h14M3 14h14" />
    </svg>
  );
}

function Caret() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" {...stroke}>
      <path d="M5 6.5L8 3.5l3 3M5 9.5l3 3 3-3" />
    </svg>
  );
}

function Face({ user }: { user: RailUser }) {
  return (
    <span aria-hidden="true" className={S.face}>
      {user.avatar ? <img src={user.avatar} alt="" /> : initials(user.name)}
    </span>
  );
}

type EntryProps = {
  id: string;
  label: string;
  href?: string;
  glyph: ReactNode;
  count?: number;
  on: boolean;
  collapsed: boolean;
  contained: boolean;
  onPick: (id: string) => void;
  mount: (id: string, node: HTMLElement | null) => void;
};

function Entry({ id, label, href, glyph, count, on, collapsed, contained, onPick, mount }: EntryProps) {
  const shared = {
    ref: (node: HTMLElement | null) => mount(id, node),
    'data-nav': id,
    'data-current': on,
    'aria-current': on ? ('page' as const) : undefined,
    className: S.item,
    onClick: (event: MouseEvent<HTMLElement>) => {
      if (href && (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
      event.preventDefault();
      onPick(id);
    },
  };
  const body = (
    <>
      <span className={S.glyph}>{glyph}</span>
      <span data-collapsed={collapsed} className={S.label}>
        {label}
      </span>
      {count !== undefined && (
        <span data-collapsed={collapsed} className={S.badge}>
          {count}
        </span>
      )}
    </>
  );
  const link = href ? (
    <a href={href} {...shared}>
      {body}
    </a>
  ) : (
    <button type="button" {...shared}>
      {body}
    </button>
  );
  return collapsed ? (
    <Tooltip content={count !== undefined ? `${label} (${count})` : label} placement="right" portal={!contained}>
      {link}
    </Tooltip>
  ) : (
    link
  );
}

type FindProps = {
  place: 'side' | 'bar' | 'icon';
  collapsed?: boolean;
  contained: boolean;
  hint: string;
  onSearch?: () => void;
};

function Find({ place, collapsed = false, contained, hint, onSearch }: FindProps) {
  const button = (
    <button type="button" data-nav={place === 'side' ? '__search' : undefined} data-place={place} onClick={onSearch} className={S.search}>
      <span data-place={place} className={S.glyph}>
        <Magnifier />
      </span>
      {place === 'icon' ? (
        <span className={S.hidden}>Search</span>
      ) : (
        <>
          <span data-collapsed={collapsed} className={S.label}>
            Search
          </span>
          <kbd data-collapsed={collapsed} className={S.kbd}>
            {hint}
          </kbd>
        </>
      )}
    </button>
  );
  return place === 'icon' || collapsed ? (
    <Tooltip content="Search" shortcut={hint} placement={place === 'icon' ? 'bottom' : 'right'} portal={!contained}>
      {button}
    </Tooltip>
  ) : (
    button
  );
}

type WhoProps = {
  user: RailUser;
  menu?: MenuEntry[];
  place: 'foot' | 'bar';
  collapsed: boolean;
  contained: boolean;
};

function Who({ user, menu, place, collapsed, contained }: WhoProps) {
  const row =
    place === 'bar' ? (
      <>
        <Face user={user} />
        <span className={S.hidden}>{user.name}</span>
      </>
    ) : (
      <span className={S.row}>
        <Face user={user} />
        <span data-collapsed={collapsed} className={S.who}>
          <span className={S.name}>{user.name}</span>
          {user.detail && <span className={S.detail}>{user.detail}</span>}
        </span>
        {menu?.length ? (
          <span data-collapsed={collapsed} className={S.caret}>
            <Caret />
          </span>
        ) : null}
      </span>
    );
  if (!menu?.length) {
    return (
      <div data-place={place} className={S.user}>
        {row}
      </div>
    );
  }
  return (
    <div data-place={place} className={S.user}>
      <Menu
        trigger={row}
        items={menu}
        placement={place === 'bar' ? 'bottom-end' : collapsed ? 'right-end' : 'top-start'}
        width={240}
        portal={!contained}
        header={
          <span className={S.account}>
            <span className={S.name}>{user.name}</span>
            {user.detail && <span className={S.handle}>{user.detail}</span>}
          </span>
        }
      />
    </div>
  );
}

type NavProps = {
  nav: RailNavItem[];
  groups: RailGroup[];
  current?: string;
  collapsed: boolean;
  contained: boolean;
  pad: number;
  onPick: (id: string) => void;
};

function Nav({ nav, groups, current, collapsed, contained, pad, onPick }: NavProps) {
  const uid = useId();
  const scroll = useRef<HTMLElement>(null);
  const items = useRef(new Map<string, HTMLElement>());
  const [box, setBox] = useState<{ y: number; h: number } | null>(null);
  const [glide, setGlide] = useState(false);
  const shape = [...nav, ...groups.flatMap((group) => group.items)].map((item) => item.id).join('|');

  const mount = useCallback((id: string, node: HTMLElement | null) => {
    if (node) items.current.set(id, node);
    else items.current.delete(id);
  }, []);

  const measure = useCallback(() => {
    const el = current ? items.current.get(current) : undefined;
    if (!el) {
      setBox(null);
      return;
    }
    const next = { y: el.offsetTop, h: el.offsetHeight };
    setBox((prev) => (prev && prev.y === next.y && prev.h === next.h ? prev : next));
  }, [current]);

  useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => {
      measure();
      second = requestAnimationFrame(() => setGlide(true));
    });
    const observer = new ResizeObserver(measure);
    if (scroll.current) observer.observe(scroll.current);
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
      observer.disconnect();
    };
  }, [measure, shape]);

  const entry = (item: RailNavItem | RailGroupItem, glyph: ReactNode) => (
    <li key={item.id}>
      <Entry
        id={item.id}
        label={item.label}
        href={item.href}
        glyph={glyph}
        count={'count' in item ? item.count : undefined}
        on={item.id === current}
        collapsed={collapsed}
        contained={contained}
        onPick={onPick}
        mount={mount}
      />
    </li>
  );

  return (
    <nav ref={scroll} aria-label="Primary" className={S.scroll} style={{ padding: pad }}>
      <span
        aria-hidden="true"
        data-glide={glide}
        className={S.mark}
        style={{ left: pad, right: pad, height: box?.h ?? 0, opacity: box ? 1 : 0, transform: `translateY(${box?.y ?? 0}px)` }}
      />
      <ul className={S.list}>{nav.map((item) => entry(item, item.icon ?? <span className={S.chip}>{item.label.charAt(0)}</span>))}</ul>
      {groups.map((group, g) => (
        <div key={group.title} className={S.section}>
          <p id={`${uid}-group-${g}`} className={S.heading}>
            <span data-collapsed={collapsed} className={S.caption}>
              {group.title}
            </span>
            <span aria-hidden="true" data-collapsed={collapsed} className={S.rule} />
          </p>
          <ul aria-labelledby={`${uid}-group-${g}`} className={S.list}>
            {group.items.map((item) => entry(item, <span className={S.chip}>{item.initial ?? item.label.charAt(0)}</span>))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** A sidebar app frame. The sidebar narrows to an icon rail, a highlight glides between the links, and on a narrow frame the sidebar becomes a drawer. */
export function RailShell({
  nav,
  groups = [],
  current: currentProp,
  defaultCurrent,
  onNavigate,
  brand,
  user,
  userMenu,
  search = false,
  onSearch,
  actions,
  children,
  contained = false,
  height = 640,
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapsedChange,
  persistKey,
  header = false,
  tone = 'plain',
  contentWidth = 'full',
  breakpoint = 720,
  className,
}: RailShellProps) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);
  const refocus = useRef<string | null>(null);
  const hint = useKeyHint();
  const [inner, setInner] = useState(defaultCurrent ?? nav[0]?.id);
  const [innerCollapsed, setInnerCollapsed] = useState(defaultCollapsed);
  const [narrow, setNarrow] = useState(false);
  const [ready, setReady] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const current = currentProp ?? inner;
  const collapsed = collapsedProp ?? innerCollapsed;
  const storeKey = persistKey ? `pixikit:rail-shell:${persistKey}` : undefined;
  const label = [...nav, ...groups.flatMap((group) => group.items)].find((item) => item.id === current)?.label;

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const small = entry.contentRect.width < breakpoint;
      setNarrow(small);
      if (!small) setDrawer(false);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [breakpoint]);

  useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => {
      if (storeKey) {
        try {
          const saved = localStorage.getItem(storeKey);
          if (saved === '1' || saved === '0') setInnerCollapsed(saved === '1');
        } catch {
          // Storage can be blocked.
        }
      }
      second = requestAnimationFrame(() => setReady(true));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [storeKey]);

  // A link that swaps its tooltip wrapper is remounted; give it focus back.
  useEffect(() => {
    const id = refocus.current;
    refocus.current = null;
    if (!id) return;
    Array.from(root.current?.querySelectorAll<HTMLElement>('[data-nav]') ?? [])
      .find((el) => el.dataset.nav === id)
      ?.focus({ preventScroll: true });
  }, [collapsed]);

  const setCollapsed = (next: boolean) => {
    if (collapsedProp === undefined) setInnerCollapsed(next);
    if (next !== collapsed) onCollapsedChange?.(next);
    if (storeKey) {
      try {
        localStorage.setItem(storeKey, next ? '1' : '0');
      } catch {
        // Storage can be blocked.
      }
    }
  };

  const pick = (id: string) => {
    if (currentProp === undefined) setInner(id);
    if (id !== current) onNavigate?.(id);
    setDrawer(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
    const key = event.key.toLowerCase();
    if (key === 'b' && !narrow) {
      event.preventDefault();
      const active = document.activeElement;
      refocus.current = active instanceof HTMLElement ? (active.dataset.nav ?? null) : null;
      setCollapsed(!collapsed);
    } else if (key === 'k' && search && onSearch) {
      event.preventDefault();
      onSearch();
    }
  };

  const ownMenu = (userMenu ?? []).filter(isRow);

  const topBar = narrow ? (
    <div data-compact="true" className={S.bar}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={drawer}
        onClick={() => setDrawer(true)}
        className={S.burger}
      >
        <Burger />
        <span className={S.hidden}>Open menu</span>
      </button>
      <span className={S.crumb}>{label}</span>
      {search && <Find place="icon" contained={contained} hint={hint} onSearch={onSearch} />}
      {actions}
    </div>
  ) : header ? (
    <div data-compact="false" className={S.bar}>
      <span className={S.crumb}>{label}</span>
      {search && <Find place="bar" contained={contained} hint={hint} onSearch={onSearch} />}
      {actions}
      {user && <Who user={user} menu={userMenu} place="bar" collapsed={false} contained={contained} />}
    </div>
  ) : null;

  return (
    <div
      ref={root}
      data-slot="rail-shell"
      onKeyDown={onKeyDown}
      className={[S.root, className].filter(Boolean).join(' ')}
      style={{ height }}
    >
      <a
        href={`#${uid}-main`}
        className={S.skip}
        onClick={(event) => {
          event.preventDefault();
          main.current?.focus();
        }}
      >
        Skip to content
      </a>
      {!narrow && (
        <div data-tone={tone} data-ready={ready} className={S.side} style={{ width: collapsed ? 65 : 265 }}>
          <div className={S.inner}>
            <div className={S.head}>
              <div className={S.brand}>{brand}</div>
            </div>
            {search && !header && (
              <div className={S.finder}>
                <Find place="side" collapsed={collapsed} contained={contained} hint={hint} onSearch={onSearch} />
              </div>
            )}
            <Nav nav={nav} groups={groups} current={current} collapsed={collapsed} contained={contained} pad={12} onPick={pick} />
            {!header && (actions || user) && (
              <div className={S.foot}>
                {actions && (
                  <div data-collapsed={collapsed} className={S.tools}>
                    {actions}
                  </div>
                )}
                {user && <Who user={user} menu={userMenu} place="foot" collapsed={collapsed} contained={contained} />}
              </div>
            )}
          </div>
          <Tooltip content={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} shortcut="⌘B" placement="right" portal={!contained}>
            <button
              type="button"
              aria-expanded={!collapsed}
              data-collapsed={collapsed}
              onClick={() => setCollapsed(!collapsed)}
              className={S.toggle}
            >
              <Chevron />
              <span className={S.hidden}>{collapsed ? 'Expand sidebar' : 'Collapse sidebar'}</span>
            </button>
          </Tooltip>
        </div>
      )}
      <div className={S.column}>
        {topBar}
        <main ref={main} id={`${uid}-main`} tabIndex={-1} className={S.main}>
          <div data-width={contentWidth} data-compact={narrow} className={S.page}>
            {children}
          </div>
        </main>
      </div>
      {narrow && (
        <Sheet
          open={drawer}
          onOpenChange={setDrawer}
          side="left"
          size={288}
          title="Navigation"
          portal={!contained}
        >
          <div data-tone="plain" className={S.drawer}>
            <Nav nav={nav} groups={groups} current={current} collapsed={false} contained={contained} pad={0} onPick={pick} />
            {user && (
              <div className={S.drawuser}>
                <div className={S.row}>
                  <Face user={user} />
                  <span data-collapsed={false} className={S.who}>
                    <span className={S.name}>{user.name}</span>
                    {user.detail && <span className={S.detail}>{user.detail}</span>}
                  </span>
                </div>
                {ownMenu.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={item.disabled}
                    onClick={() => {
                      item.onSelect?.();
                      setDrawer(false);
                    }}
                    className={S.item}
                  >
                    <span className={S.glyph}>{item.icon}</span>
                    <span data-collapsed={false} className={S.label}>
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </Sheet>
      )}
    </div>
  );
}
