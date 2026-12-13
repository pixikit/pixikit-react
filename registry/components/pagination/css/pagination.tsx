'use client';

import './pagination.css';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

export type PaginationLabels = {
  /** The previous button. */
  previous: string;
  /** The next button. */
  next: string;
  /** Spoken before a page number, as in "Page 3". */
  page: string;
};

export type PaginationProps = {
  /** The current page, starting at 1. */
  page: number;
  /** How many pages there are. */
  pageCount: number;
  /** Called with the page the user picks. */
  onPageChange?: (page: number) => void;
  /** How many pages show on each side of the current one. */
  siblings?: number;
  /** How many pages always show at each end. */
  boundaries?: number;
  /** The words, for translation. */
  labels?: PaginationLabels;
  /** How big the buttons are. */
  size?: 'sm' | 'md';
  /** Shows "Previous, 3 / 10, Next" instead of the page numbers. It turns on by itself below `compactBelow`. */
  compact?: boolean;
  /** The container width in px under which the compact form is used. */
  compactBelow?: number;
  className?: string;
};

type Slot = number | 'start' | 'end';

const LABELS: PaginationLabels = { previous: 'Previous', next: 'Next', page: 'Page' };

const S = {
  root: 'pk-pagination',
  list: 'pk-pagination__list',
  btn: 'pk-pagination__btn',
  gap: 'pk-pagination__gap',
  icon: 'pk-pagination__icon',
  status: 'pk-pagination__status',
};

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

function range(from: number, to: number) {
  const out: number[] = [];
  for (let n = from; n <= to; n += 1) out.push(n);
  return out;
}

/** The slots to draw: pages and the two places an ellipsis can sit. The count stays the same on every page so the row does not jump. */
function slotsFor(page: number, pageCount: number, siblings: number, boundaries: number): Slot[] {
  const shown = boundaries * 2 + siblings * 2 + 3;
  if (pageCount <= shown) return range(1, pageCount);
  const head = range(1, boundaries);
  const tail = range(pageCount - boundaries + 1, pageCount);
  const from = Math.max(Math.min(page - siblings, pageCount - boundaries - siblings * 2 - 1), boundaries + 2);
  const to = Math.min(Math.max(page + siblings, boundaries + siblings * 2 + 2), tail[0] - 2);
  const before: Slot[] = from > boundaries + 2 ? ['start'] : boundaries + 1 < pageCount - boundaries ? [boundaries + 1] : [];
  const after: Slot[] = to < pageCount - boundaries - 1 ? ['end'] : pageCount - boundaries > boundaries ? [pageCount - boundaries] : [];
  return [...head, ...before, ...range(from, to), ...after, ...tail];
}

const Chevron = ({ dir }: { dir: 'back' | 'forward' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={S.icon}>
    <path d={dir === 'back' ? 'm15 6-6 6 6 6' : 'm9 6 6 6-6 6'} />
  </svg>
);

/** Page links for a list: a window of numbers around the current page, ellipses for what is skipped, and previous and next buttons. It turns into "Previous, 3 / 10, Next" on a narrow container. */
export function Pagination({
  page,
  pageCount,
  onPageChange,
  siblings = 1,
  boundaries = 1,
  labels = LABELS,
  size = 'md',
  compact = false,
  compactBelow = 480,
  className,
}: PaginationProps) {
  const root = useRef<HTMLElement>(null);
  const [narrow, setNarrow] = useState(false);
  const total = Math.max(1, Math.floor(pageCount));
  const current = Math.min(Math.max(1, Math.floor(page)), total);
  const short = compact || narrow;

  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => setNarrow(el.clientWidth < compactBelow);
    const ro = new ResizeObserver(read);
    ro.observe(el);
    read();
    return () => ro.disconnect();
  }, [compactBelow]);

  const go = (next: number) => {
    if (next >= 1 && next <= total && next !== current) onPageChange?.(next);
  };

  const prev = (
    <li>
      <button type="button" data-size={size} data-edge="true" disabled={current <= 1} className={S.btn} onClick={() => go(current - 1)}>
        <Chevron dir="back" />
        {labels.previous}
      </button>
    </li>
  );
  const next = (
    <li>
      <button type="button" data-size={size} data-edge="true" disabled={current >= total} className={S.btn} onClick={() => go(current + 1)}>
        {labels.next}
        <Chevron dir="forward" />
      </button>
    </li>
  );

  return (
    <nav ref={root} data-slot="pagination" aria-label="Pagination" className={[S.root, className].filter(Boolean).join(' ')}>
      <ul className={S.list}>
        {prev}
        {short ? (
          <li className={S.status} aria-current="page">
            <span className="pk-pagination__sr">{labels.page} </span>
            {current} / {total}
          </li>
        ) : (
          slotsFor(current, total, Math.max(0, siblings), Math.max(0, boundaries)).map((slot) =>
            typeof slot === 'number' ? (
              <li key={slot}>
                <button
                  type="button"
                  data-size={size}
                  data-current={slot === current}
                  aria-current={slot === current ? 'page' : undefined}
                  aria-label={`${labels.page} ${slot}`}
                  className={S.btn}
                  onClick={() => go(slot)}
                >
                  {slot}
                </button>
              </li>
            ) : (
              <li key={slot} data-size={size} className={S.gap} aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="currentColor" className="pk-pagination__dots">
                  <circle cx="6" cy="12" r="1.5" />
                  <circle cx="12" cy="12" r="1.5" />
                  <circle cx="18" cy="12" r="1.5" />
                </svg>
              </li>
            ),
          )
        )}
        {next}
      </ul>
    </nav>
  );
}
