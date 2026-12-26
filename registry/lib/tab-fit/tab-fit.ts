'use client';

import { useEffect, useLayoutEffect, useMemo, useState, type RefObject } from 'react';

export type TabFitOptions = {
  /** The element whose width the tabs may use; the tab list and the More button sit inside it. */
  row: RefObject<HTMLElement | null>;
  /** The element with `role="tablist"`. */
  list: RefObject<HTMLElement | null>;
  /** How many tabs there are. */
  count: number;
  /** Index of the open tab; it always stays in the row. */
  active: number;
  /** Changes when the tabs or their labels do, so they are measured again. */
  shape: string;
  /** Room kept for the More button, in px. */
  more?: number;
  /** Turn off to show every tab, such as in a vertical list. */
  enabled?: boolean;
};

export type TabFit = {
  /** Indexes of the tabs in the row, in order. */
  shown: number[];
  /** Indexes of the tabs that belong in the More menu. */
  rest: number[];
  /** Which `data-fold` parts to hide: `none`, those of the `inactive` tabs, or `all`. */
  fold: 'none' | 'inactive' | 'all';
  /** Width of the whole row with nothing folded, in px; 0 until measured. */
  full: number;
  /** Width of the whole row with every part folded, in px; 0 until measured. */
  tight: number;
};

type Sizes = { shape: string; full: number[]; short: number[]; gap: number };

const sum = (sizes: number[], gap: number) => sizes.reduce((total, size) => total + size, 0) + gap * Math.max(0, sizes.length - 1);

/** Keeps a row of tabs on one line: first it folds the parts marked `data-fold`, then it moves the tabs that do not fit to a More menu. */
export function useTabFit({ row, list, count, active, shape, more = 88, enabled = true }: TabFitOptions): TabFit {
  const [sizes, setSizes] = useState<Sizes | null>(null);
  const [width, setWidth] = useState(0);
  const known = enabled && sizes?.shape === shape ? sizes : null;

  useLayoutEffect(() => {
    if (!enabled || known || !list.current || !row.current) return;
    const el = list.current;
    const tabs = Array.from(el.querySelectorAll<HTMLElement>('[role="tab"]'));
    if (!el.offsetWidth || !tabs.length) return;
    const full = tabs.map((tab) => Math.ceil(tab.getBoundingClientRect().width));
    const short = tabs.map((tab, i) => {
      const part = tab.querySelector<HTMLElement>('[data-fold]');
      return part ? full[i] - Math.floor(part.getBoundingClientRect().width + (parseFloat(getComputedStyle(tab).columnGap) || 0)) : full[i];
    });
    setSizes({ shape, full, short, gap: parseFloat(getComputedStyle(el).columnGap) || 0 });
    setWidth(row.current.clientWidth);
  }, [enabled, known, list, row, shape, width]);

  useEffect(() => {
    const el = row.current;
    if (!enabled || !el) return;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    let live = true;
    // Widths change when the web font arrives.
    if (document.fonts?.status === 'loading') document.fonts.ready.then(() => live && setSizes(null));
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [enabled, row]);

  return useMemo(() => {
    const all = Array.from({ length: count }, (_, i) => i);
    if (!known || !width) return { shown: all, rest: [], fold: 'none', full: 0, tight: 0 };
    const { full, short, gap } = known;
    const size = { full: sum(full, gap), tight: sum(short, gap) };
    if (size.full <= width) return { shown: all, rest: [], fold: 'none', ...size };
    // The widest label is reserved, so opening another tab never changes the fold.
    const label = Math.max(...full.map((value, i) => value - short[i]));
    if (label > 0 && size.tight + label <= width) return { shown: all, rest: [], fold: 'inactive', ...size };
    const fold = label > 0 ? 'all' : 'none';
    if (size.tight <= width) return { shown: all, rest: [], fold, ...size };
    const kept = [active];
    let used = short[active] ?? 0;
    for (const i of all) {
      if (i === active) continue;
      used += gap + short[i];
      if (used + gap + more > width) break;
      kept.push(i);
    }
    kept.sort((a, b) => a - b);
    return { shown: kept, rest: all.filter((i) => !kept.includes(i)), fold, ...size };
  }, [active, count, known, more, width]);
}
