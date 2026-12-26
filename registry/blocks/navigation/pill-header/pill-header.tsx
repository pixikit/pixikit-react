'use client';

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type FocusEvent, type ReactNode } from 'react';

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
  root: '@container sticky top-3 z-40 mt-3 box-border w-full px-3',
  wrap: 'mx-auto w-full max-w-5xl transition-[max-width,transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] data-[compact=true]:max-w-[46rem] data-[hidden=true]:data-[open=false]:not-focus-within:pointer-events-none data-[hidden=true]:data-[open=false]:not-focus-within:[transform:translateY(calc(-100%-1.5rem))] data-[hidden=true]:data-[open=false]:not-focus-within:opacity-0 motion-reduce:transition-none',
  pill: 'overflow-hidden rounded-[1.75rem] border border-solid border-[var(--border)] bg-[color-mix(in_oklab,var(--card)_80%,transparent)] shadow-[0_6px_20px_-12px_rgb(0_0_0/0.2)] [backdrop-filter:blur(16px)_saturate(1.4)] transition-[border-radius,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] data-[compact=true]:shadow-[0_16px_36px_-14px_rgb(0_0_0/0.45)] data-[open=true]:rounded-[1.25rem] motion-reduce:transition-none',
  bar: 'box-border flex h-14 items-center justify-between gap-3 pl-4 pr-2 transition-[height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] data-[compact=true]:h-12 @min-[45rem]:grid @min-[45rem]:grid-cols-[1fr_auto_1fr] motion-reduce:transition-none',
  brand: 'flex min-w-0 items-center gap-2 justify-self-start rounded-full text-[0.95rem] font-semibold tracking-tight text-[color:var(--foreground)] no-underline outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
  mark: 'size-5 shrink-0 text-[color:var(--primary)]',
  name: 'truncate',
  nav: 'relative hidden @min-[45rem]:block',
  list: 'm-0 flex list-none items-center gap-0.5 p-0',
  glide: 'pointer-events-none absolute left-0 top-0 rounded-full bg-[var(--muted)] opacity-0 [height:var(--h,0px)] [transform:translate(var(--x,0px),var(--y,0px))] [transition:opacity_160ms_ease] [width:var(--w,0px)] data-[on=true]:opacity-100 data-[glide=true]:[transition:opacity_160ms_ease,transform_380ms_cubic-bezier(0.22,1,0.36,1),width_380ms_cubic-bezier(0.22,1,0.36,1),height_380ms_cubic-bezier(0.22,1,0.36,1)] motion-reduce:[transition:none]',
  item: 'contents',
  link: 'relative z-[1] inline-flex h-8 items-center whitespace-nowrap rounded-full px-3 text-sm font-medium text-[color:var(--muted-foreground)] no-underline outline-none transition-colors duration-150 hover:text-[color:var(--foreground)] focus-visible:text-[color:var(--foreground)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[current=true]:text-[color:var(--foreground)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  actions: 'hidden items-center gap-1.5 justify-self-end @min-[45rem]:flex',
  secondary: 'inline-flex h-8 max-w-40 items-center overflow-hidden whitespace-nowrap rounded-full px-3 text-sm font-medium text-[color:var(--muted-foreground)] no-underline outline-none transition-[opacity,max-width,padding,color,visibility] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-[color:var(--foreground)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[compact=true]:invisible data-[compact=true]:max-w-0 data-[compact=true]:px-0 data-[compact=true]:opacity-0 motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  cta: 'inline-flex h-8 items-center whitespace-nowrap rounded-full bg-[var(--primary)] px-4 text-sm font-medium text-[color:var(--primary-foreground)] no-underline outline-none transition-opacity duration-150 hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  burger: 'relative inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-solid border-[var(--border)] bg-transparent p-0 text-[color:var(--foreground)] outline-none transition-colors duration-150 hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] @min-[45rem]:hidden motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11',
  top: 'absolute left-1/2 top-1/2 -ml-2 -mt-px h-0.5 w-4 rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] [transform:translateY(-3px)] data-[open=true]:[transform:rotate(45deg)] motion-reduce:transition-none',
  bottom: 'absolute left-1/2 top-1/2 -ml-2 -mt-px h-0.5 w-4 rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] [transform:translateY(3px)] data-[open=true]:[transform:rotate(-45deg)] motion-reduce:transition-none',
  hidden: 'sr-only',
  fold: 'grid grid-rows-[0fr] transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] data-[open=true]:grid-rows-[1fr] @min-[45rem]:hidden motion-reduce:transition-none',
  inner: 'min-h-0 overflow-hidden',
  menu: 'm-0 flex list-none flex-col gap-0.5 p-0 px-2 pt-1',
  row: 'flex h-11 items-center rounded-xl px-3 text-sm font-medium text-[color:var(--foreground)] no-underline opacity-0 outline-none [transform:translateY(-6px)] [transition-property:opacity,transform,background-color] [transition-duration:300ms] [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:bg-[var(--muted)] focus-visible:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[current=true]:bg-[var(--muted)] data-[open=true]:opacity-100 data-[open=true]:[transform:none] data-[open=true]:[transition-delay:calc(var(--i)*45ms+120ms),calc(var(--i)*45ms+120ms),0ms] motion-reduce:[transition:none]',
  foot: 'flex gap-2 px-2 pb-2 pt-2 opacity-0 transition-opacity duration-300 data-[open=true]:opacity-100 data-[open=true]:[transition-delay:calc(var(--i)*45ms+120ms)] motion-reduce:transition-none',
  ghost: 'inline-flex h-10 flex-1 items-center justify-center rounded-full border border-solid border-[var(--border)] px-4 text-sm font-medium text-[color:var(--foreground)] no-underline outline-none transition-colors duration-150 hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  solid: 'inline-flex h-10 flex-1 items-center justify-center rounded-full bg-[var(--primary)] px-4 text-sm font-medium text-[color:var(--primary-foreground)] no-underline outline-none transition-opacity duration-150 hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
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
