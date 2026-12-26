'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

export type BlankSlateKind = 'empty' | 'no-results' | 'error' | 'offline' | 'done';

export type BlankSlateSuggestion = {
  /** A stable key for the row. */
  id: string;
  title: string;
  description?: string;
  /** A small icon in a box at the start of the row. */
  icon?: ReactNode;
  /** Called when the row is chosen. */
  onSelect: () => void;
};

export type BlankSlateProps = {
  /** Which situation it describes; each has its own drawing and default words. */
  kind?: BlankSlateKind;
  /** Replaces the drawing; `null` or `false` leaves it out. */
  illustration?: ReactNode;
  /** The heading; each kind has a default. */
  title?: string;
  /** The text under the heading; each kind has a default. `null`, `false` or an empty string shows no text. */
  description?: string | null | false;
  /** The main button. */
  action?: { label: string; onClick: () => void };
  /** A second, quieter button. */
  secondaryAction?: { label: string; onClick: () => void };
  /** Starting points shown under the buttons. */
  suggestions?: BlankSlateSuggestion[];
  /** `list` stacks the rows, `grid` lays them out in columns. */
  suggestionsLayout?: 'list' | 'grid';
  /** `dashed` draws a dashed edge, `card` a filled box. */
  surface?: 'plain' | 'dashed' | 'card';
  /** The size of the drawing, the text and the padding. */
  size?: 'sm' | 'md';
  className?: string;
};

const S = {
  root: 'box-border flex w-full min-w-0 flex-col items-center text-center text-[color:var(--foreground)] data-[size=md]:gap-3 data-[size=md]:px-6 data-[size=md]:py-12 data-[size=sm]:gap-2 data-[size=sm]:px-4 data-[size=sm]:py-8 data-[surface=dashed]:rounded-xl data-[surface=dashed]:border data-[surface=dashed]:border-dashed data-[surface=dashed]:border-[var(--border)] data-[surface=dashed]:bg-[var(--card)] data-[surface=card]:rounded-xl data-[surface=card]:border data-[surface=card]:border-solid data-[surface=card]:border-[var(--border)] data-[surface=card]:bg-[var(--card)]',
  art: 'inline-flex shrink-0 items-center justify-center text-[color:var(--muted-foreground)] data-[size=md]:size-24 data-[size=sm]:size-[4.5rem]',
  svg: 'size-full overflow-visible',
  trace:
    '[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] data-[drawn=true]:[stroke-dashoffset:0] motion-reduce:transition-none',
  moving: '[transform-box:fill-box] [transform-origin:center]',
  title: 'm-0 font-semibold tracking-tight data-[size=md]:text-lg data-[size=md]:leading-7 data-[size=sm]:text-base data-[size=sm]:leading-6',
  text: 'm-0 max-w-[26rem] text-sm leading-5 text-[color:var(--muted-foreground)]',
  buttons: 'mt-2 flex flex-wrap items-center justify-center gap-2',
  button:
    'inline-flex h-9 cursor-pointer items-center rounded-md px-3.5 font-[inherit] text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 data-[kind=primary]:border-0 data-[kind=primary]:bg-[var(--foreground)] data-[kind=primary]:text-[color:var(--background)] data-[kind=primary]:hover:opacity-90 data-[kind=quiet]:border data-[kind=quiet]:border-solid data-[kind=quiet]:border-[var(--border)] data-[kind=quiet]:bg-[var(--background)] data-[kind=quiet]:text-[color:var(--foreground)] data-[kind=quiet]:hover:bg-[var(--muted)] [@media(pointer:coarse)]:min-h-11',
  list: 'm-0 mt-4 grid w-full list-none gap-2 p-0 text-left data-[layout=list]:max-w-md data-[layout=grid]:max-w-2xl data-[layout=grid]:[grid-template-columns:repeat(auto-fit,minmax(min(11rem,100%),1fr))]',
  item: 'flex',
  row: 'box-border flex w-full cursor-pointer items-center gap-3 rounded-xl border border-solid border-[var(--border)] bg-[var(--background)] p-3 text-left font-[inherit] text-[color:var(--foreground)] outline-none transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[color-mix(in_oklab,var(--foreground)_25%,var(--border))] hover:shadow-[0_6px_16px_-8px_rgb(0_0_0/0.18)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none motion-reduce:hover:translate-y-0',
  glyph: 'inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--muted)] text-[color:var(--muted-foreground)]',
  words: 'flex min-w-0 flex-1 flex-col gap-0.5',
  name: 'text-sm font-medium leading-5',
  note: 'text-xs leading-4 text-[color:var(--muted-foreground)]',
  go: 'shrink-0 text-[color:var(--muted-foreground)]',
};

const WORDS: Record<BlankSlateKind, { title: string; description: string }> = {
  empty: { title: 'Nothing here yet', description: 'Items you add will show up in this place.' },
  'no-results': { title: 'No results found', description: 'Try another word or remove a filter.' },
  error: { title: 'Something went wrong', description: 'The page could not be loaded. Try again in a moment.' },
  offline: { title: 'You are offline', description: 'Check your connection. We will pick up where you left off.' },
  done: { title: 'All done', description: 'There is nothing left to do right now.' },
};

type Drawing = { moving: string[]; still: string[]; idle: Keyframe[]; ms: number };

const DRAWINGS: Record<BlankSlateKind, Drawing> = {
  empty: {
    moving: ['M14 54l10-24h48l10 24v18a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4z', 'M14 54h22l4 9h16l4-9h22'],
    still: ['M48 10v8', 'M44 14h8'],
    idle: [{ transform: 'translateY(0)' }, { transform: 'translateY(-4px)' }, { transform: 'translateY(0)' }],
    ms: 4200,
  },
  'no-results': {
    moving: ['M42 20a22 22 0 1 0 0 44 22 22 0 0 0 0-44z', 'M58 58l20 20', 'M33 42h18'],
    still: [],
    idle: [{ transform: 'rotate(0)' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(0)' }],
    ms: 4800,
  },
  error: {
    moving: ['M48 14L84 76H12z', 'M48 39v16', 'M48 65v.01'],
    still: [],
    idle: [
      { transform: 'rotate(0)', offset: 0 },
      { transform: 'rotate(-4deg)', offset: 0.05 },
      { transform: 'rotate(4deg)', offset: 0.1 },
      { transform: 'rotate(-3deg)', offset: 0.15 },
      { transform: 'rotate(2deg)', offset: 0.2 },
      { transform: 'rotate(0)', offset: 0.25 },
      { transform: 'rotate(0)', offset: 1 },
    ],
    ms: 5200,
  },
  offline: {
    moving: ['M30 70h34a14 14 0 0 0 2-27.8A20 20 0 0 0 27.5 38 16 16 0 0 0 30 70z'],
    still: ['M20 20l56 56'],
    idle: [{ transform: 'translateX(0)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }],
    ms: 6000,
  },
  done: {
    moving: ['M32 49l11 11 22-24'],
    still: ['M48 12a36 36 0 1 0 0 72 36 36 0 0 0 0-72z'],
    idle: [{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }],
    ms: 2800,
  },
};

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Drawn({ kind }: { kind: BlankSlateKind }) {
  const group = useRef<SVGGElement>(null);
  const [drawn, setDrawn] = useState(false);
  const drawing = DRAWINGS[kind];

  useEffect(() => {
    const frame = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const el = group.current;
    if (!el || calm()) return;
    const run = el.animate(drawing.idle, {
      duration: drawing.ms,
      delay: 1200,
      iterations: Infinity,
      easing: 'ease-in-out',
    });
    return () => run.cancel();
  }, [drawing]);

  const path = (d: string, i: number) => (
    <path
      key={d}
      d={d}
      pathLength={1}
      data-drawn={drawn}
      className={S.trace}
      style={{ transitionDelay: `${i * 140}ms` }}
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );

  return (
    <svg aria-hidden="true" viewBox="0 0 96 96" fill="none" className={S.svg}>
      {drawing.still.map((d, i) => path(d, i))}
      <g ref={group} className={S.moving}>
        {drawing.moving.map((d, i) => path(d, i + drawing.still.length))}
      </g>
    </svg>
  );
}

function Rows({ suggestions, layout }: { suggestions: BlankSlateSuggestion[]; layout: 'list' | 'grid' }) {
  const list = useRef<HTMLUListElement>(null);
  const shape = suggestions.map((item) => item.id).join('\u0001');

  useEffect(() => {
    const el = list.current;
    if (!el || calm()) return;
    const runs = Array.from(el.children).map((child, i) =>
      child.animate(
        [
          { opacity: 0, transform: 'translateY(10px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: 380, delay: 350 + i * 70, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' },
      ),
    );
    return () => runs.forEach((run) => run.cancel());
  }, [shape]);

  return (
    <ul ref={list} aria-label="Suggestions" data-layout={layout} className={S.list}>
      {suggestions.map((item) => (
        <li key={item.id} className={S.item}>
          <button type="button" onClick={item.onSelect} className={S.row}>
            {item.icon && (
              <span aria-hidden="true" className={S.glyph}>
                {item.icon}
              </span>
            )}
            <span className={S.words}>
              <span className={S.name}>{item.title}</span>
              {item.description && <span className={S.note}>{item.description}</span>}
            </span>
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" width="16" height="16" className={S.go}>
              <path d="M6 3.5L10.5 8 6 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** An empty state with a drawing for each situation that draws itself and then idles, words, up to two buttons and a few starting points. */
export function BlankSlate({
  kind = 'empty',
  illustration,
  title,
  description,
  action,
  secondaryAction,
  suggestions,
  suggestionsLayout = 'list',
  surface = 'plain',
  size = 'md',
  className,
}: BlankSlateProps) {
  const uid = useId();
  const words = WORDS[kind];
  const text = description === undefined ? words.description : description;

  return (
    <section
      data-slot="blank-slate"
      data-surface={surface}
      data-size={size}
      aria-labelledby={`${uid}-title`}
      className={[S.root, className].filter(Boolean).join(' ')}
    >
      {illustration !== false && illustration !== null && (
        <div data-size={size} className={S.art}>
          {illustration ?? <Drawn key={kind} kind={kind} />}
        </div>
      )}
      <h2 id={`${uid}-title`} data-size={size} className={S.title}>
        {title ?? words.title}
      </h2>
      {text !== null && text !== false && text !== '' && <p className={S.text}>{text}</p>}
      {(action || secondaryAction) && (
        <div className={S.buttons}>
          {action && (
            <button type="button" data-kind="primary" onClick={action.onClick} className={S.button}>
              {action.label}
            </button>
          )}
          {secondaryAction && (
            <button type="button" data-kind="quiet" onClick={secondaryAction.onClick} className={S.button}>
              {secondaryAction.label}
            </button>
          )}
        </div>
      )}
      {suggestions && suggestions.length > 0 && <Rows suggestions={suggestions} layout={suggestionsLayout} />}
    </section>
  );
}
