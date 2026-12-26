'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Progress } from '@/components/pixikit/progress';
import { Skeleton } from '@/components/pixikit/skeleton';
import './tile-grid.css';

export type TileTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

export type TileAction = {
  id: string;
  label: string;
  /** `danger` colours the entry red. */
  tone?: 'default' | 'danger';
};

export type TileItem = {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  /** An image URL (a string) that fades in once loaded, the initials or icon tile showing until then and if it fails; or any node, which fills the media area in place of the tile. */
  media?: ReactNode;
  /** Shown on the tile when there is no image. Default: from the title. */
  initials?: string;
  /** Shown instead of the initials. */
  icon?: ReactNode;
  /** Colours the initials or icon tile. */
  tone?: TileTone;
  /** Makes the whole tile a link. */
  href?: string;
  badge?: { label: string; tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info' };
  /** A progress bar under the text. `label` is shown above the bar and names it. */
  progress?: { value: number; label?: string };
  /** A small label and value list at the bottom. */
  fields?: { label: string; value: string }[];
  /** The entries of the tile menu. */
  actions?: TileAction[];
  /** A strip of split buttons at the bottom; each reports through `onAction`. */
  footer?: { id: string; label: string }[];
};

export type TileGridProps = {
  /** The tiles, in order. */
  items: TileItem[];
  /** Called when a menu entry or footer button is picked. */
  onAction?: (itemId: string, actionId: string) => void;
  /** Called when a tile is clicked. */
  onSelect?: (itemId: string) => void;
  /** Media above the text, or beside it. */
  layout?: 'vertical' | 'horizontal';
  /** The least width of a tile in px; columns fill the container. */
  minTileWidth?: number;
  /** The most tiles in a row; without it, as many as fit. */
  maxColumns?: number;
  /** Space between tiles in px. */
  gap?: number;
  /** `cards` gives each tile its own card, `joined` one bordered grid with shared dividers. */
  surface?: 'cards' | 'joined';
  /** Shows a check in each tile's corner; Shift click selects a range. */
  selectable?: boolean;
  /** The selected ids, when you hold them. */
  selected?: string[];
  /** The selected ids to start with. */
  defaultSelected?: string[];
  /** Called with the selected ids. */
  onSelectedChange?: (selected: string[]) => void;
  /** `title` sorts the tiles A to Z. */
  sortBy?: 'title' | 'none';
  /** Shows tiles shaped like the real ones. */
  loading?: boolean;
  /** Shown when there are no tiles. */
  empty?: ReactNode;
  /** Name for the grid, read by screen readers. */
  ariaLabel?: string;
  className?: string;
};

const S = {
  root: 'pk-tile-grid',
  grid: 'pk-tile-grid__grid',
  item: 'pk-tile-grid__item',
  card: 'pk-tile-grid__card',
  main: 'pk-tile-grid__main',
  media: 'pk-tile-grid__media',
  image: 'pk-tile-grid__image',
  mark: 'pk-tile-grid__mark',
  art: 'pk-tile-grid__art',
  bar: 'pk-tile-grid__bar',
  check: 'pk-tile-grid__check',
  tick: 'pk-tile-grid__tick',
  body: 'pk-tile-grid__body',
  head: 'pk-tile-grid__head',
  heading: 'pk-tile-grid__heading',
  title: 'pk-tile-grid__title',
  subtitle: 'pk-tile-grid__subtitle',
  badge: 'pk-tile-grid__badge',
  description: 'pk-tile-grid__description',
  fields: 'pk-tile-grid__fields',
  field: 'pk-tile-grid__field',
  label: 'pk-tile-grid__label',
  value: 'pk-tile-grid__value',
  footer: 'pk-tile-grid__footer',
  foot: 'pk-tile-grid__foot',
  trigger: 'pk-tile-grid__trigger',
  menu: 'pk-tile-grid__menu',
  option: 'pk-tile-grid__option',
  empty: 'pk-tile-grid__empty',
  boneMedia: 'pk-tile-grid__bone-media',
  boneTitle: 'pk-tile-grid__bone-title',
  boneText: 'pk-tile-grid__bone-text',
  hidden: 'pk-tile-grid__hidden',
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

/** Tiles that moved since the last render glide from where they were. */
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
      el.animate([{ transform: `translate(${was.x - now.x}px, ${was.y - now.y}px)` }, { transform: 'none' }], { duration: 420, easing: EASE });
    });
  });
  return flip;
}

const initialsOf = (title: string) =>
  title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('');

function Photo({ src, loadedClass }: { src: string; loadedClass: string }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (img.current?.complete && img.current.naturalWidth > 0) setLoaded(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  if (failed) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={img} src={src} alt="" data-loaded={loaded} className={loadedClass} onLoad={() => setLoaded(true)} onError={() => setFailed(true)} />
  );
}

type MenuProps = { title: string; actions: TileAction[]; onPick: (actionId: string) => void; focusMark: boolean };

function TileMenu({ title, actions, onPick, focusMark }: MenuProps) {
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
        {...(focusMark ? { 'data-tile-focus': '' } : {})}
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

type TileProps = {
  item: TileItem;
  leaving: boolean;
  index: number;
  settled: boolean;
  flip: Flip;
  layout: 'vertical' | 'horizontal';
  surface: 'cards' | 'joined';
  selectable: boolean;
  checked: boolean;
  onToggle: (id: string, range: boolean) => void;
  onSelect?: (itemId: string) => void;
  onAction?: (itemId: string, actionId: string) => void;
};

function Tile({ item, leaving, index, settled, flip, layout, surface, selectable, checked, onToggle, onSelect, onAction }: TileProps) {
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
    node.animate([{ opacity: 0, transform: 'translateY(10px) scale(0.98)' }, { opacity: 1, transform: 'none' }], {
      duration: 340,
      delay: settled ? 0 : Math.min(index, 12) * 36,
      easing: EASE,
      fill: 'backwards',
    });
    // Runs once, when the tile first appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    const node = el.current;
    if (!leaving || !node || calm()) return;
    const run = node.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.92)' }], {
      duration: EXIT - 60,
      easing: EASE,
      fill: 'forwards',
    });
    return () => run.cancel();
  }, [leaving]);

  const clickable = !!(item.href || onSelect);
  const actions = item.actions ?? [];
  const footer = item.footer ?? [];
  const markFocus = !clickable && !selectable;
  const isNode = item.media != null && item.media !== false && item.media !== true && typeof item.media !== 'string';

  const onCardClick = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest('a, button, input, [role="menu"]')) return;
    if (window.getSelection()?.toString()) return;
    if (selectable && event.shiftKey) {
      onToggle(id, true);
      return;
    }
    if (clickable) el.current?.querySelector<HTMLElement>('a[data-tile-focus], button[data-tile-focus]')?.click();
  };

  const titleProps = { className: S.title, 'data-tile-focus': '' };
  const title = item.href ? (
    <a href={item.href} {...titleProps} onClick={() => onSelect?.(id)}>
      {item.title}
    </a>
  ) : onSelect ? (
    <button type="button" {...titleProps} onClick={() => onSelect(id)}>
      {item.title}
    </button>
  ) : (
    <span className={S.title}>{item.title}</span>
  );

  return (
    <li ref={el} data-tile="" data-leaving={leaving} aria-hidden={leaving || undefined} className={S.item}>
      <div data-surface={surface} data-selected={checked} data-clickable={clickable} className={S.card} onClick={onCardClick}>
        <div data-layout={layout} className={S.main}>
          <div data-layout={layout} data-tone={item.tone ?? 'neutral'} className={S.media}>
            {isNode ? (
              <div className={S.art}>{item.media}</div>
            ) : (
              <>
                <span aria-hidden="true" className={S.mark}>
                  {item.icon ?? item.initials ?? initialsOf(item.title)}
                </span>
                {typeof item.media === 'string' && item.media && <Photo key={item.media} src={item.media} loadedClass={S.image} />}
              </>
            )}
            {selectable && (
              <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                data-checked={checked}
                className={S.check}
                {...(!clickable ? { 'data-tile-focus': '' } : {})}
                onClick={(event) => {
                  event.stopPropagation();
                  onToggle(id, event.shiftKey);
                }}
              >
                <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" data-drawn={checked} className={S.tick}>
                  <path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className={S.hidden}>Select {item.title}</span>
              </button>
            )}
          </div>
          <div className={S.body}>
            <div className={S.head}>
              <div className={S.heading}>
                {title}
                {item.subtitle && <p className={S.subtitle}>{item.subtitle}</p>}
              </div>
              {actions.length > 0 && <TileMenu title={item.title} actions={actions} focusMark={markFocus} onPick={(actionId) => onAction?.(id, actionId)} />}
            </div>
            {item.badge && (
              <span data-tone={item.badge.tone ?? 'neutral'} className={S.badge}>
                {item.badge.label}
              </span>
            )}
            {item.description && <p className={S.description}>{item.description}</p>}
            {item.progress && (
              <div className={S.bar}>
                <Progress value={item.progress.value} label={item.progress.label} size="sm" />
              </div>
            )}
          </div>
        </div>
        {item.fields && item.fields.length > 0 && (
          <dl className={S.fields}>
            {item.fields.map((field) => (
              <div key={field.label} className={S.field}>
                <dt className={S.label}>{field.label}</dt>
                <dd className={S.value}>{field.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {footer.length > 0 && (
          <div className={S.footer}>
            {footer.map((entry) => (
              <button key={entry.id} type="button" className={S.foot} onClick={() => onAction?.(id, entry.id)}>
                {entry.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </li>
  );
}

/** A collection as cards: tiles that enter, move and leave, with images that fade in, optional selection and arrow keys in two dimensions. */
export function TileGrid({
  items,
  onAction,
  onSelect,
  layout = 'vertical',
  minTileWidth = 240,
  maxColumns,
  gap = 16,
  surface = 'cards',
  selectable = false,
  selected,
  defaultSelected,
  onSelectedChange,
  sortBy = 'none',
  loading = false,
  empty,
  ariaLabel = 'Collection',
  className,
}: TileGridProps) {
  const sorted = useMemo(() => (sortBy === 'title' ? [...items].sort((a, b) => a.title.localeCompare(b.title)) : items), [items, sortBy]);
  const shown = useShown(sorted);
  const flip = useFlip();
  const grid = useRef<HTMLUListElement>(null);
  const anchor = useRef<string | null>(null);
  const [inner, setInner] = useState<string[]>(defaultSelected ?? []);
  const [settled, setSettled] = useState(false);

  const chosen = selected ?? inner;
  const hasTiles = !loading && shown.length > 0;
  if (!hasTiles && settled) setSettled(false);

  useEffect(() => {
    if (!hasTiles) return;
    const frame = requestAnimationFrame(() => setSettled(true));
    return () => cancelAnimationFrame(frame);
  }, [hasTiles]);

  useEffect(() => {
    const el = grid.current;
    if (!el) return;
    const observer = new ResizeObserver(() => flip.sync());
    observer.observe(el);
    return () => observer.disconnect();
  }, [flip, hasTiles, loading]);

  const toggle = (id: string, range: boolean) => {
    const ids = shown.filter((entry) => !entry.leaving).map((entry) => entry.item.id);
    const on = !chosen.includes(id);
    let targets = [id];
    if (range && anchor.current && ids.includes(anchor.current)) {
      const a = ids.indexOf(anchor.current);
      const b = ids.indexOf(id);
      targets = ids.slice(Math.min(a, b), Math.max(a, b) + 1);
    }
    const kept = chosen.filter((value) => ids.includes(value));
    const next = on ? [...new Set([...kept, ...targets])] : kept.filter((value) => !targets.includes(value));
    anchor.current = id;
    if (selected === undefined) setInner(next);
    onSelectedChange?.(next);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const keys: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2, Home: -3, End: 3 };
    const kind = keys[event.key];
    if (!kind || !grid.current) return;
    if ((event.target as Element).closest('[role="menu"]')) return;
    const tiles = [...grid.current.querySelectorAll<HTMLElement>('li[data-tile]:not([data-leaving="true"])')];
    const at = tiles.findIndex((tile) => tile.contains(document.activeElement));
    if (at < 0) return;
    const columns = Math.max(1, getComputedStyle(grid.current).gridTemplateColumns.split(' ').length);
    const step = Math.abs(kind) === 1 ? kind : Math.abs(kind) === 2 ? (kind / 2) * columns : 0;
    const to = kind === -3 ? 0 : kind === 3 ? tiles.length - 1 : at + step;
    const target = tiles[to]?.querySelector<HTMLElement>('[data-tile-focus]');
    if (!target) return;
    event.preventDefault();
    target.focus();
  };

  const joined = surface === 'joined';
  const share = maxColumns ? `, calc((100% - ${(maxColumns - 1) * (joined ? 0 : gap)}px) / ${maxColumns})` : '';
  const columns = `repeat(auto-fit, minmax(min(100%, max(${minTileWidth}px${share})), 1fr))`;
  const style = { gridTemplateColumns: columns, gap: joined ? 0 : gap };

  let content: ReactNode;
  if (loading) {
    content = (
      <ul ref={grid} className={S.grid} data-surface={surface} style={style} aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <li key={index} className={S.item}>
            <div data-surface={surface} className={S.card}>
              <div data-layout={layout} className={S.main}>
                <div data-layout={layout} data-tone="neutral" className={S.media}>
                  <Skeleton shape="block" width="100%" height="100%" className={S.boneMedia} />
                </div>
                <div className={S.body}>
                  <Skeleton width="60%" height={14} className={S.boneTitle} />
                  <Skeleton width="40%" height={10} className={S.boneText} />
                  <Skeleton width="90%" height={10} className={S.boneText} />
                  <Skeleton width="70%" height={10} className={S.boneText} />
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    );
  } else if (shown.length === 0) {
    content = empty ? <div className={S.empty}>{empty}</div> : null;
  } else {
    content = (
      <ul ref={grid} className={S.grid} data-surface={surface} style={style} onKeyDown={onKeyDown}>
        {shown.map((entry, index) => (
          <Tile
            key={entry.item.id}
            item={entry.item}
            leaving={entry.leaving}
            index={index}
            settled={settled}
            flip={flip}
            layout={layout}
            surface={surface}
            selectable={selectable}
            checked={chosen.includes(entry.item.id)}
            onToggle={toggle}
            onSelect={onSelect}
            onAction={onAction}
          />
        ))}
      </ul>
    );
  }

  return (
    <div
      data-slot="tile-grid"
      data-surface={surface}
      role="group"
      aria-label={ariaLabel}
      aria-busy={loading}
      className={[S.root, className].filter(Boolean).join(' ')}
    >
      {loading && (
        <span role="status" className={S.hidden}>
          Loading
        </span>
      )}
      {content}
    </div>
  );
}
