'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { ScrollArea } from '@/components/pixikit/scroll-area';
import { Skeleton } from '@/components/pixikit/skeleton';
import './stack-list.css';

export type StackStatus = 'online' | 'away' | 'offline' | 'success' | 'warning' | 'danger' | 'neutral';

export type StackAction = {
  id: string;
  label: string;
  /** `danger` colours the entry red. */
  tone?: 'default' | 'danger';
};

export type StackPerson = {
  id: string;
  name: string;
  avatar?: string;
};

export type StackLabel = {
  label: string;
  /** Any CSS colour. */
  color: string;
};

export type StackIndicator = {
  /** A small icon. */
  icon?: ReactNode;
  /** Short text after the icon, such as a count. */
  label?: string;
  /** `danger` colours it red. */
  tone?: 'default' | 'danger';
  /** Names an icon-only indicator for screen readers. */
  description?: string;
};

export type StackBadge = {
  label: string;
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
  /** `soft` tints the badge, `outline` draws a border, `solid` fills it; as for the Badge. Without it the tinted look with a border. */
  variant?: 'soft' | 'outline' | 'solid';
};

export type StackItem = {
  id: string;
  title: string;
  subtitle?: string;
  /** Makes the whole row a link. */
  href?: string;
  /** Image URL for the round avatar. */
  avatar?: string;
  /** A bare, muted icon in the leading slot instead of the round avatar. */
  icon?: ReactNode;
  /** Shown when there is no image or it has not loaded. Default: from the title. */
  initials?: string;
  /** A small dot on the avatar. */
  status?: StackStatus;
  /** A short value at the end of the row, such as a time. */
  meta?: string;
  /** A second, quieter line under the meta. */
  metaDetail?: string;
  badge?: StackBadge;
  /** More badges after `badge`, in order. */
  badges?: StackBadge[];
  /** Coloured labels on their own line under the text. */
  labels?: StackLabel[];
  /** Content at the end of the row after the meta, such as an amount or buttons. Clicks on buttons and links in it do not open the row. */
  end?: ReactNode;
  /** Content under the text, such as a row of chips or a progress bar. */
  children?: ReactNode;
  /** Small icons and short texts after the title, such as a paperclip or a note count. */
  indicators?: StackIndicator[];
  /** A quieter line under the subtitle. With it the subtitle is a subject line and bolds with the title when the row is unread. */
  preview?: string;
  /** A small overlapped group of avatars. */
  people?: StackPerson[];
  /** Bolds the title and shows a dot. */
  unread?: boolean;
  /** The section the row sits in when the list is grouped. */
  group?: string;
  /** The entries of the row menu. */
  actions?: StackAction[];
};

export type StackListProps = {
  /** The rows, in order. */
  items: StackItem[];
  /** Called when a row menu entry is picked. */
  onAction?: (itemId: string, actionId: string) => void;
  /** Called when a row is clicked. */
  onSelect?: (itemId: string) => void;
  /** The id of the open row; it is highlighted and marked as current. */
  selectedId?: string;
  /** Content under the rows, outside the scroll, such as a pager. */
  footer?: ReactNode;
  /** `card` frames the list. */
  surface?: 'plain' | 'card';
  /** How much room a row takes. */
  density?: 'comfortable' | 'compact';
  /** Lines between rows. */
  divided?: boolean;
  /** Sections the rows by their `group`, with sticky headings. */
  grouped?: boolean;
  /** With `grouped`, a slim rail of the group names on the end edge that scrolls to a group. */
  jumpRail?: boolean;
  /** The shape of the image or initials at the start of a row; `tile` is a tall photo, 60 by 72 px at the default size. */
  leadingShape?: 'circle' | 'square' | 'tile';
  /** The width in px of the image or initials at the start of a row; a `tile` is 1.2 times as tall. Without it the size follows `density`. */
  leadingSize?: number;
  /** `tile` puts an item's `icon` in a 40px rounded tinted tile; `plain` is a bare muted icon. */
  iconStyle?: 'plain' | 'tile';
  /** What sits at the end of a row. */
  trailing?: 'chevron' | 'menu' | 'none';
  /** Keeps titles and subtitles to one line. */
  truncate?: boolean;
  /** Container width in px below which the meta moves under the title. `0` keeps it at the row end. Default 420. */
  narrowAt?: number;
  /** Maximum height in px; the list then scrolls inside itself. */
  height?: number;
  /** Shows rows shaped like the real ones. */
  loading?: boolean;
  /** Shown when there are no rows. */
  empty?: ReactNode;
  /** Name for the list, read by screen readers. */
  ariaLabel?: string;
  className?: string;
};

const S = {
  root: 'pk-stack-list',
  scroll: 'pk-stack-list__scroll',
  view: 'pk-stack-list__view',
  viewOwn: 'pk-stack-list__view--own',
  viewRail: 'pk-stack-list__view--rail',
  section: 'pk-stack-list__section',
  heading: 'pk-stack-list__heading',
  list: 'pk-stack-list__list',
  item: 'pk-stack-list__item',
  row: 'pk-stack-list__row',
  avatar: 'pk-stack-list__avatar',
  glyph: 'pk-stack-list__glyph',
  face: 'pk-stack-list__face',
  image: 'pk-stack-list__image',
  dot: 'pk-stack-list__dot',
  body: 'pk-stack-list__body',
  line: 'pk-stack-list__line',
  title: 'pk-stack-list__title',
  subtitle: 'pk-stack-list__subtitle',
  badge: 'pk-stack-list__badge',
  unread: 'pk-stack-list__unread',
  people: 'pk-stack-list__people',
  person: 'pk-stack-list__person',
  aside: 'pk-stack-list__aside',
  meta: 'pk-stack-list__meta',
  detail: 'pk-stack-list__detail',
  narrow: 'pk-stack-list__narrow',
  chevron: 'pk-stack-list__chevron',
  trigger: 'pk-stack-list__trigger',
  menu: 'pk-stack-list__menu',
  option: 'pk-stack-list__option',
  rail: 'pk-stack-list__rail',
  ticks: 'pk-stack-list__ticks',
  tick: 'pk-stack-list__tick',
  empty: 'pk-stack-list__empty',
  placeholder: 'pk-stack-list__placeholder',
  lines: 'pk-stack-list__lines',
  boneLead: 'pk-stack-list__bone-lead',
  boneTitle: 'pk-stack-list__bone-title',
  boneText: 'pk-stack-list__bone-text',
  boneTight: 'pk-stack-list__bone-tight',
  hidden: 'pk-stack-list__hidden',
  indicator: 'pk-stack-list__indicator',
  preview: 'pk-stack-list__preview',
  tags: 'pk-stack-list__tags',
  extra: 'pk-stack-list__extra',
  end: 'pk-stack-list__end',
  footer: 'pk-stack-list__footer',
};

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const EXIT = 300;
const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Shown<T> = { item: T; leaving: boolean };

function mergeShown<T extends { id: string }>(prev: Shown<T>[], items: T[]): Shown<T>[] {
  const next: Shown<T>[] = items.map((item) => ({ item, leaving: false }));
  const ids = new Set(items.map((item) => item.id));
  let anchor = -1;
  for (const entry of prev) {
    if (ids.has(entry.item.id)) {
      anchor = next.findIndex((e) => e.item.id === entry.item.id);
      continue;
    }
    next.splice(anchor + 1, 0, { item: entry.item, leaving: true });
    anchor += 1;
  }
  return next;
}

/** Keeps removed items for a moment so they can leave. */
function useShown<T extends { id: string }>(items: T[]) {
  const [shown, setShown] = useState<Shown<T>[]>(() => items.map((item) => ({ item, leaving: false })));
  const [seen, setSeen] = useState(items);
  if (seen !== items) {
    setSeen(items);
    setShown(mergeShown(shown, items));
  }
  const going = shown
    .filter((entry) => entry.leaving)
    .map((entry) => entry.item.id)
    .join('|');
  useEffect(() => {
    if (!going) return;
    const timer = window.setTimeout(() => setShown((list) => list.filter((entry) => !entry.leaving)), calm() ? 0 : EXIT);
    return () => window.clearTimeout(timer);
  }, [going]);
  return shown;
}

type Flip = {
  nodes: Map<string, HTMLElement>;
  marks: Map<string, { x: number; y: number }>;
  sync: () => void;
};

/** Rows that moved since the last render glide from where they were. */
function useFlip(): Flip {
  const [flip] = useState<Flip>(() => {
    const nodes = new Map<string, HTMLElement>();
    const marks = new Map<string, { x: number; y: number }>();
    return {
      nodes,
      marks,
      sync: () => {
        marks.clear();
        nodes.forEach((el, id) => marks.set(id, { x: el.offsetLeft, y: el.offsetTop }));
      },
    };
  });
  useLayoutEffect(() => {
    const before = new Map(flip.marks);
    flip.sync();
    if (calm()) return;
    flip.nodes.forEach((el, id) => {
      const was = before.get(id);
      const now = flip.marks.get(id);
      if (!was || !now || (was.x === now.x && was.y === now.y)) return;
      el.animate([{ transform: `translate(${was.x - now.x}px, ${was.y - now.y}px)` }, { transform: 'none' }], { duration: 380, easing: EASE });
    });
  });
  return flip;
}

const Chevron = ({ className }: { className: string }) => (
  <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={className}>
    <path d="M6 3.5l4.5 4.5L6 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** The width and height of the leading slot when the shape or size is set; none keeps the default. */
const leadBox = (shape: 'circle' | 'square' | 'tile', size?: number): CSSProperties | undefined => {
  if (size === undefined && shape !== 'tile') return undefined;
  const width = size ?? 60;
  return { width, height: shape === 'tile' ? Math.round(width * 1.2) : width };
};

const initialsOf = (title: string) =>
  title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('');

function Face({ src, label, className, imageClass, shape }: { src?: string; label: string; className: string; imageClass: string; shape?: string }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (img.current?.complete && img.current.naturalWidth > 0) setLoaded(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <span aria-hidden="true" data-shape={shape} className={className}>
      {label}
      {src && !failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={img} src={src} alt="" data-loaded={loaded} className={imageClass} onLoad={() => setLoaded(true)} onError={() => setFailed(true)} />
      )}
    </span>
  );
}

type MenuProps = { title: string; actions: StackAction[]; onPick: (actionId: string) => void; focusMark: boolean };

function RowMenu({ title, actions, onPick, focusMark }: MenuProps) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const id = useId();

  useLayoutEffect(() => {
    const anchor = trigger.current;
    const el = menu.current;
    if (!open || !anchor || !el) return;
    const rect = anchor.getBoundingClientRect();
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const below = rect.bottom + 4;
    el.style.left = `${Math.max(8, Math.min(rect.right - w, window.innerWidth - w - 8))}px`;
    el.style.top = `${below + h > window.innerHeight - 8 ? Math.max(8, rect.top - h - 4) : below}px`;
    el.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    if (!calm()) el.animate([{ opacity: 0, transform: 'translateY(-4px) scale(0.98)' }, { opacity: 1, transform: 'none' }], { duration: 160, easing: EASE });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const away = (event: Event) => {
      const target = event.target as Node;
      if (menu.current?.contains(target) || trigger.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    window.addEventListener('resize', away);
    window.addEventListener('scroll', away, true);
    return () => {
      document.removeEventListener('pointerdown', away);
      window.removeEventListener('resize', away);
      window.removeEventListener('scroll', away, true);
    };
  }, [open]);

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  };

  const onMenuKey = (event: KeyboardEvent<HTMLDivElement>) => {
    event.stopPropagation();
    const entries = [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const at = entries.indexOf(document.activeElement as HTMLElement);
    const go = (index: number) => {
      event.preventDefault();
      entries[(index + entries.length) % entries.length]?.focus();
    };
    if (event.key === 'ArrowDown') go(at + 1);
    else if (event.key === 'ArrowUp') go(at < 0 ? -1 : at - 1);
    else if (event.key === 'Home') go(0);
    else if (event.key === 'End') go(-1);
    else if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
    } else if (event.key === 'Tab') close(false);
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        data-open={open}
        className={S.trigger}
        {...(focusMark ? { 'data-row-focus': '' } : {})}
        onClick={(event) => {
          event.stopPropagation();
          setOpen((value) => !value);
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            event.stopPropagation();
            setOpen(true);
          }
        }}
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" width="16" height="16">
          <circle cx="3.5" cy="8" r="1.25" />
          <circle cx="8" cy="8" r="1.25" />
          <circle cx="12.5" cy="8" r="1.25" />
        </svg>
        <span className={S.hidden}>Options for {title}</span>
      </button>
      {open &&
        createPortal(
          <div ref={menu} id={id} role="menu" aria-label={`Options for ${title}`} className={S.menu} onKeyDown={onMenuKey}>
            {actions.map((action) => (
              <button
                key={action.id}
                type="button"
                role="menuitem"
                tabIndex={-1}
                data-tone={action.tone ?? 'default'}
                className={S.option}
                onClick={() => {
                  close(true);
                  onPick(action.id);
                }}
              >
                {action.label}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}

type RowProps = {
  item: StackItem;
  leaving: boolean;
  index: number;
  first: boolean;
  settled: boolean;
  flip: Flip;
  density: 'comfortable' | 'compact';
  divided: boolean;
  trailing: 'chevron' | 'menu' | 'none';
  truncate: boolean;
  narrow: boolean;
  shape: 'circle' | 'square' | 'tile';
  lead?: number;
  iconStyle: 'plain' | 'tile';
  selected: boolean;
  onSelect?: (itemId: string) => void;
  onAction?: (itemId: string, actionId: string) => void;
};

function Row({ item, leaving, index, first, settled, flip, density, divided, trailing, truncate, narrow, shape, lead, iconStyle, selected, onSelect, onAction }: RowProps) {
  const el = useRef<HTMLLIElement>(null);
  const { id } = item;

  useLayoutEffect(() => {
    const node = el.current;
    if (!node) return;
    flip.nodes.set(id, node);
    return () => {
      flip.nodes.delete(id);
    };
  }, [id, flip]);

  useLayoutEffect(() => {
    const node = el.current;
    if (!node || calm()) return;
    node.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], {
      duration: 320,
      delay: settled ? 0 : Math.min(index, 10) * 32,
      easing: EASE,
      fill: 'backwards',
    });
    // Runs once, when the row first appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    const node = el.current;
    if (!leaving || !node || calm()) return;
    const run = node.animate([{ height: `${node.offsetHeight}px`, opacity: 1 }, { height: '0px', opacity: 0 }], {
      duration: EXIT - 40,
      easing: EASE,
      fill: 'forwards',
    });
    run.onfinish = () => flip.sync();
    return () => run.cancel();
  }, [leaving, flip]);

  const clickable = !!(item.href || onSelect);
  const actions = item.actions ?? [];
  const showMenu = trailing === 'menu' && actions.length > 0;
  const label = item.initials ?? initialsOf(item.title);
  const tail = [item.meta, item.metaDetail].filter(Boolean);

  const onRowClick = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest('a, button, input, [role="menu"]')) return;
    if (!clickable || window.getSelection()?.toString()) return;
    el.current?.querySelector<HTMLElement>('[data-row-focus]')?.click();
  };

  const titleProps = { className: S.title, 'data-truncate': truncate, 'data-unread': !!item.unread, 'data-row-focus': '', 'aria-current': selected ? ('true' as const) : undefined };
  const title = item.href ? (
    <a href={item.href} {...titleProps} onClick={() => onSelect?.(id)}>
      {item.title}
    </a>
  ) : onSelect ? (
    <button type="button" {...titleProps} onClick={() => onSelect(id)}>
      {item.title}
    </button>
  ) : (
    <span className={S.title} data-truncate={truncate} data-unread={!!item.unread}>
      {item.title}
    </span>
  );

  return (
    <li ref={el} data-row="" data-leaving={leaving} aria-hidden={leaving || undefined} className={S.item}>
      <div data-density={density} data-divided={divided} data-first={first} data-clickable={clickable} data-selected={selected} className={S.row} onClick={onRowClick}>
        {item.icon ? (
          <span aria-hidden="true" data-density={density} data-tile={iconStyle === 'tile'} className={S.glyph}>
            {item.icon}
          </span>
        ) : (
          <span data-density={density} className={S.avatar} style={leadBox(shape, lead)}>
            <Face src={item.avatar} label={label} className={S.face} imageClass={S.image} shape={shape} />
            {item.status && (
              <span data-status={item.status} data-density={density} className={S.dot}>
                <span className={S.hidden}>{item.status}</span>
              </span>
            )}
          </span>
        )}
        <div className={S.body}>
          <div className={S.line}>
            {title}
            {item.unread && (
              <span className={S.unread}>
                <span className={S.hidden}>Unread</span>
              </span>
            )}
            {item.badge && (
              <span data-tone={item.badge.tone ?? 'neutral'} data-variant={item.badge.variant} className={S.badge}>
                {item.badge.label}
              </span>
            )}
            {item.badges?.map((extra, at) => (
              <span key={`${extra.label}-${at}`} data-tone={extra.tone ?? 'neutral'} data-variant={extra.variant} className={S.badge}>
                {extra.label}
              </span>
            ))}
            {item.indicators?.map((indicator, at) => (
              <span key={at} data-tone={indicator.tone ?? 'default'} title={indicator.description} className={S.indicator}>
                {indicator.icon}
                {indicator.label}
                {indicator.description && !indicator.label && <span className={S.hidden}>{indicator.description}</span>}
              </span>
            ))}
          </div>
          {item.subtitle && (
            <p data-truncate={truncate} data-density={density} data-strong={!!(item.unread && item.preview)} className={S.subtitle}>
              {item.subtitle}
            </p>
          )}
          {item.preview && (
            <p data-truncate={truncate} className={S.preview}>
              {item.preview}
            </p>
          )}
          {item.labels && item.labels.length > 0 && (
            <div className={S.tags}>
              {item.labels.map((tag) => (
                <span key={tag.label} className={S.badge} style={{ '--pk-sl-tone': tag.color } as CSSProperties}>
                  {tag.label}
                </span>
              ))}
            </div>
          )}
          {item.children && <div className={S.extra}>{item.children}</div>}
          {narrow && tail.length > 0 && (
            <p className={S.narrow}>
              {tail.map((text) => (
                <span key={text}>{text}</span>
              ))}
            </p>
          )}
        </div>
        {item.people && item.people.length > 0 && (
          <span role="img" aria-label={item.people.map((p) => p.name).join(', ')} className={S.people}>
            {item.people.slice(0, 3).map((person) => (
              <Face key={person.id} src={person.avatar} label={initialsOf(person.name)} className={S.person} imageClass={S.image} />
            ))}
            {item.people.length > 3 && (
              <span aria-hidden="true" className={S.person}>
                +{item.people.length - 3}
              </span>
            )}
          </span>
        )}
        {!narrow && tail.length > 0 && (
          <span className={S.aside}>
            {item.meta && <span className={S.meta}>{item.meta}</span>}
            {item.metaDetail && <span className={S.detail}>{item.metaDetail}</span>}
          </span>
        )}
        {item.end && <div className={S.end}>{item.end}</div>}
        {trailing === 'chevron' && clickable && <Chevron className={S.chevron} />}
        {showMenu && <RowMenu title={item.title} actions={actions} focusMark={!clickable} onPick={(actionId) => onAction?.(id, actionId)} />}
      </div>
    </li>
  );
}

/** A dense one-column list for people, projects and conversations, with groups, a row menu, and rows that enter, move and leave. */
export function StackList({
  items,
  onAction,
  onSelect,
  selectedId,
  footer,
  surface = 'card',
  density = 'comfortable',
  divided = true,
  grouped = false,
  jumpRail = false,
  leadingShape = 'circle',
  iconStyle = 'plain',
  leadingSize,
  trailing = 'chevron',
  truncate = true,
  narrowAt = 420,
  height,
  loading = false,
  empty,
  ariaLabel = 'List',
  className,
}: StackListProps) {
  const shown = useShown(items);
  const flip = useFlip();
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const ticks = useRef<HTMLDivElement>(null);
  const sections = useRef(new Map<string, HTMLElement>());
  const dragging = useRef(false);
  const [narrow, setNarrow] = useState(false);
  const [settled, setSettled] = useState(false);
  const [current, setCurrent] = useState<string | null>(null);
  const headId = useId();

  const hasRows = !loading && shown.length > 0;
  if (!hasRows && settled) setSettled(false);

  useEffect(() => {
    if (!hasRows) return;
    const frame = requestAnimationFrame(() => setSettled(true));
    return () => cancelAnimationFrame(frame);
  }, [hasRows]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      setNarrow(entry.contentRect.width < narrowAt);
      flip.sync();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [flip, narrowAt]);

  const groups: { name: string; rows: Shown<StackItem>[] }[] = [];
  if (grouped) {
    for (const entry of shown) {
      const name = entry.item.group ?? '';
      const found = groups.find((g) => g.name === name);
      if (found) found.rows.push(entry);
      else groups.push({ name, rows: [entry] });
    }
  }
  const names = groups.map((g) => g.name).filter(Boolean);
  const rail = grouped && jumpRail && names.length > 1 && hasRows;
  const active = current && names.includes(current) ? current : names[0];

  const jump = (name: string, smooth: boolean) => {
    const section = sections.current.get(name);
    const box = scroller.current;
    if (!section || !box) return;
    const behavior = smooth && !calm() ? 'smooth' : 'auto';
    if (box.scrollHeight > box.clientHeight + 1) box.scrollTo({ top: section.offsetTop, behavior });
    else section.scrollIntoView({ block: 'start', behavior });
    setCurrent(name);
  };

  const jumpAt = (y: number) => {
    const rect = ticks.current?.getBoundingClientRect();
    if (!rect || rect.height === 0) return;
    const index = Math.min(names.length - 1, Math.max(0, Math.floor(((y - rect.top) / rect.height) * names.length)));
    jump(names[index], false);
  };

  const onRailDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    jumpAt(event.clientY);
  };

  const onScroll = () => {
    const box = scroller.current;
    if (!rail || !box) return;
    let name = names[0];
    for (const n of names) {
      const section = sections.current.get(n);
      if (section && section.offsetTop <= box.scrollTop + 1) name = n;
    }
    setCurrent(name);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const rows = [...(root.current?.querySelectorAll<HTMLElement>('li[data-row]:not([data-leaving="true"])') ?? [])];
    const at = rows.findIndex((row) => row.contains(document.activeElement));
    if (at < 0) return;
    const next = rows[at + (event.key === 'ArrowDown' ? 1 : -1)];
    const target = next?.querySelector<HTMLElement>('[data-row-focus]');
    if (!target) return;
    event.preventDefault();
    target.focus();
  };

  const renderRows = (rows: Shown<StackItem>[]) => (
    <ul className={S.list}>
      {rows.map((entry, index) => (
        <Row
          key={entry.item.id}
          item={entry.item}
          leaving={entry.leaving}
          index={shown.indexOf(entry)}
          first={index === 0}
          settled={settled}
          flip={flip}
          density={density}
          divided={divided}
          trailing={trailing}
          truncate={truncate}
          narrow={narrow}
          shape={leadingShape}
          lead={leadingSize}
          iconStyle={iconStyle}
          selected={entry.item.id === selectedId}
          onSelect={onSelect}
          onAction={onAction}
        />
      ))}
    </ul>
  );

  let content: ReactNode;
  if (loading) {
    const round = leadingShape === 'circle';
    const tight = density === 'compact';
    const lead = leadBox(leadingShape, leadingSize);
    content = (
      <ul className={S.list} aria-hidden="true">
        {[62, 48, 70, 54, 66, 44].map((width, index) => (
          <li key={width} data-density={density} data-divided={divided} data-first={index === 0} className={S.placeholder}>
            <Skeleton
              shape={round ? 'circle' : 'block'}
              width={lead?.width ?? (tight ? 28 : 36)}
              height={lead?.height ?? (tight ? 28 : 36)}
              className={round ? undefined : S.boneLead}
            />
            <span className={S.lines}>
              <Skeleton width={`${width}%`} height={12} className={S.boneTitle} />
              <Skeleton width={`${width - 22}%`} height={10} className={tight ? S.boneTight : S.boneText} />
            </span>
            <Skeleton width={40} height={10} />
          </li>
        ))}
      </ul>
    );
  } else if (shown.length === 0) {
    content = empty ? <div className={S.empty}>{empty}</div> : null;
  } else if (grouped) {
    content = groups.map((group, index) => (
      <section
        key={group.name || `group-${index}`}
        ref={(node) => {
          // eslint-disable-next-line react-hooks/refs
          if (node) sections.current.set(group.name, node);
          else sections.current.delete(group.name);
        }}
        aria-labelledby={group.name ? `${headId}-${index}` : undefined}
        className={S.section}
      >
        {group.name && (
          <h3 id={`${headId}-${index}`} className={S.heading}>
            {group.name}
          </h3>
        )}
        {renderRows(group.rows)}
      </section>
    ));
  } else {
    content = renderRows(shown);
  }

  return (
    <div
      ref={root}
      data-slot="stack-list"
      data-surface={surface}
      role="group"
      aria-label={ariaLabel}
      aria-busy={loading}
      className={[S.root, className].filter(Boolean).join(' ')}
      onKeyDown={onKeyDown}
    >
      {loading && (
        <span role="status" className={S.hidden}>
          Loading
        </span>
      )}
      <ScrollArea
        viewportRef={scroller}
        className={S.scroll}
        viewportClassName={[S.view, height && S.viewOwn, rail && S.viewRail].filter(Boolean).join(' ')}
        maxHeight={height || undefined}
        inset={rail ? 24 : undefined}
        onScroll={onScroll}
      >
        {content}
      </ScrollArea>
      {footer && <div className={S.footer}>{footer}</div>}
      {rail && (
        <div
          className={S.rail}
          onPointerDown={onRailDown}
          onPointerMove={(event) => dragging.current && jumpAt(event.clientY)}
          onPointerUp={() => {
            dragging.current = false;
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
        >
          <div ref={ticks} role="group" aria-label="Jump to group" className={S.ticks}>
            {names.map((name) => (
              <button key={name} type="button" data-active={name === active} className={S.tick} onClick={() => jump(name, true)}>
                <span aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
                <span className={S.hidden}>Jump to {name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
