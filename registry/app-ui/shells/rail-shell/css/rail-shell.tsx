'use client';

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ElementType,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { flatten, firstLeaf, matchCurrent, pathTo, shownCount, shownDot } from '@/lib/pixikit/nav-tree';
import { Menu, type MenuEntry, type MenuItem } from '@/components/pixikit/menu';
import { Popover } from '@/components/pixikit/popover';
import { ScrollArea } from '@/components/pixikit/scroll-area';
import { Sheet } from '@/components/pixikit/sheet';
import { Tooltip } from '@/components/pixikit/tooltip';
import './rail-shell.css';

export type RailNavChild = {
  /** What `current` and `onNavigate` name the item by. */
  id: string;
  label: string;
  /** Where the link points; a plain click still calls `onNavigate`. `current` can also name the item by this path. */
  href?: string;
  /** Matches `current` only when it is exactly `href`, not a path below it. */
  exact?: boolean;
  /** A number shown as a badge. */
  count?: number;
  /** A small dot that says something new is inside. */
  badge?: 'dot';
  /** A small icon shown before the label, also in the flyout of the narrow sidebar. */
  icon?: ReactNode;
  /** The items nested under this one, to any depth. An item with children opens and closes instead of linking. */
  children?: RailNavChild[];
};

export type RailNavItem = Omit<RailNavChild, 'children' | 'icon'> & {
  /** A small icon; without one the first letter of the label is shown. */
  icon?: ReactNode;
  /** The items nested under this one, to any depth. An item with children opens and closes instead of linking. */
  children?: RailNavChild[];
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
  /** The current page, when you hold the state: the id of an item, or a path that matches an item's `href` (the longest match wins). */
  current?: string;
  /** The current page at first, when the shell holds the state. */
  defaultCurrent?: string;
  /** Called with the id of the item the user picks. */
  onNavigate?: (id: string) => void;
  /** The ids of the open sections, when you hold the state. */
  expanded?: string[];
  /** The open sections at first, when the shell holds the state. A section with the current page in it opens itself. */
  defaultExpanded?: string[];
  /** Called with the ids of the open sections after a change. */
  onExpandedChange?: (ids: string[]) => void;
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
  /** Remembers the collapsed state and the open sections in local storage under this key. */
  persistKey?: string;
  /** Adds a top bar for the search, the actions and the user menu; without it the user sits at the bottom of the sidebar. */
  header?: boolean;
  /** With `header`, `side` keeps the person at the bottom of the sidebar while the top bar holds the title, search and actions. */
  userPlace?: 'header' | 'side';
  /** The sidebar surface: the page colour, muted, or inverted. */
  tone?: 'plain' | 'muted' | 'inverted';
  /** Centres the page in a maximum width. */
  contentWidth?: 'full' | 'contained';
  /** `none` removes the page padding so a full-width page, such as a split view, fills the area under the top bar. */
  contentPadding?: 'default' | 'none';
  /** Below this width in px the sidebar leaves the layout and opens as a drawer. */
  breakpoint?: number;
  /** A main action under the brand, such as a New button. Its wrapper has `data-collapsed` while the sidebar is narrow, so it can show only its icon. */
  sideAction?: ReactNode;
  /** What links with an href render as, such as a framework's Link. Plain clicks then navigate through it, and `onNavigate` is still called. */
  linkComponent?: ElementType;
  /** A bar under the page, such as a tab bar. Below `breakpoint` it replaces the menu button and the drawer. */
  bottomBar?: ReactNode;
  /** The top bar's title; without it the bar shows the label of the current item. */
  title?: ReactNode;
  /** A back link in the top bar, before the title: an `href` renders a link (through `linkComponent`), otherwise a button that runs `onClick`. */
  back?: { label: string; href?: string; onClick?: () => void };
  className?: string;
};

const S = {
  root: 'pk-rail-shell',
  skip: 'pk-rail-shell__skip',
  side: 'pk-rail-shell__side',
  inner: 'pk-rail-shell__inner',
  head: 'pk-rail-shell__head',
  brand: 'pk-rail-shell__brand',
  toggle: 'pk-rail-shell__toggle',
  action: 'pk-rail-shell__action',
  dock: 'pk-rail-shell__dock',
  finder: 'pk-rail-shell__finder',
  search: 'pk-rail-shell__search',
  kbd: 'pk-rail-shell__kbd',
  scroll: 'pk-rail-shell__scroll',
  fill: 'pk-rail-shell__fill',
  pane: 'pk-rail-shell__pane',
  view: 'pk-rail-shell__view',
  mark: 'pk-rail-shell__mark',
  list: 'pk-rail-shell__list',
  section: 'pk-rail-shell__section',
  heading: 'pk-rail-shell__heading',
  caption: 'pk-rail-shell__caption',
  rule: 'pk-rail-shell__rule',
  item: 'pk-rail-shell__item',
  glyph: 'pk-rail-shell__glyph',
  childicon: 'pk-rail-shell__childicon',
  flyicon: 'pk-rail-shell__flyicon',
  chip: 'pk-rail-shell__chip',
  label: 'pk-rail-shell__label',
  badge: 'pk-rail-shell__badge',
  foot: 'pk-rail-shell__foot',
  tools: 'pk-rail-shell__tools',
  user: 'pk-rail-shell__user',
  row: 'pk-rail-shell__row',
  face: 'pk-rail-shell__face',
  who: 'pk-rail-shell__who',
  name: 'pk-rail-shell__name',
  detail: 'pk-rail-shell__detail',
  caret: 'pk-rail-shell__caret',
  account: 'pk-rail-shell__account',
  handle: 'pk-rail-shell__handle',
  column: 'pk-rail-shell__column',
  bar: 'pk-rail-shell__bar',
  crumb: 'pk-rail-shell__crumb',
  back: 'pk-rail-shell__back',
  burger: 'pk-rail-shell__burger',
  main: 'pk-rail-shell__main',
  page: 'pk-rail-shell__page',
  drawer: 'pk-rail-shell__drawer',
  drawuser: 'pk-rail-shell__drawuser',
  hidden: 'pk-rail-shell__hidden',
  dot: 'pk-rail-shell__dot',
  chevron: 'pk-rail-shell__chevron',
  collapse: 'pk-rail-shell__collapse',
  branch: 'pk-rail-shell__branch',
  fly: 'pk-rail-shell__fly',
  flypanel: 'pk-rail-shell__flypanel',
  flyhead: 'pk-rail-shell__flyhead',
  flylist: 'pk-rail-shell__flylist',
  flygroup: 'pk-rail-shell__flygroup',
  flysub: 'pk-rail-shell__flysub',
  flyrow: 'pk-rail-shell__flyrow',
  flytext: 'pk-rail-shell__flytext',
  flycount: 'pk-rail-shell__flycount',
  flydot: 'pk-rail-shell__flydot',
  child: 'pk-rail-shell__child',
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

function Back({ back, link }: { back: NonNullable<RailShellProps['back']>; link?: ElementType }) {
  const Anchor: ElementType = link ?? 'a';
  const body = (
    <>
      <Chevron />
      <span className={S.hidden}>{back.label}</span>
    </>
  );
  return back.href ? (
    <Anchor href={back.href} title={back.label} onClick={back.onClick} className={S.back}>
      {body}
    </Anchor>
  ) : (
    <button type="button" title={back.label} onClick={back.onClick} className={S.back}>
      {body}
    </button>
  );
}

function Burger() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20" {...stroke}>
      <path d="M3 6h14M3 10h14M3 14h14" />
    </svg>
  );
}

function Disclose() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" {...stroke}>
      <path d="M6 3.5L10.5 8 6 12.5" />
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

type NavCtx = {
  collapsed: boolean;
  contained: boolean;
  ready: boolean;
  /** The id of the current page. */
  current?: string;
  /** The row that carries the highlight. */
  mark?: string;
  /** The ids of the open sections. */
  open: string[];
  /** The ids of the sections the current page sits in. */
  within: string[];
  /** The section whose flyout is open. */
  fly: string | null;
  setFly: (id: string, next: boolean) => void;
  panel: (id: string) => string;
  onPick: (id: string) => void;
  onToggle: (id: string) => void;
  mount: (id: string, node: HTMLElement | null) => void;
  link?: ElementType;
};

function Badge({ count, dot, collapsed }: { count?: number; dot: boolean; collapsed: boolean }) {
  if (count !== undefined) {
    return (
      <span data-collapsed={collapsed} className={S.badge}>
        {count}
      </span>
    );
  }
  return dot ? <span aria-hidden="true" data-collapsed={collapsed} className={S.dot} /> : null;
}

type EntryProps = {
  id: string;
  parent?: string;
  label: string;
  href?: string;
  glyph?: ReactNode;
  count?: number;
  dot?: boolean;
  depth: number;
  on: boolean;
  marked: boolean;
  collapsed: boolean;
  contained: boolean;
  onPick: (id: string) => void;
  mount: (id: string, node: HTMLElement | null) => void;
  link?: ElementType;
};

function Entry({ id, parent, label, href, glyph, count, dot = false, depth, on, marked, collapsed, contained, onPick, mount, link: linkComponent }: EntryProps) {
  const Anchor: ElementType = linkComponent ?? 'a';
  const shared = {
    ref: (node: HTMLElement | null) => mount(id, node),
    'data-nav': id,
    'data-parent': parent,
    'data-current': marked,
    'aria-current': on ? ('page' as const) : undefined,
    className: depth ? S.child : S.item,
    style: depth ? { paddingLeft: 28 + depth * 12 } : undefined,
    onClick: (event: MouseEvent<HTMLElement>) => {
      if (href && (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
      if (!(href && linkComponent)) event.preventDefault();
      onPick(id);
    },
  };
  const body = (
    <>
      {!depth && <span className={S.glyph}>{glyph}</span>}
      {depth > 0 && glyph ? <span className={S.childicon}>{glyph}</span> : null}
      <span data-collapsed={collapsed} className={S.label}>
        {label}
      </span>
      <Badge count={count} dot={dot} collapsed={collapsed} />
    </>
  );
  const link = href ? (
    <Anchor href={href} {...shared}>
      {body}
    </Anchor>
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

function FlyRows({ items, depth, ctx, close }: { items: RailNavChild[]; depth: number; ctx: NavCtx; close: () => void }) {
  const Anchor: ElementType = ctx.link ?? 'a';
  return (
    <>
      {items.map((item) => {
        if (item.children?.length) {
          return (
            <li key={item.id} className={S.flygroup}>
              <p className={S.flysub} style={{ paddingLeft: 8 + depth * 12 }}>
                {item.label}
              </p>
              <ul className={S.flylist}>
                <FlyRows items={item.children} depth={depth + 1} ctx={ctx} close={close} />
              </ul>
            </li>
          );
        }
        const on = item.id === ctx.current;
        const props = {
          'data-fly-row': item.id,
          'data-current': on,
          'aria-current': on ? ('page' as const) : undefined,
          className: S.flyrow,
          style: depth ? { paddingLeft: 8 + depth * 12 } : undefined,
          onClick: (event: MouseEvent<HTMLElement>) => {
            if (item.href && (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
            if (!(item.href && ctx.link)) event.preventDefault();
            ctx.onPick(item.id);
            close();
          },
        };
        const body = (
          <>
            {item.icon ? <span className={S.flyicon}>{item.icon}</span> : null}
            <span className={S.flytext}>{item.label}</span>
            {item.count !== undefined ? (
              <span className={S.flycount}>{item.count}</span>
            ) : item.badge === 'dot' ? (
              <span aria-hidden="true" className={S.flydot} />
            ) : null}
          </>
        );
        return (
          <li key={item.id}>
            {item.href ? (
              <Anchor href={item.href} {...props}>
                {body}
              </Anchor>
            ) : (
              <button type="button" {...props}>
                {body}
              </button>
            )}
          </li>
        );
      })}
    </>
  );
}

type NodeProps = { item: RailNavItem | RailNavChild; depth: number; parent?: string; glyph?: ReactNode; ctx: NavCtx };

function Node({ item, depth, parent, glyph, ctx }: NodeProps) {
  const kids = item.children;
  const open = ctx.open.includes(item.id);
  const count = shownCount(item, open);
  const dot = shownDot(item, open);
  const marked = ctx.mark === item.id;

  if (!kids?.length) {
    return (
      <Entry
        id={item.id}
        parent={parent}
        label={item.label}
        href={item.href}
        glyph={depth ? item.icon : glyph}
        count={count}
        dot={dot}
        depth={depth}
        on={item.id === ctx.current}
        marked={marked}
        collapsed={ctx.collapsed && depth === 0}
        contained={ctx.contained}
        onPick={ctx.onPick}
        mount={ctx.mount}
        link={ctx.link}
      />
    );
  }

  if (ctx.collapsed) {
    return (
      <div ref={(node) => ctx.mount(item.id, node)} data-nav={item.id} data-current={marked} className={S.fly}>
        <Popover
          openOn="hover"
          placement="right-start"
          offset={10}
          portal={!ctx.contained}
          open={ctx.fly === item.id}
          onOpenChange={(next) => ctx.setFly(item.id, next)}
          className={S.flypanel}
          trigger={
            <>
              <span className={S.glyph}>{glyph}</span>
              <span data-collapsed="true" className={S.label}>
                {item.label}
              </span>
              <Badge count={shownCount(item, false)} dot={shownDot(item, false)} collapsed />
            </>
          }
        >
          <p className={S.flyhead}>{item.label}</p>
          <ul data-fly-list="" className={S.flylist}>
            <FlyRows items={kids} depth={0} ctx={ctx} close={() => ctx.setFly(item.id, false)} />
          </ul>
        </Popover>
      </div>
    );
  }

  const within = !marked && open && ctx.within.includes(item.id);
  return (
    <>
      <button
        type="button"
        ref={(node) => ctx.mount(item.id, node)}
        data-nav={item.id}
        data-parent={parent}
        data-current={marked}
        data-within={within}
        aria-expanded={open}
        aria-controls={ctx.panel(item.id)}
        className={depth ? S.child : S.item}
        style={depth ? { paddingLeft: 28 + depth * 12 } : undefined}
        onClick={() => ctx.onToggle(item.id)}
      >
        {!depth && <span className={S.glyph}>{glyph}</span>}
        {depth > 0 && item.icon ? <span className={S.childicon}>{item.icon}</span> : null}
        <span data-collapsed={false} className={S.label}>
          {item.label}
        </span>
        <Badge count={count} dot={dot} collapsed={false} />
        <span data-open={open} aria-hidden="true" className={S.chevron}>
          <Disclose />
        </span>
      </button>
      <div id={ctx.panel(item.id)} data-open={open} data-ready={ctx.ready} inert={!open} className={S.collapse}>
        <ul className={S.branch}>
          {kids.map((child) => (
            <li key={child.id}>
              <Node item={child} depth={depth + 1} parent={item.id} ctx={ctx} />
            </li>
          ))}
        </ul>
      </div>
    </>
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
  open: string[];
  collapsed: boolean;
  contained: boolean;
  ready: boolean;
  pad: number;
  onPick: (id: string) => void;
  onToggle: (id: string) => void;
  link?: ElementType;
};

const NAV_KEYS = ['ArrowDown', 'ArrowUp', 'Home', 'End', 'ArrowRight', 'ArrowLeft'];
const ROWS = 'a[data-nav], button[data-nav], [data-nav] > [data-slot="popover"] > button';

function Nav({ nav, groups, current, open, collapsed, contained, ready, pad, onPick, onToggle, link }: NavProps) {
  const uid = useId();
  const scroll = useRef<HTMLElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const items = useRef(new Map<string, HTMLElement>());
  const [box, setBox] = useState<{ y: number; h: number } | null>(null);
  const [glide, setGlide] = useState(false);
  const [fly, setFlyId] = useState<string | null>(null);
  const shape = [...flatten(nav), ...groups.flatMap((group) => group.items)].map((item) => item.id).join('|');
  const chain = pathTo(nav, current);
  const within = chain.slice(0, -1);
  const shut = collapsed ? chain[0] : within.find((id) => !open.includes(id));
  const mark = shut ?? current;

  const mount = useCallback((id: string, node: HTMLElement | null) => {
    if (node) items.current.set(id, node);
    else items.current.delete(id);
  }, []);

  const measure = useCallback(() => {
    const el = mark ? items.current.get(mark) : undefined;
    if (!el) {
      setBox(null);
      return;
    }
    const next = { y: el.offsetTop, h: el.offsetHeight };
    setBox((prev) => (prev && prev.y === next.y && prev.h === next.h ? prev : next));
  }, [mark]);

  useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => {
      measure();
      second = requestAnimationFrame(() => setGlide(true));
    });
    const observer = new ResizeObserver(measure);
    if (scroll.current) observer.observe(scroll.current);
    if (content.current) observer.observe(content.current);
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
      observer.disconnect();
    };
  }, [measure, shape, collapsed]);

  // Keeps the current row in view when the page changes.
  useEffect(() => {
    const box = view.current;
    const el = current ? items.current.get(current) : undefined;
    if (!box || !el || el.offsetParent === null) return;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top < box.scrollTop + pad) box.scrollTop = Math.max(0, top - pad);
    else if (bottom > box.scrollTop + box.clientHeight - pad) box.scrollTop = bottom - box.clientHeight + pad;
  }, [current, pad]);

  const setFly = useCallback((id: string, next: boolean) => {
    setFlyId((prev) => (next ? id : prev === id ? null : prev));
  }, []);

  const ctx: NavCtx = {
    collapsed,
    contained,
    ready,
    current,
    mark,
    open,
    within,
    fly,
    setFly,
    panel: (id) => `${uid}-${encodeURIComponent(id)}`,
    onPick: (id) => {
      setFlyId(null);
      onPick(id);
    },
    onToggle,
    mount,
    link,
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!NAV_KEYS.includes(event.key) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const inFly = (event.target as HTMLElement).closest('[data-fly-list]');
    const scope = inFly ?? scroll.current;
    if (!scope) return;
    const rows = Array.from(scope.querySelectorAll<HTMLElement>(inFly ? '[data-fly-row]' : ROWS)).filter(
      (el) => !el.closest('[inert]') && (inFly || !el.closest('[data-fly-list]')),
    );
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const row = rows[at];
    if (!row) return;
    const go = (index: number) => {
      event.preventDefault();
      rows[(index + rows.length) % rows.length]?.focus();
    };
    const expanded = row.getAttribute('aria-expanded');
    if (event.key === 'ArrowDown') go(at + 1);
    else if (event.key === 'ArrowUp') go(at - 1);
    else if (event.key === 'Home') go(0);
    else if (event.key === 'End') go(rows.length - 1);
    else if (inFly || row.parentElement?.matches('[data-slot="popover"]')) return;
    else if (event.key === 'ArrowRight' && expanded === 'false') {
      event.preventDefault();
      onToggle(row.dataset.nav ?? '');
    } else if (event.key === 'ArrowRight' && expanded === 'true') {
      event.preventDefault();
      rows[at + 1]?.focus();
    } else if (event.key === 'ArrowLeft' && expanded === 'true') {
      event.preventDefault();
      onToggle(row.dataset.nav ?? '');
    } else if (event.key === 'ArrowLeft' && row.dataset.parent) {
      event.preventDefault();
      rows.find((el) => el.dataset.nav === row.dataset.parent)?.focus();
    }
  };

  const entry = (item: RailGroupItem) => (
    <li key={item.id}>
      <Entry
        id={item.id}
        label={item.label}
        href={item.href}
        glyph={<span className={S.chip}>{item.initial ?? item.label.charAt(0)}</span>}
        depth={0}
        on={item.id === current}
        marked={item.id === mark}
        collapsed={collapsed}
        contained={contained}
        onPick={ctx.onPick}
        mount={mount}
        link={link}
      />
    </li>
  );

  return (
    <nav ref={scroll} aria-label="Primary" onKeyDown={onKeyDown} data-collapsed={collapsed} className={S.scroll}>
      <ScrollArea viewportRef={view} className={S.fill} viewportClassName={S.view}>
        <span
          aria-hidden="true"
          data-glide={glide}
          className={S.mark}
          style={{ left: pad, right: pad, height: box?.h ?? 0, opacity: box ? 1 : 0, transform: `translateY(${box?.y ?? 0}px)` }}
        />
        <div style={{ padding: pad }}>
          <div ref={content}>
            <ul className={S.list}>
              {nav.map((item) => (
                <li key={item.id}>
                  <Node item={item} depth={0} glyph={item.icon ?? <span className={S.chip}>{item.label.charAt(0)}</span>} ctx={ctx} />
                </li>
              ))}
            </ul>
            {groups.map((group, g) => (
              <div key={group.title} className={S.section}>
                <p id={`${uid}-group-${g}`} className={S.heading}>
                  <span data-collapsed={collapsed} className={S.caption}>
                    {group.title}
                  </span>
                  <span aria-hidden="true" data-collapsed={collapsed} className={S.rule} />
                </p>
                <ul aria-labelledby={`${uid}-group-${g}`} className={S.list}>
                  {group.items.map(entry)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </ScrollArea>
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
  expanded: expandedProp,
  defaultExpanded,
  onExpandedChange,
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
  userPlace = 'header',
  tone = 'plain',
  contentWidth = 'full',
  contentPadding = 'default',
  breakpoint = 720,
  sideAction,
  linkComponent,
  bottomBar,
  title,
  back,
  className,
}: RailShellProps) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);
  const refocus = useRef<string | null>(null);
  const hint = useKeyHint();
  const [inner, setInner] = useState(defaultCurrent ?? firstLeaf(nav)?.id);
  const [innerOpen, setInnerOpen] = useState(() => [
    ...new Set([...(defaultExpanded ?? []), ...pathTo(nav, matchCurrent(nav, currentProp ?? defaultCurrent ?? firstLeaf(nav)?.id)).slice(0, -1)]),
  ]);
  const [innerCollapsed, setInnerCollapsed] = useState(defaultCollapsed);
  const [narrow, setNarrow] = useState(false);
  const [ready, setReady] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const everything = [...nav, ...groups.flatMap((group) => group.items)];
  const rawCurrent = currentProp ?? inner;
  const current = matchCurrent(everything, rawCurrent) ?? rawCurrent;
  const collapsed = collapsedProp ?? innerCollapsed;
  const storeKey = persistKey ? `pixikit:rail-shell:${persistKey}` : undefined;
  const label = flatten(everything).find((item) => item.id === current)?.label;
  const open = expandedProp ?? innerOpen;
  const openRef = useRef(open);
  const currentRef = useRef(current);
  const parents = pathTo(nav, current).slice(0, -1).join('|');

  useEffect(() => {
    openRef.current = open;
    currentRef.current = current;
  });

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
          const sections = JSON.parse(localStorage.getItem(`${storeKey}:open`) ?? 'null') as unknown;
          if (Array.isArray(sections)) {
            const ids = sections.filter((id): id is string => typeof id === 'string');
            setInnerOpen([...new Set([...ids, ...pathTo(nav, currentRef.current).slice(0, -1)])]);
          }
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
    // The saved sections are read once per key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeKey]);

  useEffect(() => {
    if (!storeKey || !ready || expandedProp !== undefined) return;
    try {
      localStorage.setItem(`${storeKey}:open`, JSON.stringify(innerOpen));
    } catch {
      // Storage can be blocked.
    }
  }, [storeKey, ready, expandedProp, innerOpen]);

  const setOpen = (ids: string[]) => {
    if (expandedProp === undefined) setInnerOpen(ids);
    onExpandedChange?.(ids);
  };

  // A section with the current page in it opens itself.
  useEffect(() => {
    const need = parents.split('|').filter((id) => id && !openRef.current.includes(id));
    if (need.length) setOpen([...openRef.current, ...need]);
    // Only when the current page moves into other sections.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parents]);

  const toggle = (id: string) => setOpen(open.includes(id) ? open.filter((x) => x !== id) : [...open, id]);

  // A link that swaps its tooltip wrapper is remounted; give it focus back.
  useEffect(() => {
    const id = refocus.current;
    refocus.current = null;
    if (!id) return;
    const rows = Array.from(root.current?.querySelectorAll<HTMLElement>('[data-nav]') ?? []);
    for (const wanted of pathTo(nav, id).reverse().concat(id)) {
      const row = rows.find((el) => el.dataset.nav === wanted);
      if (!row) continue;
      (row.matches('a,button') ? row : row.querySelector('button'))?.focus({ preventScroll: true });
      break;
    }
    // Only when the sidebar changes width.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      refocus.current = active instanceof HTMLElement ? (active.closest<HTMLElement>('[data-nav]')?.dataset.nav ?? null) : null;
      setCollapsed(!collapsed);
    } else if (key === 'k' && search && onSearch) {
      event.preventDefault();
      onSearch();
    }
  };

  const ownMenu = (userMenu ?? []).filter(isRow);
  const footTools = !header && Boolean(actions);
  const footUser = user && (!header || userPlace === 'side') ? user : undefined;

  const topBar = narrow ? (
    <div data-compact="true" className={S.bar}>
      {!bottomBar && (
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
      )}
      {back && <Back back={back} link={linkComponent} />}
      <span data-pad={Boolean(bottomBar) && !back} className={S.crumb}>
        {title ?? label}
      </span>
      {search && <Find place="icon" contained={contained} hint={hint} onSearch={onSearch} />}
      {actions}
    </div>
  ) : header ? (
    <div data-compact="false" className={S.bar}>
      {back && <Back back={back} link={linkComponent} />}
      <span className={S.crumb}>{title ?? label}</span>
      {search && <Find place="bar" contained={contained} hint={hint} onSearch={onSearch} />}
      {actions}
      {user && userPlace === 'header' && <Who user={user} menu={userMenu} place="bar" collapsed={false} contained={contained} />}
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
            {sideAction && (
              <div data-collapsed={collapsed} className={S.action}>
                {sideAction}
              </div>
            )}
            {search && !header && (
              <div className={S.finder}>
                <Find place="side" collapsed={collapsed} contained={contained} hint={hint} onSearch={onSearch} />
              </div>
            )}
            <Nav
              nav={nav}
              groups={groups}
              current={current}
              open={open}
              collapsed={collapsed}
              contained={contained}
              ready={ready}
              pad={12}
              onPick={pick}
              onToggle={toggle}
              link={linkComponent}
            />
            {(footTools || footUser) && (
              <div className={S.foot}>
                {footTools && (
                  <div data-collapsed={collapsed} className={S.tools}>
                    {actions}
                  </div>
                )}
                {footUser && <Who user={footUser} menu={userMenu} place="foot" collapsed={collapsed} contained={contained} />}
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
        <ScrollArea className={S.fill} viewportClassName={S.pane}>
          <main ref={main} id={`${uid}-main`} tabIndex={-1} className={S.main}>
            <div data-width={contentWidth} data-compact={narrow} data-padding={contentPadding} className={S.page}>
              {children}
            </div>
          </main>
        </ScrollArea>
        {narrow && bottomBar && <div className={S.dock}>{bottomBar}</div>}
      </div>
      {narrow && !bottomBar && (
        <Sheet
          open={drawer}
          onOpenChange={setDrawer}
          side="left"
          size={288}
          title="Navigation"
          portal={!contained}
        >
          <div data-tone="plain" className={S.drawer}>
            {sideAction && (
              <div data-collapsed={false} data-place="drawer" className={S.action}>
                {sideAction}
              </div>
            )}
            <Nav
              nav={nav}
              groups={groups}
              current={current}
              open={open}
              collapsed={false}
              contained={contained}
              ready
              pad={0}
              onPick={pick}
              onToggle={toggle}
              link={linkComponent}
            />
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
