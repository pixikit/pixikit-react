'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';

export type MagnifyDockMenuItem = {
  label?: string;
  onClick?: () => void;
  icon?: ReactNode;
  checked?: boolean;
  disabled?: boolean;
  shortcut?: string;
  /** Rows of a submenu. */
  items?: MagnifyDockMenuItem[];
  /** A divider instead of a row. */
  separator?: boolean;
};

export type MagnifyDockItemData = {
  icon?: ReactNode;
  label?: string;
  onClick?: () => void;
  className?: string;
  /** An open app, shown with a dot. */
  active?: boolean;
  /** A number or text, or `true` for a plain dot. */
  badge?: number | string | boolean;
  /** Rows of the menu that opens on right click, long press or the menu key. */
  menu?: MagnifyDockMenuItem[];
  /** A divider between groups instead of an app. */
  separator?: boolean;
};

export type MagnifyDockProps = {
  /** The apps in the dock: `{ icon, label, onClick, className, active, badge, menu }`, or `{ separator: true }` to divide groups. */
  items?: MagnifyDockItemData[];
  /** The edge of the nearest positioned parent the dock sits on. Icons grow away from that edge. */
  position?: 'bottom' | 'top' | 'left' | 'right';
  /** Colors of the panel, tiles, labels and menus, made for dark or light pages. */
  theme?: 'dark' | 'light';
  /** Size of each icon at rest, in px. The dock shrinks evenly when its parent is too small. */
  baseItemSize?: number;
  /** Size of the icon right under the pointer, in px. Set it to baseItemSize to turn magnifying off. */
  magnification?: number;
  /** How far from the pointer icons still grow, in px. */
  distance?: number;
  /** Thickness of the dock bar, in px. Icons rise out of it as they grow. */
  panelHeight?: number;
  /** Space between icons, in px. */
  gap?: number;
  /** Corner rounding of the tiles and the bar, from square at 0 to circles at 1. */
  roundness?: number;
  /** Mass of the spring icons grow and shrink with. */
  springMass?: number;
  /** Stiffness of the spring. Higher is faster. */
  springStiffness?: number;
  /** Damping of the spring. Low values let icons overshoot and wobble. */
  springDamping?: number;
  /** Icons hop when clicked, like apps launching. */
  bounce?: boolean;
  /** Slides the dock off its edge until the pointer comes near that edge of the parent. */
  autoHide?: boolean;
  /** Draws a rounded tile behind each icon. */
  tiles?: boolean;
  /** Shows the label of the hovered or focused icon in a tooltip. */
  showLabels?: boolean;
  /** Shows a dot next to items marked active. */
  showIndicators?: boolean;
  /** Shows the notification badges set on items. */
  showBadges?: boolean;
  /** Fill color of the notification badges. */
  badgeColor?: string;
  /** Color of the highlighted row in menus and of the keyboard focus ring. */
  accentColor?: string;
  className?: string;
  style?: CSSProperties;
};

const glyph = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);

const DEFAULT_ITEMS: MagnifyDockItemData[] = [
  { label: 'Home', active: true, icon: glyph(<path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z" />) },
  { label: 'Search', icon: glyph(<><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></>) },
  { label: 'Mail', active: true, badge: 3, icon: glyph(<><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 8 8 5.5L20 8" /></>) },
  { label: 'Messages', badge: true, icon: glyph(<><path d="M12 4c4.7 0 8.5 3.1 8.5 7s-3.8 7-8.5 7c-.9 0-1.8-.1-2.6-.3L5 19.5l1-3.4C4.5 14.8 3.5 13 3.5 11c0-3.9 3.8-7 8.5-7z" /><path d="M9 10h6M9 13h3.5" /></>) },
  {
    label: 'Music',
    active: true,
    icon: glyph(<><path d="M9 17.5V6l10-2v11.5" /><circle cx="6.5" cy="17.5" r="2.5" /><circle cx="16.5" cy="15.5" r="2.5" /></>),
    menu: [
      { label: 'Play' },
      { label: 'Next' },
      { label: 'Previous' },
      { separator: true },
      { label: 'Options', items: [{ label: 'Keep in MagnifyDock', checked: true }, { label: 'Open at Login' }] },
      { separator: true },
      { label: 'Show All Windows' },
      { label: 'Hide' },
      { label: 'Quit' },
    ],
  },
  { label: 'Photos', icon: glyph(<><rect x="3.5" y="3.5" width="17" height="17" rx="4" /><circle cx="9" cy="9" r="1.8" /><path d="m4.5 17 4.7-4.5 3.3 3 3-2.5 4 4" /></>) },
  { label: 'Settings', icon: glyph(<><circle cx="12" cy="12" r="3" /><path d="m12 3.5 1.6 2.3 2.7-.6.7 2.700 2.600 1-1 2.600 1 2.600-2.600 1-.700 2.700-2.700-.600L12 20.500l-1.600-2.300-2.700.600-.700-2.700-2.600-1 1-2.600-1-2.600 2.600-1 .700-2.700 2.700.600z" /></>) },
  { separator: true },
  { label: 'Trash', icon: glyph(<><path d="M4.5 7h15M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M6.5 7l.8 11.5a1.5 1.5 0 0 0 1.5 1.5h6.400a1.500 1.500 0 0 0 1.500-1.500L17.500 7" /><path d="M10 11v5M14 11v5" /></>) },
];

const S = {
  root: 'absolute z-10 flex transition-[translate,opacity] duration-300 ease-out',
  item: 'group/dock-item relative shrink-0 cursor-pointer border-0 bg-transparent p-0 outline-none',
  tile: 'absolute grid place-items-center [&>svg]:size-[1em]',
  ring: 'pointer-events-none absolute -inset-0.5 opacity-0 group-focus-visible/dock-item:opacity-100',
  label: 'pointer-events-none absolute z-20 whitespace-nowrap rounded-md px-2 py-[3px] text-[12px] font-medium leading-4 transition-opacity duration-150',
  badge: 'absolute grid place-items-center rounded-full text-[11px] font-semibold leading-none text-white',
  dot: 'pointer-events-none absolute size-1 rounded-full',
  sep: 'shrink-0 self-center rounded-[1px]',
  menu: 'absolute z-30 min-w-[172px] rounded-[10px] p-[5px] text-left text-[13px] leading-4 outline-none',
  row: 'relative flex w-full cursor-default items-center gap-2 rounded-[6px] border-0 bg-transparent px-2 py-1 text-left outline-none disabled:opacity-40',
  rule: 'mx-2 my-[5px] h-px',
  arrow: 'pointer-events-none absolute size-2.5 rotate-45',
};

const THEMES = {
  dark: {
    panel: 'rgba(38, 35, 46, 0.66)',
    edge: 'inset 0 0 0 1px rgba(255,255,255,0.09), 0 18px 40px -12px rgba(0,0,0,0.55)',
    tile: 'linear-gradient(180deg, rgba(255,255,255,0.14), rgba(255,255,255,0.05))',
    tileEdge: 'inset 0 0 0 1px rgba(255,255,255,0.1), inset 0 1px 0 rgba(255,255,255,0.14), 0 6px 14px -6px rgba(0,0,0,0.5)',
    ink: 'rgb(244, 244, 245)',
    dim: 'rgba(255, 255, 255, 0.72)',
    line: 'rgba(255, 255, 255, 0.12)',
    menu: 'rgb(40, 37, 48)',
  },
  light: {
    panel: 'rgba(255, 255, 255, 0.62)',
    edge: 'inset 0 0 0 1px rgba(0,0,0,0.08), 0 18px 40px -14px rgba(0,0,0,0.25)',
    tile: 'linear-gradient(180deg, #ffffff, rgba(244,244,246,0.9))',
    tileEdge: 'inset 0 0 0 1px rgba(0,0,0,0.07), 0 6px 14px -8px rgba(0,0,0,0.3)',
    ink: 'rgb(24, 22, 29)',
    dim: 'rgba(0, 0, 0, 0.6)',
    line: 'rgba(0, 0, 0, 0.12)',
    menu: 'rgb(252, 252, 253)',
  },
};

const MARGIN = 13;
const GLASS = 'blur(20px) saturate(1.6)';

type MenuState = { index: number; path: number[] } | null;

export function MagnifyDock({
  items = DEFAULT_ITEMS,
  position = 'bottom',
  theme = 'dark',
  baseItemSize = 50,
  magnification = 70,
  distance = 200,
  panelHeight = 68,
  gap = 10,
  roundness = 0.5,
  springMass = 0.1,
  springStiffness = 150,
  springDamping = 12,
  bounce = true,
  autoHide = false,
  tiles = true,
  showLabels = true,
  showIndicators = true,
  showBadges = true,
  badgeColor = '#ff453a',
  accentColor = '#0a84ff',
  className = '',
  style,
}: MagnifyDockProps) {
  const root = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const tilesRef = useRef<(HTMLSpanElement | null)[]>([]);
  const sizes = useRef<number[]>([]);
  const speeds = useRef<number[]>([]);
  const pointer = useRef<number | null>(null);
  const focused = useRef<number | null>(null);
  const frame = useRef(0);
  const hold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [fit, setFit] = useState(1);
  const [shown, setShown] = useState<number | null>(null);
  const [menu, setMenu] = useState<MenuState>(null);
  const [near, setNear] = useState(false);
  const [held, setHeld] = useState(false);

  const horizontal = position === 'bottom' || position === 'top';
  const t = THEMES[theme];
  const base = baseItemSize * fit;
  const peak = Math.max(base, magnification * fit);
  const bar = panelHeight * fit;
  const space = gap * fit;
  const pad = Math.max(0, (bar - base) / 2);
  const round = Math.min(1, Math.max(0, roundness)) / 2;
  const live = useRef({ base, peak, distance, springMass, springStiffness, springDamping, horizontal, round });
  useLayoutEffect(() => {
    live.current = { base, peak, distance, springMass, springStiffness, springDamping, horizontal, round };
  });

  const paint = useCallback((index: number, size: number) => {
    const button = buttons.current[index];
    const tile = tilesRef.current[index];
    if (!button || !tile) return;
    const { horizontal: h, round: r, base: b } = live.current;
    button.style.width = `${h ? size : b}px`;
    button.style.height = `${h ? b : size}px`;
    tile.style.width = tile.style.height = `${size}px`;
    tile.style.borderRadius = `${size * r}px`;
    tile.style.fontSize = `${size * 0.44}px`;
  }, []);

  const tickRef = useRef<(now: number) => void>(() => {});
  const tick = useCallback(() => {
    const { base: b, peak: p, distance: reach, springMass: m, springStiffness: k, springDamping: c, horizontal: h } = live.current;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let moving = false;
    buttons.current.forEach((button, i) => {
      if (!button) return;
      let goal = b;
      if (pointer.current !== null) {
        const centre = h ? button.offsetLeft + button.offsetWidth / 2 : button.offsetTop + button.offsetHeight / 2;
        goal = b + (p - b) * Math.max(0, 1 - Math.abs(pointer.current - centre) / Math.max(1, reach));
      } else if (focused.current === i) goal = p;
      let size = sizes.current[i] ?? b;
      let speed = speeds.current[i] ?? 0;
      if (still) {
        size = goal;
        speed = 0;
      } else {
        for (let step = 0; step < 4; step++) {
          speed += ((-k * (size - goal) - c * speed) / Math.max(0.01, m)) * 0.004;
          size += speed * 0.004;
        }
      }
      if (Math.abs(size - goal) < 0.05 && Math.abs(speed) < 0.5) {
        size = goal;
        speed = 0;
      } else moving = true;
      sizes.current[i] = size;
      speeds.current[i] = speed;
      paint(i, size);
    });
    frame.current = moving ? requestAnimationFrame((t) => tickRef.current(t)) : 0;
  }, [paint]);
  useEffect(() => {
    tickRef.current = tick;
  }, [tick]);

  const wake = useCallback(() => {
    if (!frame.current) frame.current = requestAnimationFrame(tick);
  }, [tick]);

  // Sizes follow prop changes without a remount.
  useLayoutEffect(() => {
    buttons.current.forEach((_, i) => {
      if (sizes.current[i] === undefined || pointer.current === null) sizes.current[i] = base;
      paint(i, sizes.current[i]);
    });
    wake();
  }, [base, peak, horizontal, round, items, paint, wake]);

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    },
    [],
  );

  // Shrinks everything evenly when the parent cannot hold the dock.
  useEffect(() => {
    const parent = root.current?.offsetParent as HTMLElement | null;
    if (!parent) return;
    const measure = () => {
      const count = items.filter((item) => !item.separator).length;
      const natural = count * baseItemSize + (items.length - count) + Math.max(0, items.length - 1) * gap + (panelHeight - baseItemSize);
      const room = (horizontal ? parent.clientWidth : parent.clientHeight) - 16;
      setFit(room > 0 && natural > room ? room / natural : 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(parent);
    return () => observer.disconnect();
  }, [items, baseItemSize, gap, panelHeight, horizontal]);

  // The pointer in layout px along the dock, correct under any ancestor scale.
  const track = (clientX: number, clientY: number) => {
    const el = root.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = (horizontal ? rect.width / el.offsetWidth : rect.height / el.offsetHeight) || 1;
    pointer.current = horizontal ? (clientX - rect.left) / ratio : (clientY - rect.top) / ratio;
    wake();
  };

  useEffect(() => {
    if (!autoHide) return;
    const parent = root.current?.offsetParent as HTMLElement | null;
    if (!parent) return;
    const onMove = (event: PointerEvent) => {
      const rect = parent.getBoundingClientRect();
      const reach = (panelHeight + MARGIN + 12) * (rect.width / (parent.offsetWidth || 1) || 1);
      const away =
        position === 'bottom' ? rect.bottom - event.clientY : position === 'top' ? event.clientY - rect.top : position === 'left' ? event.clientX - rect.left : rect.right - event.clientX;
      setNear(away >= 0 && away < reach);
    };
    const onLeave = () => setNear(false);
    parent.addEventListener('pointermove', onMove);
    parent.addEventListener('pointerleave', onLeave);
    return () => {
      parent.removeEventListener('pointermove', onMove);
      parent.removeEventListener('pointerleave', onLeave);
    };
  }, [autoHide, panelHeight, position]);

  useEffect(() => {
    if (!menu) return;
    const close = (event: PointerEvent) => {
      if (!(event.target as HTMLElement).closest?.('[data-dock-menu]')) setMenu(null);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [menu]);

  const hop = (index: number) => {
    const tile = tilesRef.current[index];
    if (!bounce || !tile || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lift = (sizes.current[index] ?? base) * 0.42;
    const sign = position === 'bottom' || position === 'right' ? -1 : 1;
    const at = (amount: number) => ({ transform: `translate${horizontal ? 'Y' : 'X'}(${sign * amount}px)` });
    tile.animate([at(0), at(lift), at(0), at(lift * 0.35), at(0)], { duration: 720, easing: 'cubic-bezier(0.3, 0, 0.3, 1)' });
  };

  const openMenu = (index: number) => {
    if (items[index]?.menu?.length) setMenu({ index, path: [] });
  };

  const closeMenu = () => {
    const index = menu?.index ?? 0;
    setMenu(null);
    buttons.current[index]?.focus();
  };

  const onItemKey = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    const forward = horizontal ? 'ArrowRight' : 'ArrowDown';
    const back = horizontal ? 'ArrowLeft' : 'ArrowUp';
    if (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) {
      event.preventDefault();
      openMenu(index);
    } else if (event.key === forward || event.key === back) {
      event.preventDefault();
      const list = buttons.current.filter(Boolean) as HTMLButtonElement[];
      const at = list.indexOf(event.currentTarget);
      list[(at + (event.key === forward ? 1 : -1) + list.length) % list.length]?.focus();
    } else if (event.key === 'Escape') setMenu(null);
  };

  const visible = !autoHide || near || held || shown !== null || menu !== null;
  const away = bar + MARGIN + 8;
  const edge: CSSProperties =
    position === 'bottom'
      ? { bottom: MARGIN, left: '50%', translate: `-50% ${visible ? 0 : away}px` }
      : position === 'top'
        ? { top: MARGIN, left: '50%', translate: `-50% ${visible ? 0 : -away}px` }
        : position === 'left'
          ? { left: MARGIN, top: '50%', translate: `${visible ? 0 : -away}px -50%` }
          : { right: MARGIN, top: '50%', translate: `${visible ? 0 : away}px -50%` };
  // The side icons grow toward, where labels and menus open.
  const out = position === 'bottom' ? 'bottom' : position === 'top' ? 'top' : position === 'left' ? 'left' : 'right';
  const along: CSSProperties = horizontal ? { left: '50%', translate: '-50% 0' } : { top: '50%', translate: '0 -50%' };

  const renderRows = (rows: MagnifyDockMenuItem[], depth: number): ReactNode =>
    rows.map((row, i) => {
      if (row.separator) return <div key={i} role="separator" className={S.rule} style={{ background: t.line }} />;
      const open = menu?.path[depth] === i;
      const into = () => setMenu((state) => (state ? { ...state, path: [...state.path.slice(0, depth), i] } : state));
      return (
        <div key={i} style={{ position: 'relative' }}>
          <button
            type="button"
            role={row.checked !== undefined ? 'menuitemcheckbox' : 'menuitem'}
            aria-checked={row.checked}
            aria-haspopup={row.items ? 'menu' : undefined}
            aria-expanded={row.items ? open : undefined}
            disabled={row.disabled}
            className={S.row}
            style={{ color: t.ink }}
            onPointerEnter={(event) => {
              event.currentTarget.focus();
              if (row.items) into();
              else setMenu((state) => (state ? { ...state, path: state.path.slice(0, depth) } : state));
            }}
            onFocus={(event) => {
              event.currentTarget.style.background = accentColor;
              event.currentTarget.style.color = '#fff';
            }}
            onBlur={(event) => {
              event.currentTarget.style.background = 'transparent';
              event.currentTarget.style.color = t.ink;
            }}
            onClick={() => {
              if (row.items) return into();
              row.onClick?.();
              closeMenu();
            }}
            onKeyDown={(event) => {
              const here = event.currentTarget;
              const list = [...(here.parentElement?.parentElement?.querySelectorAll<HTMLButtonElement>(':scope > div > button:not(:disabled)') ?? [])];
              const at = list.indexOf(here);
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                list[(at + (event.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus();
              } else if (event.key === 'ArrowRight' && row.items) {
                event.preventDefault();
                into();
                requestAnimationFrame(() => here.parentElement?.querySelector<HTMLButtonElement>('[role=menu] button:not(:disabled)')?.focus());
              } else if (event.key === 'ArrowLeft' && depth > 0) {
                event.preventDefault();
                const parentRow = here.closest('[role=menu]')?.parentElement?.querySelector<HTMLButtonElement>(':scope > button');
                setMenu((state) => (state ? { ...state, path: state.path.slice(0, depth - 1) } : state));
                parentRow?.focus();
              } else if (event.key === 'Escape') {
                event.stopPropagation();
                closeMenu();
              }
            }}
          >
            <span aria-hidden="true" style={{ width: 12, flex: 'none', fontSize: 12, lineHeight: 1 }}>
              {row.checked ? '✓' : row.icon}
            </span>
            <span style={{ flex: 1 }}>{row.label}</span>
            {row.shortcut ? <span style={{ opacity: 0.55, fontSize: 12 }}>{row.shortcut}</span> : null}
            {row.items ? (
              <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ opacity: 0.6 }}>
                <path d="m4.5 2.5 3.5 3.5-3.5 3.5" />
              </svg>
            ) : null}
          </button>
          {row.items && open ? (
            <div role="menu" className={S.menu} style={{ left: '100%', top: -5, marginLeft: 4, background: t.menu, boxShadow: t.edge }}>
              {renderRows(row.items, depth + 1)}
            </div>
          ) : null}
        </div>
      );
    });

  return (
    <div
      ref={root}
      role="toolbar"
      aria-label="MagnifyDock"
      aria-orientation={horizontal ? 'horizontal' : 'vertical'}
      className={`${S.root} ${className}`}
      style={{
        flexDirection: horizontal ? 'row' : 'column',
        alignItems: position === 'bottom' || position === 'right' ? 'flex-end' : 'flex-start',
        gap: space,
        padding: pad,
        height: horizontal ? bar : undefined,
        width: horizontal ? undefined : bar,
        borderRadius: base * round + pad,
        background: t.panel,
        boxShadow: t.edge,
        backdropFilter: GLASS,
        WebkitBackdropFilter: GLASS,
        color: t.ink,
        opacity: visible ? 1 : 0,
        ...edge,
        ...style,
      }}
      onPointerMove={(event) => track(event.clientX, event.clientY)}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => {
        pointer.current = null;
        setHeld(false);
        setShown(null);
        wake();
      }}
    >
      {items.map((item, index) => {
        if (item.separator) {
          const long = Math.max(8, bar - 32);
          return <span key={index} role="separator" className={S.sep} style={{ background: t.line, width: horizontal ? 1 : long, height: horizontal ? long : 1 }} />;
        }
        const open = menu?.index === index;
        return (
          <button
            key={index}
            type="button"
            ref={(node) => {
              buttons.current[index] = node;
            }}
            aria-label={item.label}
            aria-haspopup={item.menu?.length ? 'menu' : undefined}
            aria-expanded={item.menu?.length ? open : undefined}
            className={`${S.item} ${item.className ?? ''}`}
            style={{ width: base, height: base }}
            onPointerEnter={() => setShown(index)}
            onFocus={() => {
              focused.current = index;
              setShown(index);
              wake();
            }}
            onBlur={() => {
              focused.current = null;
              setShown((value) => (value === index ? null : value));
              wake();
            }}
            onClick={() => {
              hop(index);
              item.onClick?.();
            }}
            onContextMenu={(event) => {
              if (!item.menu?.length) return;
              event.preventDefault();
              openMenu(index);
            }}
            onPointerDown={(event) => {
              if (event.pointerType !== 'mouse') hold.current = setTimeout(() => openMenu(index), 500);
            }}
            onPointerUp={() => clearTimeout(hold.current)}
            onPointerCancel={() => clearTimeout(hold.current)}
            onKeyDown={(event) => onItemKey(event, index)}
          >
            <span
              ref={(node) => {
                tilesRef.current[index] = node;
              }}
              className={S.tile}
              style={{
                [out]: 0,
                ...along,
                width: base,
                height: base,
                borderRadius: base * round,
                fontSize: base * 0.44,
                background: tiles ? t.tile : 'transparent',
                boxShadow: tiles ? t.tileEdge : 'none',
              }}
            >
              {item.icon}
              <span className={S.ring} style={{ borderRadius: 'inherit', boxShadow: `0 0 0 2px ${accentColor}` }} />
              {showBadges && item.badge !== undefined && item.badge !== false ? (
                item.badge === true ? (
                  <span className={S.badge} style={{ top: -2, right: -1, width: 11, height: 11, background: badgeColor, boxShadow: '0 1px 3px rgba(0,0,0,0.35)' }} />
                ) : (
                  <span className={S.badge} style={{ top: -6, right: -5, minWidth: 19, height: 19, padding: '0 5px', background: badgeColor, boxShadow: '0 1px 3px rgba(0,0,0,0.35)' }}>
                    {item.badge}
                  </span>
                )
              ) : null}
              {showLabels && item.label ? (
                <span
                  className={S.label}
                  style={{
                    ...along,
                    [out]: 'calc(100% + 9px)',
                    background: t.menu,
                    color: t.ink,
                    boxShadow: t.edge,
                    opacity: shown === index && !open ? 1 : 0,
                  }}
                >
                  {item.label}
                </span>
              ) : null}
            </span>
            {showIndicators && item.active ? (
              <span className={S.dot} style={{ background: t.dim, ...(horizontal ? { left: '50%', marginLeft: -2 } : { top: '50%', marginTop: -2 }), [out]: -(pad + 4) / 2 }} />
            ) : null}
          </button>
        );
      })}
      {menu && items[menu.index]?.menu ? (
        <div
          role="menu"
          data-dock-menu=""
          aria-label={items[menu.index].label}
          className={S.menu}
          ref={(node) => {
            const button = buttons.current[menu.index];
            if (!node || !button) return;
            const reach = `${(sizes.current[menu.index] ?? base) + pad + 12}px`;
            if (horizontal) node.style.left = `${button.offsetLeft + button.offsetWidth / 2 - node.offsetWidth / 2}px`;
            else node.style.top = `${button.offsetTop + button.offsetHeight / 2 - node.offsetHeight / 2}px`;
            node.style[out] = reach;
            if (!node.contains(document.activeElement)) node.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true });
          }}
          style={{ background: t.menu, boxShadow: t.edge }}
        >
          {renderRows(items[menu.index].menu ?? [], 0)}
          <span className={S.arrow} style={{ background: t.menu, ...(horizontal ? { left: '50%', marginLeft: -5 } : { top: '50%', marginTop: -5 }), [out]: -5 }} />
        </div>
      ) : null}
    </div>
  );
}
