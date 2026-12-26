'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent } from 'react';

export type BandMenuItem = {
  text: string;
  link?: string;
  /** A picture shown between the scrolling words; a soft gradient stands in when left out. */
  image?: string;
  /** Text that scrolls in the band instead of `text`. */
  marquee?: string;
  /** A note at the end of the row. */
  meta?: string;
};

export type BandMenuProps = {
  /** Menu rows: `{ text, link, image, marquee, meta }`. */
  items?: BandMenuItem[];
  /** Marquee speed in px per second. */
  speed?: number;
  /** Which way the marquee runs. Alternate flips every other row. */
  direction?: 'left' | 'right' | 'alternate';
  /** How much moving the cursor sideways speeds up or reverses the marquee, from 0 to 1. */
  followCursor?: number;
  /** Time in seconds the band takes to glide to a row. */
  duration?: number;
  /** How much the band stretches like liquid while it moves, from 0 for rigid to 1. */
  stretch?: number;
  /** How much the band leans toward the cursor inside a row, from 0 to 1. */
  magnet?: number;
  /** Gap in px between the band and the row edges. */
  bandInset?: number;
  /** Moves the marquee with the band instead of keeping it fixed in each row. */
  carryContent?: boolean;
  /** Corner radius of the band in px. Use a large value for a pill. */
  bandRadius?: number;
  /** Color of the menu text. */
  textColor?: string;
  /** Background color of the menu. */
  bgColor?: string;
  /** Background color of the band. */
  marqueeBgColor?: string;
  /** Text color inside the band. */
  marqueeTextColor?: string;
  /** Color of the lines between rows. */
  borderColor?: string;
  /** Draws lines between rows. */
  dividers?: boolean;
  /** Fades the other rows while the band is on one. */
  dimInactive?: boolean;
  /** Alignment of the row labels. */
  align?: 'center' | 'left';
  /** Numbers each row. */
  showIndex?: boolean;
  /** Adds an arrow to the end of each row. */
  showArrow?: boolean;
  /** Shape of the images in the band. */
  imageShape?: 'pill' | 'rounded' | 'circle';
  /** Rows rise in, the lines draw and the band sweeps once down the menu on mount. */
  intro?: boolean;
  /** Marks the current page row. */
  activeIndex?: number;
  /** Called when a row is clicked. */
  onItemClick?: (item: BandMenuItem, index: number, event: ReactMouseEvent<HTMLElement>) => void;
  /** Accessible name of the navigation. */
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
};

const DEFAULT_ITEMS: BandMenuItem[] = [
  { text: 'Atlas', link: '#' },
  { text: 'Harbor', link: '#' },
  { text: 'Meridian', link: '#' },
  { text: 'Sierra', link: '#' },
];

const FILLS = [
  'linear-gradient(120deg, #f97316, #facc15)',
  'linear-gradient(120deg, #6366f1, #22d3ee)',
  'linear-gradient(120deg, #ec4899, #8b5cf6)',
  'linear-gradient(120deg, #10b981, #84cc16)',
];

// Index and tail sit at the row edges when the label is centered.
const EDGE = { position: 'absolute', top: '50%', translate: '0 -50%' } as const;

const S = {
  root: 'relative flex size-full min-h-[18rem] flex-col overflow-hidden',
  row: 'relative flex min-h-[6rem] flex-[1_0_150px] cursor-pointer items-center gap-4 border-0 bg-transparent px-[4vw] no-underline outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-[var(--ring)]',
  label: 'block text-[clamp(2rem,4.15vw,3.75rem)] font-medium leading-[1.1] transition-opacity duration-300',
  tail: 'flex items-center gap-3',
  note: 'text-[13px] font-medium uppercase tracking-[0.08em] opacity-60',
  rule: 'pointer-events-none absolute inset-x-0 h-px origin-left',
  band: 'pointer-events-none absolute inset-0 flex flex-col',
  lane: 'relative flex min-h-[6rem] flex-[1_0_150px] items-center overflow-hidden',
  track: 'flex w-max shrink-0 items-center will-change-transform',
  unit: 'flex shrink-0 items-center gap-[2vw] pr-[2vw] text-[clamp(2rem,4.15vw,3.75rem)] font-medium leading-[1.1] whitespace-nowrap',
  chip: 'block h-[0.85em] shrink-0 bg-cover bg-center',
};

const ARROW = (
  <svg viewBox="0 0 24 24" width="16" height="16" opacity="0.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 17 17 7M8 7h9v9" />
  </svg>
);

const REPEAT = 6;

export function BandMenu({
  items = DEFAULT_ITEMS,
  speed = 60,
  direction = 'left',
  followCursor = 0.4,
  duration = 0.5,
  stretch = 0.6,
  magnet = 0.25,
  bandInset = 0,
  carryContent = false,
  bandRadius = 0,
  textColor = '#ffffff',
  bgColor = '#120F17',
  marqueeBgColor = '#ffffff',
  marqueeTextColor = '#120F17',
  borderColor = 'rgba(255, 255, 255, 0.14)',
  dividers = true,
  dimInactive = false,
  align = 'center',
  showIndex = false,
  showArrow = false,
  imageShape = 'pill',
  intro = true,
  activeIndex,
  onItemClick,
  ariaLabel = 'Menu',
  className = '',
  style,
}: BandMenuProps) {
  const root = useRef<HTMLElement>(null);
  const band = useRef<HTMLDivElement>(null);
  const rows = useRef<(HTMLElement | null)[]>([]);
  const lanes = useRef<(HTMLDivElement | null)[]>([]);
  const tracks = useRef<(HTMLDivElement | null)[]>([]);
  const offsets = useRef<number[]>([]);
  const state = useRef({ top: 0, bottom: 0, goalTop: 0, goalBottom: 0, on: false, lean: 0, leanGoal: 0, push: 0, lastX: 0, lastT: 0, frame: 0, last: 0 });
  const [hovered, setHovered] = useState(-1);
  const live = useRef({ speed, direction, followCursor, duration, stretch, magnet, bandInset, bandRadius, carryContent });
  useEffect(() => {
    live.current = { speed, direction, followCursor, duration, stretch, magnet, bandInset, bandRadius, carryContent };
  });

  const hoveredRef = useRef(-1);
  const tickRef = useRef<(now: number) => void>(() => {});
  const tick = useCallback((now: number) => {
    const s = state.current;
    const o = live.current;
    const el = band.current;
    if (!el) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dt = Math.min(0.05, (now - (s.last || now)) / 1000);
    s.last = now;
    const fast = still ? 1 : 1 - Math.exp((-dt * 5) / Math.max(0.05, o.duration));
    const slow = still ? 1 : 1 - Math.exp((-dt * 5 * (1 - 0.62 * Math.min(1, Math.max(0, o.stretch)))) / Math.max(0.05, o.duration));
    const down = s.goalTop + s.goalBottom > s.top + s.bottom;
    s.top += (s.goalTop - s.top) * (down ? slow : fast);
    s.bottom += (s.goalBottom - s.bottom) * (down ? fast : slow);
    s.lean += (s.leanGoal - s.lean) * Math.min(1, dt * 10);
    s.push *= Math.exp(-dt * 4);
    const height = el.offsetHeight;
    const inset = Math.max(0, o.bandInset);
    const top = s.top + inset + s.lean;
    const bottom = height - s.bottom + inset - s.lean;
    el.style.clipPath = `inset(${Math.max(0, top)}px ${inset}px ${Math.max(0, bottom)}px ${inset}px round ${Math.max(0, o.bandRadius)}px)`;
    const open = s.bottom - s.top > 0.5;
    lanes.current.forEach((lane, index) => {
      const track = tracks.current[index];
      if (!lane || !track) return;
      // Carried content rides the band instead of staying in its row.
      lane.style.translate = o.carryContent && open ? `0 ${(s.top + s.bottom) / 2 - (lane.offsetTop + lane.offsetHeight / 2)}px` : '0 0';
      if (!open) return;
      const unit = track.scrollWidth / REPEAT || 1;
      const sign = o.direction === 'right' || (o.direction === 'alternate' && index % 2 === 1) ? 1 : -1;
      const next = (offsets.current[index] ?? 0) + (still ? 0 : (sign * o.speed + s.push * o.followCursor) * dt);
      offsets.current[index] = ((next % unit) + unit) % unit;
      track.style.translate = `${offsets.current[index] - unit}px 0`;
    });
    const settled = Math.abs(s.goalTop - s.top) < 0.3 && Math.abs(s.goalBottom - s.bottom) < 0.3;
    s.frame = open || !settled ? requestAnimationFrame((t) => tickRef.current(t)) : 0;
    if (!s.frame) s.last = 0;
  }, []);
  useEffect(() => {
    tickRef.current = tick;
  }, [tick]);

  const wake = useCallback(() => {
    if (!state.current.frame) state.current.frame = requestAnimationFrame(tick);
  }, [tick]);

  useEffect(
    () => () => {
      cancelAnimationFrame(state.current.frame);
      state.current.frame = 0;
    },
    [],
  );

  // Aims the band at a row; from rest it grows in from the edge the pointer crossed.
  const aim = useCallback(
    (index: number, fromBelow?: boolean) => {
      const s = state.current;
      const row = rows.current[index];
      if (!row) return;
      const top = row.offsetTop;
      const bottom = top + row.offsetHeight;
      if (!s.on) {
        s.top = s.bottom = fromBelow ? bottom : top;
        s.on = true;
      }
      s.goalTop = top;
      s.goalBottom = bottom;
      wake();
    },
    [wake],
  );

  const rest = useCallback(
    (fromBelow?: boolean) => {
      const s = state.current;
      if (activeIndex !== undefined && rows.current[activeIndex]) return aim(activeIndex);
      const edge = fromBelow ? s.goalBottom : s.goalTop;
      s.goalTop = s.goalBottom = edge;
      s.leanGoal = 0;
      s.on = false;
      wake();
    },
    [activeIndex, aim, wake],
  );

  useEffect(() => {
    if (hovered < 0) rest();
    // Resting state follows the marked row.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex]);

  useEffect(() => {
    const el = root.current;
    if (!el || !intro || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    rows.current.forEach((row, index) => row?.animate([{ opacity: 0, translate: '0 24px' }, { opacity: 1, translate: '0 0' }], { duration: 700, delay: index * 80, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'backwards' }));
    el.querySelectorAll('[data-rule]').forEach((rule, index) => rule.animate([{ scale: '0 1' }, { scale: '1 1' }], { duration: 800, delay: 120 + index * 80, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'backwards' }));
    const timers = rows.current.map((_, index) => setTimeout(() => state.current.on || index >= rows.current.length || aim(index), 500 + index * 170));
    const end = setTimeout(() => hoveredRef.current < 0 && rest(true), 500 + rows.current.length * 170 + 120);
    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(end);
    };
    // Plays once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enter = (index: number, clientY?: number) => {
    const row = rows.current[index];
    if (!row) return;
    const rect = row.getBoundingClientRect();
    hoveredRef.current = index;
    setHovered(index);
    aim(index, clientY !== undefined && clientY > rect.top + rect.height / 2);
  };

  const shape: CSSProperties = imageShape === 'circle' ? { aspectRatio: '1', borderRadius: 999 } : { aspectRatio: '2.3', borderRadius: imageShape === 'pill' ? 999 : 12 };
  const justify = align === 'center' ? 'center' : 'flex-start';

  return (
    <nav
      ref={root}
      aria-label={ariaLabel}
      className={`${S.root} ${className}`}
      style={{ background: bgColor, color: textColor, ...style }}
      onPointerMove={(event) => {
        const s = state.current;
        const row = rows.current[hoveredRef.current];
        const now = performance.now();
        if (s.lastT) s.push += ((event.clientX - s.lastX) / Math.max(1, now - s.lastT)) * 240;
        s.push = Math.max(-2400, Math.min(2400, s.push));
        s.lastX = event.clientX;
        s.lastT = now;
        if (row) {
          const rect = row.getBoundingClientRect();
          s.leanGoal = ((event.clientY - rect.top) / rect.height - 0.5) * (row.offsetHeight * 0.3) * Math.min(1, Math.max(0, magnet));
        }
      }}
      onPointerLeave={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        hoveredRef.current = -1;
        setHovered(-1);
        state.current.lastT = 0;
        rest(event.clientY > rect.top + rect.height / 2);
      }}
    >
      {items.map((item, index) => {
        const shared = {
          ref: (node: HTMLElement | null) => {
            rows.current[index] = node;
          },
          className: S.row,
          style: { color: 'inherit', justifyContent: justify } as CSSProperties,
          'aria-current': activeIndex === index ? ('page' as const) : undefined,
          onPointerEnter: (event: { clientY: number }) => enter(index, event.clientY),
          onFocus: () => enter(index),
          onBlur: () => {
            hoveredRef.current = -1;
            setHovered(-1);
            rest();
          },
          onClick: (event: ReactMouseEvent<HTMLElement>) => {
            if (item.link === '#') event.preventDefault();
            onItemClick?.(item, index, event);
          },
        };
        const edge = align !== 'left';
        const inner = (
          <>
            {showIndex ? (
              <span className={S.note} style={edge ? { ...EDGE, left: '4vw' } : undefined}>
                {String(index + 1).padStart(2, '0')}
              </span>
            ) : null}
            <span className={S.label} style={{ opacity: dimInactive && hovered >= 0 && hovered !== index ? 0.35 : 1 }}>
              {item.text}
            </span>
            {showArrow || item.meta ? (
              <span className={S.tail} style={edge ? { ...EDGE, right: '4vw' } : { marginLeft: 'auto' }}>
                {item.meta ? <span className={S.note}>{item.meta}</span> : null}
                {showArrow ? ARROW : null}
              </span>
            ) : null}
            {dividers && index > 0 ? <span data-rule="" className={S.rule} style={{ top: 0, background: borderColor }} /> : null}
          </>
        );
        return item.link !== undefined ? (
          <a key={index} {...shared} href={item.link}>
            {inner}
          </a>
        ) : (
          <button key={index} type="button" {...shared}>
            {inner}
          </button>
        );
      })}
      <div ref={band} aria-hidden="true" className={S.band} style={{ background: marqueeBgColor, color: marqueeTextColor, clipPath: 'inset(0 0 100% 0)' }}>
        {items.map((item, index) => (
          <div
            key={index}
            ref={(node) => {
              lanes.current[index] = node;
            }}
            className={S.lane}
          >
            <div
              ref={(node) => {
                tracks.current[index] = node;
              }}
              className={S.track}
            >
              {Array.from({ length: REPEAT }, (_, copy) => (
                <span key={copy} className={S.unit}>
                  {item.marquee ?? item.text}
                  <span className={S.chip} style={{ ...shape, backgroundImage: item.image ? `url(${item.image})` : FILLS[index % FILLS.length] }} />
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </nav>
  );
}
