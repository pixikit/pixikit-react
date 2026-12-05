'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import type { KeyboardEvent } from 'react';
import './place-cards.css';

export type PlaceCardsPlace = {
  /** Name of the city or site. */
  city: string;
  /** Region or country shown under the name. */
  region: string;
  /** Short address-like lines. */
  lines: string[];
  /** IANA time zone, such as Europe/Berlin, used for the local time. */
  zone: string;
  /** Position on the field from left (0) to right (100). */
  x: number;
  /** Position on the field from top (0) to bottom (100). */
  y: number;
  /** A link on the card. */
  action?: { label: string; href: string };
};

export type PlaceCardsProps = {
  /** The heading of the section. Leave empty for none. */
  heading?: string;
  /** The line under the heading. Leave empty for none. */
  lead?: string;
  /** The places, one card and one marker each. */
  places?: PlaceCardsPlace[];
  /** The place that is chosen first, as an index. */
  defaultPlace?: number;
  /** Show the local time and an open or closed chip on each card. */
  clock?: boolean;
  /** The local hour the place opens. */
  openFrom?: number;
  /** The local hour the place closes. */
  openTo?: number;
  /** Text of the chip while a place is open. */
  openLabel?: string;
  /** Text of the chip while a place is closed. */
  closedLabel?: string;
  /** Moves to the next place on its own, pausing on hover and focus. */
  autoplay?: boolean;
  /** Seconds each place stays chosen while autoplay runs. */
  interval?: number;
  className?: string;
};

type Arc = { from: number; to: number };

const S = {
  root: 'pk-contact-place-cards',
  inner: 'pk-contact-place-cards__inner',
  head: 'pk-contact-place-cards__head',
  title: 'pk-contact-place-cards__title',
  lead: 'pk-contact-place-cards__lead',
  grid: 'pk-contact-place-cards__grid',
  panel: 'pk-contact-place-cards__panel',
  stage: 'pk-contact-place-cards__stage',
  dots: 'pk-contact-place-cards__dots',
  base: 'pk-contact-place-cards__base',
  mid: 'pk-contact-place-cards__mid',
  big: 'pk-contact-place-cards__big',
  arcs: 'pk-contact-place-cards__arcs',
  reveal: 'pk-contact-place-cards__reveal',
  dash: 'pk-contact-place-cards__dash',
  pin: 'pk-contact-place-cards__pin',
  wave: 'pk-contact-place-cards__wave',
  core: 'pk-contact-place-cards__core',
  tag: 'pk-contact-place-cards__tag',
  cards: 'pk-contact-place-cards__cards',
  slot: 'pk-contact-place-cards__slot',
  bar: 'pk-contact-place-cards__bar',
  tab: 'pk-contact-place-cards__tab',
  city: 'pk-contact-place-cards__city',
  region: 'pk-contact-place-cards__region',
  line: 'pk-contact-place-cards__line',
  time: 'pk-contact-place-cards__time',
  clock: 'pk-contact-place-cards__clock',
  chip: 'pk-contact-place-cards__chip',
  state: 'pk-contact-place-cards__state',
  foot: 'pk-contact-place-cards__foot',
  link: 'pk-contact-place-cards__link',
  arrow: 'pk-contact-place-cards__arrow',
  hidden: 'pk-contact-place-cards__hidden',
};

const QUERY = '(prefers-reduced-motion: reduce)';

const subscribeCalm = (notify: () => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};
const readCalm = () => window.matchMedia(QUERY).matches;
const readCalmOnServer = () => false;

const DEFAULT_PLACES: PlaceCardsPlace[] = [
  {
    city: 'Berlin',
    region: 'Germany',
    lines: ['Linden Row 14', 'Old Mill District'],
    zone: 'Europe/Berlin',
    x: 54,
    y: 30,
    action: { label: 'Plan a visit', href: '#' },
  },
  {
    city: 'Lisbon',
    region: 'Portugal',
    lines: ['Harbor Lane 9', 'Terrace Quarter'],
    zone: 'Europe/Lisbon',
    x: 42,
    y: 48,
    action: { label: 'Plan a visit', href: '#' },
  },
  {
    city: 'Toronto',
    region: 'Canada',
    lines: ['Maple Court 220', 'Lakeside District'],
    zone: 'America/Toronto',
    x: 20,
    y: 36,
    action: { label: 'Plan a visit', href: '#' },
  },
  {
    city: 'Singapore',
    region: 'Singapore',
    lines: ['Orchid Walk 5', 'Bay Quarter'],
    zone: 'Asia/Singapore',
    x: 78,
    y: 68,
    action: { label: 'Plan a visit', href: '#' },
  },
];

const CELL = 12;
const COLS = 42;
const ROWS = 25;
const VW = COLS * CELL;
const VH = ROWS * CELL;
const HUBS = [
  [9, 8, 6],
  [26, 7, 8],
  [31, 17, 7],
  [14, 17, 5],
  [37, 9, 4],
];

function weight(col: number, row: number) {
  let sum = 0;
  for (const [hc, hr, rad] of HUBS) {
    const d = ((col - hc) / rad) ** 2 + ((row - hr) / (rad * 0.8)) ** 2;
    sum += Math.exp(-d * 1.4);
  }
  return sum + 0.18 * Math.sin(col * 1.9 + row * 0.7) * Math.sin(row * 2.3 - col * 0.4);
}

function dotsPath(from: number, to: number, r: number) {
  let d = '';
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const w = weight(col, row);
      if (w < from || w >= to) continue;
      const x = col * CELL + CELL / 2;
      const y = row * CELL + CELL / 2;
      d += `M${(x - r).toFixed(1)} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`;
    }
  }
  return d;
}

const MID_DOTS = dotsPath(0.28, 0.55, 1.45);
const BIG_DOTS = dotsPath(0.55, 99, 1.9);

function arcPath(a: PlaceCardsPlace, b: PlaceCardsPlace) {
  const ax = (a.x / 100) * VW;
  const ay = (a.y / 100) * VH;
  const bx = (b.x / 100) * VW;
  const by = (b.y / 100) * VH;
  const lift = Math.hypot(bx - ax, by - ay) * 0.35;
  const cy = Math.max((ay + by) / 2 - lift, 6);
  return `M${ax.toFixed(1)} ${ay.toFixed(1)}Q${((ax + bx) / 2).toFixed(1)} ${cy.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`;
}

const formats = new Map<string, Intl.DateTimeFormat>();

function format(zone: string, kind: 'text' | 'hour') {
  const key = `${kind}|${zone}`;
  let found = formats.get(key);
  if (!found) {
    found =
      kind === 'text'
        ? new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', timeZone: zone })
        : new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: zone });
    formats.set(key, found);
  }
  return found;
}

function clockAt(zone: string, at: number): { text: string; hour: number } | null {
  try {
    return { text: format(zone, 'text').format(at), hour: Number(format(zone, 'hour').format(at)) % 24 };
  } catch {
    return null;
  }
}

function isOpen(hour: number, from: number, to: number) {
  return from <= to ? hour >= from && hour < to : hour >= from || hour < to;
}

/** An offices section: a dotted field with a pulsing marker for the chosen place, beside a tablist of place cards with local time and an open or closed chip. */
export function PlaceCards({
  heading = 'Where to find us',
  lead = 'Four offices, one team. Pick a place to see it on the field.',
  places = DEFAULT_PLACES,
  defaultPlace = 0,
  clock = true,
  openFrom = 9,
  openTo = 18,
  openLabel = 'Open now',
  closedLabel = 'Closed now',
  autoplay = false,
  interval = 5,
  className,
}: PlaceCardsProps) {
  const uid = useId();
  const safe = uid.replace(/[^a-zA-Z0-9_-]/g, '');
  const calm = useSyncExternalStore(subscribeCalm, readCalm, readCalmOnServer);
  const count = places.length;
  const [chosen, setChosen] = useState(defaultPlace);
  const active = Math.min(Math.max(chosen, 0), Math.max(count - 1, 0));
  const [hot, setHot] = useState<number | null>(null);
  const [arc, setArc] = useState<Arc | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const [inView, setInView] = useState(false);
  const [away, setAway] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const rootEl = useRef<HTMLDivElement>(null);
  const listEl = useRef<HTMLDivElement>(null);
  const slotEls = useRef<(HTMLDivElement | null)[]>([]);
  const tabEls = useRef<(HTMLButtonElement | null)[]>([]);
  const pinEls = useRef<(HTMLDivElement | null)[]>([]);
  const drawEl = useRef<SVGPathElement>(null);
  const fadeEl = useRef<SVGGElement>(null);
  const first = useRef(true);

  const held = hovered || focused;
  const running = inView && !away;

  const activate = (index: number) => {
    if (index === active) return;
    setArc(calm ? null : { from: active, to: index });
    setChosen(index);
  };

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const last = count - 1;
    let next = i;
    if (event.key === 'ArrowRight') next = i === last ? 0 : i + 1;
    else if (event.key === 'ArrowLeft') next = i === 0 ? last : i - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    else return;
    event.preventDefault();
    activate(next);
    tabEls.current[next]?.focus();
  };

  useEffect(() => {
    const el = rootEl.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.2 });
    observer.observe(el);
    const onVisibility = () => setAway(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    if (!clock) return;
    const frame = requestAnimationFrame(() => setNow(Date.now()));
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, [clock]);

  useEffect(() => {
    if (!autoplay || calm || held || !running || count < 2) return;
    const timer = window.setInterval(() => {
      const next = (active + 1) % count;
      setArc({ from: active, to: next });
      setChosen(next);
    }, Math.max(interval, 1) * 1000);
    return () => window.clearInterval(timer);
  }, [autoplay, calm, held, running, count, active, interval]);

  useEffect(() => {
    if (calm || !running) return;
    const rings = pinEls.current[active]?.querySelectorAll<HTMLElement>('[data-wave="true"]');
    if (!rings) return;
    const runs: Animation[] = [];
    rings.forEach((ring, k) => {
      runs.push(
        ring.animate(
          [
            { transform: 'scale(0.6)', opacity: 0.55 },
            { transform: 'scale(3.2)', opacity: 0 },
          ],
          { duration: 2200, delay: k * 1100, iterations: Infinity, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
        ),
      );
    });
    return () => runs.forEach((run) => run.cancel());
  }, [active, calm, running]);

  useEffect(() => {
    const draw = drawEl.current;
    const fade = fadeEl.current;
    if (!arc || !draw || !fade || calm) return;
    const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
    const runs = [
      draw.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 700, easing: ease, fill: 'both' }),
      fade.animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: 1800, fill: 'both' }),
    ];
    return () => runs.forEach((run) => run.cancel());
  }, [arc, calm]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const list = listEl.current;
    const slot = slotEls.current[active];
    if (!list || !slot || list.scrollWidth <= list.clientWidth + 1) return;
    list.scrollTo({ left: slot.offsetLeft - (list.clientWidth - slot.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
  }, [active, calm]);

  const current = places[active];
  const path = arc && places[arc.from] && places[arc.to] ? arcPath(places[arc.from], places[arc.to]) : '';

  return (
    <div
      ref={rootEl}
      data-slot="contact-place-cards"
      className={[S.root, className].filter(Boolean).join(' ')}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      <div className={S.inner}>
        {heading || lead ? (
          <div className={S.head}>
            {heading ? (
              <h2 id={`${uid}-title`} className={S.title}>
                {heading}
              </h2>
            ) : null}
            {lead ? <p className={S.lead}>{lead}</p> : null}
          </div>
        ) : null}
        <div className={S.grid}>
          <div id={`${uid}-field`} role="tabpanel" aria-labelledby={`${uid}-t-${active}`} className={S.panel}>
            <div aria-hidden="true" className={S.stage}>
              <svg viewBox={`0 0 ${VW} ${VH}`} className={S.dots}>
                <defs>
                  <pattern id={`${safe}-p`} width={CELL} height={CELL} patternUnits="userSpaceOnUse">
                    <circle cx={CELL / 2} cy={CELL / 2} r={0.95} className={S.base} />
                  </pattern>
                </defs>
                <rect width={VW} height={VH} fill={`url(#${safe}-p)`} />
                <path d={MID_DOTS} className={S.mid} />
                <path d={BIG_DOTS} className={S.big} />
              </svg>
              {arc && path ? (
                <svg key={`${arc.from}-${arc.to}-${active}`} viewBox={`0 0 ${VW} ${VH}`} className={S.arcs}>
                  <defs>
                    <mask id={`${safe}-m`} maskUnits="userSpaceOnUse" x={0} y={0} width={VW} height={VH}>
                      <path ref={drawEl} d={path} pathLength={1} className={S.reveal} />
                    </mask>
                  </defs>
                  <g ref={fadeEl} mask={`url(#${safe}-m)`}>
                    <path d={path} className={S.dash} />
                  </g>
                </svg>
              ) : null}
              {places.map((place, i) => (
                <div
                  key={place.city}
                  ref={(el) => {
                    pinEls.current[i] = el;
                  }}
                  data-active={i === active}
                  data-hot={i === hot}
                  className={S.pin}
                  style={{ left: `${place.x}%`, top: `${place.y}%` }}
                  onPointerEnter={() => setHot(i)}
                  onPointerLeave={() => setHot(null)}
                  onClick={() => activate(i)}
                >
                  {i === active ? (
                    <>
                      <span data-wave="true" className={S.wave} />
                      <span data-wave="true" className={S.wave} />
                    </>
                  ) : null}
                  <span data-active={i === active} data-hot={i === hot} className={S.core} />
                  <span
                    data-show={i === active || i === hot}
                    data-flip={place.y < 22}
                    data-edge={place.x < 18 ? 'start' : place.x > 82 ? 'end' : 'mid'}
                    className={S.tag}
                  >
                    {place.city}
                  </span>
                </div>
              ))}
            </div>
            {current ? (
              <span className={S.hidden}>
                {current.city}, {current.region}
              </span>
            ) : null}
          </div>
          <div
            ref={listEl}
            role="tablist"
            aria-labelledby={heading ? `${uid}-title` : undefined}
            className={S.cards}
          >
            {places.map((place, i) => {
              const time = clock && now !== null ? clockAt(place.zone, now) : null;
              const open = time ? isOpen(time.hour, openFrom, openTo) : false;
              return (
                <div
                  key={place.city}
                  ref={(el) => {
                    slotEls.current[i] = el;
                  }}
                  role="presentation"
                  data-active={i === active}
                  data-hot={i === hot}
                  className={S.slot}
                  onPointerEnter={() => setHot(i)}
                  onPointerLeave={() => setHot(null)}
                >
                  <span aria-hidden="true" data-on={i === active} className={S.bar} />
                  <button
                    ref={(el) => {
                      tabEls.current[i] = el;
                    }}
                    id={`${uid}-t-${i}`}
                    type="button"
                    role="tab"
                    aria-selected={i === active}
                    aria-controls={`${uid}-field`}
                    tabIndex={i === active ? 0 : -1}
                    className={S.tab}
                    onClick={() => activate(i)}
                    onKeyDown={(event) => onTabKey(event, i)}
                  >
                    <span className={S.city}>{place.city}</span>
                    <span className={S.region}>{place.region}</span>
                    {place.lines.map((line) => (
                      <span key={line} className={S.line}>
                        {line}
                      </span>
                    ))}
                    {clock ? (
                      <span className={S.time}>
                        <span className={S.clock}>{time ? time.text : ''}</span>
                        {time ? (
                          <span className={S.chip}>
                            <span aria-hidden="true" data-open={open} className={S.state} />
                            {open ? openLabel : closedLabel}
                          </span>
                        ) : null}
                      </span>
                    ) : null}
                  </button>
                  {place.action ? (
                    <div className={S.foot}>
                      <a href={place.action.href} className={S.link}>
                        {place.action.label}
                        <svg viewBox="0 0 24 24" aria-hidden="true" className={S.arrow}>
                          <path d="M5 12h14M13 6l6 6-6 6" />
                        </svg>
                      </a>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
