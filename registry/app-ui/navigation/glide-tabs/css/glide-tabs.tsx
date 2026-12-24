'use client';

import { useCallback, useEffect, useId, useRef, useState, type ElementType, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { ScrollArea } from '@/components/pixikit/scroll-area';
import './glide-tabs.css';

export type GlideTab = {
  /** What `value` and `onValueChange` name the tab by. */
  id: string;
  label: string;
  /** Shown before the label, at the text colour. */
  icon?: ReactNode;
  /** A number shown after the label; it pops when it changes. */
  count?: number;
  /** Makes the tab a link. When every tab has one, the list is a nav of links. */
  href?: string;
  disabled?: boolean;
};

export type GlideTabsProps = {
  /** The tabs, in order. */
  tabs?: GlideTab[];
  /** The open tab's id, when you hold the state. */
  value?: string;
  /** The tab open at first, when the tabs hold the state. */
  defaultValue?: string;
  /** Called with the id of the tab the user opens. */
  onValueChange?: (id: string) => void;
  /** Returns the content of a tab; it slides in from the side the new tab is on. */
  renderPanel?: (id: string) => ReactNode;
  /** `underline` draws a line under the open tab, `pill` a soft fill behind it, `bar` a raised cell in a track. */
  variant?: 'underline' | 'pill' | 'bar';
  /** The height and text size of the tabs. */
  size?: 'sm' | 'md';
  /** Shares the full width between the tabs. */
  fullWidth?: boolean;
  /** Milliseconds the marker takes to glide. */
  duration?: number;
  /** How the marker moves. */
  easing?: 'smooth' | 'spring' | 'linear';
  /** Name for the tab list, read by screen readers. */
  ariaLabel?: string;
  /** What link tabs render as, such as a framework's Link. */
  linkComponent?: ElementType;
  className?: string;
};

const S = {
  root: 'pk-glide-tabs',
  strip: 'pk-glide-tabs__strip',
  line: 'pk-glide-tabs__strip--line',
  fadeStart: 'pk-glide-tabs__strip--fade-start',
  fadeEnd: 'pk-glide-tabs__strip--fade-end',
  view: 'pk-glide-tabs__view',
  list: 'pk-glide-tabs__list',
  mark: 'pk-glide-tabs__mark',
  tab: 'pk-glide-tabs__tab',
  icon: 'pk-glide-tabs__icon',
  count: 'pk-glide-tabs__count',
  panel: 'pk-glide-tabs__panel',
};

const DEFAULT_TABS: GlideTab[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'activity', label: 'Activity', count: 4 },
  { id: 'members', label: 'Members' },
  { id: 'settings', label: 'Settings' },
];

const CURVES = {
  smooth: 'cubic-bezier(0.22, 1, 0.36, 1)',
  spring: 'cubic-bezier(0.34, 1.4, 0.5, 1)',
  linear: 'linear',
};

const LINE = 2;
const FADE = 28;

type Box = { x: number; y: number; w: number; h: number };

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Count({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef(value);
  useEffect(() => {
    if (last.current === value) return;
    last.current = value;
    if (calm()) return;
    ref.current?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], {
      duration: 360,
      easing: CURVES.spring,
    });
  }, [value]);
  return (
    <span ref={ref} className={S.count}>
      {value}
    </span>
  );
}

/** Tabs with a marker that glides to the open one, arrow keys, a strip that scrolls when it is too long, and panels that slide in. */
export function GlideTabs({
  tabs = DEFAULT_TABS,
  value,
  defaultValue,
  onValueChange,
  renderPanel,
  variant = 'underline',
  size = 'md',
  fullWidth = false,
  duration = 320,
  easing = 'smooth',
  ariaLabel = 'Sections',
  linkComponent,
  className,
}: GlideTabsProps) {
  const uid = useId();
  const [inner, setInner] = useState(defaultValue ?? tabs.find((tab) => !tab.disabled)?.id ?? tabs[0]?.id);
  const wanted = value ?? inner;
  const index = Math.max(0, tabs.findIndex((tab) => tab.id === wanted));
  const open = tabs[index]?.id;

  const strip = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLElement>(null);
  const items = useRef<(HTMLElement | null)[]>([]);
  const panel = useRef<HTMLDivElement>(null);
  const lastIndex = useRef(index);
  const [box, setBox] = useState<Box | null>(null);
  const [moving, setMoving] = useState(false);
  const [fade, setFade] = useState({ start: false, end: false });
  const links = tabs.length > 0 && tabs.every((tab) => tab.href);
  const shape = tabs.map((tab) => `${tab.id}:${tab.label}:${tab.count ?? ''}:${tab.icon ? 1 : 0}`).join('\u0001');

  const measure = useCallback(() => {
    const el = items.current[index];
    if (!el) return;
    const line = variant === 'underline';
    const next = {
      x: el.offsetLeft,
      y: line ? el.offsetTop + el.offsetHeight - LINE : el.offsetTop,
      w: el.offsetWidth,
      h: line ? LINE : el.offsetHeight,
    };
    setBox((prev) => (prev && prev.x === next.x && prev.y === next.y && prev.w === next.w && prev.h === next.h ? prev : next));
  }, [index, variant]);

  const edges = useCallback(() => {
    const el = strip.current;
    if (!el) return;
    const start = el.scrollLeft > 1;
    const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setFade((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }, []);

  useEffect(() => {
    measure();
    edges();
    const el = list.current;
    const outer = strip.current;
    if (!el || !outer) return;
    const observer = new ResizeObserver(() => {
      measure();
      edges();
    });
    observer.observe(el);
    observer.observe(outer);
    items.current.forEach((item) => item && observer.observe(item));
    let live = true;
    document.fonts?.ready.then(() => live && measure());
    // The first placement must not animate.
    const frame = requestAnimationFrame(() => setMoving(true));
    return () => {
      live = false;
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [measure, edges, shape, size, fullWidth]);

  // Keep the open tab inside the strip, and bring its panel in from its side.
  useEffect(() => {
    const el = items.current[index];
    const outer = strip.current;
    if (el && outer) {
      const left = el.offsetLeft - FADE;
      const right = el.offsetLeft + el.offsetWidth + FADE;
      const to = left < outer.scrollLeft ? left : right > outer.scrollLeft + outer.clientWidth ? right - outer.clientWidth : null;
      if (to !== null) outer.scrollTo({ left: to, behavior: calm() ? 'auto' : 'smooth' });
    }
    const from = lastIndex.current;
    lastIndex.current = index;
    if (from === index || calm() || !panel.current) return;
    panel.current.animate(
      [
        { opacity: 0, transform: `translateX(${index > from ? 14 : -14}px)` },
        { opacity: 1, transform: 'translateX(0)' },
      ],
      { duration: Math.max(160, duration), easing: CURVES.smooth },
    );
  }, [index, duration]);

  const pick = (id: string) => {
    if (id === open) return;
    if (value === undefined) setInner(id);
    onValueChange?.(id);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    const edge = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : -1;
    if (!step && edge < 0) return;
    event.preventDefault();
    const direction = step || (edge === 0 ? 1 : -1);
    let next = edge >= 0 ? edge : (index + step + tabs.length) % tabs.length;
    for (let tries = 0; tries < tabs.length && tabs[next]?.disabled; tries += 1) {
      next = (next + direction + tabs.length) % tabs.length;
    }
    if (!tabs[next] || tabs[next].disabled) return;
    pick(tabs[next].id);
    items.current[next]?.focus();
  };

  const curve = CURVES[easing];
  const List: ElementType = links ? 'nav' : 'div';
  const Anchor: ElementType = linkComponent ?? 'a';
  const stripClass = [S.strip, variant === 'underline' && S.line, fade.start && S.fadeStart, fade.end && S.fadeEnd].filter(Boolean).join(' ');

  return (
    <div data-slot="glide-tabs" className={[S.root, className].filter(Boolean).join(' ')}>
      <ScrollArea orientation="horizontal" type="scroll" size={4} viewportRef={strip} onScroll={edges} className={stripClass} viewportClassName={S.view}>
        <List
          ref={(node: HTMLElement | null) => {
            list.current = node;
          }}
          role={links ? undefined : 'tablist'}
          aria-label={ariaLabel}
          data-variant={variant}
          onKeyDown={links ? undefined : onKeyDown}
          className={S.list}
        >
          <span
            aria-hidden="true"
            data-variant={variant}
            className={S.mark}
            style={{
              width: box?.w ?? 0,
              height: box?.h ?? 0,
              transform: `translate(${box?.x ?? 0}px, ${box?.y ?? 0}px)`,
              opacity: box ? 1 : 0,
              transition: moving ? `transform ${duration}ms ${curve}, width ${duration}ms ${curve}, height ${duration}ms ${curve}` : 'none',
            }}
          />
          {tabs.map((tab, i) => {
            const inner = (
              <>
                {tab.icon && (
                  <span aria-hidden="true" data-size={size} className={S.icon}>
                    {tab.icon}
                  </span>
                )}
                {tab.label}
                {tab.count !== undefined && <Count value={tab.count} />}
              </>
            );
            const shared = {
              ref: (node: HTMLElement | null) => {
                items.current[i] = node;
              },
              'data-active': i === index,
              'data-variant': variant,
              'data-size': size,
              'data-full': fullWidth,
              className: S.tab,
            };
            if (links) {
              return (
                <Anchor
                  key={tab.id}
                  {...shared}
                  href={tab.disabled ? undefined : tab.href}
                  aria-current={i === index ? 'page' : undefined}
                  aria-disabled={tab.disabled || undefined}
                  tabIndex={tab.disabled ? -1 : undefined}
                  onClick={(event: MouseEvent<HTMLElement>) => {
                    if (tab.disabled) event.preventDefault();
                    else if (!(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button > 0)) pick(tab.id);
                  }}
                >
                  {inner}
                </Anchor>
              );
            }
            return (
              <button
                key={tab.id}
                {...shared}
                type="button"
                role="tab"
                id={`${uid}-tab-${tab.id}`}
                aria-selected={i === index}
                aria-controls={renderPanel ? `${uid}-panel` : undefined}
                tabIndex={i === index ? 0 : -1}
                disabled={tab.disabled}
                onClick={() => pick(tab.id)}
              >
                {inner}
              </button>
            );
          })}
        </List>
      </ScrollArea>
      {renderPanel && open !== undefined && (
        <div
          ref={panel}
          role={links ? undefined : 'tabpanel'}
          id={`${uid}-panel`}
          aria-labelledby={links ? undefined : `${uid}-tab-${open}`}
          tabIndex={links ? undefined : 0}
          className={S.panel}
        >
          {renderPanel(open)}
        </div>
      )}
    </div>
  );
}
