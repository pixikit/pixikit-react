'use client';

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type FocusEvent, type ReactNode } from 'react';
import './pill-header.css';

export type PillHeaderLink = {
  /** The link text. */
  label: string;
  /** Where the link goes. */
  href: string;
  /** Marks the page the visitor is on; the highlight rests under it. */
  current?: boolean;
};

export type PillHeaderAction = {
  /** The button text. */
  label: string;
  /** Where the button goes. */
  href: string;
};

export type PillHeaderProps = {
  /** Replaces the default mark and name at the left. */
  brand?: ReactNode;
  /** Where the brand links to. */
  brandHref?: string;
  /** The links in the middle, left to right. */
  links?: PillHeaderLink[];
  /** The main button at the right. It renders only when set. */
  action?: PillHeaderAction;
  /** The quiet link before the button; it fades out when the pill tightens. */
  secondary?: PillHeaderAction;
  /** Which scroll position the pill follows: the page, or the nearest scrolling ancestor. */
  scrollTarget?: 'window' | 'parent';
  /** Pixels scrolled before the pill tightens. */
  shrinkAt?: number;
  /** Slides the pill out of view on scroll down and back on scroll up. */
  hideOnScroll?: boolean;
  /** Hidden label of the menu button while the menu is closed. */
  menuLabel?: string;
  /** Hidden label of the menu button while the menu is open. */
  closeLabel?: string;
  className?: string;
};

const S = {
  root: 'pk-navigation-pill-header',
  wrap: 'pk-navigation-pill-header__wrap',
  pill: 'pk-navigation-pill-header__pill',
  bar: 'pk-navigation-pill-header__bar',
  brand: 'pk-navigation-pill-header__brand',
  mark: 'pk-navigation-pill-header__mark',
  name: 'pk-navigation-pill-header__name',
  nav: 'pk-navigation-pill-header__nav',
  list: 'pk-navigation-pill-header__list',
  glide: 'pk-navigation-pill-header__glide',
  item: 'pk-navigation-pill-header__item',
  link: 'pk-navigation-pill-header__link',
  actions: 'pk-navigation-pill-header__actions',
  secondary: 'pk-navigation-pill-header__secondary',
  cta: 'pk-navigation-pill-header__cta',
  burger: 'pk-navigation-pill-header__burger',
  top: 'pk-navigation-pill-header__top',
  bottom: 'pk-navigation-pill-header__bottom',
  hidden: 'pk-navigation-pill-header__hidden',
  fold: 'pk-navigation-pill-header__fold',
  inner: 'pk-navigation-pill-header__inner',
  menu: 'pk-navigation-pill-header__menu',
  row: 'pk-navigation-pill-header__row',
  foot: 'pk-navigation-pill-header__foot',
  ghost: 'pk-navigation-pill-header__ghost',
  solid: 'pk-navigation-pill-header__solid',
};

const DEFAULT_LINKS: PillHeaderLink[] = [
  { label: 'Product', href: '#product', current: true },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Customers', href: '#customers' },
  { label: 'Docs', href: '#docs' },
  { label: 'Company', href: '#company' },
];

const DEFAULT_ACTION: PillHeaderAction = { label: 'Create account', href: '#start' };
const DEFAULT_SECONDARY: PillHeaderAction = { label: 'Sign in', href: '#signin' };

const DEFAULT_BRAND = (
  <>
    <svg className={S.mark} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="6" fill="currentColor" />
      <circle cx="12" cy="12" r="3.2" fill="var(--primary-foreground)" />
    </svg>
    <span className={S.name}>Acme</span>
  </>
);

const WIDE = 720;

function scrollParent(from: HTMLElement): HTMLElement | null {
  let node = from.parentElement;
  while (node && node !== document.body && node !== document.documentElement) {
    if (/(auto|scroll|overlay)/.test(getComputedStyle(node).overflowY)) return node;
    node = node.parentElement;
  }
  return null;
}

/** A floating pill header that tightens on scroll, glides a highlight under its links and unfolds a menu from the pill on narrow containers. */
export function PillHeader({
  brand = DEFAULT_BRAND,
  brandHref = '/',
  links = DEFAULT_LINKS,
  action = DEFAULT_ACTION,
  secondary = DEFAULT_SECONDARY,
  scrollTarget = 'window',
  shrinkAt = 24,
  hideOnScroll = false,
  menuLabel = 'Open menu',
  closeLabel = 'Close menu',
  className,
}: PillHeaderProps) {
  const panelId = useId();
  const rootRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const glideRef = useRef<HTMLSpanElement>(null);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const hot = useRef(false);
  const [compact, setCompact] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);

  const restIndex = links.findIndex((link) => link.current);

  const place = useCallback((el: HTMLElement | null) => {
    const glide = glideRef.current;
    if (!glide) return;
    if (!el || el.offsetWidth === 0) {
      glide.dataset.on = 'false';
      return;
    }
    glide.dataset.glide = glide.dataset.on === 'true' ? 'true' : 'false';
    glide.style.setProperty('--x', `${el.offsetLeft}px`);
    glide.style.setProperty('--y', `${el.offsetTop}px`);
    glide.style.setProperty('--w', `${el.offsetWidth}px`);
    glide.style.setProperty('--h', `${el.offsetHeight}px`);
    glide.dataset.on = 'true';
  }, []);

  const rest = useCallback(() => {
    hot.current = false;
    place(restIndex >= 0 ? linkRefs.current[restIndex] : null);
  }, [place, restIndex]);

  const close = useCallback((refocus: boolean) => {
    setOpen(false);
    if (refocus || panelRef.current?.contains(document.activeElement)) buttonRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const observer = new ResizeObserver(() => {
      if (!hot.current) rest();
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, [rest]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new ResizeObserver((entries) => {
      if (entries[0] && entries[0].contentRect.width >= WIDE) setOpen(false);
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const scroller = scrollTarget === 'parent' ? scrollParent(root) : null;
    const target: HTMLElement | Window = scroller ?? window;
    const read = () => (scroller ? scroller.scrollTop : window.scrollY);
    let last = read();
    let isCompact: boolean | null = null;
    let isHidden: boolean | null = null;
    let frame = 0;
    const apply = () => {
      frame = 0;
      const y = read();
      const delta = y - last;
      last = y;
      const nextCompact = y > shrinkAt;
      if (nextCompact !== isCompact) {
        isCompact = nextCompact;
        setCompact(nextCompact);
      }
      let nextHidden = !!isHidden;
      if (!hideOnScroll || !nextCompact) nextHidden = false;
      else if (delta > 2) nextHidden = true;
      else if (delta < -2) nextHidden = false;
      if (nextHidden !== isHidden) {
        isHidden = nextHidden;
        setHidden(nextHidden);
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    target.addEventListener('scroll', onScroll, { passive: true });
    frame = requestAnimationFrame(apply);
    return () => {
      target.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [scrollTarget, shrinkAt, hideOnScroll]);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      panelRef.current?.querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
    });
    const down = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close(false);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close(true);
    };
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('keydown', key);
    };
  }, [open, close]);

  const hover = (el: HTMLElement) => {
    hot.current = true;
    place(el);
  };

  const leave = (event: FocusEvent<HTMLUListElement>) => {
    if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
    rest();
  };

  return (
    <header ref={rootRef} data-slot="navigation-pill-header" className={[S.root, className].filter(Boolean).join(' ')}>
      <div data-compact={compact} data-hidden={hidden} data-open={open} className={S.wrap}>
        <div data-compact={compact} data-open={open} className={S.pill}>
          <div data-compact={compact} className={S.bar}>
            <a href={brandHref} className={S.brand}>
              {brand}
            </a>
            <nav className={S.nav}>
              <span ref={glideRef} aria-hidden="true" data-on="false" data-glide="false" className={S.glide} />
              <ul ref={listRef} className={S.list} onPointerLeave={rest} onBlur={leave}>
                {links.map((link, i) => (
                  <li key={link.href + link.label} className={S.item}>
                    <a
                      ref={(node) => {
                        linkRefs.current[i] = node;
                      }}
                      href={link.href}
                      data-current={link.current ? 'true' : undefined}
                      aria-current={link.current ? 'page' : undefined}
                      className={S.link}
                      onPointerEnter={(event) => hover(event.currentTarget)}
                      onFocus={(event) => hover(event.currentTarget)}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className={S.actions}>
              {secondary && (
                <a href={secondary.href} data-compact={compact} className={S.secondary}>
                  {secondary.label}
                </a>
              )}
              {action && (
                <a href={action.href} className={S.cta}>
                  {action.label}
                </a>
              )}
            </div>
            <button
              ref={buttonRef}
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              className={S.burger}
              onClick={() => (open ? close(true) : setOpen(true))}
            >
              <span className={S.hidden}>{open ? closeLabel : menuLabel}</span>
              <span data-open={open} aria-hidden="true" className={S.top} />
              <span data-open={open} aria-hidden="true" className={S.bottom} />
            </button>
          </div>
          <div id={panelId} ref={panelRef} data-open={open} className={S.fold}>
            <div inert={!open} className={S.inner}>
              <ul className={S.menu}>
                {links.map((link, i) => (
                  <li key={link.href + link.label}>
                    <a
                      href={link.href}
                      data-open={open}
                      data-current={link.current ? 'true' : undefined}
                      aria-current={link.current ? 'page' : undefined}
                      style={{ '--i': i } as CSSProperties}
                      className={S.row}
                      onClick={() => close(false)}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
              {(secondary || action) && (
                <div data-open={open} style={{ '--i': links.length } as CSSProperties} className={S.foot}>
                  {secondary && (
                    <a href={secondary.href} className={S.ghost} onClick={() => close(false)}>
                      {secondary.label}
                    </a>
                  )}
                  {action && (
                    <a href={action.href} className={S.solid} onClick={() => close(false)}>
                      {action.label}
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
