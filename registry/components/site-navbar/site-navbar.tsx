'use client';

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type ElementType, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { ScrollArea } from '@/components/pixikit/scroll-area';

export type SiteNavbarLink = {
  label: string;
  href?: string;
  /** A small icon before the label. */
  icon?: ReactNode;
  /** A quieter line under the label. */
  description?: string;
};

export type SiteNavbarItem = {
  label: string;
  /** Where the link goes. Leave out on an item with children. */
  href?: string;
  /** Small tag after the label. */
  badge?: string;
  /** Links shown in a dropdown under this item. */
  children?: SiteNavbarLink[];
};

export type SiteNavbarProps = {
  /** The brand at the left: a name, or a mark and a name. */
  brand?: ReactNode;
  /** Where the brand links to. */
  brandHref?: string;
  /** Small tag beside the brand. Leave empty for none. */
  badge?: string;
  /** The links. A sample set shows when left out. */
  items?: SiteNavbarItem[];
  /** What the links render as, such as a framework's Link. Plain clicks then navigate through it, and `onNavigate` is still called. */
  linkComponent?: ElementType;
  /** Label of the current page, when you hold it. */
  active?: string;
  /** Label of the current page at first. */
  defaultActive?: string;
  /** Called with the label of a clicked link. */
  onNavigate?: (label: string) => void;
  /** Text of the filled button at the right. Leave empty for none. */
  primaryLabel?: string;
  primaryHref?: string;
  /** Text of the outlined button at the right. Leave empty for none. */
  secondaryLabel?: string;
  secondaryHref?: string;
  /** Your own buttons at the right; replaces the two built-in ones. */
  actions?: ReactNode;
  /** Bar height, in px. */
  height?: number;
  /** How the bar is placed in the page. */
  position?: 'static' | 'sticky' | 'fixed';
  /** Where the links sit between the brand and the buttons. */
  navAlign?: 'start' | 'center' | 'end';
  /** Bar fill. */
  backgroundColor?: string;
  /** Blur of the page under the bar, in px. Needs a see-through fill. */
  blur?: number;
  /** Colour of the hairline under the bar and of the outlines. */
  borderColor?: string;
  /** Text colour. */
  textColor?: string;
  /** Opacity of links that are not current or hovered. */
  inactiveOpacity?: number;
  /** Link size, in px. */
  fontSize?: number;
  /** Space left and right of each link, in px. */
  itemPaddingX?: number;
  /** Thickness of the marker under the current link, in px. */
  markerHeight?: number;
  /** Marker colour. */
  markerColor?: string;
  /** Seconds the marker takes to slide. */
  duration?: number;
  /** What opens a dropdown. Click and the keyboard always work. */
  dropdownTrigger?: 'hover' | 'click';
  /** Dropdown width, in px. */
  dropdownWidth?: number;
  /** Dropdown corner radius, in px. */
  dropdownRadius?: number;
  /** Seconds a dropdown waits before closing after the pointer leaves. */
  closeDelay?: number;
  /** Bar width under which the links fold into a menu button, in px. */
  mobileBreakpoint?: number;
  /** Screen reader text of the menu button. */
  menuLabel?: string;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'top-0 z-40 block w-full border-0 border-b border-solid',
  bar: 'grid h-full grid-cols-[auto_1fr_auto] items-stretch',
  brand: 'flex items-center gap-2 pl-5 pr-3 text-lg font-bold leading-none text-inherit no-underline outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)]',
  badge: 'rounded-md bg-[var(--pk-sn-text)] px-[5px] py-0.5 text-[12px] font-semibold uppercase leading-none text-[color:var(--pk-sn-bg)]',
  nav: 'relative flex min-w-0 items-stretch data-[align=center]:justify-self-center data-[align=end]:justify-self-end data-[align=start]:justify-self-start',
  group: 'relative flex items-stretch',
  link: 'relative flex cursor-pointer items-center gap-1.5 whitespace-nowrap border-0 bg-transparent pb-1 pt-0 font-[inherit] leading-none text-inherit no-underline opacity-[var(--pk-sn-dim)] outline-none transition-opacity duration-300 hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)] data-[on=true]:opacity-100 motion-reduce:transition-none [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:inset-x-0 [@media(pointer:coarse)]:after:top-1/2 [@media(pointer:coarse)]:after:h-11 [@media(pointer:coarse)]:after:-translate-y-1/2 [@media(pointer:coarse)]:after:content-[""]',
  tag: 'rounded-md bg-[var(--pk-sn-text)] px-1.5 py-0.5 text-[12px] font-semibold leading-none text-[color:var(--pk-sn-bg)]',
  caret: 'transition-transform duration-300 data-[open=true]:rotate-180 motion-reduce:transition-none',
  hint: 'pointer-events-none absolute -bottom-px h-0.5 rounded-full bg-[var(--pk-sn-text)] opacity-0 transition-opacity duration-300 data-[open=true]:opacity-30',
  marker: 'pointer-events-none absolute -bottom-px left-0 rounded-full motion-reduce:transition-none',
  drop: 'invisible absolute left-1/2 top-full z-10 -translate-x-1/2 opacity-0 [transition:opacity_350ms_cubic-bezier(0.16,1,0.3,1),transform_350ms_cubic-bezier(0.16,1,0.3,1),visibility_0s_350ms] data-[open=true]:visible data-[open=true]:opacity-100 data-[open=true]:[transition:opacity_350ms_cubic-bezier(0.16,1,0.3,1),transform_350ms_cubic-bezier(0.16,1,0.3,1),visibility_0s] motion-reduce:[transition:none]',
  panel: 'flex flex-col border-2 border-solid bg-[color-mix(in_srgb,var(--pk-sn-bg)_80%,transparent)] py-2.5 backdrop-blur-[10px]',
  glyph: 'inline-flex size-5 shrink-0 items-center justify-center [&>svg]:size-full',
  words: 'flex min-w-0 flex-col gap-0.5',
  note: 'text-[0.8em] leading-snug opacity-70',
  sub: 'flex h-10 items-center whitespace-nowrap px-5 data-[rich=true]:h-auto data-[rich=true]:min-h-10 data-[rich=true]:items-start data-[rich=true]:gap-3 data-[rich=true]:whitespace-normal data-[rich=true]:py-2 text-inherit no-underline opacity-[var(--pk-sn-dim)] outline-none transition-opacity duration-300 hover:opacity-100 focus-visible:opacity-100 motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:data-[rich=true]:min-h-11',
  actions: 'flex items-center gap-1.5 pr-5',
  primary: 'inline-flex h-[46px] cursor-pointer items-center justify-center whitespace-nowrap rounded-[25px] border-0 bg-[var(--pk-sn-text)] px-[25px] text-[15px] leading-none text-[color:var(--pk-sn-bg)] no-underline outline-none transition-[opacity,transform] duration-300 hover:opacity-85 focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 active:scale-[0.97] motion-reduce:transition-none',
  secondary: 'inline-flex h-[46px] cursor-pointer items-center justify-center whitespace-nowrap rounded-[25px] border-2 border-solid border-[var(--pk-sn-line)] bg-transparent px-[25px] text-[15px] leading-none text-inherit no-underline outline-none transition-[border-color,transform] duration-300 hover:border-[var(--pk-sn-text)] focus-visible:border-[var(--pk-sn-text)] active:scale-[0.97] motion-reduce:transition-none',
  burger: 'flex cursor-pointer flex-col items-center justify-center gap-[3px] border-0 bg-transparent p-0 text-inherit outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)]',
  line: 'block h-0.5 rounded-full bg-current transition-[transform,opacity] duration-300 motion-reduce:transition-none',
  menu: 'absolute inset-x-0 top-full flex flex-col border-0 border-b border-solid',
  menuView: 'flex flex-col p-[15px]',
  row: 'flex gap-1.5 py-2.5 [&>*]:flex-1',
  mlink: 'flex min-h-[60px] w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border-0 bg-transparent px-5 text-left font-[inherit] text-inherit no-underline outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)] data-[on=true]:bg-[var(--muted)] data-[rich=true]:justify-start data-[rich=true]:gap-3',
  fold: 'grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none',
  inner: 'min-h-0 overflow-hidden pl-4',
  plus: 'relative size-3 shrink-0 before:absolute before:left-0 before:top-1/2 before:h-0.5 before:w-full before:-translate-y-1/2 before:rounded-full before:bg-current after:absolute after:left-1/2 after:top-0 after:h-full after:w-0.5 after:-translate-x-1/2 after:rounded-full after:bg-current after:transition-transform after:duration-300 data-[open=true]:after:rotate-90 motion-reduce:after:transition-none',
};

const SAMPLE: SiteNavbarItem[] = [
  { label: 'Home', href: '#home' },
  { label: 'Library', href: '#library', badge: 'New' },
  { label: 'Pricing', href: '#pricing' },
  {
    label: 'Plugins',
    children: [
      { label: 'Design tool', href: '#design-tool' },
      { label: 'Code editor', href: '#code-editor' },
      { label: 'Desktop app', href: '#desktop-app' },
    ],
  },
];

/** A site header: brand, links with a sliding marker under the current one, hover dropdowns, two buttons and a folding menu on narrow widths. */
export function SiteNavbar({
  brand = 'Northwind',
  brandHref = '#',
  badge = 'Beta',
  items = SAMPLE,
  linkComponent,
  active,
  defaultActive,
  onNavigate,
  primaryLabel = 'Join us',
  primaryHref = '#join',
  secondaryLabel = 'Sign in',
  secondaryHref = '#sign-in',
  actions,
  height = 64,
  position = 'sticky',
  navAlign = 'start',
  backgroundColor = 'var(--background)',
  blur = 0,
  borderColor = 'var(--border)',
  textColor = 'var(--foreground)',
  inactiveOpacity = 0.5,
  fontSize = 16,
  itemPaddingX = 20,
  markerHeight = 2,
  markerColor = 'var(--foreground)',
  duration = 0.3,
  dropdownTrigger = 'hover',
  dropdownWidth = 150,
  dropdownRadius = 20,
  closeDelay = 0.15,
  mobileBreakpoint = 720,
  menuLabel = 'Menu',
  className = '',
  style,
}: SiteNavbarProps) {
  const id = useId();
  const Anchor: ElementType = linkComponent ?? 'a';
  const [inner, setInner] = useState(defaultActive ?? items[0]?.label ?? '');
  const current = active ?? inner;
  const [openDrop, setOpenDrop] = useState(-1);
  const [compact, setCompact] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [folded, setFolded] = useState(-1);
  const [mark, setMark] = useState<{ x: number; w: number } | null>(null);
  const [moving, setMoving] = useState(false);
  const root = useRef<HTMLElement>(null);
  const links = useRef<(HTMLElement | null)[]>([]);
  const timer = useRef(0);
  const wanted = useRef(-1);
  const activeIndex = items.findIndex((item) => item.label === current || item.children?.some((child) => child.label === current));
  const labels = items.map((item) => item.label).join('\u0001');

  // Layout units, so the marker stays right under a scaled ancestor.
  const measure = useCallback(() => {
    const el = root.current;
    if (el) setCompact(el.offsetWidth < mobileBreakpoint);
    const link = links.current[activeIndex];
    if (!link) {
      setMark(null);
      return;
    }
    const next = { x: link.offsetLeft + itemPaddingX - 2, w: Math.max(0, link.offsetWidth - itemPaddingX * 2 + 4) };
    setMark((prev) => (prev && prev.x === next.x && prev.w === next.w ? prev : next));
  }, [activeIndex, itemPaddingX, mobileBreakpoint]);

  useEffect(() => {
    measure();
    const el = root.current;
    if (!el) return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    let live = true;
    document.fonts?.ready.then(() => live && measure());
    const frame = requestAnimationFrame(() => setMoving(true));
    return () => {
      live = false;
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [measure, labels, fontSize, compact]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Focus the item an arrow key asked for once its dropdown is open.
  useEffect(() => {
    if (openDrop < 0 || wanted.current < 0) return;
    const subs = links.current[openDrop]?.parentElement?.querySelectorAll<HTMLElement>('[data-sub]');
    subs?.[wanted.current]?.focus();
    wanted.current = -1;
  }, [openDrop]);

  const go = (label: string, href: string | undefined, event: MouseEvent<HTMLElement>) => {
    if (!href) event.preventDefault();
    if (active === undefined) setInner(label);
    onNavigate?.(label);
    setOpenDrop(-1);
    setMenuOpen(false);
  };

  const hover = (index: number, enter: boolean) => {
    if (dropdownTrigger !== 'hover') return;
    window.clearTimeout(timer.current);
    if (enter) setOpenDrop(index);
    else timer.current = window.setTimeout(() => setOpenDrop((open) => (open === index ? -1 : open)), closeDelay * 1000);
  };

  // Arrow keys walk the open dropdown; Escape closes it and returns to its button.
  const onDropKey = (index: number, event: KeyboardEvent<HTMLDivElement>) => {
    const group = event.currentTarget;
    const subs = [...group.querySelectorAll<HTMLElement>('[data-sub]')];
    const at = subs.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'Escape') {
      setOpenDrop(-1);
      group.querySelector<HTMLElement>('button')?.focus();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const next = at < 0 ? (step > 0 ? 0 : subs.length - 1) : (at + step + subs.length) % subs.length;
      if (openDrop === index) subs[next]?.focus();
      else {
        wanted.current = next;
        setOpenDrop(index);
      }
    }
  };

  const childBody = (child: SiteNavbarLink) =>
    child.icon || child.description ? (
      <>
        {child.icon && (
          <span aria-hidden="true" className={S.glyph}>
            {child.icon}
          </span>
        )}
        <span className={S.words}>
          <span>{child.label}</span>
          {child.description && <span className={S.note}>{child.description}</span>}
        </span>
      </>
    ) : (
      child.label
    );

  const linkStyle = { padding: `0 ${itemPaddingX}px 4px`, fontSize };
  const buttons = actions ?? (
    <>
      {primaryLabel && (
        <Anchor href={primaryHref} className={S.primary}>
          {primaryLabel}
        </Anchor>
      )}
      {secondaryLabel && (
        <Anchor href={secondaryHref} className={S.secondary}>
          {secondaryLabel}
        </Anchor>
      )}
    </>
  );

  return (
    <header
      ref={root}
      className={[S.root, className].filter(Boolean).join(' ')}
      style={
        {
          position: position === 'static' ? 'relative' : position,
          height,
          color: textColor,
          backgroundColor,
          borderColor,
          backdropFilter: blur ? `blur(${blur}px)` : undefined,
          WebkitBackdropFilter: blur ? `blur(${blur}px)` : undefined,
          '--pk-sn-text': textColor,
          '--pk-sn-bg': backgroundColor === 'transparent' ? 'var(--background)' : backgroundColor,
          '--pk-sn-line': borderColor,
          '--pk-sn-dim': inactiveOpacity,
          ...style,
        } as CSSProperties
      }
    >
      <div className={S.bar}>
        <Anchor href={brandHref} className={S.brand}>
          {brand}
          {badge && <span className={S.badge}>{badge}</span>}
        </Anchor>
        {compact ? (
          <span />
        ) : (
          <nav aria-label="Main" data-align={navAlign} className={S.nav}>
            {items.map((item, index) =>
              item.children?.length ? (
                <div
                  key={item.label}
                  className={S.group}
                  onPointerEnter={(event) => event.pointerType !== 'touch' && hover(index, true)}
                  onPointerLeave={(event) => event.pointerType !== 'touch' && hover(index, false)}
                  onKeyDown={(event) => onDropKey(index, event)}
                  onBlur={(event) => !event.currentTarget.contains(event.relatedTarget as Node | null) && setOpenDrop((open) => (open === index ? -1 : open))}
                >
                  <button
                    ref={(node: HTMLElement | null) => {
                      links.current[index] = node;
                    }}
                    type="button"
                    aria-haspopup="true"
                    aria-expanded={openDrop === index}
                    aria-controls={`${id}-d${index}`}
                    data-on={index === activeIndex || openDrop === index}
                    onClick={() => setOpenDrop((open) => (open === index ? -1 : index))}
                    className={S.link}
                    style={linkStyle}
                  >
                    {item.label}
                    {item.badge && <span className={S.tag}>{item.badge}</span>}
                    <svg data-open={openDrop === index} className={S.caret} viewBox="0 0 10 10" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M2 3.500l3 3 3-3" />
                    </svg>
                    <span aria-hidden="true" data-open={openDrop === index && index !== activeIndex} className={S.hint} style={{ left: itemPaddingX, right: itemPaddingX }} />
                  </button>
                  <div id={`${id}-d${index}`} data-open={openDrop === index} className={S.drop} style={{ paddingTop: 10, width: dropdownWidth, transform: openDrop === index ? 'translateY(0px)' : 'translateY(-20px)' }}>
                    <div className={S.panel} style={{ borderRadius: dropdownRadius, borderColor, fontSize }}>
                      {item.children.map((child) => (
                        <Anchor
                          key={child.label}
                          data-sub=""
                          href={child.href ?? '#'}
                          tabIndex={openDrop === index ? 0 : -1}
                          aria-current={child.label === current ? 'page' : undefined}
                          data-rich={Boolean(child.icon || child.description)}
                          onClick={(event: MouseEvent<HTMLElement>) => go(child.label, child.href, event)}
                          className={S.sub}
                        >
                          {childBody(child)}
                        </Anchor>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <Anchor
                  key={item.label}
                  ref={(node: HTMLElement | null) => {
                    links.current[index] = node;
                  }}
                  href={item.href ?? '#'}
                  aria-current={index === activeIndex ? 'page' : undefined}
                  data-on={index === activeIndex}
                  onClick={(event: MouseEvent<HTMLElement>) => go(item.label, item.href, event)}
                  className={S.link}
                  style={linkStyle}
                >
                  {item.label}
                  {item.badge && <span className={S.tag}>{item.badge}</span>}
                </Anchor>
              ),
            )}
            <span
              aria-hidden="true"
              className={S.marker}
              style={{
                height: markerHeight,
                width: mark?.w ?? 0,
                transform: `translateX(${mark?.x ?? 0}px)`,
                opacity: mark ? 1 : 0,
                backgroundColor: markerColor,
                transition: moving ? `transform ${duration}s ease, width ${duration}s ease, opacity ${duration}s ease` : 'none',
              }}
            />
          </nav>
        )}
        <div className={S.actions} style={{ paddingRight: compact ? 0 : undefined }}>
          {compact ? (
            <button
              type="button"
              aria-label={menuLabel}
              aria-expanded={menuOpen}
              aria-controls={`${id}-menu`}
              onClick={() => setMenuOpen((open) => !open)}
              className={S.burger}
              style={{ width: height, height }}
            >
              <span className={S.line} style={{ width: 19, transform: menuOpen ? 'translateY(5px) rotate(45deg)' : 'translateX(-3px)' }} />
              <span className={S.line} style={{ width: 25, opacity: menuOpen ? 0 : 1 }} />
              <span className={S.line} style={{ width: 19, transform: menuOpen ? 'translateY(-5px) rotate(-45deg)' : 'translateX(3px)' }} />
            </button>
          ) : (
            buttons
          )}
        </div>
      </div>
      {compact && menuOpen && (
        <div id={`${id}-menu`} className={S.menu} style={{ backgroundColor: 'var(--pk-sn-bg)', borderColor, maxHeight: `calc(100dvh - ${height}px)`, fontSize }}>
          <ScrollArea viewportClassName={S.menuView}>
            <div className={S.row}>{buttons}</div>
            <nav aria-label="Main">
              {items.map((item, index) =>
                item.children?.length ? (
                  <div key={item.label}>
                    <button type="button" aria-expanded={folded === index} onClick={() => setFolded((open) => (open === index ? -1 : index))} className={S.mlink}>
                      {item.label}
                      <span aria-hidden="true" data-open={folded === index} className={S.plus} />
                    </button>
                    <div className={S.fold} style={{ gridTemplateRows: folded === index ? '1fr' : '0fr' }}>
                      <div className={S.inner} style={{ visibility: folded === index ? 'visible' : 'hidden' }}>
                        {item.children.map((child) => (
                          <Anchor
                            key={child.label}
                            href={child.href ?? '#'}
                            data-on={child.label === current}
                            data-rich={Boolean(child.icon || child.description)}
                            onClick={(event: MouseEvent<HTMLElement>) => go(child.label, child.href, event)}
                            className={S.mlink}
                          >
                            {childBody(child)}
                          </Anchor>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <Anchor
                    key={item.label}
                    href={item.href ?? '#'}
                    aria-current={index === activeIndex ? 'page' : undefined}
                    data-on={index === activeIndex}
                    onClick={(event: MouseEvent<HTMLElement>) => go(item.label, item.href, event)}
                    className={S.mlink}
                  >
                    <span>{item.label}</span>
                    {item.badge && <span className={S.tag}>{item.badge}</span>}
                  </Anchor>
                ),
              )}
            </nav>
          </ScrollArea>
        </div>
      )}
    </header>
  );
}
