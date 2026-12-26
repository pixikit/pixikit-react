'use client';

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type UIEvent,
} from 'react';
import { useDismiss } from '@/lib/pixikit/layer';
import { Menu, type MenuEntry, type MenuItem } from '@/components/pixikit/menu';
import { ScrollArea } from '@/components/pixikit/scroll-area';
import { Tooltip } from '@/components/pixikit/tooltip';

export type DeckNavItem = {
  /** What `current` and `onNavigate` name the link by. */
  id: string;
  label: string;
  /** Where the link points; a plain click still calls `onNavigate`. */
  href?: string;
  /** A small icon, shown in the collapsed panel. */
  icon?: ReactNode;
  /** A number shown as a badge. */
  count?: number;
};

export type DeckGroupItem = {
  id: string;
  label: string;
  href?: string;
  /** The letter shown in the item's chip. Default: the first letter of the label. */
  initial?: string;
};

export type DeckGroup = {
  /** The heading of the list. */
  title: string;
  items: DeckGroupItem[];
};

export type DeckUser = {
  name: string;
  /** A second line under the name, such as a role or a handle. */
  detail?: string;
  /** An image address; without one the initials are shown. */
  avatar?: string;
};

export type DeckSecondaryItem = {
  id: string;
  label: string;
};

export type DeckShellProps = {
  /** The main links, in order. Links that do not fit move into a More menu. */
  nav: DeckNavItem[];
  /** Secondary labelled lists, shown in the collapsed panel. */
  groups?: DeckGroup[];
  /** The id of the current page, when you hold the state. */
  current?: string;
  /** The id of the current page at first, when the shell holds the state. */
  defaultCurrent?: string;
  /** Called with the id of the link the user picks. */
  onNavigate?: (id: string) => void;
  /** The logo or name at the start of the bar. */
  brand?: ReactNode;
  /** The signed-in person. */
  user?: DeckUser;
  /** The rows of the menu the user button opens. */
  userMenu?: MenuEntry[];
  /** Shows a search button with its shortcut hint. */
  search?: boolean;
  /** Called when the search button is pressed or Cmd or Ctrl plus K is used inside the shell. */
  onSearch?: () => void;
  /** Extra controls in the bar, such as a notifications button. */
  actions?: ReactNode;
  /** The page. */
  children?: ReactNode;
  /** Keeps menus and tooltips inside the shell instead of on the page. */
  contained?: boolean;
  /** The height of the shell: px or any CSS length. It fills this, never the window. */
  height?: number | string;
  /** The bar surface: the page colour, muted, or inverted. */
  tone?: 'plain' | 'muted' | 'inverted';
  /** How the current link is marked: a line under it or a soft pill behind it. */
  linkStyle?: 'underline' | 'pill';
  /** A page heading shown in a band under the bar. */
  title?: string;
  /** Controls at the end of the heading band, such as a button. */
  titleActions?: ReactNode;
  /** Makes the heading band tall and tinted, and lets the page card rise over its lower edge. */
  overlap?: boolean;
  /** A second row of links under the bar. */
  secondary?: DeckSecondaryItem[];
  /** The id of the current secondary link, when you hold the state. */
  secondaryCurrent?: string;
  /** Called with the id of the secondary link the user picks. */
  onSecondaryNavigate?: (id: string) => void;
  /** Slides the bar away when the page scrolls down and back when it scrolls up. */
  hideOnScroll?: boolean;
  /** Below this width in px the links collapse into a panel under the bar. */
  breakpoint?: number;
  /** Centres the page in a maximum width. */
  contentWidth?: 'full' | 'contained';
  className?: string;
};

const S = {
  root: 'relative isolate box-border w-full min-w-0 overflow-hidden rounded-xl border border-solid border-[var(--border)] bg-[var(--background)] text-sm text-[color:var(--foreground)]',
  skip: 'absolute left-3 top-3 z-[60] rounded-lg bg-[var(--foreground)] px-3 py-2 text-sm font-medium text-[color:var(--background)] no-underline outline-none transition-transform duration-150 [transform:translateY(-250%)] focus:[transform:none] focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none',
  scroll: 'h-full',
  top: 'sticky top-0 z-10 border-0 border-b border-solid border-[color:var(--pk-line)] bg-[var(--background)] text-[color:var(--pk-fg)] transition-[transform,box-shadow] duration-[300ms] ease-[cubic-bezier(0.22,1,0.36,1)] [--pk-fg:var(--foreground)] [--pk-dim:var(--muted-foreground)] [--pk-line:var(--border)] [--pk-pill:var(--muted)] data-[scrolled=true]:shadow-[0_8px_16px_-12px_rgb(0_0_0/0.3)] data-[hidden=true]:pointer-events-none data-[hidden=true]:shadow-none data-[hidden=true]:[transform:translateY(-100%)] data-[tone=muted]:bg-[var(--muted)] data-[tone=muted]:[--pk-pill:var(--background)] data-[tone=inverted]:bg-[var(--foreground)] data-[tone=inverted]:[--pk-fg:var(--background)] data-[tone=inverted]:[--pk-dim:color-mix(in_oklab,var(--background)_62%,transparent)] data-[tone=inverted]:[--pk-line:color-mix(in_oklab,var(--background)_18%,transparent)] data-[tone=inverted]:[--pk-pill:color-mix(in_oklab,var(--background)_18%,transparent)] motion-reduce:transition-none',
  bar: 'flex h-14 items-center gap-3 px-4 data-[compact=true]:gap-2 data-[compact=true]:px-3',
  brand: 'flex shrink-0 items-center gap-2.5 whitespace-nowrap pr-2 text-sm font-semibold',
  links: 'relative flex min-w-0 flex-1 items-center gap-1 data-[link=underline]:self-stretch',
  fill: 'min-w-0 flex-1',
  mark: 'pointer-events-none absolute left-0 top-0 data-[link=pill]:rounded-lg data-[link=pill]:bg-[var(--pk-pill)] data-[link=underline]:rounded-full data-[link=underline]:bg-[var(--pk-fg)] data-[glide=true]:transition-[transform,width,height] data-[glide=true]:duration-[320ms] data-[glide=true]:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:!transition-none',
  item: 'relative z-[1] inline-flex shrink-0 cursor-pointer select-none items-center gap-2 whitespace-nowrap border-0 bg-transparent px-3 font-[inherit] text-sm font-medium text-[color:var(--pk-dim)] no-underline outline-none transition-colors duration-150 hover:text-[color:var(--pk-fg)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)] data-[current=true]:text-[color:var(--pk-fg)] data-[link=pill]:h-9 data-[link=pill]:rounded-lg data-[link=underline]:self-stretch data-[link=underline]:rounded-md motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  count: 'inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--pk-fg)_12%,transparent)] px-1.5 text-[12px] font-medium leading-none tabular-nums text-[color:var(--pk-fg)]',
  more: 'inline-flex shrink-0 data-[link=underline]:self-stretch [&>[data-slot=menu]>button]:relative [&>[data-slot=menu]>button]:z-[1] [&>[data-slot=menu]>button]:h-9 [&>[data-slot=menu]>button]:gap-1.5 [&>[data-slot=menu]>button]:rounded-lg [&>[data-slot=menu]>button]:border-0 [&>[data-slot=menu]>button]:bg-transparent [&>[data-slot=menu]>button]:px-3 [&>[data-slot=menu]>button]:text-[color:var(--pk-dim)] [&>[data-slot=menu]>button:hover]:bg-transparent [&>[data-slot=menu]>button:hover]:text-[color:var(--pk-fg)] [&>[data-slot=menu]>button[data-state=open]]:bg-transparent data-[current=true]:[&>[data-slot=menu]>button]:text-[color:var(--pk-fg)] data-[link=underline]:[&>[data-slot=menu]>button]:h-auto',
  ghost: 'pointer-events-none invisible absolute left-0 top-0 flex gap-1 whitespace-nowrap',
  search:
    'relative box-border inline-flex h-9 min-w-0 shrink-0 cursor-pointer items-center gap-2 overflow-hidden whitespace-nowrap rounded-lg border border-solid border-[color:var(--pk-line)] bg-transparent px-2.5 text-left font-[inherit] text-sm text-[color:var(--pk-dim)] outline-none transition-colors duration-150 hover:text-[color:var(--pk-fg)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[place=bar]:w-56 data-[place=icon]:w-9 data-[place=icon]:justify-center data-[place=icon]:px-0 motion-reduce:transition-none [&_svg]:size-4 [&_svg]:shrink-0 [@media(pointer:coarse)]:min-h-11',
  find: 'min-w-0 flex-1 truncate',
  kbd: 'shrink-0 rounded border border-solid border-[color:var(--pk-line)] px-1 font-[inherit] text-[12px] leading-4 tabular-nums',
  user: 'inline-flex shrink-0 [&>[data-slot=menu]>button]:size-9 [&>[data-slot=menu]>button]:justify-center [&>[data-slot=menu]>button]:rounded-full [&>[data-slot=menu]>button]:border-0 [&>[data-slot=menu]>button]:bg-transparent [&>[data-slot=menu]>button]:p-0 [&>[data-slot=menu]>button]:text-[color:var(--pk-fg)] [&>[data-slot=menu]>button:hover]:bg-[color-mix(in_oklab,var(--pk-fg)_10%,transparent)] [&>[data-slot=menu]>button[data-state=open]]:bg-[color-mix(in_oklab,var(--pk-fg)_10%,transparent)]',
  face: 'grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--pk-fg)_14%,transparent)] text-xs font-semibold text-[color:var(--pk-fg)] [&_img]:size-full [&_img]:object-cover',
  account: 'grid leading-tight',
  name: 'truncate text-sm font-medium',
  detail: 'truncate text-xs font-normal text-[color:var(--pk-dim)]',
  handle: 'text-xs text-[color:var(--muted-foreground)]',
  burger:
    'inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent p-0 text-[color:var(--pk-fg)] outline-none transition-colors duration-150 hover:bg-[color-mix(in_oklab,var(--pk-fg)_10%,transparent)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11',
  upper: '[transform-box:fill-box] [transform-origin:center] transition-[transform,opacity] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[open=true]:[transform:translateY(4px)_rotate(45deg)] motion-reduce:transition-none',
  middle: '[transform-box:fill-box] [transform-origin:center] transition-[transform,opacity] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[open=true]:opacity-0 data-[open=true]:[transform:scaleX(0.2)] motion-reduce:transition-none',
  lower: '[transform-box:fill-box] [transform-origin:center] transition-[transform,opacity] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[open=true]:[transform:translateY(-4px)_rotate(-45deg)] motion-reduce:transition-none',
  sub: 'relative flex items-stretch gap-1',
  subWide: 'px-4',
  subTight: 'px-2',
  subitem:
    'relative z-[1] inline-flex h-10 shrink-0 cursor-pointer select-none items-center whitespace-nowrap border-0 bg-transparent px-2 font-[inherit] text-sm font-medium text-[color:var(--pk-dim)] outline-none transition-colors duration-150 hover:text-[color:var(--pk-fg)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)] data-[current=true]:text-[color:var(--pk-fg)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  panel: 'grid grid-rows-[0fr] transition-[grid-template-rows] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[open=true]:grid-rows-[1fr] motion-reduce:transition-none',
  clip: 'min-h-0 overflow-hidden',
  sheet: 'border-0 border-t border-solid border-[color:var(--pk-line)]',
  sheetView: 'grid gap-3 p-3',
  stack: 'm-0 grid list-none gap-0.5 p-0',
  row: 'flex h-10 w-full cursor-pointer select-none items-center gap-3 rounded-lg border-0 bg-transparent px-3 text-left font-[inherit] text-sm font-medium text-[color:var(--pk-dim)] no-underline opacity-0 outline-none transition-[opacity,transform,color,background-color] duration-[260ms] [transform:translateY(-6px)] hover:text-[color:var(--pk-fg)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)] disabled:cursor-not-allowed data-[open=true]:opacity-100 data-[open=true]:disabled:opacity-45 data-[open=true]:[transform:none] data-[open=true]:[transition-delay:calc(60ms+var(--pk-i)*35ms)] data-[current=true]:bg-[var(--pk-pill)] data-[current=true]:text-[color:var(--pk-fg)] motion-reduce:transition-none [&_svg]:size-[18px] [&_svg]:shrink-0 [@media(pointer:coarse)]:min-h-11',
  rowtext: 'min-w-0 flex-1 truncate',
  heading: 'm-0 px-3 pb-1 pt-2 text-xs font-medium text-[color:var(--pk-dim)]',
  chip: 'grid size-[18px] shrink-0 place-items-center rounded bg-[color-mix(in_oklab,var(--pk-fg)_12%,transparent)] text-[12px] font-semibold leading-none text-[color:var(--pk-fg)]',
  me: 'flex items-center gap-2.5 px-3 pb-1 pt-2',
  band: 'border-0 border-b border-solid border-[var(--border)] data-[overlap=true]:border-b-0 data-[overlap=true]:bg-[color-mix(in_oklab,var(--primary)_9%,var(--muted))] data-[overlap=true]:pb-20 data-[overlap=true]:pt-6',
  wrap: 'box-border w-full px-6 data-[compact=true]:px-4 data-[width=contained]:mx-auto data-[width=contained]:max-w-5xl',
  head: 'flex flex-wrap items-center justify-between gap-3 py-5 data-[overlap=true]:py-2',
  title: 'm-0 text-2xl font-semibold leading-8 tracking-tight',
  tools: 'flex shrink-0 items-center gap-2',
  main: 'relative outline-none data-[overlap=true]:-mt-14',
  card: 'rounded-xl border border-solid border-[var(--border)] bg-[var(--card)] [--field:var(--background)] p-5 text-[color:var(--card-foreground,var(--foreground))] shadow-[0_8px_24px_-12px_rgb(0_0_0/0.2)]',
  page: 'py-6',
  hidden: 'sr-only',
};

const GAP = 4;
const LINE = 2;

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

function Down() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" {...stroke}>
      <path d="M4 6.5l4 4 4-4" />
    </svg>
  );
}

function Face({ user }: { user: DeckUser }) {
  return (
    <span aria-hidden="true" className={S.face}>
      {user.avatar ? <img src={user.avatar} alt="" /> : initials(user.name)}
    </span>
  );
}

type Box = { x: number; y: number; w: number; h: number };

/** Measures the element of the current link inside `frame` so one marker can glide to it. */
function useMark(active: string | undefined, shape: string, line: boolean, pad: number) {
  const frame = useRef<HTMLDivElement>(null);
  const items = useRef(new Map<string, HTMLElement>());
  const [box, setBox] = useState<Box | null>(null);
  const [glide, setGlide] = useState(false);

  const mount = useCallback((id: string, node: HTMLElement | null) => {
    if (node) items.current.set(id, node);
    else items.current.delete(id);
  }, []);

  const measure = useCallback(() => {
    const el = active ? items.current.get(active) : undefined;
    const host = frame.current;
    if (!el || !host) {
      setBox(null);
      return;
    }
    const next = line
      ? { x: el.offsetLeft + pad, y: host.offsetHeight - LINE, w: Math.max(0, el.offsetWidth - pad * 2), h: LINE }
      : { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
    setBox((prev) => (prev && prev.x === next.x && prev.y === next.y && prev.w === next.w && prev.h === next.h ? prev : next));
  }, [active, line, pad]);

  useEffect(() => {
    let second = 0;
    const first = requestAnimationFrame(() => {
      measure();
      second = requestAnimationFrame(() => setGlide(true));
    });
    const observer = new ResizeObserver(measure);
    if (frame.current) observer.observe(frame.current);
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
      observer.disconnect();
    };
  }, [measure, shape]);

  return { frame, mount, box, glide };
}

type MarkProps = { box: Box | null; glide: boolean; link: 'underline' | 'pill' };

function Mark({ box, glide, link }: MarkProps) {
  return (
    <span
      aria-hidden="true"
      data-link={link}
      data-glide={glide}
      className={S.mark}
      style={{
        width: box?.w ?? 0,
        height: box?.h ?? 0,
        opacity: box ? 1 : 0,
        transform: `translate(${box?.x ?? 0}px, ${box?.y ?? 0}px)`,
      }}
    />
  );
}

type LinkProps = {
  id: string;
  label: string;
  href?: string;
  on: boolean;
  cls: string;
  link?: 'underline' | 'pill';
  count?: number;
  /** An icon or chip before the label; it also gives the link the panel row layout. */
  lead?: ReactNode;
  /** Whether the panel the link sits in is open. */
  open?: boolean;
  style?: CSSProperties;
  mount?: (id: string, node: HTMLElement | null) => void;
  onPick: (id: string) => void;
};

function Link({ id, label, href, on, cls, link, count, lead, open, style, mount, onPick }: LinkProps) {
  const shared = {
    ref: (node: HTMLElement | null) => mount?.(id, node),
    'data-current': on,
    'data-link': link,
    'data-open': open,
    style,
    'aria-current': on ? ('page' as const) : undefined,
    className: cls,
    onClick: (event: MouseEvent<HTMLElement>) => {
      if (href && (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
      event.preventDefault();
      onPick(id);
    },
  };
  const body = (
    <>
      {lead}
      {lead !== undefined ? <span className={S.rowtext}>{label}</span> : label}
      {count !== undefined && <span className={S.count}>{count}</span>}
    </>
  );
  return href ? (
    <a href={href} {...shared}>
      {body}
    </a>
  ) : (
    <button type="button" {...shared}>
      {body}
    </button>
  );
}

type FindProps = { place: 'bar' | 'icon'; contained: boolean; hint: string; onSearch?: () => void };

function Find({ place, contained, hint, onSearch }: FindProps) {
  const button = (
    <button type="button" data-place={place} onClick={onSearch} className={S.search}>
      <Magnifier />
      {place === 'bar' ? (
        <>
          <span className={S.find}>Search</span>
          <kbd className={S.kbd}>{hint}</kbd>
        </>
      ) : (
        <span className={S.hidden}>Search</span>
      )}
    </button>
  );
  return place === 'icon' ? (
    <Tooltip content="Search" shortcut={hint} placement="bottom" portal={!contained}>
      {button}
    </Tooltip>
  ) : (
    button
  );
}

/** A top bar app frame. Links that do not fit move into a More menu, a marker glides to the current link, and on a narrow frame the links open as a panel under the bar. */
export function DeckShell({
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
  tone = 'plain',
  linkStyle = 'underline',
  title,
  titleActions,
  overlap = false,
  secondary = [],
  secondaryCurrent: secondaryProp,
  onSecondaryNavigate,
  hideOnScroll = false,
  breakpoint = 760,
  contentWidth = 'full',
  className,
}: DeckShellProps) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const burger = useRef<HTMLButtonElement>(null);
  const main = useRef<HTMLElement>(null);
  const last = useRef(0);
  const hint = useKeyHint();
  const [inner, setInner] = useState(defaultCurrent ?? nav[0]?.id);
  const [innerSecond, setInnerSecond] = useState(secondary[0]?.id);
  const [size, setSize] = useState({ narrow: false, height: 640 });
  const [fit, setFit] = useState(nav.length);
  const [menu, setMenu] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { narrow } = size;
  const current = currentProp ?? inner;
  const second = secondaryProp ?? innerSecond;
  const link = linkStyle;
  const line = link === 'underline';
  const open = menu && narrow;
  const away = hideOnScroll && hidden && !open;
  const navShape = nav.map((item) => `${item.id}:${item.label}:${item.count ?? ''}`).join('|');
  const visible = nav.slice(0, fit);
  const overflow = nav.slice(fit);
  const inMore = overflow.some((item) => item.id === current);
  const active = inMore ? '__more' : current;

  const { frame: primaryFrame, mount: primaryMount, box: primaryBox, glide: primaryGlide } = useMark(active, `${navShape}|${fit}|${narrow}|${link}`, line, 12);
  const { frame: subFrame, mount: subMount, box: subBox, glide: subGlide } = useMark(second, secondary.map((item) => `${item.id}:${item.label}`).join('|'), true, 8);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const small = entry.contentRect.width < breakpoint;
      setSize((prev) => (prev.narrow === small && prev.height === entry.contentRect.height ? prev : { narrow: small, height: entry.contentRect.height }));
      if (!small) setMenu(false);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [breakpoint]);

  // Which links fit: a hidden copy of every link and of More gives their widths.
  useEffect(() => {
    const host = primaryFrame.current;
    if (narrow || !host) return;
    const compute = () => {
      const row = ghost.current;
      if (!row) return;
      const widths = Array.from(row.children).map((child) => (child as HTMLElement).offsetWidth);
      const more = widths.pop() ?? 0;
      const room = host.clientWidth;
      const all = widths.reduce((sum, w) => sum + w, 0) + GAP * Math.max(0, widths.length - 1);
      let count = widths.length;
      if (all > room) {
        count = 0;
        let used = more;
        for (const w of widths) {
          if (used + GAP + w > room) break;
          used += GAP + w;
          count += 1;
        }
      }
      setFit(count);
    };
    const frame = requestAnimationFrame(compute);
    const observer = new ResizeObserver(compute);
    observer.observe(host);
    let live = true;
    document.fonts?.ready.then(() => live && compute());
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [primaryFrame, narrow, navShape, link]);

  useDismiss(open, () => setMenu(false), [top], { escape: false });

  const pick = (id: string) => {
    if (currentProp === undefined) setInner(id);
    if (id !== current) onNavigate?.(id);
    setMenu(false);
  };

  const pickSecond = (id: string) => {
    if (secondaryProp === undefined) setInnerSecond(id);
    if (id !== second) onSecondaryNavigate?.(id);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && open) {
      setMenu(false);
      burger.current?.focus();
      return;
    }
    if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k' && search && onSearch) {
      event.preventDefault();
      onSearch();
    }
  };

  const onScroll = (event: UIEvent<HTMLDivElement>) => {
    const y = event.currentTarget.scrollTop;
    const dy = y - last.current;
    last.current = y;
    setScrolled(y > 2);
    if (y > 72 && dy > 6) setHidden(true);
    else if (dy < -6 || y <= 72) setHidden(false);
  };

  const ownMenu = (userMenu ?? []).filter(isRow);
  const moreItems: MenuEntry[] = overflow.map((item) => ({ id: item.id, label: item.label, onSelect: () => pick(item.id) }));
  let step = 0;
  const stagger = () => ({ '--pk-i': step++ }) as CSSProperties;
  const tools = (
    <>
      {search && <Find place={narrow ? 'icon' : 'bar'} contained={contained} hint={hint} onSearch={onSearch} />}
      {actions}
    </>
  );

  return (
    <div
      ref={root}
      data-slot="deck-shell"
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
      <ScrollArea onScroll={onScroll} className={S.scroll}>
        <div
          ref={top}
          data-tone={tone}
          data-hidden={away}
          data-scrolled={scrolled}
          onFocusCapture={() => setHidden(false)}
          className={S.top}
        >
          <div data-compact={narrow} className={S.bar}>
            <div className={S.brand}>{brand}</div>
            {narrow ? (
              <div className={S.fill} />
            ) : (
              <nav aria-label="Primary" ref={primaryFrame} data-link={link} className={S.links}>
                <Mark box={primaryBox} glide={primaryGlide} link={link} />
                {visible.map((item) => (
                  <Link
                    key={item.id}
                    id={item.id}
                    label={item.label}
                    href={item.href}
                    count={item.count}
                    on={item.id === current}
                    cls={S.item}
                    link={link}
                    mount={primaryMount}
                    onPick={pick}
                  />
                ))}
                {overflow.length > 0 && (
                  <span
                    ref={(node) => primaryMount('__more', node)}
                    data-link={link}
                    data-current={inMore}
                    className={S.more}
                  >
                    <Menu
                      trigger={
                        <>
                          More
                          <Down />
                        </>
                      }
                      items={moreItems}
                      placement="bottom-start"
                      portal={!contained}
                    />
                  </span>
                )}
                <div ref={ghost} aria-hidden="true" className={S.ghost}>
                  {nav.map((item) => (
                    <span key={item.id} data-link={link} className={S.item}>
                      {item.label}
                      {item.count !== undefined && <span className={S.count}>{item.count}</span>}
                    </span>
                  ))}
                  <span data-link={link} className={S.item}>
                    More
                    <Down />
                  </span>
                </div>
              </nav>
            )}
            {tools}
            {!narrow && user && (
              <div className={S.user}>
                {ownMenu.length ? (
                  <Menu
                    trigger={
                      <>
                        <Face user={user} />
                        <span className={S.hidden}>{user.name}</span>
                      </>
                    }
                    items={userMenu ?? []}
                    placement="bottom-end"
                    width={240}
                    portal={!contained}
                    header={
                      <span className={S.account}>
                        <span className={S.name}>{user.name}</span>
                        {user.detail && <span className={S.handle}>{user.detail}</span>}
                      </span>
                    }
                  />
                ) : (
                  <Face user={user} />
                )}
              </div>
            )}
            {narrow && (
              <button
                ref={burger}
                type="button"
                aria-expanded={open}
                aria-controls={`${uid}-panel`}
                onClick={() => setMenu(!menu)}
                className={S.burger}
              >
                <svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20" {...stroke}>
                  <path d="M3 6h14" data-open={open} className={S.upper} />
                  <path d="M3 10h14" data-open={open} className={S.middle} />
                  <path d="M3 14h14" data-open={open} className={S.lower} />
                </svg>
                <span className={S.hidden}>{open ? 'Close menu' : 'Open menu'}</span>
              </button>
            )}
          </div>
          {secondary.length > 0 && (
            <nav aria-label="Section">
              <ScrollArea orientation="horizontal" type="scroll" size={4} viewportRef={subFrame} viewportClassName={[S.sub, narrow ? S.subTight : S.subWide].join(' ')}>
                <Mark box={subBox} glide={subGlide} link="underline" />
                {secondary.map((item) => (
                  <Link key={item.id} id={item.id} label={item.label} on={item.id === second} cls={S.subitem} mount={subMount} onPick={pickSecond} />
                ))}
              </ScrollArea>
            </nav>
          )}
          {narrow && (
            <div id={`${uid}-panel`} data-open={open} inert={!open} className={S.panel}>
              <div className={S.clip}>
                <ScrollArea className={S.sheet} viewportClassName={S.sheetView} maxHeight={Math.max(160, size.height - 120)}>
                  <nav aria-label="Primary">
                    <ul className={S.stack}>
                      {nav.map((item) => (
                        <li key={item.id}>
                          <Link
                            id={item.id}
                            label={item.label}
                            href={item.href}
                            count={item.count}
                            on={item.id === current}
                            cls={S.row}
                            lead={item.icon ?? <span className={S.chip}>{item.label.charAt(0)}</span>}
                            open={open}
                            style={stagger()}
                            onPick={pick}
                          />
                        </li>
                      ))}
                    </ul>
                    {groups.map((group, g) => (
                      <div key={group.title}>
                        <p id={`${uid}-group-${g}`} className={S.heading}>
                          {group.title}
                        </p>
                        <ul aria-labelledby={`${uid}-group-${g}`} className={S.stack}>
                          {group.items.map((item) => (
                            <li key={item.id}>
                              <Link
                                id={item.id}
                                label={item.label}
                                href={item.href}
                                on={item.id === current}
                                cls={S.row}
                                lead={<span className={S.chip}>{item.initial ?? item.label.charAt(0)}</span>}
                                open={open}
                                style={stagger()}
                                onPick={pick}
                              />
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </nav>
                  {user && (
                    <div>
                      <div className={S.me}>
                        <Face user={user} />
                        <span className={S.account}>
                          <span className={S.name}>{user.name}</span>
                          {user.detail && <span className={S.detail}>{user.detail}</span>}
                        </span>
                      </div>
                      <ul className={S.stack}>
                        {ownMenu.map((item) => (
                          <li key={item.id}>
                            <button
                              type="button"
                              data-open={open}
                              disabled={item.disabled}
                              style={stagger()}
                              onClick={() => {
                                item.onSelect?.();
                                setMenu(false);
                              }}
                              className={S.row}
                            >
                              {item.icon}
                              <span className={S.rowtext}>{item.label}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </ScrollArea>
              </div>
            </div>
          )}
        </div>
        {title && (
          <div data-overlap={overlap} className={S.band}>
            <div data-width={contentWidth} data-compact={narrow} className={S.wrap}>
              <div data-overlap={overlap} className={S.head}>
                <h1 className={S.title}>{title}</h1>
                {titleActions && <div className={S.tools}>{titleActions}</div>}
              </div>
            </div>
          </div>
        )}
        <main ref={main} id={`${uid}-main`} tabIndex={-1} data-overlap={Boolean(title) && overlap} className={S.main}>
          <div data-width={contentWidth} data-compact={narrow} className={S.wrap}>
            {title && overlap ? <div className={S.card}>{children}</div> : <div className={S.page}>{children}</div>}
          </div>
        </main>
      </ScrollArea>
    </div>
  );
}
