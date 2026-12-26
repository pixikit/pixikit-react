'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ElementType, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react';

export type UnfoldNavLink = { label: string; href?: string; ariaLabel?: string };

export type UnfoldNavItem = {
  label: string;
  description?: string;
  /** Tints the card. */
  bgColor?: string;
  textColor?: string;
  /** Links without an href render as buttons. */
  links: UnfoldNavLink[];
};

export type UnfoldNavProps = {
  /** The cards in the menu: `{ label, description, bgColor, textColor, links: [{ label, href, ariaLabel }] }`. */
  items?: UnfoldNavItem[];
  /** Image URL or element shown in the middle of the bar. */
  logo?: string | ReactNode;
  /** Accessible label for the logo link. */
  logoAlt?: string;
  /** Where the logo links to. */
  logoHref?: string;
  /** Label of the button on the right of the bar. Leave it empty for no button. On narrow widths it moves to the bottom of the menu. */
  ctaLabel?: string;
  /** Where the button links to. Without it the button is a plain button. */
  ctaHref?: string;
  /** Called when the button is clicked. */
  onCtaClick?: (event: ReactMouseEvent<HTMLElement>) => void;
  /** Color scheme of the bar, cards and button. */
  theme?: 'dark' | 'light';
  /** Frosted glass that blurs what is behind the bar, or an opaque fill. */
  surface?: 'glass' | 'solid';
  /** Opens the menu from the button, or as soon as the pointer moves over the bar. */
  openOn?: 'click' | 'hover';
  /** How the cards arrive: rising into place, folding down from the bar, or fading in from a soft blur. */
  cardEffect?: 'rise' | 'unfold' | 'fade';
  /** How far each card trails the one before it, from 0 to 0.3. */
  stagger?: number;
  /** How much the menu overshoots as it opens, from 0 to 1. */
  bounce?: number;
  /** Speed of the open and close animation. */
  speed?: number;
  /** Minimum height of the cards in px. */
  cardHeight?: number;
  /** Maximum width of the bar in px. */
  maxWidth?: number;
  /** Color of the button. Its label picks black or white for contrast. */
  accentColor?: string;
  /** Shows Menu and Close next to the menu icon, rolling between them. */
  menuLabel?: boolean;
  /** Unrolls the bar from its center on mount. */
  intro?: boolean;
  /** Starts with the menu open. */
  defaultOpen?: boolean;
  /** Controls the menu from outside. Pair it with onOpenChange. */
  open?: boolean;
  /** Called when the menu opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Renders the links, so you can pass your router's link. It receives href, className and children. */
  linkComponent?: ElementType;
  /** Called when a link is clicked. The menu closes afterwards. */
  onLinkClick?: (link: UnfoldNavLink, item: UnfoldNavItem, event: ReactMouseEvent<HTMLElement>) => void;
  /** Accessible name of the nav landmark. */
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
};

const DEFAULT_ITEMS: UnfoldNavItem[] = [
  { label: 'About', description: 'The people and the story behind the studio.', links: [{ label: 'Company', href: '#' }, { label: 'Careers', href: '#' }] },
  { label: 'Projects', description: 'Selected work from the last few years.', links: [{ label: 'Featured', href: '#' }, { label: 'Case studies', href: '#' }] },
  { label: 'Contact', description: 'Say hello, we read everything.', links: [{ label: 'Message', href: '#' }, { label: 'Newsletter', href: '#' }, { label: 'Press', href: '#' }] },
];

const DEFAULT_LOGO = (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 18, fontWeight: 600, letterSpacing: '-0.01em' }}>
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.5 14.300 9.700 20.500 12l-6.200 2.300L12 20.500l-2.300-6.200L3.500 12l6.200-2.300z" />
    </svg>
    Northwind
  </span>
);

const S = {
  root: 'relative z-10 w-full',
  nav: 'absolute inset-x-0 top-0 overflow-hidden rounded-[18px]',
  bar: 'relative flex h-[60px] items-center justify-between px-2',
  toggle: 'flex h-11 cursor-pointer items-center gap-2.5 rounded-[10px] border-0 px-4 font-medium outline-none focus-visible:ring-2 focus-visible:ring-current',
  burger: 'relative block h-3 w-[18px]',
  line: 'absolute left-[2px] h-[2px] w-[14px] rounded-[2px] bg-current transition-[top,rotate] duration-300',
  roll: 'relative block h-5 overflow-hidden text-left',
  word: 'block h-5 leading-5 transition-[translate] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]',
  logo: 'absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center no-underline outline-none focus-visible:ring-2 focus-visible:ring-current [&>img]:h-6 [&>img]:w-auto',
  cta: 'inline-flex h-11 cursor-pointer items-center justify-center rounded-[10px] border-0 px-4 font-semibold no-underline outline-none transition-[filter] hover:brightness-95 focus-visible:ring-2 focus-visible:ring-current',
  body: 'flex flex-col gap-2 px-2 pb-2',
  cards: 'flex gap-2',
  card: 'flex min-w-0 flex-1 flex-col justify-between gap-4 rounded-[10px] p-4',
  title: 'Unfold Nav',
  text: 'm-0 mt-1 text-[13px] leading-[19px] opacity-60',
  links: 'm-0 flex list-none flex-col p-0',
  link: 'group/card-link inline-flex h-[26px] cursor-pointer items-center gap-1.5 rounded-[6px] border-0 bg-transparent p-0 pr-1.5 text-[14px] font-medium no-underline outline-none focus-visible:ring-2 focus-visible:ring-current [@media(pointer:coarse)]:min-h-11',
  arrow: 'relative block size-3.5 overflow-hidden [&>svg]:absolute [&>svg]:inset-0 [&>svg]:size-3.5 [&>svg]:transition-[translate] [&>svg]:duration-300 [&>svg:last-child]:-translate-x-full [&>svg:last-child]:translate-y-full group-hover/card-link:[&>svg:first-child]:translate-x-full group-hover/card-link:[&>svg:first-child]:-translate-y-full group-hover/card-link:[&>svg:last-child]:translate-x-0 group-hover/card-link:[&>svg:last-child]:translate-y-0',
};

const THEMES = {
  dark: { glass: 'rgba(38, 35, 46, 0.72)', solid: 'rgb(30, 27, 37)', edge: 'inset 0 0 0 1px rgba(255,255,255,0.08), 0 20px 44px -16px rgba(0,0,0,0.6)', ink: 'rgb(244, 244, 245)', soft: 'rgba(255, 255, 255, 0.06)', card: 'rgba(255, 255, 255, 0.05)', cardEdge: 'inset 0 0 0 1px rgba(255,255,255,0.06)', accent: 'rgb(244, 244, 245)' },
  light: { glass: 'rgba(255, 255, 255, 0.76)', solid: 'rgb(255, 255, 255)', edge: 'inset 0 0 0 1px rgba(0,0,0,0.08), 0 20px 44px -18px rgba(0,0,0,0.25)', ink: 'rgb(18, 16, 22)', soft: 'rgba(0, 0, 0, 0.05)', card: 'rgba(0, 0, 0, 0.035)', cardEdge: 'inset 0 0 0 1px rgba(0,0,0,0.05)', accent: 'rgb(18, 16, 22)' },
};

const GLASS = 'blur(20px) saturate(1.6)';
const BAR = 60;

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

const ARROW = (
  <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 10 10 4M5 4h5v5" />
  </svg>
);

export function UnfoldNav({
  items = DEFAULT_ITEMS,
  logo = DEFAULT_LOGO,
  logoAlt = 'Logo',
  logoHref = '#',
  ctaLabel = 'Get started',
  ctaHref,
  onCtaClick,
  theme = 'dark',
  surface = 'glass',
  openOn = 'click',
  cardEffect = 'rise',
  stagger = 0.12,
  bounce = 0.2,
  speed = 1,
  cardHeight = 176,
  maxWidth = 800,
  accentColor,
  menuLabel = true,
  intro = true,
  defaultOpen = false,
  open,
  onOpenChange,
  linkComponent = 'a',
  onLinkClick,
  ariaLabel = 'Main',
  className = '',
  style,
}: UnfoldNavProps) {
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(defaultOpen);
  const [height, setHeight] = useState(0);
  const [narrow, setNarrow] = useState(false);
  const [auto, setAuto] = useState('rgb(18, 16, 22)');
  const [still, setStill] = useState(false);
  const isOpen = open ?? own;
  const Link = linkComponent;
  const t = THEMES[theme];
  const accent = accentColor ?? t.accent;
  const pace = Math.max(0.1, speed);

  const setOpen = (next: boolean) => {
    if (next === isOpen) return;
    if (open === undefined) setOwn(next);
    onOpenChange?.(next);
  };

  useEffect(() => {
    setAuto(contrastOn(accent, root.current));
    setStill(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, [accent]);

  useLayoutEffect(() => {
    const el = root.current;
    const content = body.current;
    if (!el || !content) return;
    const measure = () => {
      setNarrow(el.offsetWidth < 560);
      setHeight(content.offsetHeight);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!intro || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    nav.current?.animate([{ clipPath: 'inset(0 50% 0 50% round 18px)', opacity: 0 }, { clipPath: 'inset(0 0 0 0 round 18px)', opacity: 1 }], { duration: 700, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
  }, [intro]);

  useEffect(() => {
    if (!isOpen) return;
    const close = (event: PointerEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key !== 'Escape' : root.current?.contains(event.target as Node)) return;
      if (open === undefined) setOwn(false);
      onOpenChange?.(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [isOpen, open, onOpenChange]);

  const hidden: CSSProperties =
    cardEffect === 'rise'
      ? { opacity: 0, translate: '0 28px' }
      : cardEffect === 'unfold'
        ? { opacity: 0, transform: 'perspective(700px) rotateX(-72deg)' }
        : { opacity: 0, filter: 'blur(10px)' };
  const shown: CSSProperties = cardEffect === 'rise' ? { opacity: 1, translate: '0 0' } : cardEffect === 'unfold' ? { opacity: 1, transform: 'perspective(700px) rotateX(0deg)' } : { opacity: 1, filter: 'blur(0px)' };
  const over = 1 + Math.min(1, Math.max(0, bounce)) * 1.6;
  const ease = `cubic-bezier(0.3, ${over}, 0.5, 1)`;
  const time = still ? 0 : 0.55 / pace;

  const cta = ctaLabel ? (
    ctaHref ? (
      <a className={S.cta} href={ctaHref} style={{ background: accent, color: auto, fontSize: 14, width: narrow ? '100%' : undefined }} onClick={onCtaClick}>
        {ctaLabel}
      </a>
    ) : (
      <button type="button" className={S.cta} style={{ background: accent, color: auto, fontSize: 14, width: narrow ? '100%' : undefined }} onClick={onCtaClick}>
        {ctaLabel}
      </button>
    )
  ) : null;

  return (
    <div ref={root} className={`${S.root} ${className}`} style={{ maxWidth, height: BAR, marginInline: 'auto', ...style }}>
      <nav
        ref={nav}
        aria-label={ariaLabel}
        className={S.nav}
        style={{
          height: isOpen ? BAR + height : BAR,
          transition: `height ${time}s ${isOpen ? ease : 'cubic-bezier(0.4, 0, 0.2, 1)'}`,
          background: surface === 'glass' ? t.glass : t.solid,
          boxShadow: t.edge,
          ...(surface === 'glass' ? { backdropFilter: GLASS, WebkitBackdropFilter: GLASS } : {}),
          color: t.ink,
        }}
        onPointerEnter={(event) => openOn === 'hover' && event.pointerType === 'mouse' && setOpen(true)}
        onPointerLeave={(event) => openOn === 'hover' && event.pointerType === 'mouse' && setOpen(false)}
      >
        <div className={S.bar}>
          <button type="button" className={S.toggle} style={{ background: t.soft, color: 'inherit', fontSize: 14, paddingInline: menuLabel ? 16 : 13 }} aria-label={menuLabel ? undefined : isOpen ? 'Close' : 'Menu'} aria-expanded={isOpen} aria-controls={panelId} onClick={() => setOpen(!isOpen)}>
            <span className={S.burger} aria-hidden="true">
              <span className={S.line} style={{ top: isOpen ? 5 : 2, rotate: isOpen ? '45deg' : '0deg' }} />
              <span className={S.line} style={{ top: isOpen ? 5 : 8, rotate: isOpen ? '-45deg' : '0deg' }} />
            </span>
            {menuLabel ? (
              <span className={S.roll}>
                <span className={S.word} style={{ translate: isOpen ? '0 -100%' : '0 0' }} aria-hidden={isOpen}>
                  Menu
                </span>
                <span className={S.word} style={{ translate: isOpen ? '0 -100%' : '0 0' }} aria-hidden={!isOpen}>
                  Close
                </span>
              </span>
            ) : null}
          </button>
          <a className={S.logo} href={logoHref} aria-label={logoAlt} style={{ color: 'inherit' }} onClick={(event) => logoHref === '#' && event.preventDefault()}>
            {typeof logo === 'string' ? <img src={logo} alt="" /> : logo}
          </a>
          {narrow ? <span /> : cta}
        </div>
        <div ref={body} id={panelId} className={S.body} style={{ visibility: isOpen ? 'visible' : 'hidden', transition: `visibility 0s ${isOpen ? 0 : time}s` }}>
          <div className={S.cards} style={{ flexDirection: narrow ? 'column' : 'row' }}>
            {items.map((item, index) => (
              <div
                key={index}
                className={S.card}
                style={{
                  minHeight: narrow ? undefined : cardHeight,
                  background: item.bgColor ?? t.card,
                  color: item.textColor ?? 'inherit',
                  boxShadow: t.cardEdge,
                  transformOrigin: '50% 0',
                  ...(isOpen ? shown : hidden),
                  transition: still ? 'none' : `opacity ${0.45 / pace}s ease, translate ${0.6 / pace}s ${ease}, transform ${0.6 / pace}s ${ease}, filter ${0.5 / pace}s ease`,
                  transitionDelay: isOpen ? `${(0.08 + index * Math.max(0, stagger)) / pace}s` : '0s',
                }}
              >
                <div>
                  <span className={S.title}>{item.label}</span>
                  {item.description ? <p className={S.text}>{item.description}</p> : null}
                </div>
                <ul className={S.links}>
                  {item.links.map((link, at) => {
                    const inner = (
                      <>
                        <span className={S.arrow}>
                          {ARROW}
                          {ARROW}
                        </span>
                        {link.label}
                      </>
                    );
                    const pick = (event: ReactMouseEvent<HTMLElement>) => {
                      if (link.href === '#') event.preventDefault();
                      onLinkClick?.(link, item, event);
                      setOpen(false);
                    };
                    return (
                      <li key={at}>
                        {link.href !== undefined ? (
                          <Link className={S.link} style={{ color: 'inherit' }} href={link.href} aria-label={link.ariaLabel} onClick={pick}>
                            {inner}
                          </Link>
                        ) : (
                          <button type="button" className={S.link} style={{ color: 'inherit' }} aria-label={link.ariaLabel} onClick={pick}>
                            {inner}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
          {narrow ? cta : null}
        </div>
      </nav>
    </div>
  );
}
