'use client';

import type { CSSProperties, ReactNode } from 'react';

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
  root: 'min-w-0 text-[color:var(--foreground)] data-[size=sm]:text-[0.8125rem] data-[size=sm]:leading-[1.125rem] data-[size=md]:text-sm data-[size=md]:leading-5 data-[size=lg]:text-base data-[size=lg]:leading-6',
  list: 'm-0 grid list-none p-0 [column-gap:1.5rem] [grid-template-columns:var(--pk-cl-cols)] [row-gap:var(--pk-cl-gap)]',
  item: 'm-0 flex min-w-0 items-start gap-3 p-0',
  mark: 'mt-px inline-flex size-5 shrink-0 items-center justify-center rounded-full data-[size=sm]:size-4 data-[size=lg]:size-6 data-[state=yes]:bg-[color-mix(in_oklab,var(--success,oklch(0.6_0.15_155))_16%,transparent)] data-[state=yes]:text-[color:color-mix(in_oklab,var(--success,oklch(0.6_0.15_155))_75%,var(--foreground))] data-[state=no]:bg-[color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_14%,transparent)] data-[state=no]:text-[color:color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_80%,var(--foreground))] data-[state=neutral]:text-[color:var(--muted-foreground)]',
  glyph: 'size-[70%]',
  icon: 'inline-flex shrink-0 items-center justify-center text-[color:var(--muted-foreground)] [&>svg]:size-[1.15em]',
  text: 'flex min-w-0 flex-col',
  label: 'font-medium leading-snug',
  description: 'text-[length:0.875em] leading-snug text-[color:var(--muted-foreground)]',
  hidden: 'sr-only',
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
