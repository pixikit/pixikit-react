'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';

export type SegmentedControlProps = {
  /** The choices, in order. */
  options?: string[];
  /** The chosen option, when you hold the state. */
  value?: string;
  /** The option chosen at first, when the control holds the state. */
  defaultValue?: string;
  /** Called with the option the user picks. */
  onValueChange?: (value: string) => void;
  /** Options that cannot be picked. */
  disabledOptions?: string[];
  /** `row` lays the options side by side, `column` stacks them. */
  orientation?: 'row' | 'column';
  /** Control height in a row, and the height of each option in a column, in px. */
  height?: number;
  /** Space between the track edge and the options, in px. */
  padding?: number;
  /** Space left and right of each label, in px. */
  itemPaddingX?: number;
  /** Space between options, in px. */
  gap?: number;
  /** Corner radius of the track, in px. */
  radius?: number;
  /** Corner radius of the sliding pill, in px. */
  pillRadius?: number;
  /** Label size, in px. */
  fontSize?: number;
  /** Label weight. */
  fontWeight?: number;
  /** Seconds the pill takes to slide and resize. */
  duration?: number;
  /** How the pill moves. */
  easing?: 'ease' | 'ease-out' | 'ease-in-out' | 'spring' | 'linear';
  /** Track fill. */
  trackColor?: string;
  /** Track border colour. */
  borderColor?: string;
  /** Track border width, in px. */
  borderWidth?: number;
  /** Fill of the sliding pill. */
  pillColor?: string;
  /** Label colour of the options that are not chosen. */
  textColor?: string;
  /** Label colour of the chosen option. */
  activeTextColor?: string;
  /** Stretches the control to its container and shares the width between the options. */
  fullWidth?: boolean;
  /** Turns the whole control off. */
  disabled?: boolean;
  /** Name for the group, read by screen readers. */
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'relative inline-flex items-stretch border-solid align-middle data-[orientation=column]:flex-col data-[full=true]:flex data-[full=true]:w-full data-[disabled=true]:opacity-50',
  pill: 'pointer-events-none absolute left-0 top-0 motion-reduce:transition-none',
  item: 'relative inline-flex cursor-pointer select-none items-center justify-center whitespace-nowrap border-0 bg-transparent font-[inherit] leading-none text-[color:var(--pk-sc-text)] outline-none transition-colors duration-[250ms] hover:text-[color:var(--pk-sc-active)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-[color:var(--pk-sc-text)] data-[active=true]:text-[color:var(--pk-sc-active)] data-[full=true]:flex-1 motion-reduce:transition-none',
};

const DEFAULT_OPTIONS = ['Personal', 'Team'];

const CURVES = {
  ease: 'ease',
  'ease-out': 'cubic-bezier(0.22, 1, 0.36, 1)',
  'ease-in-out': 'cubic-bezier(0.65, 0, 0.35, 1)',
  spring: 'cubic-bezier(0.34, 1.4, 0.5, 1)',
  linear: 'linear',
};

type Box = { x: number; y: number; w: number; h: number };

/** A row of options with a pill that slides and resizes to the chosen one. */
export function SegmentedControl({
  options = DEFAULT_OPTIONS,
  value,
  defaultValue,
  onValueChange,
  disabledOptions = [],
  orientation = 'row',
  height = 45,
  padding = 4,
  itemPaddingX = 14,
  gap = 0,
  radius = 14,
  pillRadius = 10,
  fontSize = 12,
  fontWeight = 400,
  duration = 0.3,
  easing = 'ease',
  trackColor = 'transparent',
  borderColor = 'var(--border)',
  borderWidth = 1,
  pillColor = 'var(--muted)',
  textColor = 'var(--muted-foreground)',
  activeTextColor = 'var(--foreground)',
  fullWidth = false,
  disabled = false,
  ariaLabel = 'Options',
  className = '',
  style,
}: SegmentedControlProps) {
  const [inner, setInner] = useState(defaultValue ?? options[0]);
  const chosen = value ?? (options.includes(inner) ? inner : options[0]);
  const root = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const [box, setBox] = useState<Box | null>(null);
  const [moving, setMoving] = useState(false);
  const index = Math.max(0, options.indexOf(chosen));
  const optionKey = options.join('\u0001');

  // Layout units, so the pill stays right under a scaled ancestor.
  const measure = useCallback(() => {
    const el = items.current[index];
    if (!el) return;
    const next = { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
    setBox((prev) => (prev && prev.x === next.x && prev.y === next.y && prev.w === next.w && prev.h === next.h ? prev : next));
  }, [index]);

  useEffect(() => {
    measure();
    const el = root.current;
    if (!el) return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    let live = true;
    document.fonts?.ready.then(() => live && measure());
    // The first placement must not animate.
    const frame = requestAnimationFrame(() => setMoving(true));
    return () => {
      live = false;
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [measure, optionKey, orientation, height, padding, itemPaddingX, gap, fontSize, fontWeight, fullWidth, borderWidth]);

  const pick = (option: string) => {
    if (disabled || disabledOptions.includes(option) || option === chosen) return;
    if (value === undefined) setInner(option);
    onValueChange?.(option);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown';
    const back = event.key === 'ArrowLeft' || event.key === 'ArrowUp';
    const edge = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : -1;
    if (!forward && !back && edge < 0) return;
    event.preventDefault();
    const usable = (i: number) => !disabledOptions.includes(options[i]);
    let next = edge >= 0 ? edge : index;
    for (let step = 0; step < options.length; step += 1) {
      if (edge < 0 || step > 0) next = (next + (back || event.key === 'End' ? -1 : 1) + options.length) % options.length;
      if (usable(next)) break;
    }
    if (!usable(next)) return;
    pick(options[next]);
    items.current[next]?.focus();
  };

  return (
    <div
      ref={root}
      role="radiogroup"
      aria-label={ariaLabel}
      aria-orientation={orientation === 'column' ? 'vertical' : 'horizontal'}
      aria-disabled={disabled || undefined}
      data-orientation={orientation}
      data-full={fullWidth}
      data-disabled={disabled}
      onKeyDown={onKeyDown}
      className={[S.root, className].filter(Boolean).join(' ')}
      style={
        {
          height: orientation === 'row' ? height : undefined,
          padding,
          gap,
          borderRadius: radius,
          borderWidth,
          borderColor,
          backgroundColor: trackColor,
          fontSize,
          fontWeight,
          '--pk-sc-text': textColor,
          '--pk-sc-active': activeTextColor,
          ...style,
        } as CSSProperties
      }
    >
      <span
        aria-hidden="true"
        className={S.pill}
        style={{
          width: box?.w ?? 0,
          height: box?.h ?? 0,
          transform: `translate(${box?.x ?? 0}px, ${box?.y ?? 0}px)`,
          opacity: box ? 1 : 0,
          borderRadius: pillRadius,
          backgroundColor: pillColor,
          transition: moving ? `transform ${duration}s ${CURVES[easing]}, width ${duration}s ${CURVES[easing]}, height ${duration}s ${CURVES[easing]}, background-color 0.25s` : 'none',
        }}
      />
      {options.map((option, i) => (
        <button
          key={option}
          ref={(node) => {
            items.current[i] = node;
          }}
          type="button"
          role="radio"
          aria-checked={i === index}
          tabIndex={i === index ? 0 : -1}
          disabled={disabled || disabledOptions.includes(option)}
          data-active={i === index}
          data-full={fullWidth}
          onClick={() => pick(option)}
          className={S.item}
          style={{ padding: `0 ${itemPaddingX}px`, minHeight: orientation === 'column' ? height - padding * 2 - borderWidth * 2 : undefined, borderRadius: pillRadius }}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
