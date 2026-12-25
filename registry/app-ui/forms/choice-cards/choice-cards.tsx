'use client';

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export type ChoiceOption = {
  /** What `value` and `onValueChange` name the option by. */
  value: string;
  label: ReactNode;
  /** A mark beside the label, such as a badge. */
  badge?: ReactNode;
  /** A line under the label. */
  description?: ReactNode;
  /** A node before the text, such as a photo, a logo or an icon. */
  leading?: ReactNode;
  /** Content under the note, such as short lines of detail. */
  children?: ReactNode;
  /** Set to false to keep the label out of sight but read by screen readers, for a card made of art alone. */
  showLabel?: boolean;
  /** A short fact that stands out, such as a price. */
  note?: ReactNode;
  disabled?: boolean;
};

export type ChoiceCardsProps = {
  /** The choices, in order. */
  options?: ChoiceOption[];
  /** The chosen option, when you hold the state. */
  value?: string;
  /** The option chosen at first, when the cards hold the state. */
  defaultValue?: string;
  /** Called with the option the user picks. */
  onValueChange?: (value: string) => void;
  /** Lets several cards be chosen: each gets its own frame and sign. Use `values` instead of `value`. */
  multiple?: boolean;
  /** With `multiple`: the chosen options, when you hold the state. */
  values?: string[];
  /** With `multiple`: the options chosen at first, when the cards hold the state. */
  defaultValues?: string[];
  /** With `multiple`: called with all the chosen options each time one is toggled. */
  onValuesChange?: (values: string[]) => void;
  /** The field name sent with a form. */
  name?: string;
  /** The question the cards answer, shown above them. */
  legend?: string;
  /** `stack` puts one card per row, `grid` sets them side by side. */
  layout?: 'stack' | 'grid';
  /** The most cards in a row of the grid; fewer when there is no room. */
  columns?: number;
  /** The narrowest a card in the grid gets, in px. */
  minCardWidth?: number;
  /** The sign of the chosen card: a check that draws itself, a radio dot, or only the frame. */
  indicator?: 'check' | 'dot' | 'none';
  /** Milliseconds the frame takes to move to the chosen card. */
  duration?: number;
  /** How the frame moves. */
  easing?: 'spring' | 'smooth' | 'linear';
  /** Corner radius of the cards, in px. */
  radius?: number;
  /** The colour of the chosen card's frame and sign. */
  accentColor?: string;
  /** The colour drawn on the sign. */
  signColor?: string;
  /** The fill of the chosen card. */
  activeColor?: string;
  /** Name for the group when there is no legend, read by screen readers. */
  ariaLabel?: string;
  /** Turns every card off. */
  disabled?: boolean;
  className?: string;
};

const S = {
  root: 'm-0 min-w-0 border-0 p-0',
  legend: 'mb-3 p-0 text-sm font-medium text-[color:var(--foreground)]',
  grid: 'relative grid gap-3',
  mark: 'pointer-events-none absolute left-0 top-0 z-0 rounded-[var(--pk-cc-radius)] bg-[var(--pk-cc-active)] shadow-[inset_0_0_0_2px_var(--pk-cc-accent)] motion-reduce:!transition-none',
  card: 'relative flex min-w-0 cursor-pointer select-none items-start gap-3 rounded-[var(--pk-cc-radius)] border border-solid border-[var(--border)] bg-[var(--card)] p-4 transition-[border-color,transform] duration-200 hover:border-[color-mix(in_oklab,var(--foreground)_30%,var(--border))] active:scale-[0.99] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--ring)] data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-50 data-[disabled=true]:hover:border-[var(--border)] data-[disabled=true]:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100',
  input: 'pointer-events-none absolute m-0 size-px opacity-0',
  text: 'relative z-[1] flex min-w-0 flex-1 flex-col gap-0.5 data-[bare=true]:absolute',
  head: 'flex min-h-5 flex-wrap items-center gap-2',
  label: 'text-sm font-medium leading-5 text-[color:var(--foreground)]',
  description: 'text-sm leading-5 text-[color:var(--muted-foreground)]',
  note: 'mt-2 text-sm font-semibold leading-5 tabular-nums text-[color:var(--foreground)]',
  lead: 'relative z-[1] inline-flex shrink-0 items-center justify-center data-[bare=true]:min-w-0 data-[bare=true]:flex-1',
  extra: 'mt-1 text-sm leading-5 text-[color:var(--muted-foreground)]',
  hidden: 'sr-only',
  sign: 'relative z-[1] mt-px inline-flex size-5 shrink-0 items-center justify-center rounded-full border border-solid border-[var(--border)] text-[color:var(--pk-cc-sign)] transition-[background-color,border-color] duration-200 data-[checked=true]:border-[var(--pk-cc-accent)] data-[checked=true]:bg-[var(--pk-cc-accent)] motion-reduce:transition-none',
  check: 'size-3 [stroke-dasharray:12] [stroke-dashoffset:12] transition-[stroke-dashoffset] duration-300 data-[checked=true]:delay-100 data-[checked=true]:[stroke-dashoffset:0] motion-reduce:transition-none',
  dot: 'size-2 scale-0 rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] data-[checked=true]:scale-100 motion-reduce:transition-none',
};

const DEFAULT_OPTIONS: ChoiceOption[] = [
  { value: 'starter', label: 'Starter', description: 'For one person and a first project.', note: '$9 a month' },
  { value: 'team', label: 'Team', description: 'Shared projects and roles for up to ten.', note: '$29 a month' },
  { value: 'studio', label: 'Studio', description: 'Unlimited members and priority help.', note: '$79 a month' },
];

const CURVES = {
  spring: 'cubic-bezier(0.34, 1.3, 0.5, 1)',
  smooth: 'cubic-bezier(0.22, 1, 0.36, 1)',
  linear: 'linear',
};

type Box = { x: number; y: number; w: number; h: number };

/** A single choice as cards: a frame slides to the one you pick, and the arrow keys move it like any radio group. */
export function ChoiceCards({
  options = DEFAULT_OPTIONS,
  value,
  defaultValue,
  onValueChange,
  multiple = false,
  values,
  defaultValues,
  onValuesChange,
  name,
  legend,
  layout = 'stack',
  columns = 3,
  minCardWidth = 176,
  indicator = 'check',
  duration = 380,
  easing = 'spring',
  radius = 12,
  accentColor = 'var(--foreground)',
  signColor = 'var(--background)',
  activeColor = 'color-mix(in oklab, var(--foreground) 4%, transparent)',
  ariaLabel,
  disabled = false,
  className,
}: ChoiceCardsProps) {
  const uid = useId();
  const [inner, setInner] = useState(defaultValue);
  const [innerList, setInnerList] = useState(defaultValues ?? []);
  const chosen = value ?? inner;
  const picked = new Set(multiple ? (values ?? innerList) : chosen === undefined ? [] : [chosen]);
  const index = multiple ? -1 : options.findIndex((option) => option.value === chosen);
  const grid = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLLabelElement | null)[]>([]);
  const [boxes, setBoxes] = useState<(Box | null)[]>([]);
  const shape = options.map((o) => o.value).join('\u0001');

  const measure = useCallback(() => {
    const next = cards.current.map((el) => (el ? { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight } : null));
    const same = (a: Box | null, b: Box | null) => (a && b ? a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h : a === b);
    setBoxes((prev) => (prev.length === next.length && prev.every((box, i) => same(box, next[i])) ? prev : next));
  }, []);

  useEffect(() => {
    measure();
    const el = grid.current;
    if (!el) return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    for (const card of cards.current) if (card) observer.observe(card);
    let live = true;
    document.fonts?.ready.then(() => live && measure());
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [measure, shape, layout, columns, indicator]);

  const pick = (next: string) => {
    if (!multiple) {
      if (value === undefined) setInner(next);
      onValueChange?.(next);
      return;
    }
    const list = options.map((option) => option.value).filter((v) => (v === next ? !picked.has(v) : picked.has(v)));
    if (values === undefined) setInnerList(list);
    onValuesChange?.(list);
  };

  const curve = CURVES[easing];
  const one = boxes[index];
  const most = Math.max(1, Math.round(columns));
  const share = (n: number) => `(100% - ${(n - 1) * 0.75}rem) / ${n}`;
  // Too narrow for a full row: halve it, so no card is left alone on the last one.
  const half = `min(${share(Math.ceil(most / 2))}, (${most * minCardWidth}px + ${(most - 1) * 0.75}rem - 100%) * 999)`;
  const template =
    layout === 'grid'
      ? `repeat(auto-fit, minmax(min(100%, max(${minCardWidth}px, ${share(most)}, ${half})), 1fr))`
      : 'minmax(0, 1fr)';

  return (
    <fieldset
      data-slot="choice-cards"
      role={multiple ? 'group' : 'radiogroup'}
      aria-label={ariaLabel}
      disabled={disabled}
      className={[S.root, className].filter(Boolean).join(' ')}
      style={
        {
          '--pk-cc-radius': `${radius}px`,
          '--pk-cc-accent': accentColor,
          '--pk-cc-sign': signColor,
          '--pk-cc-active': activeColor,
        } as CSSProperties
      }
    >
      {legend && <legend className={S.legend}>{legend}</legend>}
      <div ref={grid} className={S.grid} style={{ gridTemplateColumns: template }}>
        {options.map((option, i) => {
          const checked = multiple ? picked.has(option.value) : i === index;
          const off = disabled || !!option.disabled;
          const bare = option.showLabel === false && !option.badge && !option.description && !option.note && !option.children;
          return (
            <label
              key={option.value}
              ref={(node) => {
                cards.current[i] = node;
              }}
              data-checked={checked}
              data-disabled={off}
              className={S.card}
            >
              <input
                type={multiple ? 'checkbox' : 'radio'}
                name={name ?? uid}
                value={option.value}
                checked={checked}
                disabled={off}
                onChange={() => pick(option.value)}
                className={S.input}
              />
              {option.leading && <span data-bare={bare} className={S.lead}>{option.leading}</span>}
              <span data-bare={bare} className={S.text}>
                <span className={S.head}>
                  <span className={option.showLabel === false ? S.hidden : S.label}>{option.label}</span>
                  {option.badge}
                </span>
                {option.description && <span className={S.description}>{option.description}</span>}
                {option.note && <span className={S.note}>{option.note}</span>}
                {option.children && <span className={S.extra}>{option.children}</span>}
              </span>
              {indicator !== 'none' && (
                <span aria-hidden="true" data-checked={checked} className={S.sign}>
                  {indicator === 'check' ? (
                    <svg viewBox="0 0 12 12" fill="none" data-checked={checked} className={S.check}>
                      <path d="M2.5 6.25 5 8.75l4.5-5.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    <span data-checked={checked} className={S.dot} />
                  )}
                </span>
              )}
            </label>
          );
        })}
        {multiple
          ? options.map((option, i) => {
              const box = boxes[i];
              return (
                box && (
                  <span
                    key={option.value}
                    aria-hidden="true"
                    className={S.mark}
                    style={{
                      width: box.w,
                      height: box.h,
                      transform: `translate(${box.x}px, ${box.y}px)`,
                      opacity: picked.has(option.value) ? 1 : 0,
                      transition: `opacity ${duration}ms ${curve}`,
                    }}
                  />
                )
              );
            })
          : one && (
              <span
                aria-hidden="true"
                className={S.mark}
                style={{
                  width: one.w,
                  height: one.h,
                  transform: `translate(${one.x}px, ${one.y}px)`,
                  transition: `transform ${duration}ms ${curve}, width ${duration}ms ${curve}, height ${duration}ms ${curve}`,
                }}
              />
            )}
      </div>
    </fieldset>
  );
}
