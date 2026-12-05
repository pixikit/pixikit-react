'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export type PopMenuItem = {
  label: string;
  href: string;
  ariaLabel?: string;
  /** Tilt of the bubble, in degrees. */
  rotation?: number;
  /** Colors the bubble takes on hover. */
  hoverStyles?: { bgColor?: string; textColor?: string };
};

export type PopMenuProps = {
  /** Logo content shown in the first bubble: an image src or an element. */
  logo?: ReactNode | string;
  /** Called whenever the menu toggle changes; receives the open state. */
  onMenuClick?: (open: boolean) => void;
  className?: string;
  style?: CSSProperties;
  /** Accessible label for the toggle button. */
  menuAriaLabel?: string;
  /** Background color of the logo and toggle bubbles and of the pills. */
  menuBg?: string;
  /** Color of the menu icon lines and of the pill text. */
  menuContentColor?: string;
  /** Positions the menu with fixed instead of absolute, so it follows the viewport. */
  useFixedPosition?: boolean;
  /** The menu items: `{ label, href, ariaLabel, rotation, hoverStyles: { bgColor, textColor } }`. */
  items?: PopMenuItem[];
  /** Ease of the bubble pop: a GSAP-style name such as `back.out(1.5)` or `power3.out`, or any CSS timing function. */
  animationEase?: string;
  /** Duration of each bubble and label animation, in seconds. */
  animationDuration?: number;
  /** Base stagger between bubbles, in seconds, with a slight random variance. */
  staggerDelay?: number;
};

const DEFAULT_ITEMS: PopMenuItem[] = [
  { label: 'home', href: '#', ariaLabel: 'Home', rotation: -8, hoverStyles: { bgColor: '#3b82f6', textColor: '#ffffff' } },
  { label: 'about', href: '#', ariaLabel: 'About', rotation: 8, hoverStyles: { bgColor: '#10b981', textColor: '#ffffff' } },
  { label: 'projects', href: '#', ariaLabel: 'Projects', rotation: 8, hoverStyles: { bgColor: '#f59e0b', textColor: '#ffffff' } },
  { label: 'blog', href: '#', ariaLabel: 'Blog', rotation: 8, hoverStyles: { bgColor: '#ef4444', textColor: '#ffffff' } },
  { label: 'contact', href: '#', ariaLabel: 'Contact', rotation: -8, hoverStyles: { bgColor: '#8b5cf6', textColor: '#ffffff' } },
];

const DEFAULT_LOGO = (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 17, fontWeight: 600, letterSpacing: '-0.01em' }}>
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.5 14.300 9.700 20.500 12l-6.200 2.300L12 20.500l-2.300-6.200L3.500 12l6.200-2.300z" />
    </svg>
    Northwind
  </span>
);

const S = {
  root: 'pointer-events-none inset-0 z-40',
  bar: 'absolute inset-x-0 top-0 z-10 flex items-center justify-between p-8',
  bubble: 'pointer-events-auto flex h-14 items-center justify-center rounded-full shadow-[0_4px_16px_rgba(0,0,0,0.12)] [&>img]:h-6 [&>img]:w-auto',
  toggle: 'relative w-14 cursor-pointer border-0 outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2',
  line: 'absolute left-1/2 top-1/2 -ml-[13px] -mt-px h-0.5 w-[26px] rounded-[2px] bg-current transition-[translate,rotate] duration-300 ease-out',
  overlay: 'absolute inset-0 flex items-center justify-center overflow-hidden px-4',
  list: 'm-0 flex w-full max-w-[1600px] list-none flex-wrap items-center justify-center gap-y-1 p-0',
  cell: 'flex w-1/3 justify-center max-[640px]:w-1/2 max-[420px]:w-full',
  pill: 'flex w-[calc(100%+20px)] shrink-0 cursor-pointer items-center justify-center rounded-full font-normal leading-none no-underline shadow-[0_4px_16px_rgba(0,0,0,0.12)] outline-none will-change-transform focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2',
  label: 'block will-change-transform',
};

// GSAP-style ease names as CSS timing functions; anything else passes through.
function toCssEase(ease: string) {
  const match = ease.trim().match(/^(back|power[1-4]|sine|expo|circ|quad|cubic|quart|quint)\.(out|in|inOut)(?:\(([\d.]+)\))?$/);
  if (/^elastic\.out/.test(ease.trim())) return 'linear(0, 0.36 6%, 1.08 14%, 1.28 19%, 1.12 27%, 0.93 35%, 0.97 43%, 1.03 52%, 0.99 64%, 1.005 78%, 1)';
  if (/^bounce\.out/.test(ease.trim())) return 'linear(0, 0.25 18%, 0.56 27%, 1 36.4%, 0.81 45%, 0.75 54.5%, 0.81 64%, 1 72.7%, 0.95 81.8%, 1 90.9%, 0.985 95.5%, 1)';
  if (!match) return ease === 'none' ? 'linear' : ease;
  const [, family, direction, amount] = match;
  if (family === 'back') {
    const over = 1 + Number(amount ?? 1.7) * 0.37;
    return direction === 'out' ? `cubic-bezier(0.34, ${over}, 0.64, 1)` : direction === 'in' ? `cubic-bezier(0.36, 0, 0.66, ${1 - over})` : `cubic-bezier(0.68, ${1 - over}, 0.32, ${over})`;
  }
  const power = { power1: 1, quad: 1, sine: 1, power2: 2, cubic: 2, power3: 3, quart: 3, circ: 3, power4: 4, quint: 4, expo: 5 }[family] ?? 2;
  const pull = Math.min(0.95, 0.3 + power * 0.14);
  return direction === 'out' ? `cubic-bezier(${1 - pull}, 1, ${0.36 - power * 0.03}, 1)` : direction === 'in' ? `cubic-bezier(${0.64 + power * 0.03}, 0, ${pull}, 0)` : `cubic-bezier(${pull}, 0, ${1 - pull}, 1)`;
}

export function PopMenu({
  logo = DEFAULT_LOGO,
  onMenuClick,
  className = '',
  style,
  menuAriaLabel = 'Toggle menu',
  menuBg = '#fff',
  menuContentColor = '#111',
  useFixedPosition = false,
  items = DEFAULT_ITEMS,
  animationEase = 'back.out(1.5)',
  animationDuration = 0.5,
  staggerDelay = 0.12,
}: PopMenuProps) {
  const overlayId = useId();
  const root = useRef<HTMLElement>(null);
  const pills = useRef<(HTMLAnchorElement | null)[]>([]);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const toggle = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false);
  const [hovered, setHovered] = useState(-1);

  // Bubbles pop in one after another; closing shrinks them together.
  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const time = still ? 0 : Math.max(0, animationDuration) * 1000;
    const ease = toCssEase(animationEase);
    if (open) {
      queueMicrotask(() => setShown(true));
      pills.current.forEach((pill, index) => {
        if (!pill) return;
        const delay = still ? 0 : (index * Math.max(0, staggerDelay) + Math.random() * 0.05) * 1000;
        pill.animate([{ scale: 0, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: time, delay, easing: ease, fill: 'both' });
        labels.current[index]?.animate([{ translate: '0 24px', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: time, delay: delay + time * 0.1, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'both' });
      });
      return;
    }
    const closing = pills.current.map((pill) => pill?.animate([{ scale: 1, opacity: 1 }, { scale: 0, opacity: 0 }], { duration: still ? 0 : 200, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'both' }));
    const last = closing.find(Boolean);
    if (!last) return setShown(false);
    last.onfinish = () => setShown(false);
    return () => {
      last.onfinish = null;
    };
    // Timing props are read when the menu toggles.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      onMenuClick?.(false);
      toggle.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onMenuClick]);

  const flip = () => {
    setOpen(!open);
    onMenuClick?.(!open);
  };

  return (
    <nav ref={root} aria-label="Main" className={`${S.root} ${className}`} style={{ position: useFixedPosition ? 'fixed' : 'absolute', ...style }}>
      <div className={S.bar}>
        <div className={S.bubble} aria-label="Logo" style={{ background: menuBg, color: menuContentColor, padding: '0 16px' }}>
          {typeof logo === 'string' ? <img src={logo} alt="" /> : logo}
        </div>
        <button ref={toggle} type="button" className={`${S.bubble} ${S.toggle}`} style={{ background: menuBg, color: menuContentColor }} aria-label={menuAriaLabel} aria-expanded={open} aria-controls={overlayId} onClick={flip}>
          <span className={S.line} style={{ translate: open ? '0 0' : '0 -4px', rotate: open ? '45deg' : '0deg' }} />
          <span className={S.line} style={{ translate: open ? '0 0' : '0 4px', rotate: open ? '-45deg' : '0deg' }} />
        </button>
      </div>
      <div id={overlayId} className={S.overlay} style={{ visibility: shown ? 'visible' : 'hidden', pointerEvents: open ? 'auto' : 'none' }} aria-hidden={!open}>
        <ul className={S.list} role="menu">
          {items.map((item, index) => {
            const over = hovered === index;
            return (
              <li key={index} role="none" className={S.cell}>
                <a
                  ref={(node) => {
                    pills.current[index] = node;
                  }}
                  role="menuitem"
                  href={item.href}
                  aria-label={item.ariaLabel ?? item.label}
                  tabIndex={open ? 0 : -1}
                  className={S.pill}
                  style={{
                    minHeight: 'clamp(110px, 12.8vw, 200px)',
                    fontSize: 'clamp(1.5rem, 4vw, 4rem)',
                    rotate: `${item.rotation ?? 0}deg`,
                    background: over ? (item.hoverStyles?.bgColor ?? menuBg) : menuBg,
                    color: over ? (item.hoverStyles?.textColor ?? menuContentColor) : menuContentColor,
                    transition: 'background-color 0.3s ease, color 0.3s ease',
                  }}
                  onPointerEnter={() => setHovered(index)}
                  onPointerLeave={() => setHovered(-1)}
                  onFocus={() => setHovered(index)}
                  onBlur={() => setHovered(-1)}
                  onClick={(event) => {
                    if (item.href === '#') event.preventDefault();
                  }}
                >
                  <span
                    ref={(node) => {
                      labels.current[index] = node;
                    }}
                    className={S.label}
                  >
                    {item.label}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
