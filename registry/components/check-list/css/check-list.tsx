'use client';

import type { CSSProperties, ReactNode } from 'react';
import './check-list.css';

export type CheckState = 'yes' | 'no' | 'neutral';

export type CheckItem = {
  /** Keeps the item's place when the list changes. Default: its position. */
  id?: string;
  /** The statement. */
  label: ReactNode;
  /** A quieter second line. */
  description?: ReactNode;
  /** `yes` shows a check, `no` a cross and `neutral` a bullet. Default: `yes`. */
  state?: CheckState;
  /** An icon of its own, shown between the mark and the label. */
  icon?: ReactNode;
  /** What screen readers hear for this item's state, in place of the list's words. */
  stateLabel?: string;
};

export type CheckListProps = {
  /** The statements, in order. */
  items?: CheckItem[];
  /** Text size and spacing. */
  size?: 'sm' | 'md' | 'lg';
  /** The most columns on a wide container. Fewer fit when it is narrow. */
  columns?: number;
  /** What screen readers hear before each state, so it never rests on colour or shape alone. `neutral` is silent when left empty. */
  stateLabels?: Partial<Record<CheckState, string>>;
  /** Names the list for screen readers. */
  ariaLabel?: string;
  className?: string;
};

const DEFAULT_ITEMS: CheckItem[] = [
  { id: 'balances', label: 'See your balances', description: 'Read only, refreshed every day', state: 'yes' },
  { id: 'history', label: 'Read your last 12 months of transactions', state: 'yes' },
  { id: 'move', label: 'Move or send money', state: 'no' },
  { id: 'change', label: 'Change anything in the account', state: 'no' },
];

const S = {
  root: 'pk-check-list',
  list: 'pk-check-list__list',
  item: 'pk-check-list__item',
  mark: 'pk-check-list__mark',
  glyph: 'pk-check-list__glyph',
  icon: 'pk-check-list__icon',
  text: 'pk-check-list__text',
  label: 'pk-check-list__label',
  description: 'pk-check-list__description',
  hidden: 'pk-check-list__hidden',
};

const GAPS = { sm: '0.5rem', md: '0.75rem', lg: '1rem' } as const;
const MIN_COLUMN = '13rem';
const WORDS: Record<CheckState, string> = { yes: 'Included', no: 'Not included', neutral: '' };

function Mark({ state, size }: { state: CheckState; size: string }) {
  return (
    <span aria-hidden="true" data-state={state} data-size={size} className={S.mark}>
      {state === 'neutral' ? (
        <svg viewBox="0 0 16 16" fill="currentColor" className={S.glyph}>
          <circle cx="8" cy="8" r="3" />
        </svg>
      ) : (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={S.glyph}>
          {state === 'yes' ? <path d="M3.5 8.5l3 3 6-7" /> : <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />}
        </svg>
      )}
    </span>
  );
}

/** A list of marked statements: each has a check, a cross or a bullet, an optional icon and a second line, and says its state to screen readers. */
export function CheckList({ items = DEFAULT_ITEMS, size = 'md', columns = 1, stateLabels, ariaLabel, className }: CheckListProps) {
  const count = Math.max(1, Math.floor(columns));
  const style = {
    '--pk-cl-gap': GAPS[size],
    '--pk-cl-cols':
      count === 1
        ? 'minmax(0, 1fr)'
        : `repeat(auto-fill, minmax(min(100%, max(${MIN_COLUMN}, calc((100% - ${count - 1} * 1.5rem - 1px) / ${count}))), 1fr))`,
  } as CSSProperties;

  return (
    <div data-slot="check-list" data-size={size} className={[S.root, className].filter(Boolean).join(' ')}>
      <ul role="list" aria-label={ariaLabel} style={style} className={S.list}>
        {items.map((item, index) => {
          const state = item.state ?? 'yes';
          const spoken = item.stateLabel ?? stateLabels?.[state] ?? WORDS[state];
          return (
            <li key={item.id ?? index} data-state={state} className={S.item}>
              <Mark state={state} size={size} />
              {item.icon && (
                <span aria-hidden="true" className={S.icon}>
                  {item.icon}
                </span>
              )}
              <span className={S.text}>
                <span className={S.label}>
                  {spoken && <span className={S.hidden}>{spoken}: </span>}
                  {item.label}
                </span>
                {item.description && <span className={S.description}>{item.description}</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
