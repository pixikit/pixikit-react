'use client';

import { useEffect, useId, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { Button } from '@/components/pixikit/button';
import './meter-list.css';

export type MeterItem = {
  id: string;
  label: string;
  /** A quieter line under the label. */
  detail?: string;
  /** An icon, flag or avatar before the label. */
  leading?: ReactNode;
  /** The number the bar is drawn from. */
  value: number;
  /** Written in place of the formatted `value`. */
  valueText?: string;
  /** The row's share in percent, from 0 to 100, shown after the value. */
  share?: number;
  /** The colour of this row's bar; it replaces the list's `tone` for the row. */
  tone?: 'primary' | 'neutral' | 'success' | 'info' | 'warning' | 'danger';
  /** Makes the whole row a link. */
  href?: string;
  /** Called when the row is clicked. */
  onSelect?: () => void;
};

export type MeterListProps = {
  /** The rows, in order. */
  items?: MeterItem[];
  /** The value that fills a whole bar. Default: the largest value. */
  max?: number;
  /** How numbers are written, as for `Intl.NumberFormat`. */
  format?: Intl.NumberFormatOptions;
  /** The language numbers are written in. */
  locale?: string;
  /** The colour of the bars. */
  tone?: 'primary' | 'neutral' | 'success' | 'info' | 'warning' | 'danger';
  /** Bar thickness and text size. */
  size?: 'sm' | 'md' | 'lg';
  /** Shows this many rows, with a button that shows the rest. */
  limit?: number;
  /** The label of the button that shows every row. */
  showAllLabel?: string;
  /** The label of the button that folds the rows back. */
  showLessLabel?: string;
  /** Shown when there are no rows. */
  empty?: ReactNode;
  /** Grows the bars from nothing when they first show. Reduced motion skips it. */
  animate?: boolean;
  /** Names the list for screen readers. */
  ariaLabel?: string;
  className?: string;
};

const DEFAULT_ITEMS: MeterItem[] = [
  { id: 'search', label: 'Search', value: 4820, share: 41.2 },
  { id: 'friends', label: 'Friends', value: 3110, share: 26.6 },
  { id: 'social', label: 'Social posts', value: 2290, share: 19.6 },
  { id: 'other', label: 'Other', value: 1470, share: 12.6 },
];

const S = {
  root: 'pk-meter-list',
  list: 'pk-meter-list__list',
  item: 'pk-meter-list__item',
  hit: 'pk-meter-list__hit',
  lead: 'pk-meter-list__lead',
  text: 'pk-meter-list__text',
  label: 'pk-meter-list__label',
  detail: 'pk-meter-list__detail',
  track: 'pk-meter-list__track',
  fill: 'pk-meter-list__fill',
  value: 'pk-meter-list__value',
  share: 'pk-meter-list__share',
  more: 'pk-meter-list__more',
  empty: 'pk-meter-list__empty',
};

function Row({
  item,
  top,
  number,
  percent,
  animate,
  size,
}: {
  item: MeterItem;
  top: number;
  number: Intl.NumberFormat;
  percent: Intl.NumberFormat;
  animate: boolean;
  size: string;
}) {
  const labelId = useId();
  const [ready, setReady] = useState(!animate);
  useEffect(() => {
    if (ready) return;
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, [ready]);

  const written = item.valueText ?? number.format(item.value);
  const filled = Math.max(0, Math.min(100, (item.value / top) * 100));
  const content = (
    <>
      {item.leading && <span className={S.lead}>{item.leading}</span>}
      <span className={S.text}>
        <span id={labelId} className={S.label}>
          {item.label}
        </span>
        {item.detail && <span className={S.detail}>{item.detail}</span>}
      </span>
      <span
        role="meter"
        aria-labelledby={labelId}
        aria-valuemin={0}
        aria-valuemax={top}
        aria-valuenow={Math.min(top, Math.max(0, item.value))}
        aria-valuetext={written}
        data-size={size}
        className={S.track}
      >
        <span className={S.fill} style={{ width: ready ? `${filled}%` : '0%', minWidth: ready && filled > 0 ? '0.25rem' : 0 }} />
      </span>
      <span className={S.value}>{written}</span>
      {item.share !== undefined && <span className={S.share}>{percent.format(item.share / 100)}</span>}
    </>
  );

  const interactive = Boolean(item.href || item.onSelect);
  return (
    <li data-tone={item.tone} className={S.item}>
      {item.href ? (
        <a href={item.href} data-interactive="true" className={S.hit} onClick={item.onSelect}>
          {content}
        </a>
      ) : item.onSelect ? (
        <button type="button" data-interactive="true" className={S.hit} onClick={item.onSelect}>
          {content}
        </button>
      ) : (
        <div data-interactive={interactive} className={S.hit}>
          {content}
        </div>
      )}
    </li>
  );
}

/** Ranked rows with a label, a proportional bar and a value, for sources, countries and languages. */
export function MeterList({
  items = DEFAULT_ITEMS,
  max,
  format,
  locale = 'en-US',
  tone = 'primary',
  size = 'md',
  limit,
  showAllLabel = 'Show all',
  showLessLabel = 'Show less',
  empty = 'No data',
  animate = true,
  ariaLabel,
  className,
}: MeterListProps) {
  const [expanded, setExpanded] = useState(false);
  const formatKey = JSON.stringify(format ?? {});
  const number = useMemo(() => new Intl.NumberFormat(locale, format), [locale, formatKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const percent = useMemo(() => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }), [locale]);

  const folded = limit !== undefined && limit > 0 && items.length > limit;
  const shown = folded && !expanded ? items.slice(0, limit) : items;
  const top = max !== undefined && max > 0 ? max : Math.max(1, ...items.map((item) => item.value));
  const columns = [
    items.some((item) => item.leading) ? 'auto' : '',
    'minmax(6rem, 1.3fr)',
    'minmax(2rem, 1fr)',
    'auto',
    items.some((item) => item.share !== undefined) ? 'auto' : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (items.length === 0) {
    return (
      <div data-slot="meter-list" className={[S.root, className].filter(Boolean).join(' ')}>
        <p className={S.empty}>{empty}</p>
      </div>
    );
  }

  return (
    <div data-slot="meter-list" data-tone={tone} className={[S.root, className].filter(Boolean).join(' ')}>
      <ul aria-label={ariaLabel} className={S.list} style={{ ['--pk-ml-cols' as string]: columns } as CSSProperties}>
        {shown.map((item) => (
          <Row key={item.id} item={item} top={top} number={number} percent={percent} animate={animate} size={size} />
        ))}
      </ul>
      {folded && (
        <div className={S.more}>
          <Button
            variant="ghost"
            size="xs"
            aria-expanded={expanded}
            onClick={() => setExpanded((value) => !value)}
            trailing={
              <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={{ transform: expanded ? 'rotate(180deg)' : undefined, transition: 'transform 200ms' }}>
                <path d="M4 6l4 4 4-4" />
              </svg>
            }
          >
            {expanded ? showLessLabel : showAllLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
