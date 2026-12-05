'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import './face-grid.css';

export type FaceGridPerson = {
  name: string;
  role: string;
  /** Shown on hover or focus, revealed one sentence at a time. */
  bio?: string;
  /** Photo address. Without it an avatar tile is drawn from the name. */
  image?: string;
  /** Groups the person under a filter chip. */
  team?: string;
  links?: { label: string; href: string }[];
};

export type FaceGridProps = {
  /** A short line above the heading. Leave empty for none. */
  eyebrow?: string;
  /** The heading of the section. Leave empty for none. */
  heading?: string;
  /** The line under the heading. Leave empty for none. */
  lead?: string;
  /** The people, one card each. */
  people?: FaceGridPerson[];
  /** Show the team chips above the grid. */
  filter?: boolean;
  /** Label of the chip that shows every team. */
  allLabel?: string;
  /** The most columns in a wide container; narrow ones show two. */
  columns?: 2 | 3 | 4;
  /** Shape of each tile. */
  shape?: 'square' | 'portrait';
  className?: string;
};

const S = {
  root: 'pk-company-face-grid',
  inner: 'pk-company-face-grid__inner',
  head: 'pk-company-face-grid__head',
  eyebrow: 'pk-company-face-grid__eyebrow',
  title: 'pk-company-face-grid__title',
  lead: 'pk-company-face-grid__lead',
  chips: 'pk-company-face-grid__chips',
  marker: 'pk-company-face-grid__marker',
  chip: 'pk-company-face-grid__chip',
  grid: 'pk-company-face-grid__grid',
  spot: 'pk-company-face-grid__spot',
  card: 'pk-company-face-grid__card',
  tile: 'pk-company-face-grid__tile',
  photo: 'pk-company-face-grid__photo',
  initials: 'pk-company-face-grid__initials',
  scrim: 'pk-company-face-grid__scrim',
  rim: 'pk-company-face-grid__rim',
  info: 'pk-company-face-grid__info',
  name: 'pk-company-face-grid__name',
  role: 'pk-company-face-grid__role',
  more: 'pk-company-face-grid__more',
  body: 'pk-company-face-grid__body',
  bio: 'pk-company-face-grid__bio',
  line: 'pk-company-face-grid__line',
  links: 'pk-company-face-grid__links',
  link: 'pk-company-face-grid__link',
  arrow: 'pk-company-face-grid__arrow',
};

type Box = { x: number; y: number };

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const QUERY = '(prefers-reduced-motion: reduce)';

const subscribeCalm = (notify: () => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};
const readCalm = () => window.matchMedia(QUERY).matches;
const readCalmOnServer = () => false;

const DEFAULT_PEOPLE: FaceGridPerson[] = [
  {
    name: 'Maren',
    role: 'Design lead',
    team: 'Design',
    bio: 'Keeps the product calm. Sketches everything on paper first.',
    links: [{ label: 'Notes', href: '#' }, { label: 'Talks', href: '#' }],
  },
  {
    name: 'Ines',
    role: 'Product designer',
    team: 'Design',
    bio: 'Turns rough ideas into flows people can follow. Collects old maps.',
    links: [{ label: 'Portfolio', href: '#' }],
  },
  {
    name: 'Tobias',
    role: 'Motion designer',
    team: 'Design',
    bio: 'Makes small things move with purpose. Runs the Friday demo.',
    links: [{ label: 'Reel', href: '#' }, { label: 'Notes', href: '#' }],
  },
  {
    name: 'Dario',
    role: 'Engineering lead',
    team: 'Engineering',
    bio: 'Plans the work and protects the focus time. Bakes on weekends.',
    links: [{ label: 'Writing', href: '#' }, { label: 'Talks', href: '#' }],
  },
  {
    name: 'Lena',
    role: 'Frontend engineer',
    team: 'Engineering',
    bio: 'Cares about the details nobody notices. Owns the design system.',
    links: [{ label: 'Writing', href: '#' }],
  },
  {
    name: 'Pavel',
    role: 'Platform engineer',
    team: 'Engineering',
    bio: 'Keeps the lights on. Prefers quiet pagers and long walks.',
    links: [{ label: 'Notes', href: '#' }],
  },
  {
    name: 'Yara',
    role: 'Support lead',
    team: 'Support',
    bio: 'Answers the hard questions first. Knows every customer by name.',
    links: [{ label: 'Help centre', href: '#' }, { label: 'Talks', href: '#' }],
  },
  {
    name: 'Sunniva',
    role: 'Customer success',
    team: 'Support',
    bio: 'Helps new teams get set up. Always has a plan for the first week.',
    links: [{ label: 'Guides', href: '#' }],
  },
];

const hashOf = (text: string) => {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return hash;
};

const tileOf = (name: string) => {
  const hash = hashOf(name);
  const angle = 20 + (hash % 320);
  const a = 14 + ((hash >> 3) % 22);
  const b = 18 + ((hash >> 7) % 18);
  const x = 15 + ((hash >> 11) % 70);
  const y = 10 + ((hash >> 15) % 60);
  const c = 10 + ((hash >> 19) % 20);
  return [
    `radial-gradient(circle at ${x}% ${y}%, color-mix(in oklab, var(--primary) ${c}%, transparent), transparent 62%)`,
    `linear-gradient(${angle}deg, color-mix(in oklab, var(--primary) ${a}%, var(--card)), color-mix(in oklab, var(--accent) ${b}%, var(--muted)))`,
  ].join(', ');
};

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

const sentencesOf = (text: string) => text.split(/(?<=[.!?])\s+/).filter(Boolean);

const idOf = (index: number) => String(index);

/** A team section: a grid of people cards with team chips that reveal a bio and links on hover or focus. */
export function FaceGrid({
  eyebrow = 'The team',
  heading = 'The people behind the product',
  lead = 'A small group that likes making things simple. Hover a card to learn more.',
  people = DEFAULT_PEOPLE,
  filter = true,
  allLabel = 'Everyone',
  columns = 4,
  shape = 'portrait',
  className,
}: FaceGridProps) {
  const calm = useSyncExternalStore(subscribeCalm, readCalm, readCalmOnServer);
  const [team, setTeam] = useState('');
  const [leaving, setLeaving] = useState<string[]>([]);
  const [entered, setEntered] = useState(false);
  const [open, setOpen] = useState('');

  const gridEl = useRef<HTMLDivElement>(null);
  const chipsEl = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const chipEls = useRef<(HTMLButtonElement | null)[]>([]);
  const cards = useRef(new Map<string, HTMLElement>());
  const spots = useRef(new Map<string, Box>());
  const exiting = useRef(new Map<string, Animation>());
  const ready = useRef(false);
  const touched = useRef(false);

  const teams = Array.from(new Set(people.map((person) => person.team).filter((value): value is string => Boolean(value))));
  const tabs = ['', ...teams];
  const active = teams.includes(team) ? team : '';
  const activeIndex = tabs.indexOf(active);
  const showChips = filter && teams.length > 0;
  const visibleIds = people.flatMap((person, index) => (!active || person.team === active ? [idOf(index)] : []));
  const visibleSet = new Set(visibleIds);
  const rendered = people.flatMap((person, index) =>
    visibleSet.has(idOf(index)) || leaving.includes(idOf(index)) ? [{ person, id: idOf(index) }] : [],
  );
  const key = `${visibleIds.join(',')}|${leaving.join(',')}`;
  const shown = calm || entered;

  const change = (next: string) => {
    if (!calm) {
      const keep = new Set(people.flatMap((person, index) => (!next || person.team === next ? [idOf(index)] : [])));
      const gone = visibleIds.filter((id) => !keep.has(id));
      setLeaving((prev) => Array.from(new Set([...prev.filter((id) => !keep.has(id)), ...gone])));
    }
    setTeam(next);
  };

  const onChipKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = tabs.length - 1;
    let next = index;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = index === last ? 0 : index + 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = index === 0 ? last : index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    else return;
    event.preventDefault();
    change(tabs[next]);
    chipEls.current[next]?.focus();
  };

  const onMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const grid = gridEl.current;
    if (!grid || event.pointerType === 'touch') return;
    const box = grid.getBoundingClientRect();
    grid.style.setProperty('--fg-x', `${event.clientX - box.left}px`);
    grid.style.setProperty('--fg-y', `${event.clientY - box.top}px`);
    grid.dataset.lit = 'true';
    cards.current.forEach((el) => {
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--fg-mx', `${event.clientX - rect.left}px`);
      el.style.setProperty('--fg-my', `${event.clientY - rect.top}px`);
    });
  };

  const onLeave = () => {
    if (gridEl.current) delete gridEl.current.dataset.lit;
  };

  const onCardClick = (event: ReactMouseEvent<HTMLElement>, id: string) => {
    if (!touched.current) return;
    touched.current = false;
    if (open === id) return;
    event.preventDefault();
    setOpen(id);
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

  useLayoutEffect(() => {
    const before = spots.current;
    const after = new Map<string, Box>();
    let entering = 0;
    cards.current.forEach((el, id) => {
      if (el.dataset.leaving === 'true') {
        if (calm || exiting.current.has(id)) return;
        const spot = before.get(id);
        if (spot) {
          el.style.left = `${spot.x}px`;
          el.style.top = `${spot.y}px`;
          el.style.width = `${el.dataset.w}px`;
          el.style.height = `${el.dataset.h}px`;
        }
        const exit = el.animate(
          [
            { opacity: 1, transform: 'scale(1)' },
            { opacity: 0, transform: 'scale(0.9)' },
          ],
          { duration: 240, easing: EASE, fill: 'forwards' },
        );
        exiting.current.set(id, exit);
        exit.onfinish = () => {
          exiting.current.delete(id);
          setLeaving((prev) => prev.filter((item) => item !== id));
        };
        return;
      }
      exiting.current.get(id)?.cancel();
      exiting.current.delete(id);
      el.style.left = '';
      el.style.top = '';
      el.style.width = '';
      el.style.height = '';
      el.dataset.w = String(el.offsetWidth);
      el.dataset.h = String(el.offsetHeight);
      const here = { x: el.offsetLeft, y: el.offsetTop };
      after.set(id, here);
      if (calm || !ready.current) return;
      const was = before.get(id);
      if (!was) {
        el.animate(
          [
            { opacity: 0, transform: 'scale(0.9)' },
            { opacity: 1, transform: 'scale(1)' },
          ],
          { duration: 340, delay: Math.min(entering, 8) * 30, easing: EASE, fill: 'backwards' },
        );
        entering += 1;
      } else if (was.x !== here.x || was.y !== here.y) {
        el.animate(
          [{ transform: `translate(${was.x - here.x}px, ${was.y - here.y}px)` }, { transform: 'translate(0, 0)' }],
          { duration: 420, easing: EASE },
        );
      }
    });
    spots.current = after;
    ready.current = true;
  }, [key, calm]);

  useLayoutEffect(() => {
    const grid = gridEl.current;
    if (!entered || calm || !grid) return;
    grid.querySelectorAll<HTMLElement>('[data-face]').forEach((el, index) => {
      el.animate(
        [
          { opacity: 0, transform: 'translateY(18px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: 560, delay: Math.min(index, 12) * 60, easing: EASE, fill: 'backwards' },
      );
    });
  }, [entered, calm]);

  useEffect(() => {
    const grid = gridEl.current;
    if (!grid) return;
    const observer = new ResizeObserver(() => {
      const next = new Map<string, Box>();
      cards.current.forEach((card, id) => {
        if (card.dataset.leaving === 'true') return;
        card.dataset.w = String(card.offsetWidth);
        card.dataset.h = String(card.offsetHeight);
        next.set(id, { x: card.offsetLeft, y: card.offsetTop });
      });
      spots.current = next;
    });
    observer.observe(grid);
    const view = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setEntered(true);
        view.disconnect();
      },
      { threshold: 0.15 },
    );
    view.observe(grid);
    return () => {
      observer.disconnect();
      view.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!(event.target as Element).closest('[data-face]')) setOpen('');
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  return (
    <div data-slot="company-face-grid" className={[S.root, className].filter(Boolean).join(' ')}>
      <div className={S.inner}>
        {eyebrow || heading || lead ? (
          <div className={S.head}>
            {eyebrow ? <p className={S.eyebrow}>{eyebrow}</p> : null}
            {heading ? <h2 className={S.title}>{heading}</h2> : null}
            {lead ? <p className={S.lead}>{lead}</p> : null}
          </div>
        ) : null}
        {showChips ? (
          <div ref={chipsEl} role="radiogroup" aria-label={heading || allLabel} className={S.chips}>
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
                onClick={() => change(tab)}
                onKeyDown={(event) => onChipKey(event, index)}
              >
                {tab || allLabel}
              </button>
            ))}
          </div>
        ) : null}
        <div
          ref={gridEl}
          className={S.grid}
          style={{ '--fg-cols': columns } as CSSProperties}
          onPointerMove={onMove}
          onPointerLeave={onLeave}
        >
          {rendered.map(({ person, id }) => {
            const gone = !visibleSet.has(id);
            const lines = person.bio ? sentencesOf(person.bio) : [];
            const links = person.links ?? [];
            return (
              <div
                key={id}
                ref={(el) => {
                  if (el) cards.current.set(id, el);
                  else cards.current.delete(id);
                }}
                role="group"
                aria-label={`${person.name}, ${person.role}`}
                tabIndex={gone ? -1 : 0}
                inert={gone}
                data-face
                data-shape={shape}
                data-in={shown}
                data-open={open === id}
                data-leaving={gone}
                aria-hidden={gone || undefined}
                className={S.card}
                onPointerDown={(event) => {
                  touched.current = event.pointerType === 'touch';
                }}
                onClickCapture={(event) => onCardClick(event, id)}
              >
                <div className={S.tile} style={person.image ? undefined : { backgroundImage: tileOf(person.name) }}>
                  {person.image ? (
                    <img src={person.image} alt="" loading="lazy" className={S.photo} />
                  ) : (
                    <span aria-hidden="true" className={S.initials}>
                      {initialsOf(person.name)}
                    </span>
                  )}
                </div>
                <span aria-hidden="true" className={S.scrim} />
                <span aria-hidden="true" className={S.rim} />
                <div className={S.info}>
                  <h3 className={S.name}>{person.name}</h3>
                  <p className={S.role}>{person.role}</p>
                  {lines.length > 0 || links.length > 0 ? (
                    <div className={S.more}>
                      <div className={S.body}>
                        {lines.length > 0 ? (
                          <p className={S.bio}>
                            {lines.map((line, index) => (
                              <span key={index} className={S.line} style={{ '--fg-i': index } as CSSProperties}>
                                {line}
                              </span>
                            ))}
                          </p>
                        ) : null}
                        {links.length > 0 ? (
                          <ul className={S.links}>
                            {links.map((link) => (
                              <li key={link.label}>
                                <a href={link.href} className={S.link}>
                                  {link.label}
                                  <svg viewBox="0 0 24 24" aria-hidden="true" className={S.arrow}>
                                    <path d="M5 12h13M13 6l6 6-6 6" />
                                  </svg>
                                </a>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}
          <span aria-hidden="true" className={S.spot} />
        </div>
      </div>
    </div>
  );
}
