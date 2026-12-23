'use client';

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ScrollArea } from '@/components/pixikit/scroll-area';

export type GlideTab = {
  /** What `value` and `onValueChange` name the tab by. */
  id: string;
  label: string;
  /** A number shown after the label; it pops when it changes. */
  count?: number;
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
  className?: string;
};

const S = {
  root: 'flex w-full min-w-0 flex-col',
  strip: 'relative',
  line: 'shadow-[inset_0_-1px_0_var(--border)]',
  fadeStart: '[--fl:28px]',
  fadeEnd: '[--fr:28px]',
  view: '[mask-image:linear-gradient(to_right,transparent,#000_var(--fl,0px),#000_calc(100%-var(--fr,0px)),transparent)]',
  list: 'relative inline-flex min-w-full items-stretch align-top data-[variant=underline]:gap-6 data-[variant=pill]:gap-1 data-[variant=bar]:gap-1 data-[variant=bar]:rounded-xl data-[variant=bar]:bg-[var(--muted)] data-[variant=bar]:p-1',
  mark: 'pointer-events-none absolute left-0 top-0 data-[variant=underline]:rounded-full data-[variant=underline]:bg-[var(--foreground)] data-[variant=pill]:rounded-full data-[variant=pill]:bg-[var(--muted)] data-[variant=bar]:rounded-lg data-[variant=bar]:bg-[var(--background)] data-[variant=bar]:shadow-[0_1px_2px_rgb(0_0_0/0.08),0_0_0_1px_var(--border)] motion-reduce:!transition-none',
  tab: 'relative z-[1] inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap border-0 bg-transparent font-[inherit] font-medium text-[color:var(--muted-foreground)] outline-none transition-colors duration-200 hover:text-[color:var(--foreground)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-[color:var(--muted-foreground)] data-[active=true]:text-[color:var(--foreground)] data-[size=sm]:h-8 data-[size=sm]:text-xs data-[size=md]:h-10 data-[size=md]:text-sm data-[variant=underline]:rounded-sm data-[variant=underline]:px-0.5 data-[variant=pill]:rounded-full data-[variant=pill]:px-3.5 data-[variant=bar]:rounded-lg data-[variant=bar]:px-3.5 data-[full=true]:flex-1 motion-reduce:transition-none',
  count:
    'inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-solid border-[var(--border)] bg-[var(--background)] px-1.5 text-[11px] leading-none tabular-nums text-[color:var(--muted-foreground)]',
  panel: 'rounded-md pt-4 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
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
  className,
}: GlideTabsProps) {
  const uid = useId();
  const [inner, setInner] = useState(defaultValue ?? tabs.find((tab) => !tab.disabled)?.id ?? tabs[0]?.id);
  const wanted = value ?? inner;
  const index = Math.max(0, tabs.findIndex((tab) => tab.id === wanted));
  const open = tabs[index]?.id;

  const strip = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const panel = useRef<HTMLDivElement>(null);
  const lastIndex = useRef(index);
  const [box, setBox] = useState<Box | null>(null);
  const [moving, setMoving] = useState(false);
  const [fade, setFade] = useState({ start: false, end: false });
  const shape = tabs.map((tab) => `${tab.id}:${tab.label}:${tab.count ?? ''}`).join('\u0001');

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

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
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
  const stripClass = [S.strip, variant === 'underline' && S.line, fade.start && S.fadeStart, fade.end && S.fadeEnd].filter(Boolean).join(' ');

  return (
    <div data-slot="glide-tabs" className={[S.root, className].filter(Boolean).join(' ')}>
      <ScrollArea orientation="horizontal" type="scroll" size={4} viewportRef={strip} onScroll={edges} className={stripClass} viewportClassName={S.view}>
        <div
          ref={list}
          role="tablist"
          aria-label={ariaLabel}
          data-variant={variant}
          onKeyDown={onKeyDown}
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
          {tabs.map((tab, i) => (
            <button
              key={tab.id}
              ref={(node) => {
                items.current[i] = node;
              }}
              type="button"
              role="tab"
              id={`${uid}-tab-${tab.id}`}
              aria-selected={i === index}
              aria-controls={renderPanel ? `${uid}-panel` : undefined}
              tabIndex={i === index ? 0 : -1}
              disabled={tab.disabled}
              data-active={i === index}
              data-variant={variant}
              data-size={size}
              data-full={fullWidth}
              onClick={() => pick(tab.id)}
              className={S.tab}
            >
              {tab.label}
              {tab.count !== undefined && <Count value={tab.count} />}
            </button>
          ))}
        </div>
      </ScrollArea>
      {renderPanel && open !== undefined && (
        <div
          ref={panel}
          role="tabpanel"
          id={`${uid}-panel`}
          aria-labelledby={`${uid}-tab-${open}`}
          tabIndex={0}
          className={S.panel}
        >
          {renderPanel(open)}
        </div>
      )}
    </div>
  );
}
