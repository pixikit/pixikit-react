'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export type GooTabsItem = {
  label: string;
  /** Items without an href render as buttons. */
  href?: string;
  icon?: ReactNode;
};

export type GooTabsProps = {
  /** The navigation items: `{ label, href, icon }`. Items without an href render as buttons. */
  items?: GooTabsItem[];
  /** Which item starts selected. */
  initialActiveIndex?: number;
  /** Controls the selected item yourself. Use it together with onChange. */
  activeIndex?: number;
  /** Called when an item is selected. */
  onChange?: (index: number, item: GooTabsItem) => void;
  /** Color theme of the frame and text. */
  theme?: 'dark' | 'light';
  /** Color of the active pill. Uses a high-contrast color for the theme when not set. */
  color?: string;
  /** Text color inside the pill. Picked automatically from the pill color when not set. */
  activeTextColor?: string;
  /** Colors for the droplets. They blend as they merge. Uses the pill color when empty. */
  colors?: string[];
  /** Size of the items. */
  size?: 'sm' | 'md' | 'lg';
  /** Shows the frosted panel around the items. */
  frame?: boolean;
  /** Roughly how long the droplets take to travel to the new item, in ms. */
  animationTime?: number;
  /** How many droplets the pill breaks into when an item is selected. */
  particleCount?: number;
  /** How far the droplets scatter on their way to the new item, in px. */
  spread?: number;
  /** Random variation in each droplet's timing, in ms. */
  timeVariance?: number;
  /** How readily the droplets and pills melt together, from 0 to 1. */
  gooeyness?: number;
  /** How much the new pill wobbles as it forms, from 0 to 1. */
  wobble?: number;
  /** Shows a soft highlight behind the hovered item. */
  hoverEffect?: boolean;
  className?: string;
  style?: CSSProperties;
};

const DEFAULT_ITEMS: GooTabsItem[] = [
  { label: 'Home', href: '#' },
  { label: 'Work', href: '#' },
  { label: 'About', href: '#' },
  { label: 'Contact', href: '#' },
];

const S = {
  root: 'relative inline-flex rounded-full',
  inner: 'relative',
  goo: 'pointer-events-none absolute',
  pill: 'absolute left-0 top-0 rounded-full will-change-transform',
  list: 'relative m-0 flex list-none items-center gap-1 p-0',
  link: 'relative flex cursor-pointer items-center gap-1.5 rounded-full border-0 bg-transparent font-medium no-underline outline-none transition-[color,background-color] duration-200 focus-visible:ring-2 focus-visible:ring-current [&>svg]:size-[1.1em] [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:inset-x-0 [@media(pointer:coarse)]:after:top-1/2 [@media(pointer:coarse)]:after:h-11 [@media(pointer:coarse)]:after:-translate-y-1/2 [@media(pointer:coarse)]:after:content-[""]',
};

const SIZES = {
  sm: { height: 30, pad: 13, font: 13, inset: 5 },
  md: { height: 35, pad: 16, font: 14, inset: 6 },
  lg: { height: 42, pad: 20, font: 16, inset: 7 },
};

const THEMES = {
  dark: { panel: 'rgba(38, 35, 46, 0.66)', edge: 'inset 0 0 0 1px rgba(255,255,255,0.08), 0 12px 30px -12px rgba(0,0,0,0.5)', ink: 'rgba(244, 244, 245, 0.62)', strong: 'rgb(244, 244, 245)', hover: 'rgba(255, 255, 255, 0.08)' },
  light: { panel: 'rgba(255, 255, 255, 0.7)', edge: 'inset 0 0 0 1px rgba(0,0,0,0.08), 0 12px 30px -14px rgba(0,0,0,0.22)', ink: 'rgba(24, 22, 29, 0.62)', strong: 'rgb(24, 22, 29)', hover: 'rgba(0, 0, 0, 0.06)' },
};

const BLEED = 72;
const GLASS = 'blur(20px) saturate(1.6)';

// Black or white, whichever reads better on the color.
function contrastOn(color: string, el: Element | null) {
  if (!el) return '#18161d';
  const probe = document.createElement('span');
  probe.style.color = color;
  probe.style.display = 'none';
  el.appendChild(probe);
  const [r, g, b] = (getComputedStyle(probe).color.match(/[\d.]+/g) ?? ['0', '0', '0']).map(Number);
  probe.remove();
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55 ? '#18161d' : '#ffffff';
}

export function GooTabs({
  items = DEFAULT_ITEMS,
  initialActiveIndex = 0,
  activeIndex,
  onChange,
  theme = 'dark',
  color,
  activeTextColor,
  colors = [],
  size = 'md',
  frame = true,
  animationTime = 600,
  particleCount = 15,
  spread = 56,
  timeVariance = 300,
  gooeyness = 0.5,
  wobble = 0.5,
  hoverEffect = true,
  className = '',
  style,
}: GooTabsProps) {
  const id = useId().replace(/:/g, '');
  const root = useRef<HTMLElement>(null);
  const goo = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const links = useRef<(HTMLElement | null)[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [own, setOwn] = useState(initialActiveIndex);
  const [lit, setLit] = useState(activeIndex ?? initialActiveIndex);
  const [hovered, setHovered] = useState(-1);
  const [auto, setAuto] = useState('#18161d');
  const active = Math.min(items.length - 1, Math.max(0, activeIndex ?? own));
  const from = useRef(active);

  const t = THEMES[theme];
  const z = SIZES[size];
  const fill = color ?? t.strong;
  const onFill = activeTextColor ?? auto;

  useEffect(() => {
    setAuto(contrastOn(fill, root.current));
  }, [fill]);

  const place = useCallback((index: number) => {
    const link = links.current[index];
    const el = pill.current;
    if (!link || !el) return;
    el.style.width = `${link.offsetWidth}px`;
    el.style.height = `${link.offsetHeight}px`;
    el.style.translate = `${link.offsetLeft + BLEED}px ${link.offsetTop + BLEED}px`;
  }, []);

  // The pill follows layout changes; a selection change plays the droplets.
  useLayoutEffect(() => {
    const el = pill.current;
    const layer = goo.current;
    const start = links.current[from.current];
    const end = links.current[active];
    if (!el || !layer || !end) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (from.current === active || !start || still) {
      from.current = active;
      place(active);
      setLit(active);
      return;
    }
    from.current = active;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    layer.querySelectorAll('[data-drop]').forEach((node) => node.remove());
    const time = Math.max(120, animationTime);
    const box = (link: HTMLElement) => ({ x: link.offsetLeft + BLEED, y: link.offsetTop + BLEED, w: link.offsetWidth, h: link.offsetHeight });
    const a = box(start);
    const b = box(end);
    setLit(-1);
    el.getAnimations().forEach((animation) => animation.cancel());
    el.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.05)' }], { duration: time * 0.5, easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)', fill: 'forwards' });
    const palette = colors.length ? colors : [fill];
    const count = Math.max(0, Math.round(particleCount));
    for (let i = 0; i < count; i++) {
      const drop = document.createElement('span');
      const radius = 5 + Math.random() * Math.min(a.h, 22) * 0.32;
      const sx = a.x + radius + Math.random() * Math.max(1, a.w - radius * 2);
      const sy = a.y + a.h / 2 + (Math.random() - 0.5) * (a.h - radius * 2);
      const ex = b.x + radius + Math.random() * Math.max(1, b.w - radius * 2);
      const ey = b.y + b.h / 2 + (Math.random() - 0.5) * (b.h - radius * 2);
      const bend = (Math.random() * 2 - 1) * spread;
      const lean = (Math.random() - 0.5) * spread * 0.6;
      drop.dataset.drop = '';
      drop.style.cssText = `position:absolute;left:0;top:0;width:${radius * 2}px;height:${radius * 2}px;margin:${-radius}px 0 0 ${-radius}px;border-radius:999px;background:${palette[i % palette.length]};will-change:transform`;
      layer.appendChild(drop);
      const delay = Math.random() * Math.max(0, timeVariance) * 0.5;
      const duration = Math.max(160, time + (Math.random() - 0.5) * Math.max(0, timeVariance));
      const move = drop.animate(
        [
          { transform: `translate(${sx}px, ${sy}px) scale(0.4)` },
          { transform: `translate(${(sx + ex) / 2 + lean}px, ${(sy + ey) / 2 + bend}px) scale(1.15)`, offset: 0.5 },
          { transform: `translate(${ex}px, ${ey}px) scale(0.5)` },
        ],
        { duration, delay, easing: 'cubic-bezier(0.45, 0, 0.3, 1)', fill: 'both' },
      );
      move.onfinish = () => drop.remove();
    }
    timers.current.push(
      setTimeout(() => {
        place(active);
        const w = Math.min(1, Math.max(0, wobble));
        el.getAnimations().forEach((animation) => animation.cancel());
        el.animate(
          [
            { transform: 'scale(0.15)' },
            { transform: `scale(${1 + 0.22 * w}, ${1 - 0.16 * w})`, offset: 0.45 },
            { transform: `scale(${1 - 0.09 * w}, ${1 + 0.07 * w})`, offset: 0.7 },
            { transform: `scale(${1 + 0.03 * w}, ${1 - 0.02 * w})`, offset: 0.86 },
            { transform: 'scale(1)' },
          ],
          { duration: time * 0.9, easing: 'ease-out' },
        );
      }, time * 0.5),
      setTimeout(() => setLit(active), time * 0.72),
    );
    // Only a new selection replays; the look is read fresh each time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, place]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new ResizeObserver(() => place(from.current));
    observer.observe(el);
    document.fonts?.ready.then(() => place(from.current));
    return () => {
      observer.disconnect();
      timers.current.forEach(clearTimeout);
    };
  }, [place, size, items]);

  const select = (index: number) => {
    if (index === active) return;
    if (activeIndex === undefined) setOwn(index);
    onChange?.(index, items[index]);
  };

  const blur = 2 + Math.min(1, Math.max(0, gooeyness)) * 8;

  return (
    <nav
      ref={root}
      className={`${S.root} ${className}`}
      style={{
        padding: frame ? z.inset : 0,
        background: frame ? t.panel : 'transparent',
        boxShadow: frame ? t.edge : 'none',
        backdropFilter: frame ? GLASS : undefined,
        WebkitBackdropFilter: frame ? GLASS : undefined,
        fontSize: z.font,
        ...style,
      }}
    >
      <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
        <filter id={`goo-${id}`} colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation={blur} result="blur" />
          <feColorMatrix in="blur" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />
        </filter>
      </svg>
      <div className={S.inner}>
        <div ref={goo} className={S.goo} style={{ inset: -BLEED, filter: `url(#goo-${id})` }}>
          <span ref={pill} className={S.pill} style={{ background: fill }} />
        </div>
        <ul className={S.list}>
          {items.map((item, index) => {
            const current = index === active;
            const shared = {
              ref: (node: HTMLElement | null) => {
                links.current[index] = node;
              },
              className: S.link,
              style: {
                height: z.height,
                padding: `0 ${z.pad}px`,
                color: index === lit ? onFill : current || index === hovered ? t.strong : t.ink,
                backgroundColor: hoverEffect && index === hovered && !current ? t.hover : 'transparent',
              } as CSSProperties,
              onPointerEnter: () => setHovered(index),
              onPointerLeave: () => setHovered(-1),
            };
            return (
              <li key={index}>
                {item.href !== undefined ? (
                  <a
                    {...shared}
                    href={item.href}
                    aria-current={current ? 'page' : undefined}
                    onClick={(event) => {
                      if (item.href === '#') event.preventDefault();
                      select(index);
                    }}
                  >
                    {item.icon}
                    {item.label}
                  </a>
                ) : (
                  <button {...shared} type="button" aria-pressed={current} onClick={() => select(index)}>
                    {item.icon}
                    {item.label}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
