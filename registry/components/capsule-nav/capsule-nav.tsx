'use client';

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';

export type CapsuleNavItem = {
  label: string;
  /** Items without an href render as buttons. */
  href?: string;
  icon?: ReactNode;
  ariaLabel?: string;
};

export type CapsuleNavProps = {
  /** The navigation links: `{ label, href, icon, ariaLabel }`. Items without an href render as buttons. */
  items?: CapsuleNavItem[];
  /** Image URL or element shown in the round logo button. It spins on hover. */
  logo?: string | ReactNode;
  /** Accessible label for the logo link. */
  logoAlt?: string;
  /** Where the logo links to. */
  logoHref?: string;
  /** Marks the item with this href as the current page. Leave it out to let the nav track clicks itself. */
  activeHref?: string;
  /** Which item starts active when activeHref is not set. */
  defaultActiveIndex?: number;
  /** Called when an item is clicked. */
  onItemClick?: (item: CapsuleNavItem, index: number, event: ReactMouseEvent<HTMLElement>) => void;
  /** Renders the links, so you can pass your router's link. It receives href, className and children. */
  linkComponent?: ElementType;
  /** Color scheme of the surfaces, labels and highlight. */
  theme?: 'dark' | 'light';
  /** Split puts the logo in its own bubble beside the bar. Joined holds everything in one capsule. */
  layout?: 'split' | 'joined';
  /** Pill gives every item its own raised pill. Plain shows the labels straight on the bar. */
  itemStyle?: 'pill' | 'plain';
  /** Fill rises a circle through the hovered pill as its label rolls over. Glide slides one pill to the item under the cursor. */
  hoverEffect?: 'fill' | 'glide' | 'none';
  /** How the current page is marked: a small dot that slides between items, or a filled pill. */
  indicator?: 'dot' | 'pill' | 'none';
  /** Background of the bar and logo: frosted glass, an opaque fill, or nothing. */
  surface?: 'glass' | 'solid' | 'none';
  /** Height, padding and text size. */
  size?: 'sm' | 'md' | 'lg';
  /** Color of the fill, the gliding pill and the dot. Labels on it pick black or white for contrast. */
  highlightColor?: string;
  /** Overrides the label color on the highlight. */
  highlightTextColor?: string;
  /** Overrides the background of the bar and logo. */
  barColor?: string;
  /** Overrides the label color. */
  textColor?: string;
  /** How much the gliding pill and the dot overshoot as they settle, from 0 to 1. */
  bounce?: number;
  /** How far the gliding pill stretches toward its target before the back edge catches up, from 0 to 1. */
  stretch?: number;
  /** When the links fold into a menu button. Auto folds them only when they no longer fit. */
  collapse?: 'auto' | 'always' | 'never';
  /** Called when the folded menu opens or closes. */
  onMenuToggle?: (open: boolean) => void;
  /** Pops the logo in and unrolls the bar on mount. */
  intro?: boolean;
  /** Accessible name of the nav landmark. */
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
};

const DEFAULT_ITEMS: CapsuleNavItem[] = [
  { label: 'Home', href: '#home' },
  { label: 'Journal', href: '#journal' },
  { label: 'Photos', href: '#photos' },
  { label: 'About', href: '#about' },
];

const DEFAULT_LOGO = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3.5 14.300 9.700 20.500 12l-6.200 2.300L12 20.500l-2.300-6.200L3.500 12l6.200-2.300z" />
  </svg>
);

const S = {
  root: 'relative inline-flex max-w-full items-center',
  logo: 'relative grid shrink-0 cursor-pointer place-items-center rounded-full no-underline outline-none focus-visible:ring-2 focus-visible:ring-current',
  mark: 'grid place-items-center transition-[rotate] duration-700 ease-out [&>img]:size-full [&>img]:object-contain [&>svg]:size-full',
  bar: 'relative flex min-w-0 items-center rounded-full',
  track: 'relative',
  list: 'relative m-0 flex list-none items-center p-0',
  link: 'relative flex cursor-pointer items-center justify-center gap-1.5 overflow-hidden rounded-full border-0 bg-transparent font-medium no-underline outline-none focus-visible:ring-2 focus-visible:ring-current [&_svg]:size-[1.1em]',
  fill: 'pointer-events-none absolute left-1/2 rounded-full transition-transform duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)]',
  face: 'relative flex items-center gap-1.5 whitespace-nowrap transition-[translate,color] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)]',
  back: 'pointer-events-none absolute inset-0 flex items-center justify-center gap-1.5 whitespace-nowrap transition-[translate] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)]',
  glide: 'pointer-events-none absolute left-0 rounded-full transition-opacity duration-200',
  dot: 'pointer-events-none absolute left-0 size-1 rounded-full',
  toggle: 'relative grid shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-current',
  line: 'absolute h-[1.5px] w-4 rounded-full bg-current transition-[translate,rotate] duration-300',
  menu: 'absolute inset-x-0 top-0 flex origin-top flex-col gap-0.5 rounded-3xl transition-[opacity,scale] duration-200',
  row: 'flex shrink-0 cursor-pointer items-center gap-2 rounded-[18px] border-0 bg-transparent text-left font-medium no-underline outline-none hover:bg-current/10 focus-visible:bg-current/10 [&_svg]:size-[1.1em]',
};

const SIZES = {
  sm: { bar: 36, item: 28, pad: 12, font: 13, gap: 6 },
  md: { bar: 44, item: 36, pad: 16, font: 14, gap: 8 },
  lg: { bar: 52, item: 44, pad: 20, font: 16, gap: 10 },
};

const THEMES = {
  dark: { glass: 'rgba(38, 35, 46, 0.66)', solid: 'rgb(30, 27, 37)', edge: 'inset 0 0 0 1px rgba(255,255,255,0.08), 0 12px 30px -12px rgba(0,0,0,0.5)', ink: 'rgb(244, 244, 245)', pill: 'rgba(255, 255, 255, 0.07)', pillEdge: 'inset 0 0 0 1px rgba(255,255,255,0.07), 0 1px 2px rgba(0,0,0,0.3)', high: 'rgb(244, 244, 245)' },
  light: { glass: 'rgba(255, 255, 255, 0.7)', solid: 'rgb(255, 255, 255)', edge: 'inset 0 0 0 1px rgba(0,0,0,0.08), 0 12px 30px -14px rgba(0,0,0,0.22)', ink: 'rgb(18, 16, 22)', pill: 'rgba(0, 0, 0, 0.045)', pillEdge: 'inset 0 0 0 1px rgba(0,0,0,0.05)', high: 'rgb(18, 16, 22)' },
};

const GLASS = 'blur(20px) saturate(1.6)';

function contrastOn(color: string, el: Element | null) {
  if (!el) return 'rgb(18, 16, 22)';
  const probe = document.createElement('span');
  probe.style.color = color;
  probe.style.display = 'none';
  el.appendChild(probe);
  const [r, g, b] = (getComputedStyle(probe).color.match(/[\d.]+/g) ?? ['0', '0', '0']).map(Number);
  probe.remove();
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55 ? 'rgb(18, 16, 22)' : 'rgb(255, 255, 255)';
}

type Spring = { value: number; speed: number; goal: number };

export function CapsuleNav({
  items = DEFAULT_ITEMS,
  logo = DEFAULT_LOGO,
  logoAlt = 'Logo',
  logoHref = '#',
  activeHref,
  defaultActiveIndex = 0,
  onItemClick,
  linkComponent = 'a',
  theme = 'dark',
  layout = 'split',
  itemStyle = 'pill',
  hoverEffect = 'fill',
  indicator = 'dot',
  surface = 'glass',
  size = 'md',
  highlightColor,
  highlightTextColor,
  barColor,
  textColor,
  bounce = 0.3,
  stretch = 0.5,
  collapse = 'auto',
  onMenuToggle,
  intro = true,
  ariaLabel = 'Main',
  className = '',
  style,
}: CapsuleNavProps) {
  const menuId = useId();
  const root = useRef<HTMLElement>(null);
  const logoRef = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const links = useRef<(HTMLElement | null)[]>([]);
  const glide = useRef<HTMLSpanElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const springs = useRef<{ left: Spring; right: Spring; dot: Spring }>({ left: { value: 0, speed: 0, goal: 0 }, right: { value: 0, speed: 0, goal: 0 }, dot: { value: 0, speed: 0, goal: 0 } });
  const frame = useRef(0);
  const seated = useRef(false);
  const natural = useRef(0);
  const [own, setOwn] = useState(defaultActiveIndex);
  const [hovered, setHovered] = useState(-1);
  const [spin, setSpin] = useState(0);
  const [folded, setFolded] = useState(collapse === 'always');
  const [open, setOpen] = useState(false);
  const [auto, setAuto] = useState('rgb(18, 16, 22)');

  const Link = linkComponent;
  const fromHref = !activeHref ? -1 : items.findIndex((item) => item.href === activeHref);
  const active = !activeHref ? own : fromHref;
  const t = THEMES[theme];
  const z = SIZES[size];
  const ink = textColor ?? t.ink;
  const high = highlightColor ?? t.high;
  const onHigh = highlightTextColor ?? auto;
  const surfaceStyle: CSSProperties =
    surface === 'none'
      ? {}
      : { background: barColor ?? (surface === 'glass' ? t.glass : t.solid), boxShadow: t.edge, ...(surface === 'glass' ? { backdropFilter: GLASS, WebkitBackdropFilter: GLASS } : {}) };
  const inset = (z.bar - z.item) / 2;
  const tuning = useRef({ bounce, stretch });
  useLayoutEffect(() => {
    tuning.current = { bounce, stretch };
  });

  useEffect(() => {
    setAuto(contrastOn(high, root.current));
  }, [high]);

  const tickRef = useRef<(now: number) => void>(() => {});
  const tick = useCallback(() => {
    const { bounce: b, stretch: s } = tuning.current;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const state = springs.current;
    const moving = state.right.goal + state.left.goal > state.right.value + state.left.value;
    const damping = 2 * Math.sqrt(320) * (1 - 0.62 * Math.min(1, Math.max(0, b)));
    let busy = false;
    (['left', 'right', 'dot'] as const).forEach((key) => {
      const spring = state[key];
      // The back edge runs on a softer spring, so the pill stretches toward its target.
      const trailing = key !== 'dot' && (key === 'left') === moving;
      const k = trailing ? 320 * (1 - 0.72 * Math.min(1, Math.max(0, s))) : 320;
      if (still) {
        spring.value = spring.goal;
        spring.speed = 0;
      } else {
        for (let step = 0; step < 4; step++) {
          spring.speed += (-k * (spring.value - spring.goal) - damping * spring.speed) * 0.004;
          spring.value += spring.speed * 0.004;
        }
      }
      if (Math.abs(spring.value - spring.goal) < 0.05 && Math.abs(spring.speed) < 0.5) spring.value = spring.goal;
      else busy = true;
    });
    if (glide.current) {
      glide.current.style.translate = `${state.left.value}px 0`;
      glide.current.style.width = `${Math.max(0, state.right.value - state.left.value)}px`;
    }
    if (dot.current) dot.current.style.translate = `${state.dot.value - 2}px 0`;
    frame.current = busy ? requestAnimationFrame((t) => tickRef.current(t)) : 0;
  }, []);
  useEffect(() => {
    tickRef.current = tick;
  }, [tick]);

  const aim = useCallback(() => {
    const state = springs.current;
    const target = links.current[hovered] ?? (indicator === 'pill' ? links.current[active] : null);
    if (target) {
      state.left.goal = target.offsetLeft;
      state.right.goal = target.offsetLeft + target.offsetWidth;
    }
    const current = links.current[active];
    if (current) state.dot.goal = current.offsetLeft + current.offsetWidth / 2;
    if (!seated.current) {
      seated.current = true;
      (['left', 'right', 'dot'] as const).forEach((key) => (state[key].value = state[key].goal));
    }
    if (!frame.current) frame.current = requestAnimationFrame(tick);
  }, [hovered, active, indicator, tick]);

  useLayoutEffect(aim, [aim, size, items, folded, itemStyle]);

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    },
    [],
  );

  // Folds the links into a menu when they stop fitting.
  useEffect(() => {
    if (collapse !== 'auto') {
      queueMicrotask(() => setFolded(collapse === 'always'));
      return;
    }
    const el = root.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;
    const measure = () => {
      if (!folded) natural.current = el.offsetWidth;
      setFolded(natural.current > parent.clientWidth + 1);
      aim();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(parent);
    return () => observer.disconnect();
  }, [collapse, folded, aim]);

  useEffect(() => {
    if (!intro || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    logoRef.current?.animate([{ scale: 0 }, { scale: 1.12, offset: 0.7 }, { scale: 1 }], { duration: 520, easing: 'ease-out' });
    bar.current?.animate([{ clipPath: 'inset(0 100% 0 0 round 999px)', opacity: 0 }, { clipPath: 'inset(0 0 0 0 round 999px)', opacity: 1 }], { duration: 640, delay: 120, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'backwards' });
  }, [intro]);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key !== 'Escape' : root.current?.contains(event.target as Node)) return;
      setOpen(false);
      onMenuToggle?.(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open, onMenuToggle]);

  const pick = (item: CapsuleNavItem, index: number, event: ReactMouseEvent<HTMLElement>) => {
    if (item.href?.startsWith('#') && linkComponent === 'a') event.preventDefault();
    if (!activeHref) setOwn(index);
    onItemClick?.(item, index, event);
    if (open) {
      setOpen(false);
      onMenuToggle?.(false);
    }
  };

  const rowStyle = (index: number): CSSProperties => ({
    height: z.item + 10,
    padding: `0 ${z.pad}px`,
    fontSize: z.font + 1,
    color: index === active ? onHigh : 'inherit',
    background: index === active ? high : undefined,
  });

  const toggle = () => {
    setOpen(!open);
    onMenuToggle?.(!open);
  };

  const logoNode = (
    <span
      ref={logoRef}
      className={S.logo}
      style={{ width: z.bar, height: z.bar, color: ink, zIndex: 1, ...(layout === 'split' || folded ? surfaceStyle : {}) }}
      onPointerEnter={() => setSpin((turns) => turns + 1)}
    >
      <a href={logoHref} aria-label={logoAlt} style={{ display: 'grid', placeItems: 'center', width: '100%', height: '100%', borderRadius: 999, color: 'inherit' }} onClick={(event) => logoHref === '#' && event.preventDefault()}>
        <span className={S.mark} style={{ width: z.bar / 2, height: z.bar / 2, rotate: `${spin * 360}deg` }}>
          {typeof logo === 'string' ? <img src={logo} alt="" /> : logo}
        </span>
      </a>
    </span>
  );

  const body = (item: CapsuleNavItem) => (
    <>
      {item.icon}
      {item.label}
    </>
  );

  return (
    <nav
      ref={root}
      aria-label={ariaLabel}
      className={`${S.root} ${className}`}
      style={{ gap: layout === 'split' ? 8 : 0, fontSize: z.font, color: ink, borderRadius: 999, ...(folded ? { display: 'flex', width: '100%', justifyContent: 'space-between' } : {}), ...(layout === 'joined' && !folded ? surfaceStyle : {}), ...style }}
    >
      {logoNode}
      <div ref={bar} className={S.bar} style={{ height: z.bar, padding: inset, zIndex: 1, ...(layout === 'split' || folded ? surfaceStyle : {}) }}>
        {folded ? (
          <button type="button" className={S.toggle} style={{ width: z.item, height: z.item, color: ink }} aria-label="Menu" aria-expanded={open} aria-controls={menuId} onClick={toggle}>
            <span className={S.line} style={{ translate: open ? '0 0' : '0 -3px', rotate: open ? '45deg' : '0deg' }} />
            <span className={S.line} style={{ translate: open ? '0 0' : '0 3px', rotate: open ? '-45deg' : '0deg' }} />
          </button>
        ) : (
          <div className={S.track}>
            {hoverEffect === 'glide' || indicator === 'pill' ? (
              <span ref={glide} className={S.glide} style={{ top: 0, height: z.item, background: high, opacity: hovered >= 0 || (indicator === 'pill' && active >= 0) ? 1 : 0 }} />
            ) : null}
            <ul className={S.list} style={{ gap: itemStyle === 'pill' ? 3 : 0 }}>
              {items.map((item, index) => {
                const current = index === active;
                const over = index === hovered;
                const lit = (indicator === 'pill' && current && hovered < 0) || (hoverEffect === 'glide' && over) || (indicator === 'pill' && current && over);
                const rolled = hoverEffect === 'fill' && over;
                const shared = {
                  ref: (node: HTMLElement | null) => {
                    links.current[index] = node;
                  },
                  className: S.link,
                  'aria-label': item.ariaLabel,
                  style: {
                    height: z.item,
                    padding: `0 ${z.pad}px`,
                    color: 'inherit',
                    background: itemStyle === 'pill' ? t.pill : 'transparent',
                    boxShadow: itemStyle === 'pill' ? t.pillEdge : 'none',
                  } as CSSProperties,
                  onPointerEnter: () => setHovered(index),
                  onPointerLeave: () => setHovered(-1),
                  onFocus: () => setHovered(index),
                  onBlur: () => setHovered(-1),
                  onClick: (event: ReactMouseEvent<HTMLElement>) => pick(item, index, event),
                };
                const inner = (
                  <>
                    {hoverEffect === 'fill' ? (
                      <span className={S.fill} style={{ bottom: 0, width: '130%', aspectRatio: '1', marginLeft: '-65%', background: high, transform: `translateY(${over ? '32%' : '102%'}) scale(${over ? 1 : 0.4})` }} />
                    ) : null}
                    <span className={S.face} style={{ translate: rolled ? '0 -180%' : '0 0', color: lit ? onHigh : 'inherit' }}>
                      {body(item)}
                    </span>
                    {hoverEffect === 'fill' ? (
                      <span aria-hidden="true" className={S.back} style={{ translate: rolled ? '0 0' : '0 180%', color: onHigh }}>
                        {body(item)}
                      </span>
                    ) : null}
                  </>
                );
                return (
                  <li key={index}>
                    {item.href !== undefined ? (
                      <Link {...shared} href={item.href} aria-current={current ? 'page' : undefined}>
                        {inner}
                      </Link>
                    ) : (
                      <button {...shared} type="button" aria-pressed={current}>
                        {inner}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            {indicator === 'dot' && active >= 0 ? <span ref={dot} className={S.dot} style={{ bottom: 4, background: hovered === active && hoverEffect !== 'none' ? onHigh : high }} /> : null}
          </div>
        )}
      </div>
      {folded ? (
        <div
          id={menuId}
          className={S.menu}
          style={{ ...surfaceStyle, background: barColor ?? t.solid, boxShadow: t.edge, color: ink, padding: `${z.bar + 10}px 6px 6px`, opacity: open ? 1 : 0, scale: open ? '1' : '0.96', pointerEvents: open ? 'auto' : 'none', visibility: open ? 'visible' : 'hidden' }}
        >
          {items.map((item, index) =>
            item.href !== undefined ? (
              <Link key={index} className={S.row} style={rowStyle(index)} href={item.href} aria-label={item.ariaLabel} aria-current={index === active ? 'page' : undefined} onClick={(event: ReactMouseEvent<HTMLElement>) => pick(item, index, event)}>
                {body(item)}
              </Link>
            ) : (
              <button key={index} type="button" className={S.row} style={rowStyle(index)} aria-label={item.ariaLabel} aria-pressed={index === active} onClick={(event) => pick(item, index, event)}>
                {body(item)}
              </button>
            ),
          )}
        </div>
      ) : null}
    </nav>
  );
}
