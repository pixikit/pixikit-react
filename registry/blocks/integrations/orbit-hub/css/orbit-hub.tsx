'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type FocusEvent, type KeyboardEvent, type ReactNode } from 'react';
import './orbit-hub.css';

export type OrbitHubItem = {
  /** The integration's name, shown in the label and the list. */
  name: string;
  /** The picture in the chip. Leave out to show the name's first letter. */
  glyph?: ReactNode;
  /** The ring the chip travels on, 0 being the inner one. */
  ring?: 0 | 1 | 2;
};

export type OrbitHubProps = {
  /** Small label above the heading. Leave empty for none. */
  eyebrow?: string;
  /** The heading of the section. Leave empty for none. */
  heading?: string;
  /** The line under the heading. Leave empty for none. */
  lead?: string;
  /** A button under the text. Leave out for none. */
  action?: { label: string; href: string } | null;
  /** The mark in the centre. Leave out for the built-in one. */
  hub?: ReactNode;
  /** The integrations that travel on the rings. */
  items?: OrbitHubItem[];
  /** How many rings the chips travel on. */
  rings?: 2 | 3;
  /** How fast the chips travel, 1 being the normal pace and 0 standing still. */
  speed?: number;
  /** Which side of the text the scene sits on, in a wide container. */
  side?: 'left' | 'right';
  className?: string;
};

const S = {
  root: 'pk-integrations-orbit-hub',
  inner: 'pk-integrations-orbit-hub__inner',
  grid: 'pk-integrations-orbit-hub__grid',
  copy: 'pk-integrations-orbit-hub__copy',
  eyebrow: 'pk-integrations-orbit-hub__eyebrow',
  heading: 'pk-integrations-orbit-hub__heading',
  lead: 'pk-integrations-orbit-hub__lead',
  action: 'pk-integrations-orbit-hub__action',
  names: 'pk-integrations-orbit-hub__names',
  name: 'pk-integrations-orbit-hub__name',
  pip: 'pk-integrations-orbit-hub__pip',
  scene: 'pk-integrations-orbit-hub__scene',
  stage: 'pk-integrations-orbit-hub__stage',
  glow: 'pk-integrations-orbit-hub__glow',
  ring: 'pk-integrations-orbit-hub__ring',
  hubbox: 'pk-integrations-orbit-hub__hubbox',
  pulse: 'pk-integrations-orbit-hub__pulse',
  core: 'pk-integrations-orbit-hub__core',
  grain: 'pk-integrations-orbit-hub__grain',
  arm: 'pk-integrations-orbit-hub__arm',
  spoke: 'pk-integrations-orbit-hub__spoke',
  lane: 'pk-integrations-orbit-hub__lane',
  dash: 'pk-integrations-orbit-hub__dash',
  chip: 'pk-integrations-orbit-hub__chip',
  face: 'pk-integrations-orbit-hub__face',
  glyph: 'pk-integrations-orbit-hub__glyph',
  initial: 'pk-integrations-orbit-hub__initial',
  label: 'pk-integrations-orbit-hub__label',
};

const QUERY = '(prefers-reduced-motion: reduce)';

const subscribeCalm = (notify: () => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};
const readCalm = () => window.matchMedia(QUERY).matches;
const readCalmOnServer = () => false;

const RADII: Record<2 | 3, number[]> = { 2: [26, 43], 3: [19, 32, 44] };
const DEGREES: Record<2 | 3, number[]> = { 2: [9, -5.5], 3: [9, 6, -4.5] };
const OFFSETS = [0, 40, 20];
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

const glyph = (children: ReactNode) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={S.glyph}>
    {children}
  </svg>
);

const GLYPHS: ReactNode[] = [
  glyph(
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="2.5" fill="currentColor" />
    </>,
  ),
  glyph(
    <>
      <path d="M12 4l8 15H4z" />
      <path d="M12 11v4" />
    </>,
  ),
  glyph(
    <>
      <rect x="4" y="4" width="10" height="10" rx="2.5" />
      <rect x="10" y="10" width="10" height="10" rx="2.5" />
    </>,
  ),
  glyph(<path d="M6 19v-7M12 19V5M18 19v-10" />),
  glyph(
    <>
      <path d="M12 3l9 9-9 9-9-9z" />
      <circle cx="12" cy="12" r="2" fill="currentColor" />
    </>,
  ),
  glyph(
    <>
      <path d="M4 15a8 8 0 0 1 16 0z" />
      <path d="M4 19h16" />
    </>,
  ),
  glyph(
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v8M8 12h8" />
    </>,
  ),
  glyph(
    <>
      <path d="M4 9a8 8 0 0 1 16 0" />
      <path d="M7 14a5 5 0 0 1 10 0" />
      <circle cx="12" cy="19" r="1.2" fill="currentColor" />
    </>,
  ),
  glyph(
    <>
      <path d="M12 3l7.5 4.5v9L12 21l-7.5-4.5v-9z" />
      <circle cx="12" cy="12" r="2.2" />
    </>,
  ),
];

const DEFAULT_ITEMS: OrbitHubItem[] = [
  { name: 'Lumio', glyph: GLYPHS[0], ring: 0 },
  { name: 'Kestrel', glyph: GLYPHS[1], ring: 0 },
  { name: 'Fernway', glyph: GLYPHS[2], ring: 1 },
  { name: 'Quarry', glyph: GLYPHS[3], ring: 1 },
  { name: 'Pebblo', glyph: GLYPHS[4], ring: 1 },
  { name: 'Driftly', glyph: GLYPHS[5], ring: 2 },
  { name: 'Tallow', glyph: GLYPHS[6], ring: 2 },
  { name: 'Brisk', glyph: GLYPHS[7], ring: 2 },
  { name: 'Orchid', glyph: GLYPHS[8], ring: 2 },
];

const GRAINS = Array.from({ length: 9 }, (_, i) => i);

type Hot = { i: number; flip: boolean };

/** An integrations section: text on one side and, on the other, chips orbiting a hub that beams run to. */
export function OrbitHub({
  eyebrow = 'Integrations',
  heading = 'Works with the tools your team already uses',
  lead = 'Bring your work together in one place. Hover a name to see where it connects.',
  action = null,
  hub,
  items = DEFAULT_ITEMS,
  rings = 3,
  speed = 1,
  side = 'right',
  className,
}: OrbitHubProps) {
  const calm = useSyncExternalStore(subscribeCalm, readCalm, readCalmOnServer);
  const [inView, setInView] = useState(false);
  const [away, setAway] = useState(false);
  const [hot, setHot] = useState<Hot | null>(null);

  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const chips = useRef<(HTMLButtonElement | null)[]>([]);
  const dashes = useRef<(HTMLSpanElement | null)[]>([]);
  const core = useRef<HTMLDivElement>(null);
  const pulse = useRef<HTMLSpanElement>(null);
  const angles = useRef([0, 0, 0]);
  const holding = useRef(false);

  const count = items.length;
  const live = inView && !away;
  const radii = RADII[rings];

  const ringOf = (item: OrbitHubItem, i: number) => Math.min(item.ring ?? i % rings, rings - 1);
  const perRing = radii.map((_, r) => items.filter((item, i) => ringOf(item, i) === r).length);
  const seen = radii.map(() => 0);
  const placed = items.map((item, i) => {
    const ring = ringOf(item, i);
    const slot = seen[ring]++;
    return { ring, base: OFFSETS[ring] + (slot * 360) / perRing[ring] };
  });

  useEffect(() => {
    holding.current = hot !== null;
  });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const view = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.2 });
    view.observe(el);
    const onVisibility = () => setAway(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      view.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    const el = stage.current;
    if (!el || !live || calm) return;
    const rates = DEGREES[rings];
    let frame = 0;
    let last = 0;
    let rate = 1;
    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      rate += ((holding.current ? 0 : 1) - rate) * Math.min(1, dt * 7);
      for (let r = 0; r < rings; r += 1) {
        angles.current[r] += rates[r] * speed * rate * dt;
        el.style.setProperty(`--a${r}`, `${angles.current[r].toFixed(2)}deg`);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [live, calm, rings, speed]);

  useEffect(() => {
    if (!live || calm || !count) return;
    const timers: number[] = [];
    const running: Animation[] = [];
    let on = true;
    const arrive = () => {
      if (!on) return;
      pulse.current?.animate([{ transform: 'scale(1)', opacity: 0.6 }, { transform: 'scale(1.8)', opacity: 0 }], { duration: 750, easing: EASE });
      core.current?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 450, easing: EASE });
    };
    const fire = () => {
      if (!on) return;
      const dash = dashes.current[Math.floor(Math.random() * count)];
      if (dash) {
        running.push(
          dash.animate(
            [
              { transform: 'translateX(400%)', opacity: 0 },
              { opacity: 1, offset: 0.2 },
              { opacity: 1, offset: 0.7 },
              { transform: 'translateX(0%)', opacity: 0 },
            ],
            { duration: 900, easing: EASE },
          ),
        );
        timers.push(window.setTimeout(arrive, 760));
      }
      timers.push(window.setTimeout(fire, 1800 + Math.random() * 1400));
    };
    timers.push(window.setTimeout(fire, 800));
    return () => {
      on = false;
      timers.forEach((id) => window.clearTimeout(id));
      running.forEach((animation) => animation.cancel());
    };
  }, [live, calm, count]);

  const engage = (i: number) => {
    const spot = placed[i];
    if (!spot) return;
    const angle = ((angles.current[spot.ring] + spot.base) * Math.PI) / 180;
    setHot({ i, flip: Math.cos(angle) > 0 });
  };

  const release = (i: number) => setHot((now) => (now && now.i === i ? null : now));

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const key = event.key;
    const next = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 0;
    if (!next || !count) return;
    const from = chips.current.findIndex((chip) => chip === document.activeElement);
    if (from < 0) return;
    event.preventDefault();
    chips.current[(from + next + count) % count]?.focus();
  };

  const onStageBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setHot(null);
  };

  return (
    <section ref={root} data-slot="integrations-orbit-hub" className={[S.root, className].filter(Boolean).join(' ')}>
      <div className={S.inner}>
        <div className={S.grid}>
          <div className={S.copy}>
            {eyebrow && <span className={S.eyebrow}>{eyebrow}</span>}
            {heading && <h2 className={S.heading}>{heading}</h2>}
            {lead && <p className={S.lead}>{lead}</p>}
            {action && (
              <a href={action.href} className={S.action}>
                {action.label}
              </a>
            )}
            {count > 0 && (
              <ul className={S.names}>
                {items.map((item, i) => (
                  <li
                    key={i}
                    data-hot={hot?.i === i}
                    onPointerEnter={() => engage(i)}
                    onPointerLeave={() => release(i)}
                    className={S.name}
                  >
                    <span aria-hidden="true" data-hot={hot?.i === i} className={S.pip} />
                    {item.name}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div data-side={side} role="group" aria-label={heading || eyebrow || 'Integrations'} onKeyDown={onKeyDown} onBlur={onStageBlur} className={S.scene}>
            <div ref={stage} className={S.stage}>
              <span aria-hidden="true" className={S.glow} />
              {radii.map((radius, r) => (
                <span key={r} aria-hidden="true" className={S.ring} style={{ width: `${radius * 2}cqw`, height: `${radius * 2}cqw` }} />
              ))}
              <div className={S.hubbox}>
                <span ref={pulse} aria-hidden="true" className={S.pulse} />
                <div ref={core} className={hub ? undefined : S.core}>
                  {hub ??
                    GRAINS.map((g) => <span key={g} data-c={g === 4} className={S.grain} />)}
                </div>
              </div>
              {items.map((item, i) => {
                const { ring, base } = placed[i];
                const on = hot?.i === i;
                return (
                  <div
                    key={i}
                    data-hot={on}
                    className={S.arm}
                    style={
                      {
                        '--r': radii[ring],
                        '--t': `calc(var(--a${ring}) + ${base}deg)`,
                      } as CSSProperties
                    }
                  >
                    <span aria-hidden="true" data-hot={on} className={S.spoke} style={{ width: `calc(${radii[ring]}cqw - 9cqw)` }} />
                    <span aria-hidden="true" className={S.lane}>
                      <span
                        ref={(node) => {
                          dashes.current[i] = node;
                        }}
                        className={S.dash}
                      />
                    </span>
                    <button
                      ref={(node) => {
                        chips.current[i] = node;
                      }}
                      type="button"
                      aria-label={item.name}
                      data-hot={on}
                      onPointerEnter={(event) => event.pointerType !== 'touch' && engage(i)}
                      onPointerLeave={() => release(i)}
                      onFocus={() => engage(i)}
                      onBlur={() => release(i)}
                      className={S.chip}
                    >
                      <span data-hot={on} className={S.face}>
                        {item.glyph ?? <span className={S.initial}>{item.name.charAt(0)}</span>}
                      </span>
                      <span aria-hidden="true" data-hot={on} data-flip={on && hot?.flip} className={S.label}>
                        {item.name}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
