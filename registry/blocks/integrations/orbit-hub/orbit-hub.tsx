'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type FocusEvent, type KeyboardEvent, type ReactNode } from 'react';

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
  root: '@container relative block w-full min-w-0 text-[color:var(--foreground)] [overflow-x:clip]',
  inner: 'mx-auto w-full max-w-6xl px-4 py-14 @[720px]:px-8 @[720px]:py-20',
  grid: 'grid items-center gap-10 @[720px]:grid-cols-2 @[720px]:gap-12',
  copy: 'flex min-w-0 flex-col items-start gap-4',
  eyebrow:
    'inline-flex items-center rounded-full border border-solid border-[var(--border)] bg-[color-mix(in_oklab,var(--primary)_8%,transparent)] px-3 py-1 text-xs font-medium text-[color:var(--primary)]',
  heading: 'm-0 text-balance text-3xl font-semibold tracking-tight @[720px]:text-4xl',
  lead: 'm-0 text-pretty text-base text-[color:var(--muted-foreground)]',
  action:
    'inline-flex items-center rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[color:var(--primary-foreground)] no-underline outline-none transition-opacity duration-200 hover:opacity-90 focus-visible:[outline:2px_solid_var(--ring)] focus-visible:[outline-offset:2px] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  names: 'm-0 flex list-none flex-wrap gap-2 p-0',
  name: 'inline-flex items-center gap-2 rounded-full border border-solid border-[var(--border)] bg-[var(--card)] px-3 py-1 text-sm text-[color:var(--muted-foreground)] transition-[border-color,color,background-color] duration-200 data-[hot=true]:border-[color-mix(in_oklab,var(--primary)_45%,var(--border))] data-[hot=true]:bg-[color-mix(in_oklab,var(--primary)_8%,var(--card))] data-[hot=true]:text-[color:var(--foreground)] motion-reduce:transition-none',
  pip: 'size-1.5 rounded-full bg-[color-mix(in_oklab,var(--foreground)_25%,transparent)] transition-colors duration-200 data-[hot=true]:bg-[var(--primary)] motion-reduce:transition-none',
  scene:
    'relative order-first mx-auto aspect-square w-full min-w-[260px] max-w-[560px] [container-type:size] data-[side=right]:@[720px]:order-last',
  stage: 'absolute inset-0 [--a0:0deg] [--a1:0deg] [--a2:0deg]',
  glow: 'pointer-events-none absolute inset-[4%] rounded-full [background-image:radial-gradient(closest-side,color-mix(in_oklab,var(--primary)_12%,transparent),transparent)]',
  ring: 'pointer-events-none absolute inset-0 m-auto rounded-full border border-dashed border-[color-mix(in_oklab,var(--foreground)_18%,transparent)]',
  hubbox: 'absolute inset-0 z-[3] m-auto flex size-[17cqw] items-center justify-center',
  pulse: 'pointer-events-none absolute inset-0 rounded-[24%] border border-solid border-[var(--primary)] opacity-0',
  core: 'relative grid size-full grid-cols-3 content-center gap-[11%] rounded-[24%] border border-solid border-[var(--border)] bg-[var(--card)] p-[22%] shadow-[0_2px_4px_rgb(0_0_0/0.05),0_10px_24px_-8px_rgb(0_0_0/0.2)]',
  grain: 'block aspect-square rounded-full bg-[color-mix(in_oklab,var(--foreground)_26%,transparent)] data-[c=true]:bg-[var(--primary)]',
  arm: 'absolute left-1/2 top-1/2 z-[2] size-0 [transform:rotate(var(--t))] data-[hot=true]:z-[4]',
  spoke:
    'pointer-events-none absolute left-[9cqw] top-0 h-0.5 -translate-y-1/2 rounded-full bg-[color-mix(in_oklab,var(--primary)_70%,transparent)] opacity-0 transition-opacity duration-200 data-[hot=true]:opacity-100 motion-reduce:transition-none',
  lane: 'pointer-events-none absolute left-0 top-0 h-0 w-[calc(var(--r)*1cqw)]',
  dash: 'absolute left-0 top-[-1px] h-0.5 w-1/5 rounded-full opacity-0 [background-image:linear-gradient(to_left,var(--primary),transparent)]',
  chip: 'absolute left-0 top-0 m-0 flex size-[max(10cqw,28px)] cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-[color:var(--muted-foreground)] outline-none [font:inherit] [transform:translate(-50%,-50%)_translateX(calc(var(--r)*1cqw))_rotate(calc(var(--t)*-1))] focus-visible:[outline:2px_solid_var(--ring)] focus-visible:[outline-offset:3px] data-[hot=true]:text-[color:var(--primary)]',
  face: 'absolute inset-0 flex items-center justify-center rounded-full border border-solid border-[var(--border)] bg-[var(--card)] shadow-[0_1px_2px_rgb(0_0_0/0.06),0_4px_10px_-4px_rgb(0_0_0/0.15)] transition-[transform,border-color] duration-300 ease-[cubic-bezier(0.34,1.4,0.5,1)] data-[hot=true]:scale-[1.2] data-[hot=true]:border-[var(--primary)] motion-reduce:!transition-none',
  glyph: 'size-[58%] [fill:none] [stroke:currentColor] [stroke-width:1.8] [stroke-linecap:round] [stroke-linejoin:round]',
  initial: 'font-semibold uppercase [font-size:clamp(10px,4cqw,16px)]',
  label:
    'pointer-events-none absolute left-[calc(100%+8px)] top-1/2 -translate-y-1/2 whitespace-nowrap rounded-md border border-solid border-[var(--border)] bg-[var(--popover)] px-2 py-1 font-medium text-[color:var(--foreground)] opacity-0 shadow-[0_4px_12px_-4px_rgb(0_0_0/0.2)] transition-opacity duration-200 [font-size:clamp(10px,3.4cqw,13px)] data-[flip=true]:left-auto data-[flip=true]:right-[calc(100%+8px)] data-[hot=true]:opacity-100 motion-reduce:transition-none',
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
  eyebrow = '',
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
