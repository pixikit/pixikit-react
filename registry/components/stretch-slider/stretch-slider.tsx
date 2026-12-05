'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';

export type StretchSliderProps = {
  /** Controlled value. Pair it with onChange. */
  value?: number;
  /** Starting value when uncontrolled. */
  defaultValue?: number;
  /** Lowest value of the range. */
  startingValue?: number;
  /** Highest value of the range. */
  maxValue?: number;
  /** Snaps the value to stepSize increments. */
  isStepped?: boolean;
  /** Size of each step when isStepped is on. */
  stepSize?: number;
  /** Called as the value changes. */
  onChange?: (value: number) => void;
  /** Called when a drag, key press or scroll finishes. */
  onChangeEnd?: (value: number) => void;
  /** Direction of the track. Vertical sliders fill from the bottom. */
  orientation?: 'horizontal' | 'vertical';
  /** Icon at the start of the track. Pass null to hide it. */
  leftIcon?: ReactNode;
  /** Icon at the end of the track. Pass null to hide it. */
  rightIcon?: ReactNode;
  /** Puts the icons beside the track, or inside it once the track is thick enough to hold them. */
  iconPlacement?: 'outside' | 'inside';
  /** Where the value shows. Bubble rides above the fill while the slider is active. */
  valuePosition?: 'top' | 'bubble' | 'inside' | 'none';
  /** Formats the shown value and the value read by screen readers. */
  formatValue?: (value: number) => string;
  /** Marks along the track. True marks every step, or every tenth when not stepped. An array marks those values. */
  ticks?: boolean | number[];
  /** Shows a round handle at the end of the fill. */
  thumb?: boolean;
  /** Value the fill grows from. Set it to the middle of the range for a centered, two-way fill. */
  fillFrom?: number;
  /** Track thickness in px at rest. */
  thickness?: number;
  /** Track thickness in px while hovered, focused or dragged. */
  activeThickness?: number;
  /** Corner radius of the track in px. Fully round when left out. */
  radius?: number;
  /** Opacity while idle. The slider brightens to full when active. */
  restOpacity?: number;
  /** Hovering activates the slider. When off it only grows while pressed or focused. */
  growOnHover?: boolean;
  /** Furthest the track stretches in px when pulled past an end. 0 turns the stretch off. */
  maxStretch?: number;
  /** How much the track wobbles as it springs back, from 0 to 0.95. */
  bounce?: number;
  /** Pressing the track jumps to the pointer. When off, dragging moves the value from where it was. */
  jumpToClick?: boolean;
  /** Lets the scroll wheel change the value. */
  wheel?: boolean;
  /** Color of the empty track. */
  trackColor?: string;
  /** Color of the fill. */
  rangeColor?: string;
  /** Color of the outside icons. */
  iconColor?: string;
  /** Color of icons, values and ticks over the empty track. */
  contentColor?: string;
  /** Color of icons, values and ticks over the fill. Auto picks light or dark from the fill color. */
  fillContentColor?: string;
  /** Color of the handle. */
  thumbColor?: string;
  /** Turns off interaction and dims the slider. */
  disabled?: boolean;
  /** Accessible name of the slider. */
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
};

const speaker = (waves: ReactNode) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" />
    {waves}
  </svg>
);
const QUIET = speaker(<path d="M15.5 9.5a3.5 3.5 0 0 1 0 5" />);
const LOUD = speaker(
  <>
    <path d="M15.5 9.5a3.5 3.5 0 0 1 0 5" />
    <path d="M18 7a7 7 0 0 1 0 10" />
  </>,
);

const INSIDE_MIN = 22;

const S = {
  root: 'flex w-full flex-col items-stretch gap-1 transition-opacity duration-200',
  value: 'text-center text-xs tabular-nums leading-4',
  row: 'flex min-h-0 flex-1 items-center gap-3',
  icon: 'flex shrink-0 items-center justify-center will-change-transform',
  area: 'relative min-w-0 flex-1 cursor-pointer touch-none select-none outline-none',
  track: 'absolute overflow-hidden transition-[height,width] duration-200 ease-out',
  fill: 'absolute',
  layer: 'pointer-events-none absolute inset-0',
  tick: 'absolute opacity-60',
  inner: 'absolute flex items-center justify-center',
  text: 'absolute inset-0 flex items-center justify-center text-[11px] font-semibold tabular-nums leading-none',
  thumb: 'pointer-events-none absolute rounded-full transition-[height,width] duration-200 ease-out',
  bubble: 'pointer-events-none absolute whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums leading-4 transition-[opacity,scale] duration-150',
  ring: 'pointer-events-none absolute rounded-[inherit]',
};

export function StretchSlider({
  value,
  defaultValue = 50,
  startingValue = 0,
  maxValue = 100,
  isStepped = false,
  stepSize = 1,
  onChange,
  onChangeEnd,
  orientation = 'horizontal',
  leftIcon = QUIET,
  rightIcon = LOUD,
  iconPlacement = 'outside',
  valuePosition = 'top',
  formatValue,
  ticks = false,
  thumb = false,
  fillFrom,
  thickness = 6,
  activeThickness = 12,
  radius,
  restOpacity = 0.7,
  growOnHover = true,
  maxStretch = 50,
  bounce = 0.5,
  jumpToClick = true,
  wheel = false,
  trackColor = 'color-mix(in srgb, currentColor 18%, transparent)',
  rangeColor = 'currentColor',
  iconColor = 'currentColor',
  contentColor = 'currentColor',
  fillContentColor = 'auto',
  thumbColor = '#ffffff',
  disabled = false,
  ariaLabel = 'Slider',
  className = '',
  style,
}: StretchSliderProps) {
  const vertical = orientation === 'vertical';
  const span = maxValue - startingValue || 1;
  const fit = useCallback(
    (next: number) => {
      const snapped = isStepped && stepSize > 0 ? startingValue + Math.round((next - startingValue) / stepSize) * stepSize : next;
      return Math.min(maxValue, Math.max(startingValue, Number(snapped.toFixed(6))));
    },
    [isStepped, stepSize, startingValue, maxValue],
  );

  const root = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const [inner, setInner] = useState(() => fit(defaultValue));
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [drag, setDrag] = useState(false);
  const [contrast, setContrast] = useState('#ffffff');
  const current = fit(value ?? inner);
  const latest = useRef(current);
  useEffect(() => {
    latest.current = current;
  });
  const spring = useRef({ s: 0, v: 0, frame: 0, last: 0 });
  const grab = useRef<null | { start: number; from: number }>(null);
  const settle = useRef(0);

  const active = !disabled && (drag || focus || (growOnHover && hover));
  const thick = active ? activeThickness : thickness;
  const inside = iconPlacement === 'inside' && Math.max(thickness, activeThickness) >= INSIDE_MIN;
  const places = isStepped ? (String(stepSize).split('.')[1]?.length ?? 0) : Math.abs(span) >= 20 ? 0 : 2;
  const label = formatValue ? formatValue(current) : current.toFixed(places);
  const at = (v: number) => Math.min(1, Math.max(0, (v - startingValue) / span));
  const spot = at(current);
  const origin = at(fillFrom ?? startingValue);
  const low = Math.min(spot, origin);
  const high = Math.max(spot, origin);
  const onFill = fillContentColor === 'auto' ? contrast : fillContentColor;

  // Auto content color: dark text on a light fill, light text on a dark one.
  useLayoutEffect(() => {
    if (fillContentColor !== 'auto' || !fill.current) return;
    const parts = getComputedStyle(fill.current).backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [];
    const light = parts.length >= 3 && (parts[0] * 299 + parts[1] * 587 + parts[2] * 114) / 1000 > 150;
    setContrast(light ? '#111111' : '#ffffff');
  }, [fillContentColor, rangeColor]);

  const paint = useCallback(() => {
    const el = root.current;
    if (!el) return;
    const s = spring.current.s;
    el.style.setProperty('--pull-end', `${Math.max(0, s).toFixed(2)}px`);
    el.style.setProperty('--pull-start', `${Math.max(0, -s).toFixed(2)}px`);
    el.style.setProperty('--squeeze', (1 - 0.25 * Math.min(1, Math.abs(s) / Math.max(1, maxStretch))).toFixed(3));
  }, [maxStretch]);

  const release = useCallback(() => {
    const m = spring.current;
    const omega = Math.PI * 7;
    const damping = 1 - Math.min(0.95, Math.max(0, bounce));
    const step = (now: number) => {
      const dt = Math.min(0.032, (now - (m.last || now)) / 1000);
      m.last = now;
      m.v += (-omega * omega * m.s - 2 * damping * omega * m.v) * dt;
      m.s += m.v * dt;
      const done = Math.abs(m.s) < 0.1 && Math.abs(m.v) < 2;
      if (done) m.s = m.v = m.last = 0;
      paint();
      m.frame = done ? 0 : requestAnimationFrame(step);
    };
    cancelAnimationFrame(m.frame);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      m.s = m.v = m.frame = 0;
      paint();
      return;
    }
    m.last = 0;
    m.frame = requestAnimationFrame(step);
  }, [bounce, paint]);

  useEffect(
    () => () => {
      cancelAnimationFrame(spring.current.frame);
      spring.current.frame = 0;
      window.clearTimeout(settle.current);
    },
    [],
  );

  const commit = useCallback(
    (next: number) => {
      const fitted = fit(next);
      if (fitted === latest.current) return;
      latest.current = fitted;
      if (value === undefined) setInner(fitted);
      onChange?.(fitted);
    },
    [fit, value, onChange],
  );

  // Pointer position along the track as 0..1, unclamped, plus the track length in layout px.
  const read = (event: { clientX: number; clientY: number }) => {
    const el = area.current;
    if (!el) return { t: 0, length: 1 };
    const rect = el.getBoundingClientRect();
    const t = vertical ? 1 - (event.clientY - rect.top) / (rect.height || 1) : (event.clientX - rect.left) / (rect.width || 1);
    return { t, length: vertical ? el.offsetHeight : el.offsetWidth };
  };

  const onDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || event.button > 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    cancelAnimationFrame(spring.current.frame);
    spring.current.frame = 0;
    const { t } = read(event);
    grab.current = { start: t, from: jumpToClick ? t : at(latest.current) };
    setDrag(true);
    if (jumpToClick) commit(startingValue + Math.min(1, Math.max(0, t)) * span);
  };

  const onMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const g = grab.current;
    if (!g) return;
    const { t, length } = read(event);
    const raw = g.from + (t - g.start);
    commit(startingValue + Math.min(1, Math.max(0, raw)) * span);
    const past = (raw > 1 ? raw - 1 : raw < 0 ? raw : 0) * length;
    const limit = Math.max(0, maxStretch);
    spring.current.s = limit > 0 ? limit * Math.tanh(past / limit) : 0;
    spring.current.v = 0;
    paint();
  };

  const onUp = () => {
    if (!grab.current) return;
    grab.current = null;
    setDrag(false);
    release();
    onChangeEnd?.(latest.current);
  };

  const onKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const unit = isStepped && stepSize > 0 ? stepSize : span / 100;
    const moves: Record<string, number> = { ArrowRight: unit, ArrowUp: unit, ArrowLeft: -unit, ArrowDown: -unit, PageUp: unit * 10, PageDown: -unit * 10 };
    const next = event.key === 'Home' ? startingValue : event.key === 'End' ? maxValue : event.key in moves ? latest.current + moves[event.key] : null;
    if (next === null) return;
    event.preventDefault();
    commit(next);
  };

  useEffect(() => {
    const el = area.current;
    if (!el || !wheel || disabled) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const unit = isStepped && stepSize > 0 ? stepSize : span / 100;
      commit(latest.current + (event.deltaY < 0 ? unit : -unit) * (isStepped ? 1 : Math.max(1, Math.round(Math.abs(event.deltaY) / 40))));
      window.clearTimeout(settle.current);
      settle.current = window.setTimeout(() => onChangeEnd?.(latest.current), 160);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [wheel, disabled, isStepped, stepSize, span, commit, onChangeEnd]);

  const marks = Array.isArray(ticks)
    ? ticks
    : ticks
      ? Array.from({ length: Math.min(200, Math.floor(span / (isStepped && stepSize > 0 ? stepSize : span / 10) + 1e-6) + 1) }, (_, i) => startingValue + i * (isStepped && stepSize > 0 ? stepSize : span / 10))
      : [];

  const along = (from: number, size: number): CSSProperties => (vertical ? { bottom: `${from * 100}%`, height: `${size * 100}%`, left: 0, right: 0 } : { left: `${from * 100}%`, width: `${size * 100}%`, top: 0, bottom: 0 });
  const point = (p: number): CSSProperties => (vertical ? { bottom: `${p * 100}%`, left: '50%', translate: '-50% 50%' } : { left: `${p * 100}%`, top: '50%', translate: '-50% -50%' });
  const round = radius ?? 9999;
  const trackBox: CSSProperties = vertical
    ? { left: '50%', translate: '-50% 0', width: `calc(${thick}px * var(--squeeze, 1))`, top: 'calc(var(--pull-end, 0px) * -1)', bottom: 'calc(var(--pull-start, 0px) * -1)' }
    : { top: '50%', translate: '0 -50%', height: `calc(${thick}px * var(--squeeze, 1))`, left: 'calc(var(--pull-start, 0px) * -1)', right: 'calc(var(--pull-end, 0px) * -1)' };
  const reach = Math.max(34, activeThickness + 10, thickness + 10);

  const layer = (color: string, clip?: string) => (
    <div className={S.layer} style={{ color, clipPath: clip }}>
      {marks.map((mark, index) => (
        <span
          key={index}
          className={S.tick}
          style={{ ...point(at(mark)), background: 'currentColor', borderRadius: 1, ...(vertical ? { height: 1.5, width: '50%', minWidth: 2 } : { width: 1.5, height: '50%', minHeight: 2 }) }}
        />
      ))}
      {inside && leftIcon ? (
        <span className={S.inner} style={{ opacity: thick >= INSIDE_MIN ? 1 : 0, ...(vertical ? { bottom: 8, left: 0, right: 0 } : { left: 8, top: 0, bottom: 0 }) }}>
          {leftIcon}
        </span>
      ) : null}
      {inside && rightIcon ? (
        <span className={S.inner} style={{ opacity: thick >= INSIDE_MIN ? 1 : 0, ...(vertical ? { top: 8, left: 0, right: 0 } : { right: 8, top: 0, bottom: 0 }) }}>
          {rightIcon}
        </span>
      ) : null}
      {valuePosition === 'inside' ? (
        <span className={S.text} style={{ opacity: thick >= 16 ? 1 : 0 }}>
          {label}
        </span>
      ) : null}
    </div>
  );

  const outside = (node: ReactNode, pull: string, sign: number) =>
    node && !inside ? (
      <span className={S.icon} style={{ color: iconColor, translate: vertical ? `0 calc(var(${pull}, 0px) * ${-sign})` : `calc(var(${pull}, 0px) * ${sign}) 0` }}>
        {node}
      </span>
    ) : null;

  return (
    <div
      ref={root}
      className={`${S.root} ${className}`}
      style={{
        opacity: disabled ? 0.4 : active ? 1 : restOpacity,
        pointerEvents: disabled ? 'none' : undefined,
        ...(vertical ? { width: 'auto', height: '100%', minHeight: 160, alignItems: 'center' } : null),
        ...style,
      }}
    >
      {valuePosition === 'top' ? (
        <span className={S.value} style={{ color: contentColor }}>
          {label}
        </span>
      ) : null}
      <div className={S.row} style={vertical ? { flexDirection: 'column-reverse' } : undefined}>
        {outside(leftIcon, '--pull-start', -1)}
        <div
          ref={area}
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-label={ariaLabel}
          aria-orientation={orientation}
          aria-valuemin={startingValue}
          aria-valuemax={maxValue}
          aria-valuenow={current}
          aria-valuetext={formatValue ? label : undefined}
          aria-disabled={disabled || undefined}
          className={S.area}
          style={vertical ? { width: reach, alignSelf: 'center' } : { height: reach }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerEnter={() => setHover(true)}
          onPointerLeave={() => setHover(false)}
          onFocus={(event) => setFocus(event.currentTarget.matches(':focus-visible'))}
          onBlur={() => setFocus(false)}
          onKeyDown={onKey}
          onKeyUp={(event) => {
            if (/^(Arrow|Page|Home|End)/.test(event.key)) onChangeEnd?.(latest.current);
          }}
        >
          <div className={S.track} style={{ ...trackBox, background: trackColor, borderRadius: round }}>
            <div ref={fill} className={S.fill} style={{ ...along(low, high - low), background: rangeColor, borderRadius: 'inherit' }} />
            {layer(contentColor)}
            {layer(onFill, vertical ? `inset(${(1 - high) * 100}% 0 ${low * 100}% 0)` : `inset(0 ${(1 - high) * 100}% 0 ${low * 100}%)`)}
          </div>
          {thumb ? (
            <span
              className={S.thumb}
              style={{ ...point(spot), width: Math.max(16, thick + 8), height: Math.max(16, thick + 8), background: thumbColor, boxShadow: '0 0 0 1px color-mix(in srgb, currentColor 22%, transparent)' }}
            />
          ) : null}
          {valuePosition === 'bubble' ? (
            <span
              className={S.bubble}
              style={{
                background: rangeColor,
                color: onFill,
                opacity: active ? 1 : 0,
                scale: active ? '1' : '0.8',
                ...(vertical ? { bottom: `${spot * 100}%`, left: `calc(50% + ${thick / 2 + 10}px)`, translate: '0 50%' } : { left: `${spot * 100}%`, bottom: `calc(50% + ${thick / 2 + 8}px)`, translate: '-50% 0' }),
              }}
            >
              {label}
            </span>
          ) : null}
          {focus ? <span className={S.ring} style={{ ...trackBox, borderRadius: round, outline: '2px solid currentColor', outlineOffset: 3 }} /> : null}
        </div>
        {outside(rightIcon, '--pull-end', 1)}
      </div>
    </div>
  );
}
