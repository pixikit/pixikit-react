'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/pixikit/scroll-area';

export type LiveListItem = {
  id?: string | number;
  icon?: ReactNode;
  image?: string;
  title: string;
  description?: string;
  meta?: string;
};

export type LiveListProps = {
  /** The rows. Strings become plain rows; objects can add an icon or image, a description and a label on the right. */
  items?: (string | LiveListItem)[];
  /** Called when a row is clicked, or when Enter is pressed on the selected row. */
  onItemSelect?: (item: string | LiveListItem, index: number) => void;
  /** Renders your own content inside each row instead of the built-in layout. */
  renderItem?: (item: string | LiveListItem, index: number, selected: boolean) => ReactNode;
  /** The row that starts selected; -1 for none. */
  initialSelectedIndex?: number;
  /** Moves the selection to the row under the cursor. */
  selectOnHover?: boolean;
  /** Arrow keys, Home and End move the selection while the list is hovered or focused. */
  enableArrowNavigation?: boolean;
  /** Wraps keyboard navigation from the last row back to the first. */
  loop?: boolean;
  /** How rows animate in as they scroll into view. */
  animation?: 'pop' | 'slide' | 'fade' | 'none';
  /** Animates each row only the first time it appears. */
  animateOnce?: boolean;
  /** Delay between rows when the list first appears, in seconds. */
  stagger?: number;
  /** Fades rows out at the top and bottom edges while there is more to scroll. */
  showGradients?: boolean;
  /** Height of the edge fades, in pixels. */
  fadeSize?: number;
  /** Shows a thin scrollbar when the list overflows. */
  displayScrollbar?: boolean;
  /** Shows the panel around the list. */
  frame?: boolean;
  /** Color theme of the panel and rows. */
  theme?: 'dark' | 'light';
  /** Color of the selection outline. */
  accentColor?: string;
  /** Corner radius of the rows, in pixels. */
  radius?: number;
  /** Space between rows, in pixels. */
  gap?: number;
  /** Maximum width of the list. */
  width?: number | string;
  /** Height at which the list starts to scroll. */
  maxHeight?: number | string;
  className?: string;
  /** Extra class names for each row. */
  itemClassName?: string;
  style?: CSSProperties;
};

const glyph = (d: string) => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);
const FOLDER = glyph('M3 7.5A1.5 1.5 0 0 1 4.5 6H9l2 2.5h8.5A1.5 1.5 0 0 1 21 10v7.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5Z');
const IMAGE = glyph('M4 5h16v14H4zM4 15l4.5-4.5 4 4L15 12l5 5M15 9h.01');
const VIDEO = glyph('M3.5 7h11v10h-11zM14.5 10.5 20.5 8v8l-6-2.5');
const NOTE = glyph('M6 3.5h9l3 3V20.5H6zM9 10h6M9 13.5h6M9 17h3');
const CODE = glyph('m8.5 8-4 4 4 4M15.5 8l4 4-4 4');
const FRAMES = glyph('M8 3.5h8v5.5H8zM8 9h8v5.5H8zM8 14.5h4V20a2 2 0 0 1-4 0Z');
const SOUND = glyph('M4 14v-4M8 17V7M12 20V4M16 16V8M20 13v-2');
const SHEET = glyph('M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14');
const FILE = glyph('M7 3.5h7l4 4V20.5H7zM14 3.5v4h4');
const SLIDES = glyph('M3.5 5h17v11h-17zM12 16v4M8 20h8');

const DEFAULT_ITEMS: LiveListItem[] = [
  { icon: FOLDER, title: 'Brand assets', description: '24 files', meta: '2m' },
  { icon: IMAGE, title: 'Launch hero.png', description: '2.4 MB', meta: '18m' },
  { icon: VIDEO, title: 'Product tour.mp4', description: '148 MB', meta: '1h' },
  { icon: NOTE, title: 'Pricing notes', description: '1,240 words', meta: '3h' },
  { icon: CODE, title: 'landing-page.tsx', description: '12 KB', meta: '5h' },
  { icon: FRAMES, title: 'Onboarding flow', description: '38 frames', meta: '8h' },
  { icon: SOUND, title: 'Ambient loop.wav', description: '9.1 MB', meta: '1d' },
  { icon: SHEET, title: 'Q3 forecast', description: '4 sheets', meta: '1d' },
  { icon: FILE, title: 'Brand guidelines.pdf', description: '6.8 MB', meta: '2d' },
  { icon: SLIDES, title: 'Investor update', description: '22 slides', meta: '3d' },
  { icon: FILE, title: 'Icon set.zip', description: '1.2 MB', meta: '4d' },
  { icon: IMAGE, title: 'Moodboard.jpg', description: '3.6 MB', meta: '5d' },
  { icon: NOTE, title: 'Release notes', description: 'Version 2.4', meta: '1w' },
  { icon: FOLDER, title: 'Archive', description: '118 files', meta: '2w' },
  { icon: VIDEO, title: 'Teaser cut.mov', description: '86 MB', meta: '3w' },
];

const THEME = {
  dark: { '--al-panel': '#17151f', '--al-row': '#2a2733', '--al-row2': '#211e2a', '--al-line': 'rgb(255 255 255 / 0.09)', '--al-chip': 'rgb(255 255 255 / 0.08)', '--al-fg': '#f5f4f8', '--al-dim': 'rgb(245 244 248 / 0.55)' },
  light: { '--al-panel': '#ffffff', '--al-row': '#ffffff', '--al-row2': '#f4f3f7', '--al-line': 'rgb(20 16 30 / 0.12)', '--al-chip': 'rgb(20 16 30 / 0.06)', '--al-fg': '#17151f', '--al-dim': 'rgb(23 21 31 / 0.6)' },
};

const HIDDEN = {
  pop: 'scale(0.86)',
  slide: 'translateY(22px)',
  fade: 'none',
  none: 'none',
};

/** A scrolling list whose rows animate in as they come into view, with hover and keyboard selection and soft edge fades. */
export function LiveList({
  items = DEFAULT_ITEMS,
  onItemSelect,
  renderItem,
  initialSelectedIndex = -1,
  selectOnHover = true,
  enableArrowNavigation = true,
  loop = false,
  animation = 'pop',
  animateOnce = false,
  stagger = 0.05,
  showGradients = true,
  fadeSize = 56,
  displayScrollbar = true,
  frame = true,
  theme = 'dark',
  accentColor = '#a8a4b8',
  radius = 14,
  gap = 8,
  width = 420,
  maxHeight = 440,
  className,
  itemClassName,
  style,
}: LiveListProps) {
  const [selected, setSelected] = useState(initialSelectedIndex);
  const scroller = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const rows = useRef<(HTMLDivElement | null)[]>([]);
  const topFade = useRef<HTMLSpanElement>(null);
  const bottomFade = useRef<HTMLSpanElement>(null);
  const viaKeys = useRef(false);
  const count = items.length;

  const fades = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    if (topFade.current) topFade.current.style.opacity = String(Math.min(1, el.scrollTop / 40));
    if (bottomFade.current) {
      bottomFade.current.style.opacity = String(Math.min(1, (el.scrollHeight - el.clientHeight - el.scrollTop) / 40));
    }
  }, []);

  // Rows animate as they enter and leave the scroll area.
  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    const still = animation === 'none' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let first = true;
    const show = (el: HTMLElement, on: boolean, delay: number) => {
      el.style.transitionDelay = `${delay}s`;
      el.style.opacity = on ? '1' : '0';
      el.style.transform = on ? 'none' : HIDDEN[animation];
    };
    if (still) {
      rows.current.forEach((el) => el && show(el, true, 0));
      fades();
      return;
    }
    rows.current.forEach((el) => el && show(el, false, 0));
    const io = new IntersectionObserver(
      (entries) => {
        let order = 0;
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          if (entry.isIntersecting) {
            show(el, true, first ? order++ * stagger : 0);
            if (animateOnce) io.unobserve(el);
          } else show(el, false, 0);
        }
        first = false;
      },
      { root, threshold: 0.35 },
    );
    rows.current.forEach((el) => el && io.observe(el));
    fades();
    return () => io.disconnect();
  }, [animation, animateOnce, stagger, count, fades]);

  useEffect(() => {
    if (!viaKeys.current || selected < 0) return;
    viaKeys.current = false;
    const el = rows.current[selected];
    const root = scroller.current;
    if (!el || !root) return;
    const pad = 12;
    if (el.offsetTop < root.scrollTop + pad) root.scrollTo({ top: el.offsetTop - pad, behavior: 'smooth' });
    else if (el.offsetTop + el.offsetHeight > root.scrollTop + root.clientHeight - pad) {
      root.scrollTo({ top: el.offsetTop + el.offsetHeight - root.clientHeight + pad, behavior: 'smooth' });
    }
  }, [selected]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' && selected >= 0 && selected < count) {
      event.preventDefault();
      onItemSelect?.(items[selected], selected);
      return;
    }
    if (!enableArrowNavigation || count < 1) return;
    let next = selected;
    if (event.key === 'ArrowDown') next = selected >= count - 1 ? (loop ? 0 : count - 1) : selected + 1;
    else if (event.key === 'ArrowUp') next = selected <= 0 ? (loop ? count - 1 : 0) : selected - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = count - 1;
    else return;
    event.preventDefault();
    viaKeys.current = true;
    setSelected(next);
  };

  return (
    <div
      data-slot="live-list"
      onPointerEnter={() => {
        if (enableArrowNavigation && !list.current?.contains(document.activeElement)) list.current?.focus({ preventScroll: true });
      }}
      className={cn('relative w-full max-w-full text-[var(--al-fg)]', className)}
      style={
        {
          width,
          padding: frame ? 6 : 0,
          borderRadius: radius + 6,
          background: frame ? 'var(--al-panel)' : undefined,
          boxShadow: frame ? '0 0 0 1px var(--al-line), 0 12px 32px -12px rgb(0 0 0 / 0.35)' : undefined,
          '--al-accent': accentColor,
          '--al-round': `${radius + 2}px`,
          ...(THEME[theme] as CSSProperties),
          ...style,
        } as CSSProperties
      }
    >
      <ScrollArea
        type="auto"
        maxHeight={maxHeight}
        viewportRef={scroller}
        onScroll={fades}
        className={cn('rounded-[var(--al-round)] has-[[role=listbox]:focus-visible]:ring-2 has-[[role=listbox]:focus-visible]:ring-[var(--al-accent)]', !displayScrollbar && '[&>[aria-hidden]]:hidden')}
        viewportClassName={'overscroll-contain rounded-[inherit]'}
      >
        <div
          ref={list}
          role="listbox"
          aria-label="List"
          tabIndex={0}
          aria-activedescendant={selected >= 0 ? `al-row-${selected}` : undefined}
          onKeyDown={onKeyDown}
          className={'relative flex flex-col p-1.5 outline-none'}
          style={{ gap }}
        >
          {items.map((raw, i) => {
            const item: LiveListItem = typeof raw === 'string' ? { title: raw } : raw;
            const on = i === selected;
            return (
              <div
                key={item.id ?? i}
                id={`al-row-${i}`}
                ref={(el) => {
                  rows.current[i] = el;
                }}
                role="option"
                aria-selected={on}
                onPointerMove={() => {
                  if (selectOnHover && selected !== i) setSelected(i);
                }}
                onClick={() => {
                  setSelected(i);
                  onItemSelect?.(raw, i);
                }}
                className={cn('relative flex shrink-0 cursor-pointer items-center gap-3 bg-[linear-gradient(to_bottom,var(--al-row),var(--al-row2))] px-2.5 py-2.5 transition-[opacity,transform,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none', itemClassName)}
                style={{
                  borderRadius: radius,
                  boxShadow: on ? 'inset 0 0 0 1.5px var(--al-accent)' : 'inset 0 0 0 1px var(--al-line)',
                  filter: on ? 'brightness(1.18)' : undefined,
                }}
              >
                {renderItem ? (
                  renderItem(raw, i, on)
                ) : (
                  <>
                    {(item.icon || item.image) && (
                      <span className={'grid size-9 shrink-0 place-items-center overflow-hidden rounded-[10px] bg-[var(--al-chip)] text-base'}>
                        {item.image ? <img src={item.image} alt="" className={'size-full object-cover'} /> : item.icon}
                      </span>
                    )}
                    <span className={'flex min-w-0 flex-1 flex-col gap-0.5'}>
                      <span className={'truncate text-sm font-semibold leading-tight'}>{item.title}</span>
                      {item.description && (
                        <span className={'truncate text-xs leading-tight text-[var(--al-dim)]'}>{item.description}</span>
                      )}
                    </span>
                    {item.meta && <span className={'shrink-0 pr-1 text-xs tabular-nums text-[var(--al-dim)]'}>{item.meta}</span>}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </ScrollArea>
      {showGradients && (
        <>
          <span
            ref={topFade}
            aria-hidden
            className={'pointer-events-none absolute inset-x-0 opacity-0 transition-opacity duration-200'}
            style={{
              top: frame ? 6 : 0,
              height: fadeSize,
              borderRadius: `${radius + 2}px ${radius + 2}px 0 0`,
              background: `linear-gradient(to bottom, ${frame ? 'var(--al-panel)' : 'var(--background, #fff)'}, transparent)`,
            }}
          />
          <span
            ref={bottomFade}
            aria-hidden
            className={'pointer-events-none absolute inset-x-0 transition-opacity duration-200'}
            style={{
              bottom: frame ? 6 : 0,
              height: fadeSize,
              borderRadius: `0 0 ${radius + 2}px ${radius + 2}px`,
              background: `linear-gradient(to top, ${frame ? 'var(--al-panel)' : 'var(--background, #fff)'}, transparent)`,
            }}
          />
        </>
      )}
    </div>
  );
}
