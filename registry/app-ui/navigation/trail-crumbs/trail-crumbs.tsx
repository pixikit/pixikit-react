'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';

export type TrailCrumb = {
  /** What `onNavigate` names the crumb by. */
  id: string;
  label: string;
  /** Where the crumb links to; the last crumb is the current page and is never a link. */
  href?: string;
  /** A small icon before the label. */
  icon?: ReactNode;
};

export type TrailCrumbsProps = {
  /** The path, from the top to the current page. */
  items?: TrailCrumb[];
  /** The mark between crumbs. */
  separator?: 'chevron' | 'slash' | 'dot';
  /** How many crumbs show before the middle ones fold into one "more" button. */
  maxVisible?: number;
  /** `auto` also folds when the row does not fit its container, down to one back link. */
  collapse?: 'auto' | 'never';
  /** `bar` puts the row in a bordered, padded strip. */
  surface?: 'plain' | 'bar';
  /** Called with the id of the crumb the user clicks; links then no longer follow their href. */
  onNavigate?: (id: string) => void;
  /** Name for the navigation landmark, read by screen readers. */
  ariaLabel?: string;
  className?: string;
};

const S = {
  root: 'relative min-w-0 data-[surface=bar]:rounded-xl data-[surface=bar]:border data-[surface=bar]:border-solid data-[surface=bar]:border-[var(--border)] data-[surface=bar]:bg-[var(--card)] data-[surface=bar]:px-3 data-[surface=bar]:py-2',
  list: 'm-0 flex w-full min-w-0 list-none items-center p-0 text-sm',
  item: 'relative grid shrink-0 grid-cols-[0fr] opacity-0 invisible -translate-x-1 transition-[grid-template-columns,opacity,transform,visibility] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[shown=true]:visible data-[shown=true]:grid-cols-[1fr] data-[shown=true]:translate-x-0 data-[shown=true]:opacity-100 data-[ready=false]:!transition-none motion-reduce:!transition-none',
  inner: 'flex min-w-0 items-center whitespace-nowrap [overflow:clip] [overflow-clip-margin:4px] data-[clip=false]:[overflow:visible]',
  wrap: 'contents',
  probe: 'flex shrink-0 items-center whitespace-nowrap',
  link: 'm-0 inline-flex cursor-pointer items-center gap-1.5 rounded-md border-0 bg-transparent px-1 py-0.5 font-[inherit] text-sm text-[color:var(--muted-foreground)] no-underline outline-none transition-colors duration-150 hover:text-[color:var(--foreground)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  current: 'inline-flex items-center gap-1.5 px-1 py-0.5 font-medium text-[color:var(--foreground)]',
  label: 'block max-w-[16rem] truncate',
  icon: 'inline-flex size-4 shrink-0 items-center justify-center [&>svg]:size-4',
  sep: 'mx-1 inline-flex shrink-0 items-center text-[color:var(--muted-foreground)] opacity-60',
  more: 'm-0 inline-flex size-6 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-0 text-[color:var(--muted-foreground)] outline-none transition-colors duration-150 hover:bg-[var(--muted)] hover:text-[color:var(--foreground)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[open=true]:bg-[var(--muted)] data-[open=true]:text-[color:var(--foreground)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11',
  menu: 'absolute left-0 top-full z-20 mt-1.5 flex min-w-44 origin-top-left flex-col gap-0.5 rounded-xl border border-solid border-[var(--border)] bg-[var(--popover)] p-1 shadow-[0_8px_24px_rgb(0_0_0/0.12)]',
  option:
    'm-0 flex w-full cursor-pointer items-center gap-2 rounded-lg border-0 bg-transparent px-2.5 py-1.5 text-left font-[inherit] text-sm text-[color:var(--foreground)] no-underline outline-none hover:bg-[var(--muted)] focus-visible:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)] [@media(pointer:coarse)]:min-h-11',
  measure:
    'pointer-events-none invisible absolute left-0 top-0 m-0 flex h-0 w-max list-none overflow-hidden p-0 text-sm',
  hidden: 'sr-only',
};

const DEFAULT_ITEMS: TrailCrumb[] = [
  { id: 'home', label: 'Home', href: '#' },
  { id: 'projects', label: 'Projects', href: '#' },
  { id: 'harbor', label: 'Harbor Notes', href: '#' },
  { id: 'releases', label: 'Releases', href: '#' },
  { id: 'spring', label: 'Spring release' },
];

const CURVE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const MORE_WIDTH = 40;

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function range(count: number, limit: number): [number, number] {
  if (count <= limit) return [count, count];
  const head = limit >= 3 ? 1 : 0;
  const tail = Math.max(1, limit - head - 1);
  return head + tail >= count ? [count, count] : [head, count - tail];
}

function Sep({ kind }: { kind: 'chevron' | 'slash' | 'dot' }) {
  return (
    <span aria-hidden="true" className={S.sep}>
      <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        {kind === 'chevron' && <path d="M6 3.5 10.5 8 6 12.5" />}
        {kind === 'slash' && <path d="M10.5 3 5.5 13" />}
        {kind === 'dot' && <circle cx="8" cy="8" r="1" fill="currentColor" />}
      </svg>
    </span>
  );
}

function BackArrow() {
  return (
    <>
      <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 8H3.5M7.5 3.5 3 8l4.5 4.5" />
      </svg>
      <span className={S.hidden}>Back to </span>
    </>
  );
}

function Body({ item, lead }: { item: TrailCrumb; lead?: ReactNode }) {
  return (
    <>
      {lead}
      {item.icon && (
        <span aria-hidden="true" className={S.icon}>
          {item.icon}
        </span>
      )}
      <span className={S.label}>{item.label}</span>
    </>
  );
}

type LinkProps = {
  item: TrailCrumb;
  onNavigate?: (id: string) => void;
  role?: 'menuitem';
  className: string;
  lead?: ReactNode;
  after?: () => void;
};

function CrumbLink({ item, onNavigate, role, className, lead, after }: LinkProps) {
  const click = (event: MouseEvent<HTMLElement>) => {
    if (onNavigate) {
      const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0;
      if (!modified) {
        event.preventDefault();
        onNavigate(item.id);
      }
    }
    after?.();
  };
  if (item.href !== undefined) {
    return (
      <a href={item.href} role={role} tabIndex={role ? -1 : undefined} onClick={click} className={className}>
        <Body item={item} lead={lead} />
      </a>
    );
  }
  return (
    <button type="button" role={role} tabIndex={role ? -1 : undefined} onClick={click} className={className}>
      <Body item={item} lead={lead} />
    </button>
  );
}

function MoreMenu({
  hiddenItems,
  shown,
  onNavigate,
}: {
  hiddenItems: TrailCrumb[];
  shown: boolean;
  onNavigate?: (id: string) => void;
}) {
  const uid = useId();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const down = (event: PointerEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', down);
    return () => document.removeEventListener('pointerdown', down);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    if (calm()) return;
    menu.current?.animate(
      [
        { opacity: 0, transform: 'scale(0.94) translateY(-4px)' },
        { opacity: 1, transform: 'scale(1) translateY(0)' },
      ],
      { duration: 180, easing: CURVE },
    );
  }, [open]);

  useEffect(() => {
    if (shown || !open) return;
    const frame = requestAnimationFrame(() => setOpen(false));
    return () => cancelAnimationFrame(frame);
  }, [shown, open]);

  const onMenuKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const options = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'));
    const at = options.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      button.current?.focus();
      return;
    }
    if (event.key === 'Tab') {
      setOpen(false);
      return;
    }
    const to =
      event.key === 'ArrowDown' ? (at + 1) % options.length
      : event.key === 'ArrowUp' ? (at - 1 + options.length) % options.length
      : event.key === 'Home' ? 0
      : event.key === 'End' ? options.length - 1
      : -1;
    if (to < 0) return;
    event.preventDefault();
    options[to]?.focus();
  };

  return (
    <div ref={wrap} className={S.wrap}>
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? `${uid}-menu` : undefined}
        data-open={open}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !open) {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className={S.more}
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
          <circle cx="3.5" cy="8" r="1.2" />
          <circle cx="8" cy="8" r="1.2" />
          <circle cx="12.5" cy="8" r="1.2" />
        </svg>
        <span className={S.hidden}>Show {hiddenItems.length} more</span>
      </button>
      {open && (
        <div ref={menu} id={`${uid}-menu`} role="menu" aria-label="Hidden pages" onKeyDown={onMenuKey} className={S.menu}>
          {hiddenItems.map((item) => (
            <CrumbLink
              key={item.id}
              item={item}
              role="menuitem"
              onNavigate={onNavigate}
              after={() => setOpen(false)}
              className={S.option}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** Breadcrumbs that fold their middle into a menu, and into one back link when the row is too narrow. */
export function TrailCrumbs({
  items = DEFAULT_ITEMS,
  separator = 'chevron',
  maxVisible = 4,
  collapse = 'auto',
  surface = 'plain',
  onNavigate,
  ariaLabel = 'Breadcrumb',
  className,
}: TrailCrumbsProps) {
  const count = items.length;
  const list = useRef<HTMLOListElement>(null);
  const probe = useRef<HTMLOListElement>(null);
  const [room, setRoom] = useState<number | null>(null);
  const [widths, setWidths] = useState<number[]>([]);
  const [ready, setReady] = useState(false);
  const shape = items.map((item) => `${item.id}:${item.label}`).join('\u0001');

  useEffect(() => {
    const outer = list.current;
    const inner = probe.current;
    if (!outer || !inner) return;
    const measure = () => {
      setRoom(outer.clientWidth);
      setWidths(Array.from(inner.children, (child) => (child as HTMLElement).offsetWidth));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(outer);
    observer.observe(inner);
    const frame = requestAnimationFrame(() => {
      measure();
      setReady(true);
    });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [shape, separator]);

  const top = Math.max(2, Math.floor(maxVisible));
  let limit = top;
  let back = false;
  if (collapse === 'auto' && room !== null && widths.length === count && count > 1) {
    let found: number | null = null;
    for (let l = Math.min(top, count); l >= 2 && found === null; l -= 1) {
      const [from, to] = range(count, l);
      let total = from < to ? MORE_WIDTH : 0;
      for (let i = 0; i < count; i += 1) if (i < from || i >= to) total += widths[i] ?? 0;
      if (total <= room) found = l;
    }
    if (found === null) back = true;
    else limit = found;
  }
  const [from, to] = range(count, limit);
  const folded = to > from;
  const parent = count > 1 ? items[count - 2] : undefined;
  const hiddenItems = back ? [] : items.slice(from, to);

  const li = (key: string, shown: boolean, children: ReactNode, clip = true) => (
    <li key={key} data-shown={shown} data-ready={ready} aria-hidden={shown ? undefined : true} inert={!shown} className={S.item}>
      <div data-clip={clip} className={S.inner}>
        {children}
      </div>
    </li>
  );

  const rows: ReactNode[] = [];
  items.forEach((item, i) => {
    const last = i === count - 1;
    const shown = !back && (i < from || i >= to);
    rows.push(
      li(
        item.id,
        shown,
        <>
          {last ? (
            <span aria-current="page" className={S.current}>
              <Body item={item} />
            </span>
          ) : (
            <CrumbLink item={item} onNavigate={onNavigate} className={S.link} />
          )}
          {!last && <Sep kind={separator} />}
        </>,
      ),
    );
    if (i === 0) {
      rows.push(
        li(
          '__more',
          !back && folded,
          <>
            <MoreMenu hiddenItems={hiddenItems} shown={!back && folded} onNavigate={onNavigate} />
            <Sep kind={separator} />
          </>,
          false,
        ),
      );
    }
  });
  rows.push(
    li(
      '__back',
      back && !!parent,
      parent && (
        <CrumbLink item={parent} onNavigate={onNavigate} className={S.link} lead={<BackArrow />} />
      ),
    ),
  );

  return (
    <nav data-slot="trail-crumbs" aria-label={ariaLabel} data-surface={surface} className={[S.root, className].filter(Boolean).join(' ')}>
      <ol ref={list} className={S.list}>
        {rows}
      </ol>
      <ol ref={probe} aria-hidden="true" inert className={S.measure}>
        {items.map((item, i) => (
          <li key={item.id} className={S.probe}>
            <span className={i === count - 1 ? S.current : S.link}>
              <Body item={item} />
            </span>
            {i < count - 1 && <Sep kind={separator} />}
          </li>
        ))}
      </ol>
    </nav>
  );
}
