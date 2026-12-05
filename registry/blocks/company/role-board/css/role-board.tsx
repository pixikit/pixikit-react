'use client';

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import './role-board.css';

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
  root: 'pk-company-role-board',
  inner: 'pk-company-role-board__inner',
  head: 'pk-company-role-board__head',
  title: 'pk-company-role-board__title',
  lead: 'pk-company-role-board__lead',
  filters: 'pk-company-role-board__filters',
  field: 'pk-company-role-board__field',
  flabel: 'pk-company-role-board__flabel',
  chips: 'pk-company-role-board__chips',
  marker: 'pk-company-role-board__marker',
  chip: 'pk-company-role-board__chip',
  count: 'pk-company-role-board__count',
  board: 'pk-company-role-board__board',
  group: 'pk-company-role-board__group',
  section: 'pk-company-role-board__section',
  team: 'pk-company-role-board__team',
  list: 'pk-company-role-board__list',
  item: 'pk-company-role-board__item',
  cell: 'pk-company-role-board__cell',
  row: 'pk-company-role-board__row',
  bar: 'pk-company-role-board__bar',
  top: 'pk-company-role-board__top',
  name: 'pk-company-role-board__name',
  fresh: 'pk-company-role-board__fresh',
  meta: 'pk-company-role-board__meta',
  dot: 'pk-company-role-board__dot',
  go: 'pk-company-role-board__go',
  arrow: 'pk-company-role-board__arrow',
  more: 'pk-company-role-board__more',
  body: 'pk-company-role-board__body',
  text: 'pk-company-role-board__text',
  empty: 'pk-company-role-board__empty',
  button: 'pk-company-role-board__button',
  note: 'pk-company-role-board__note',
  action: 'pk-company-role-board__action',
  hidden: 'pk-company-role-board__hidden',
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
