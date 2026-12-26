'use client';

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
  type CSSProperties,
  type RefObject,
} from 'react';
import { cn } from '@/lib/utils';

export type TourTab = {
  label: string;
  content: ReactNode;
  /** How long the tour stays on this tab, in ms. Defaults to the tabs' duration. */
  duration?: number;
};

export type AutoTourOptions = {
  /** The step on screen. */
  index: number;
  /** How many steps there are. */
  count: number;
  /** How long the current step stays before the next, in ms. */
  wait: number;
  /** Moves to the given step. Called by the tour only. */
  onNext: (next: number) => void;
  /** Tour at all. */
  enabled?: boolean;
  /** After the last step start again from the first; off, the tour ends on the last. */
  loop?: boolean;
  /** How much of the element must be visible before the wait runs. */
  threshold?: number;
};

export type AutoTour = {
  /** Still touring: not ended by the visitor, reduced motion or the last step. */
  touring: boolean;
  /** The wait is on hold: a mouse over the element, focus inside it, or it is off screen. */
  paused: boolean;
  /** Ends the tour for good. */
  stop: () => void;
};

const REDUCED = '(prefers-reduced-motion: reduce)';
const subscribeReduced = (onChange: () => void) => {
  const query = window.matchMedia(REDUCED);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/** Steps through a set of views on its own once on screen; a press or key inside ends it for good. */
export function useAutoTour(
  ref: RefObject<HTMLElement | null>,
  { index, count, wait, onNext, enabled = true, loop = true, threshold = 0.4 }: AutoTourOptions,
): AutoTour {
  const reduced = useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
  const [stopped, setStopped] = useState(false);
  const [inView, setInView] = useState(false);
  const [held, setHeld] = useState(false);
  const next = useRef(onNext);
  useEffect(() => {
    next.current = onNext;
  });
  // Time left in the current wait, kept across a pause, and which step it is for.
  const left = useRef(wait);
  const leftFor = useRef(-1);
  const stop = useCallback(() => setStopped(true), []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold });
    io.observe(el);
    const hold = (event: PointerEvent) => event.pointerType === 'mouse' && setHeld(true);
    const release = (event: PointerEvent) => event.pointerType === 'mouse' && setHeld(false);
    const focusIn = () => setHeld(true);
    const focusOut = (event: FocusEvent) => {
      if (!el.contains(event.relatedTarget as Node | null)) setHeld(false);
    };
    el.addEventListener('pointerenter', hold);
    el.addEventListener('pointerleave', release);
    el.addEventListener('pointerdown', stop);
    el.addEventListener('keydown', stop);
    el.addEventListener('focusin', focusIn);
    el.addEventListener('focusout', focusOut);
    return () => {
      io.disconnect();
      el.removeEventListener('pointerenter', hold);
      el.removeEventListener('pointerleave', release);
      el.removeEventListener('pointerdown', stop);
      el.removeEventListener('keydown', stop);
      el.removeEventListener('focusin', focusIn);
      el.removeEventListener('focusout', focusOut);
    };
  }, [ref, threshold, stop]);

  const touring = enabled && !reduced && !stopped && count > 1;
  const paused = held || !inView;

  useEffect(() => {
    if (!touring || paused) return;
    if (leftFor.current !== index) {
      leftFor.current = index;
      left.current = wait;
    }
    const startedAt = Date.now();
    const id = window.setTimeout(() => {
      leftFor.current = -1;
      if (index + 1 < count) next.current(index + 1);
      else if (loop) next.current(0);
      else setStopped(true);
    }, left.current);
    return () => {
      window.clearTimeout(id);
      left.current = Math.max(0, left.current - (Date.now() - startedAt));
    };
  }, [touring, paused, index, wait, count, loop]);

  return { touring, paused, stop };
}

export type TourTabsProps = {
  /** The tabs: `{ label, content, duration? }`, or text written `Label: what the panel says`. */
  tabs?: (string | TourTab)[];
  /** How long the tour stays on each tab, in ms. */
  duration?: number;
  /** Move through the tabs on their own once on screen, until the visitor clicks or presses a key. */
  autoPlay?: boolean;
  /** After the last tab start again from the first; off, the tour ends on the last tab. */
  loop?: boolean;
  /** Tabs in a row above the panel, or in a column beside it. */
  orientation?: 'horizontal' | 'vertical';
  /** The open tab's index, for a controlled tour. */
  value?: number;
  /** Called with the index of the tab that opens, by the tour or the visitor. */
  onValueChange?: (value: number) => void;
  /** The text size in pixels; the tabs and the panel grow with it. */
  fontSize?: number;
  /** The widest it gets, in pixels; it shrinks to fit a narrow container. */
  width?: number;
  /** The panel's least height, in pixels, so the tabs do not jump between short and long panels. */
  height?: number;
  className?: string;
};

const tabOf = (tab: string | TourTab): TourTab => {
  if (typeof tab !== 'string') return tab;
  const colon = tab.indexOf(':');
  return colon > 0 ? { label: tab.slice(0, colon).trim(), content: tab.slice(colon + 1).trim() } : { label: tab, content: '' };
};

/** Tabs that move on by themselves while the open tab's line fills; a click or key press hands over control. */
export function TourTabs({
  tabs: given = [
    'Plan: Sketch the flow and agree on what ships first.',
    'Build: Each piece lands behind a flag and is ready to try out.',
    'Launch: Turn it on for everyone when it feels right.',
  ],
  duration = 4000,
  autoPlay = true,
  loop = true,
  orientation = 'horizontal',
  value,
  onValueChange,
  fontSize = 16,
  width = 640,
  height = 140,
  className,
}: TourTabsProps) {
  const tabs = given.map(tabOf);
  const root = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const fills = useRef<(HTMLSpanElement | null)[]>([]);
  const anim = useRef<Animation | null>(null);
  const id = useId();
  const [own, setOwn] = useState(0);
  const count = tabs.length;
  const index = Math.min(Math.max(value ?? own, 0), Math.max(count - 1, 0));
  const vertical = orientation === 'vertical';

  const select = (next: number) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };

  const wait = tabs[index]?.duration ?? duration;
  const { touring, paused } = useAutoTour(root, { index, count, wait, onNext: select, enabled: autoPlay, loop });

  useEffect(() => {
    const el = fills.current[index];
    if (!touring || !el) return;
    const a = el.animate([{ scale: vertical ? '1 0' : '0 1' }, { scale: '1 1' }], {
      duration: wait,
      easing: 'linear',
      fill: 'forwards',
    });
    anim.current = a;
    return () => {
      a.cancel();
      anim.current = null;
    };
  }, [touring, index, wait, vertical]);

  useEffect(() => {
    const a = anim.current;
    if (!a || a.playState === 'finished') return;
    if (paused) a.pause();
    else a.play();
  }, [paused, touring, index, wait, vertical]);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const forward = vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';
    let next: number | null = null;
    if (event.key === forward) next = (i + 1) % count;
    else if (event.key === back) next = (i - 1 + count) % count;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = count - 1;
    if (next === null) return;
    event.preventDefault();
    select(next);
    buttons.current[next]?.focus();
  };

  const style = {
    '--pk-tour-tabs-size': `${fontSize}px`,
    '--pk-tour-tabs-width': `${width}px`,
    '--pk-tour-tabs-height': `${height}px`,
  } as CSSProperties;

  return (
    <div
      ref={root}
      data-slot="tour-tabs"
      data-orientation={orientation}
      style={style}
      className={cn(
        'w-full max-w-[var(--pk-tour-tabs-width)] text-[length:var(--pk-tour-tabs-size)]',
        vertical && 'grid grid-cols-[auto_minmax(0,1fr)] items-start gap-[1.1em]',
        className,
      )}
    >
      <div
        role="tablist"
        aria-orientation={orientation}
        className={cn(
          'flex',
          vertical ? 'flex-col border-s border-border' : 'overflow-x-auto border-b border-border [scrollbar-width:none]',
        )}
      >
        {tabs.map((tab, i) => {
          const on = i === index;
          return (
            <button
              key={i}
              ref={(el) => {
                buttons.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${i}`}
              aria-selected={on}
              aria-controls={`${id}-panel-${i}`}
              tabIndex={on ? 0 : -1}
              onClick={() => select(i)}
              onKeyDown={(event) => onKeyDown(event, i)}
              className={cn(
                'relative cursor-pointer rounded-md [@media(pointer:coarse)]:min-h-11 px-[0.9em] whitespace-nowrap font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                vertical ? 'h-[2.4em] text-start' : 'h-[2.75em] flex-1',
                on ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {tab.label}
              <span
                aria-hidden
                ref={(el) => {
                  fills.current[i] = el;
                }}
                className={cn(
                  'pointer-events-none absolute bg-foreground',
                  vertical ? 'inset-y-0 -start-px w-0.5 origin-top' : 'inset-x-0 bottom-0 h-0.5 origin-left rtl:origin-right',
                  (!on || touring) && (vertical ? 'scale-y-0' : 'scale-x-0'),
                )}
              />
            </button>
          );
        })}
      </div>
      {tabs.map((tab, i) => (
        <div
          key={i}
          role="tabpanel"
          id={`${id}-panel-${i}`}
          aria-labelledby={`${id}-tab-${i}`}
          hidden={i !== index}
          tabIndex={0}
          className={cn(
            'min-h-[var(--pk-tour-tabs-height)] rounded-[0.75em] border border-border bg-card px-[1.15em] py-[0.95em] leading-relaxed text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring',
            !vertical && 'mt-[0.9em]',
          )}
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
