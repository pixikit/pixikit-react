'use client';

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';

export type RoleBoardRole = {
  title: string;
  team: string;
  place: string;
  /** For example Full time or Part time. */
  kind: string;
  /** A longer line that opens under the row on hover or focus. */
  text?: string;
  href: string;
  /** Adds the small new chip. */
  fresh?: boolean;
};

export type RoleBoardNote = {
  text: string;
  action: { label: string; href: string };
};

export type RoleBoardProps = {
  /** The heading of the section. Leave empty for none. */
  heading?: string;
  /** The line under the heading. Leave empty for none. */
  lead?: string;
  /** The open roles; they are grouped by team in order of first appearance. */
  roles?: RoleBoardRole[];
  /** Label of the team filter. */
  teamLabel?: string;
  /** Label of the place filter. */
  placeLabel?: string;
  /** Label of the chip that clears one filter. */
  allLabel?: string;
  /** The line that announces the count; {n} is the number. */
  countLabel?: string;
  /** Label of the chip on a new role. */
  freshLabel?: string;
  /** Hidden label that tells a screen reader the row opens the role. */
  applyLabel?: string;
  /** Shown when no role matches the filters. */
  emptyText?: string;
  /** Label of the button that clears both filters. */
  resetLabel?: string;
  /** A closing line under the list with a link. Null hides it. */
  note?: RoleBoardNote | null;
  className?: string;
};

const S = {
  root: '@container relative block w-full min-w-0 text-[color:var(--foreground)] [overflow-x:clip]',
  inner: 'mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-14 @[720px]:gap-10 @[720px]:px-8 @[720px]:py-20',
  head: 'mx-auto flex max-w-2xl flex-col items-center gap-3 text-center',
  title: 'm-0 text-balance text-3xl font-semibold tracking-tight @[720px]:text-4xl',
  lead: 'm-0 text-pretty text-base text-[color:var(--muted-foreground)]',
  filters: 'flex flex-col gap-4 @[720px]:flex-row @[720px]:flex-wrap @[720px]:gap-x-8',
  field: 'flex min-w-0 flex-col gap-1.5',
  flabel: 'text-xs font-medium text-[color:var(--muted-foreground)]',
  chips:
    'relative flex max-w-full flex-wrap gap-1 self-start rounded-xl border border-solid border-[var(--border)] bg-[var(--card)] p-1',
  marker:
    'pointer-events-none absolute left-0 top-0 rounded-lg bg-[color-mix(in_oklab,var(--primary)_12%,var(--background))] opacity-0 shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--primary)_30%,var(--border))] data-[ready=true]:opacity-100 data-[ready=true]:transition-[transform,width,height] data-[ready=true]:duration-300 data-[ready=true]:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:!transition-none',
  chip: 'relative z-[1] cursor-pointer rounded-lg border-0 bg-transparent px-3 py-1.5 font-[inherit] text-sm font-medium text-[color:var(--muted-foreground)] outline-none transition-colors duration-200 hover:text-[color:var(--foreground)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[active=true]:text-[color:var(--primary)] motion-reduce:transition-none',
  count: 'm-0 text-sm tabular-nums text-[color:var(--muted-foreground)]',
  board: 'flex flex-col',
  group: 'grid grid-rows-[1fr] transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[gone=true]:grid-rows-[0fr] data-[gone=true]:opacity-0 motion-reduce:transition-none',
  section: 'min-h-0 data-[gone=true]:[overflow:clip]',
  team: 'sticky top-0 z-[2] m-0 flex items-center border-0 border-b border-solid border-[var(--border)] bg-[color-mix(in_oklab,var(--background)_92%,transparent)] py-2.5 text-sm font-semibold text-[color:var(--foreground)] backdrop-blur',
  list: 'm-0 flex list-none flex-col p-0 pt-3',
  item: 'grid grid-rows-[1fr] transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[gone=true]:grid-rows-[0fr] data-[gone=true]:opacity-0 motion-reduce:transition-none',
  cell: 'min-h-0 pb-2 data-[gone=true]:[overflow:clip]',
  row: 'group/row relative grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 [overflow:clip] rounded-xl border border-solid border-[var(--border)] bg-[var(--card)] py-3 pl-5 pr-4 text-[color:var(--foreground)] no-underline outline-none transition-colors duration-300 hover:bg-[color-mix(in_oklab,var(--primary)_6%,var(--card))] focus-visible:bg-[color-mix(in_oklab,var(--primary)_6%,var(--card))] focus-visible:ring-2 focus-visible:ring-[var(--ring)] @[640px]:grid-cols-[minmax(0,1fr)_auto_auto] motion-reduce:transition-none',
  bar: 'pointer-events-none absolute inset-y-0 left-0 w-1 bg-[var(--primary)] [transform:scaleY(0)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/row:[transform:scaleY(1)] group-focus-visible/row:[transform:scaleY(1)] motion-reduce:transition-none',
  top: 'col-start-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1',
  name: 'text-base font-medium',
  fresh: 'inline-flex items-center rounded-full border border-solid border-[color-mix(in_oklab,var(--primary)_30%,var(--border))] bg-[color-mix(in_oklab,var(--primary)_12%,var(--background))] px-2 py-0.5 text-xs font-medium text-[color:var(--primary)]',
  meta: 'col-start-1 row-start-2 m-0 flex flex-wrap items-center gap-x-2 text-sm text-[color:var(--muted-foreground)] @[640px]:col-start-2 @[640px]:row-start-1 @[640px]:justify-end @[640px]:whitespace-nowrap',
  dot: 'size-[3px] rounded-full bg-[color:var(--muted-foreground)] opacity-60',
  go: 'col-start-2 row-span-2 row-start-1 flex items-center @[640px]:col-start-3 @[640px]:row-span-1',
  arrow: 'size-5 text-[color:var(--primary)] opacity-0 [transform:translateX(-8px)] [fill:none] [stroke:currentColor] [stroke-width:2] [stroke-linecap:round] [stroke-linejoin:round] transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/row:opacity-100 group-hover/row:[transform:translateX(0)] group-focus-visible/row:opacity-100 group-focus-visible/row:[transform:translateX(0)] motion-reduce:transition-none',
  more: 'col-span-full row-start-3 grid grid-rows-[0fr] transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/row:grid-rows-[1fr] group-focus-visible/row:grid-rows-[1fr] motion-reduce:transition-none',
  body: 'min-h-0 [overflow:clip]',
  text: 'm-0 block max-w-prose pt-2 text-sm text-[color:var(--muted-foreground)]',
  empty: 'flex min-h-40 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[color:var(--muted-foreground)]',
  button:
    'inline-flex h-8 cursor-pointer items-center rounded-lg border border-solid border-[var(--border)] bg-[var(--background)] px-3 font-[inherit] text-sm font-medium text-[color:var(--foreground)] outline-none transition-colors duration-200 hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none',
  note: 'm-0 flex flex-wrap items-center justify-center gap-x-2 text-sm text-[color:var(--muted-foreground)]',
  action: 'rounded-sm font-medium text-[color:var(--primary)] underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
  hidden: 'absolute -m-px size-px overflow-hidden whitespace-nowrap border-0 p-0 [clip:rect(0,0,0,0)]',
};

const DEFAULT_ROLES: RoleBoardRole[] = [
  {
    title: 'Senior frontend engineer',
    team: 'Engineering',
    place: 'Remote',
    kind: 'Full time',
    text: 'Build the screens people spend their day in, together with design and support.',
    href: '#',
    fresh: true,
  },
  {
    title: 'Platform engineer',
    team: 'Engineering',
    place: 'Berlin',
    kind: 'Full time',
    text: 'Keep the services fast and quiet, and make deploys boring.',
    href: '#',
  },
  { title: 'Backend engineer', team: 'Engineering', place: 'Lisbon', kind: 'Full time', href: '#' },
  {
    title: 'Product designer',
    team: 'Design',
    place: 'Remote',
    kind: 'Full time',
    text: 'Shape flows from first sketch to shipped detail.',
    href: '#',
    fresh: true,
  },
  {
    title: 'Motion designer',
    team: 'Design',
    place: 'Lisbon',
    kind: 'Part time',
    text: 'Give small interactions a clear and calm feel.',
    href: '#',
  },
  { title: 'Design researcher', team: 'Design', place: 'Berlin', kind: 'Part time', href: '#' },
  { title: 'Support specialist', team: 'Customer care', place: 'Remote', kind: 'Full time', href: '#' },
  {
    title: 'Onboarding lead',
    team: 'Customer care',
    place: 'Berlin',
    kind: 'Full time',
    text: 'Help new teams get set up and feel confident in the first week.',
    href: '#',
  },
  { title: 'Community host', team: 'Customer care', place: 'Lisbon', kind: 'Part time', href: '#', fresh: true },
];

const DEFAULT_NOTE: RoleBoardNote = {
  text: 'Nothing that fits?',
  action: { label: 'Send an open application', href: '#' },
};

const unique = (values: string[]) => Array.from(new Set(values));

type ChipsProps = {
  label: string;
  allLabel: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
};

function Chips({ label, allLabel, options, value, onChange }: ChipsProps) {
  const labelId = useId();
  const chipsEl = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const chipEls = useRef<(HTMLButtonElement | null)[]>([]);
  const tabs = ['', ...options];
  const activeIndex = Math.max(0, tabs.indexOf(value));

  const onKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = tabs.length - 1;
    let next = index;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = index === last ? 0 : index + 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = index === 0 ? last : index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    else return;
    event.preventDefault();
    onChange(tabs[next]);
    chipEls.current[next]?.focus();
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

  return (
    <div className={S.field}>
      <span id={labelId} className={S.flabel}>
        {label}
      </span>
      <div ref={chipsEl} role="radiogroup" aria-labelledby={labelId} className={S.chips}>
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
            onClick={() => onChange(tab)}
            onKeyDown={(event) => onKey(event, index)}
          >
            {tab || allLabel}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A careers section: open roles grouped under sticky team headings, with team and place filters. */
export function RoleBoard({
  heading = 'Open roles',
  lead = 'Pick a team or a place to see what fits you.',
  roles = DEFAULT_ROLES,
  teamLabel = 'Team',
  placeLabel = 'Place',
  allLabel = 'All',
  countLabel = 'Open roles: {n}',
  freshLabel = 'New',
  applyLabel = 'View role',
  emptyText = 'No role matches these filters',
  resetLabel = 'Clear filters',
  note = DEFAULT_NOTE,
  className,
}: RoleBoardProps) {
  const [team, setTeam] = useState('');
  const [place, setPlace] = useState('');

  const teams = unique(roles.map((role) => role.team));
  const places = unique(roles.map((role) => role.place));
  const activeTeam = teams.includes(team) ? team : '';
  const activePlace = places.includes(place) ? place : '';
  const matches = (role: RoleBoardRole) =>
    (!activeTeam || role.team === activeTeam) && (!activePlace || role.place === activePlace);
  const total = roles.filter(matches).length;

  const onListKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (!target.matches('a[data-row]')) return;
    const rows = Array.from(event.currentTarget.querySelectorAll<HTMLAnchorElement>('a[data-row]')).filter(
      (row) => !row.closest('[data-gone="true"]'),
    );
    const at = rows.indexOf(target as HTMLAnchorElement);
    let next = at;
    if (event.key === 'ArrowDown') next = Math.min(rows.length - 1, at + 1);
    else if (event.key === 'ArrowUp') next = Math.max(0, at - 1);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = rows.length - 1;
    else return;
    event.preventDefault();
    rows[next]?.focus();
  };

  return (
    <div data-slot="company-role-board" className={[S.root, className].filter(Boolean).join(' ')}>
      <div className={S.inner}>
        {heading || lead ? (
          <div className={S.head}>
            {heading ? <h2 className={S.title}>{heading}</h2> : null}
            {lead ? <p className={S.lead}>{lead}</p> : null}
          </div>
        ) : null}
        <div className={S.filters}>
          <Chips label={teamLabel} allLabel={allLabel} options={teams} value={activeTeam} onChange={setTeam} />
          <Chips label={placeLabel} allLabel={allLabel} options={places} value={activePlace} onChange={setPlace} />
        </div>
        <p role="status" aria-live="polite" className={S.count}>
          {countLabel.replace('{n}', String(total))}
        </p>
        <div className={S.board} onKeyDown={onListKey}>
          {teams.map((name) => {
            const rows = roles.filter((role) => role.team === name);
            const gone = !rows.some(matches);
            return (
              <div key={name} data-gone={gone} aria-hidden={gone || undefined} inert={gone} className={S.group}>
                <section aria-label={name} data-gone={gone} className={S.section}>
                  <h3 className={S.team}>{name}</h3>
                  <ul className={S.list}>
                    {rows.map((role) => {
                      const off = !matches(role);
                      return (
                        <li key={role.title} data-gone={off} aria-hidden={off || undefined} inert={off} className={S.item}>
                          <div data-gone={off} className={S.cell}>
                            <a href={role.href} data-row className={S.row}>
                              <span aria-hidden="true" className={S.bar} />
                              <span className={S.top}>
                                <span className={S.name}>{role.title}</span>
                                {role.fresh ? <span className={S.fresh}>{freshLabel}</span> : null}
                              </span>
                              <span className={S.meta}>
                                <span>{role.place}</span>
                                <span aria-hidden="true" className={S.dot} />
                                <span>{role.kind}</span>
                              </span>
                              <span className={S.go}>
                                <svg viewBox="0 0 24 24" aria-hidden="true" className={S.arrow}>
                                  <path d="M5 12h13M13 6l6 6-6 6" />
                                </svg>
                                <span className={S.hidden}>{applyLabel}</span>
                              </span>
                              {role.text ? (
                                <span className={S.more}>
                                  <span className={S.body}>
                                    <span className={S.text}>{role.text}</span>
                                  </span>
                                </span>
                              ) : null}
                            </a>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              </div>
            );
          })}
          {total === 0 ? (
            <div className={S.empty}>
              <p className={S.lead}>{emptyText}</p>
              <button
                type="button"
                className={S.button}
                onClick={() => {
                  setTeam('');
                  setPlace('');
                }}
              >
                {resetLabel}
              </button>
            </div>
          ) : null}
        </div>
        {note ? (
          <p className={S.note}>
            <span>{note.text}</span>
            <a href={note.action.href} className={S.action}>
              {note.action.label}
            </a>
          </p>
        ) : null}
      </div>
    </div>
  );
}
