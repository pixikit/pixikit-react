'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from 'react';

export type ReleaseFeedEntry = {
  /** The date as you want it shown. */
  date: string;
  /** The version, shown next to the date. */
  version?: string;
  /** The release's name. */
  title: string;
  /** One or two sentences under the name. */
  text: string;
  /** The kind of release, matched with the filter chips. */
  kind: string;
  /** Short points about what changed. */
  items?: string[];
  /** A link shown under the points. */
  link?: { label: string; href: string };
};

export type ReleaseFeedProps = {
  /** The heading of the section. Leave empty for none. */
  heading?: string;
  /** The line under the heading. Leave empty for none. */
  lead?: string;
  /** The releases, newest first. */
  entries?: ReleaseFeedEntry[];
  /** The filter kinds, in order. Taken from the entries when left out. */
  kinds?: string[];
  /** The label of the chip that shows every kind. */
  allLabel?: string;
  /** The line that counts the shown entries. {n} is the number. */
  countLabel?: string;
  /** Points shown per entry before the toggle. 0 shows all. */
  collapseAfter?: number;
  /** The label of the toggle that shows more points. */
  moreLabel?: string;
  /** The label of the toggle that hides them again. */
  lessLabel?: string;
  /** The line shown when no entry matches the chosen kind. */
  emptyText?: string;
  className?: string;
};

const S = {
  root: '@container relative block w-full min-w-0 [overflow-x:clip] text-[color:var(--foreground)]',
  inner: 'mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-14 @[720px]:gap-12 @[720px]:px-8 @[720px]:py-20',
  head: 'mx-auto flex max-w-2xl flex-col items-center gap-3 text-center',
  heading: 'm-0 text-balance text-3xl font-semibold tracking-tight @[720px]:text-4xl',
  lead: 'm-0 text-pretty text-base text-[color:var(--muted-foreground)]',
  main: 'mx-auto flex w-full max-w-4xl flex-col gap-6',
  bar: 'flex flex-wrap items-center justify-between gap-x-6 gap-y-3',
  chips: 'relative flex flex-wrap gap-1.5',
  marker:
    'pointer-events-none absolute left-0 top-0 z-0 block h-0 w-0 rounded-full border border-solid border-[color-mix(in_oklab,var(--primary)_40%,transparent)] bg-[color-mix(in_oklab,var(--primary)_10%,transparent)] data-[ready=true]:transition-[transform,width,height] data-[ready=true]:duration-[350ms] data-[ready=true]:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:!transition-none',
  chip: 'relative z-[1] inline-flex cursor-pointer items-center gap-2 rounded-full border border-solid border-[var(--border)] bg-transparent px-3 py-1.5 font-[inherit] text-sm font-medium text-[color:var(--muted-foreground)] outline-none transition-colors duration-300 hover:text-[color:var(--foreground)] focus-visible:[outline:2px_solid_var(--ring)] focus-visible:[outline-offset:2px] data-[checked=true]:border-transparent data-[checked=true]:text-[color:var(--primary)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  num: 'inline-flex min-w-5 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)] px-1.5 text-xs tabular-nums transition-colors duration-300 data-[checked=true]:bg-[color-mix(in_oklab,var(--primary)_15%,transparent)] motion-reduce:transition-none',
  count: 'm-0 text-sm tabular-nums text-[color:var(--muted-foreground)]',
  list: 'm-0 list-none p-0',
  item: 'group grid grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity] duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[show=true]:grid-rows-[1fr] data-[show=true]:opacity-100 motion-reduce:!transition-none',
  fold: 'block min-h-0 overflow-hidden',
  row: 'grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-3 @[700px]:grid-cols-[7.5rem_1.5rem_minmax(0,1fr)]',
  meta: 'col-start-2 row-start-1 flex flex-wrap items-baseline gap-x-2 pt-5 font-mono text-xs leading-7 text-[color:var(--muted-foreground)] @[700px]:col-start-1 @[700px]:justify-end @[700px]:text-right',
  date: 'text-[color:var(--foreground)]',
  version: 'text-[color:var(--muted-foreground)]',
  rail: 'relative col-start-1 row-span-2 row-start-1 block @[700px]:col-start-2 @[700px]:row-span-1',
  seg: 'absolute left-1/2 block w-0.5 -translate-x-1/2 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_12%,transparent)]',
  fill: 'block size-full origin-top scale-y-0 bg-[var(--primary)] transition-transform duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[seen=true]:scale-y-100 motion-reduce:!transition-none',
  node: 'absolute left-1/2 top-[1.75rem] z-[1] block size-3 -translate-x-1/2 rounded-full border border-solid border-[var(--border)] bg-[var(--background)] transition-[background-color,border-color,box-shadow] duration-300 group-hover:border-[var(--primary)] group-hover:shadow-[0_0_0_4px_color-mix(in_oklab,var(--primary)_18%,transparent)] data-[seen=true]:border-[var(--primary)] data-[seen=true]:bg-[var(--primary)] data-[seen=true]:delay-150 motion-reduce:transition-none',
  body: 'col-start-2 row-start-2 flex min-w-0 flex-col items-start gap-3 px-1 pb-9 @[700px]:col-start-3 @[700px]:row-start-1 @[700px]:pt-5',
  kind: 'inline-flex w-fit items-center rounded-full border border-solid px-2.5 py-0.5 text-xs font-medium data-[tone=0]:border-[color-mix(in_oklab,var(--primary)_30%,transparent)] data-[tone=0]:bg-[color-mix(in_oklab,var(--primary)_12%,transparent)] data-[tone=0]:text-[color:var(--primary)] data-[tone=1]:border-[color-mix(in_oklab,var(--foreground)_18%,transparent)] data-[tone=1]:bg-[color-mix(in_oklab,var(--foreground)_7%,transparent)] data-[tone=1]:text-[color:var(--foreground)] data-[tone=2]:border-[color-mix(in_oklab,var(--muted-foreground)_30%,transparent)] data-[tone=2]:bg-[color-mix(in_oklab,var(--muted-foreground)_12%,transparent)] data-[tone=2]:text-[color:color-mix(in_oklab,var(--muted-foreground)_70%,var(--foreground))]',
  title: 'm-0 text-balance text-lg font-semibold leading-7 tracking-tight',
  text: 'm-0 max-w-prose text-pretty text-sm leading-relaxed text-[color:var(--muted-foreground)]',
  points: 'm-0 flex list-none flex-col gap-2 p-0',
  point: 'flex items-start gap-2.5 text-sm leading-5',
  glyph: 'mt-0.5 size-4 shrink-0 [fill:none] [stroke:var(--primary)] [stroke-width:2.2] [stroke-linecap:round] [stroke-linejoin:round]',
  more: 'grid w-full grid-rows-[0fr] transition-[grid-template-rows] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[open=true]:grid-rows-[1fr] motion-reduce:!transition-none',
  extra: 'block min-h-0 overflow-hidden',
  toggle:
    'inline-flex cursor-pointer items-center gap-1.5 rounded-md border-0 bg-transparent p-0 font-[inherit] text-sm font-medium text-[color:var(--muted-foreground)] outline-none transition-colors duration-200 hover:text-[color:var(--foreground)] focus-visible:[outline:2px_solid_var(--ring)] focus-visible:[outline-offset:3px] motion-reduce:transition-none',
  caret:
    'size-3.5 [fill:none] [stroke:currentColor] [stroke-width:2] [stroke-linecap:round] [stroke-linejoin:round] transition-transform duration-300 data-[open=true]:rotate-180 motion-reduce:transition-none',
  link: 'group/link inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-[color:var(--primary)] no-underline outline-none hover:underline focus-visible:[outline:2px_solid_var(--ring)] focus-visible:[outline-offset:3px]',
  arrow:
    'size-3.5 [fill:none] [stroke:currentColor] [stroke-width:2] [stroke-linecap:round] [stroke-linejoin:round] transition-transform duration-200 group-hover/link:translate-x-1 group-focus-visible/link:translate-x-1 motion-reduce:transition-none',
  empty: 'm-0 py-8 text-center text-sm text-[color:var(--muted-foreground)]',
};

const QUERY = '(prefers-reduced-motion: reduce)';

const subscribeCalm = (notify: () => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};
const readCalm = () => window.matchMedia(QUERY).matches;
const readCalmOnServer = () => false;

const DEFAULT_ENTRIES: ReleaseFeedEntry[] = [
  {
    date: 'Nov 24, 2026',
    version: 'v2.4.0',
    title: 'Shared views',
    text: 'Send a saved view to anyone with a link, and choose what they can do with it.',
    kind: 'New',
    items: ['Share a view with one link', 'Choose who can edit', 'Set an expiry date', 'Turn a link off at any time'],
    link: { label: 'Read about shared views', href: '#' },
  },
  {
    date: 'Nov 10, 2026',
    version: 'v2.3.2',
    title: 'Date picker on small screens',
    text: 'The picker now fits narrow screens and works the same with a keyboard.',
    kind: 'Fixed',
    items: ['Month names no longer wrap', 'Focus stays inside the picker'],
  },
  {
    date: 'Oct 28, 2026',
    version: 'v2.3.0',
    title: 'Faster search',
    text: 'Results appear as you type, and the most recent ones come first.',
    kind: 'Improved',
    items: ['Results update as you type', 'Recent items are ranked higher', 'Matches are highlighted', 'Filters stay when you go back'],
  },
  {
    date: 'Oct 9, 2026',
    version: 'v2.2.0',
    title: 'Saved filters',
    text: 'Keep the filters you use most and bring them back with one click.',
    kind: 'New',
    items: ['Name and save any filter', 'Pin your favourites to the top', 'Share a filter with your team'],
    link: { label: 'See how filters work', href: '#' },
  },
  {
    date: 'Sep 22, 2026',
    version: 'v2.1.1',
    title: 'Export keeps column order',
    text: 'Exported files now follow the order of the columns on screen.',
    kind: 'Fixed',
    items: ['Columns match the table', 'Hidden columns stay out of the file'],
  },
  {
    date: 'Sep 3, 2026',
    version: 'v2.1.0',
    title: 'Clearer empty states',
    text: 'Empty lists now say what to do next, with one button to get started.',
    kind: 'Improved',
    items: ['A short hint on every empty list', 'One button to add the first item', 'Sample content you can remove'],
    link: { label: 'View the full list', href: '#' },
  },
];

function uniqueKinds(entries: ReleaseFeedEntry[]) {
  const out: string[] = [];
  for (const entry of entries) if (!out.includes(entry.kind)) out.push(entry.kind);
  return out;
}

const Check = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className={S.glyph}>
    <path d="M3.5 8.4l3 3 6-6.4" />
  </svg>
);

const NODE_Y = '2.125rem';

/** A changelog section: releases in date order on a vertical line, filtered by kind. */
export function ReleaseFeed({
  heading = 'What is new',
  lead = 'Every release, newest first.',
  entries = DEFAULT_ENTRIES,
  kinds,
  allLabel = 'All',
  countLabel = 'Entries: {n}',
  collapseAfter = 3,
  moreLabel = 'Show more',
  lessLabel = 'Show less',
  emptyText = 'No entry of this kind',
  className,
}: ReleaseFeedProps) {
  const calm = useSyncExternalStore(subscribeCalm, readCalm, readCalmOnServer);
  const uid = useId();
  const list = kinds ?? uniqueKinds(entries);
  const labels = [allLabel, ...list];
  const [selected, setSelected] = useState(0);
  const sel = Math.min(selected, list.length);
  const kind = sel === 0 ? null : list[sel - 1];
  const [seen, setSeen] = useState<Record<number, boolean>>({});
  const [open, setOpen] = useState<Record<number, boolean>>({});

  const group = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const chips = useRef<(HTMLButtonElement | null)[]>([]);
  const items = useRef<(HTMLLIElement | null)[]>([]);

  const shown = entries.map((entry) => !kind || entry.kind === kind);
  const visible: number[] = [];
  for (let i = 0; i < shown.length; i++) if (shown[i]) visible.push(i);
  const first = visible[0];
  const last = visible[visible.length - 1];
  const counts = [entries.length, ...list.map((k) => entries.filter((entry) => entry.kind === k).length)];
  const chipKey = labels.join('|');

  useLayoutEffect(() => {
    const box = group.current;
    const pill = marker.current;
    const chip = chips.current[sel];
    if (!box || !pill || !chip) return;
    const place = () => {
      pill.style.width = `${chip.offsetWidth}px`;
      pill.style.height = `${chip.offsetHeight}px`;
      pill.style.transform = `translate(${chip.offsetLeft}px, ${chip.offsetTop}px)`;
    };
    place();
    const ready = requestAnimationFrame(() => {
      pill.dataset.ready = 'true';
    });
    const size = new ResizeObserver(place);
    size.observe(box);
    return () => {
      cancelAnimationFrame(ready);
      size.disconnect();
    };
  }, [sel, chipKey]);

  useEffect(() => {
    const view = new IntersectionObserver(
      (batch) => {
        for (const entry of batch) {
          if (!entry.isIntersecting || entry.boundingClientRect.height === 0) continue;
          const i = Number((entry.target as HTMLElement).dataset.index);
          setSeen((prev) => (prev[i] ? prev : { ...prev, [i]: true }));
          view.unobserve(entry.target);
        }
      },
      { threshold: 0.3 },
    );
    items.current.forEach((node) => node && view.observe(node));
    return () => view.disconnect();
  }, [entries.length]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const total = labels.length;
    const next =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? (sel + 1) % total
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? (sel - 1 + total) % total
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? total - 1
              : -1;
    if (next < 0) return;
    event.preventDefault();
    setSelected(next);
    chips.current[next]?.focus();
  };

  const n = visible.length;

  return (
    <section data-slot="content-release-feed" className={[S.root, className].filter(Boolean).join(' ')}>
      <div className={S.inner}>
        {(heading || lead) && (
          <header className={S.head}>
            {heading && <h2 className={S.heading}>{heading}</h2>}
            {lead && <p className={S.lead}>{lead}</p>}
          </header>
        )}
        <div className={S.main}>
          <div className={S.bar}>
            <div ref={group} role="radiogroup" aria-label={heading || undefined} onKeyDown={onKeyDown} className={S.chips}>
              <span ref={marker} aria-hidden="true" className={S.marker} />
              {labels.map((label, i) => (
                <button
                  key={`${label}-${i}`}
                  ref={(node) => {
                    chips.current[i] = node;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={i === sel}
                  tabIndex={i === sel ? 0 : -1}
                  data-checked={i === sel}
                  onClick={() => setSelected(i)}
                  className={S.chip}
                >
                  {label}
                  <span data-checked={i === sel} className={S.num}>
                    {counts[i]}
                  </span>
                </button>
              ))}
            </div>
            <p aria-live="polite" className={S.count}>
              {countLabel.replace('{n}', String(n))}
            </p>
          </div>
          {n === 0 && <p className={S.empty}>{emptyText}</p>}
          <ol role="list" className={S.list}>
            {entries.map((entry, i) => {
              const show = shown[i];
              const lit = calm || Boolean(seen[i]);
              const points = entry.items ?? [];
              const limit = collapseAfter > 0 ? collapseAfter : points.length;
              const head = points.slice(0, limit);
              const rest = points.slice(limit);
              const expanded = Boolean(open[i]);
              const moreId = `${uid}-more-${i}`;
              const tone = Math.max(0, list.indexOf(entry.kind)) % 3;
              return (
                <li
                  key={i}
                  ref={(node) => {
                    items.current[i] = node;
                  }}
                  data-index={i}
                  data-show={show}
                  inert={!show}
                  className={S.item}
                >
                  <div className={S.fold}>
                    <div className={S.row}>
                      <div className={S.meta}>
                        <span className={S.date}>{entry.date}</span>
                        {entry.version && <span className={S.version}>{entry.version}</span>}
                      </div>
                      <span aria-hidden="true" className={S.rail}>
                        <span
                          className={S.seg}
                          style={{
                            top: i === first ? NODE_Y : 0,
                            bottom: i === last ? `calc(100% - ${NODE_Y})` : 0,
                          }}
                        >
                          <span data-seen={lit} className={S.fill} />
                        </span>
                        <span data-seen={lit} className={S.node} />
                      </span>
                      <div className={S.body}>
                        <span data-tone={tone} className={S.kind}>
                          {entry.kind}
                        </span>
                        <h3 className={S.title}>{entry.title}</h3>
                        <p className={S.text}>{entry.text}</p>
                        {head.length > 0 && (
                          <ul role="list" className={S.points}>
                            {head.map((point, j) => (
                              <li key={j} className={S.point}>
                                <Check />
                                {point}
                              </li>
                            ))}
                          </ul>
                        )}
                        {rest.length > 0 && (
                          <>
                            <div id={moreId} data-open={expanded} inert={!expanded} className={S.more}>
                              <div className={S.extra}>
                                <ul role="list" className={S.points}>
                                  {rest.map((point, j) => (
                                    <li key={j} className={S.point}>
                                      <Check />
                                      {point}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                            <button
                              type="button"
                              aria-expanded={expanded}
                              aria-controls={moreId}
                              onClick={() => setOpen((prev) => ({ ...prev, [i]: !prev[i] }))}
                              className={S.toggle}
                            >
                              {expanded ? lessLabel : moreLabel}
                              <svg viewBox="0 0 16 16" aria-hidden="true" data-open={expanded} className={S.caret}>
                                <path d="M4 6l4 4 4-4" />
                              </svg>
                            </button>
                          </>
                        )}
                        {entry.link && (
                          <a href={entry.link.href} className={S.link}>
                            {entry.link.label}
                            <svg viewBox="0 0 16 16" aria-hidden="true" className={S.arrow}>
                              <path d="M3 8h9M8.5 4l4 4-4 4" />
                            </svg>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
