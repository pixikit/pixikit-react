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
import './release-feed.css';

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
  root: 'pk-content-release-feed',
  inner: 'pk-content-release-feed__inner',
  head: 'pk-content-release-feed__head',
  heading: 'pk-content-release-feed__heading',
  lead: 'pk-content-release-feed__lead',
  main: 'pk-content-release-feed__main',
  bar: 'pk-content-release-feed__bar',
  chips: 'pk-content-release-feed__chips',
  marker: 'pk-content-release-feed__marker',
  chip: 'pk-content-release-feed__chip',
  num: 'pk-content-release-feed__num',
  count: 'pk-content-release-feed__count',
  list: 'pk-content-release-feed__list',
  item: 'pk-content-release-feed__item',
  fold: 'pk-content-release-feed__fold',
  row: 'pk-content-release-feed__row',
  meta: 'pk-content-release-feed__meta',
  date: 'pk-content-release-feed__date',
  version: 'pk-content-release-feed__version',
  rail: 'pk-content-release-feed__rail',
  seg: 'pk-content-release-feed__seg',
  fill: 'pk-content-release-feed__fill',
  node: 'pk-content-release-feed__node',
  body: 'pk-content-release-feed__body',
  kind: 'pk-content-release-feed__kind',
  title: 'pk-content-release-feed__title',
  text: 'pk-content-release-feed__text',
  points: 'pk-content-release-feed__points',
  point: 'pk-content-release-feed__point',
  glyph: 'pk-content-release-feed__glyph',
  more: 'pk-content-release-feed__more',
  extra: 'pk-content-release-feed__extra',
  toggle: 'pk-content-release-feed__toggle',
  caret: 'pk-content-release-feed__caret',
  link: 'pk-content-release-feed__link',
  arrow: 'pk-content-release-feed__arrow',
  empty: 'pk-content-release-feed__empty',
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
