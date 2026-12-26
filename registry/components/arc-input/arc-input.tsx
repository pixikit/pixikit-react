'use client';

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';

export type ArcInputProps = {
  /** Controlled value; leave undefined for uncontrolled usage. */
  value?: string;
  /** Initial value when the input is uncontrolled. */
  defaultValue?: string;
  /** Called with the new value on every keystroke. */
  onChange?: (value: string) => void;
  /** Called when the button is pressed or Enter is hit. */
  onSubmit?: (value: string) => void;
  /** Placeholder text rendered along the curve when empty. */
  placeholder?: string;
  /** Label of the curved submit button. */
  buttonText?: string;
  /** Semantic input type; email and number bring up the matching mobile keyboard. */
  type?: string;
  /** Name attribute forwarded to the underlying input. */
  name?: string;
  /** Accessible label; falls back to the placeholder. */
  ariaLabel?: string;
  /** Color preset; any explicit color prop overrides its theme value. */
  theme?: 'dark' | 'light';
  /** Width of the input bar (pixels or any CSS width value, e.g. "100%"). */
  width?: number | string;
  /** How many pixels the center of the bar arches above its ends; negative bends downward, 0 is flat. */
  bend?: number;
  /** Thickness of the input bar in pixels. */
  height?: number;
  /** Corner rounding of the bar; the button rounds proportionally. */
  cornerRadius?: number;
  /** Outline stroke width in pixels. */
  borderWidth?: number;
  /** Font size of the curved text and button label. */
  fontSize?: number;
  /** Fill color of the input bar; overrides the theme. */
  backgroundColor?: string;
  /** Color of the typed text and caret; overrides the theme. */
  textColor?: string;
  /** Color of the placeholder text; overrides the theme. */
  placeholderColor?: string;
  /** Color of the outline stroke; overrides the theme. */
  borderColor?: string;
  /** Fill of the submit button, the focus ring and the default icon chip; overrides the theme. */
  buttonColor?: string;
  /** Color of the button label; overrides the theme. */
  buttonTextColor?: string;
  /** Fill of the icon chip; defaults to the button color. */
  iconColor?: string;
  /** Size of the soft drop shadow under the bar. */
  shadowSize?: 'none' | 'sm' | 'md' | 'lg';
  /** Tint of the drop shadow; overrides the theme. */
  shadowColor?: string;
  /** Render the curved submit button. */
  showButton?: boolean;
  /** Render the leading icon chip. */
  showIcon?: boolean;
  /** Custom SVG content for the icon, centered at the origin; replaces the default envelope chip. */
  icon?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

const THEMES = {
  dark: { bar: '#1b1722', text: '#f5f5f5', hint: '#a3a1ad', line: '#392e4e', button: '#a855f7', label: '#ffffff', shadow: 'rgba(0, 0, 0, 0.45)' },
  light: { bar: '#ffffff', text: '#18181b', hint: '#8b8b94', line: '#d6d9ea', button: '#4763eb', label: '#ffffff', shadow: 'rgba(71, 99, 235, 0.22)' },
};

// Plain text input under the hood so the caret can be read; the type picks the keyboard.
const KEYBOARDS: Record<string, 'email' | 'numeric' | 'tel' | 'url' | 'search'> = { email: 'email', number: 'numeric', tel: 'tel', url: 'url', search: 'search' };

const SHADOWS = { none: '', sm: '0 4px 8px', md: '0 10px 22px', lg: '0 18px 40px' };
const PAD = 7;
const INSET = 5;

// The bar is a slice of a ring: offsets run across it, angles along it.
function ring(width: number, height: number, bend: number) {
  const up = bend < 0 ? -1 : 1;
  const rise = Math.max(0.01, Math.abs(bend));
  const half = Math.max(height, width / 2 - PAD);
  let low = 1e-7;
  let high = 1.4;
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    if ((rise / (2 * Math.sin(mid / 2) ** 2) + height / 2) * Math.sin(mid) > half) low = mid;
    else high = mid;
  }
  const spread = low;
  const radius = rise / (2 * Math.sin(spread / 2) ** 2);
  const cx = width / 2;
  const cy = up > 0 ? PAD + radius + height / 2 : PAD - (radius - height / 2) * Math.cos(spread);
  const at = (offset: number, angle: number): [number, number] => [
    cx + (radius + up * offset) * Math.sin(angle),
    cy - up * (radius + up * offset) * Math.cos(angle),
  ];
  const f = (point: [number, number]) => `${point[0].toFixed(2)} ${point[1].toFixed(2)}`;
  const sweep = up > 0 ? 1 : 0;
  const line = (offset: number, from: number, to: number) => {
    const r = (radius + up * offset).toFixed(2);
    return `M${f(at(offset, from))} A${r} ${r} 0 0 ${sweep} ${f(at(offset, to))}`;
  };
  const band = (bottom: number, top: number, from: number, to: number, corner: number) => {
    const c = Math.max(0, Math.min(corner, (top - bottom) / 2, ((to - from) * radius) / 2));
    const turn = (offset: number) => c / (radius + up * offset);
    const rt = (radius + up * top).toFixed(2);
    const rb = (radius + up * bottom).toFixed(2);
    return [
      `M${f(at(top, from + turn(top)))}`,
      `A${rt} ${rt} 0 0 ${sweep} ${f(at(top, to - turn(top)))}`,
      `Q${f(at(top, to))} ${f(at(top - c, to))}`,
      `L${f(at(bottom + c, to))}`,
      `Q${f(at(bottom, to))} ${f(at(bottom, to - turn(bottom)))}`,
      `A${rb} ${rb} 0 0 ${1 - sweep} ${f(at(bottom, from + turn(bottom)))}`,
      `Q${f(at(bottom, from))} ${f(at(bottom + c, from))}`,
      `L${f(at(top - c, from))}`,
      `Q${f(at(top, from))} ${f(at(top, from + turn(top)))}Z`,
    ].join('');
  };
  return { up, radius, spread, at, line, band, length: 2 * spread * radius, height: PAD * 2 + rise + height };
}

const S = {
  root: 'relative inline-block max-w-full align-middle',
  svg: 'block overflow-visible',
  input: 'absolute m-0 cursor-text appearance-none border-0 bg-transparent p-0 opacity-0 outline-none',
  button: 'absolute m-0 cursor-pointer appearance-none border-0 bg-transparent p-0 opacity-0',
  halo: 'motion-reduce:!transition-none',
  press: 'motion-reduce:!transition-none',
};

export function ArcInput({
  value,
  defaultValue = '',
  onChange,
  onSubmit,
  placeholder = 'Enter your email',
  buttonText = 'Get Started',
  type = 'email',
  name,
  ariaLabel,
  theme = 'dark',
  width = 450,
  bend = 28,
  height = 64,
  cornerRadius = 18,
  borderWidth = 1.5,
  fontSize = 16,
  backgroundColor,
  textColor,
  placeholderColor,
  borderColor,
  buttonColor,
  buttonTextColor,
  iconColor,
  shadowSize = 'md',
  shadowColor,
  showButton = true,
  showIcon = true,
  icon,
  className = '',
  style,
}: ArcInputProps) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const text = useRef<SVGTextElement>(null);
  const track = useRef<SVGPathElement>(null);
  const caret = useRef<SVGRectElement>(null);
  const probe = useRef<SVGTextElement>(null);
  const [inner, setInner] = useState(defaultValue);
  const [measured, setMeasured] = useState(typeof width === 'number' ? width : 450);
  const [labelWidth, setLabelWidth] = useState(buttonText.length * fontSize * 0.56);
  const [focused, setFocused] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [over, setOver] = useState(false);
  const [press, setPress] = useState<'rest' | 'hover' | 'down' | 'focus'>('rest');

  const current = value ?? inner;
  const palette = THEMES[theme] ?? THEMES.dark;
  const colors = {
    bar: backgroundColor || palette.bar,
    text: textColor || palette.text,
    hint: placeholderColor || palette.hint,
    line: borderColor || palette.line,
    button: buttonColor || palette.button,
    label: buttonTextColor || palette.label,
    shadow: shadowColor || palette.shadow,
  };
  const chip = iconColor || colors.button;
  const px = typeof width === 'number' ? width : measured;
  const shown = type === 'password' ? '•'.repeat(current.length) : current;

  useEffect(() => {
    const el = form.current;
    if (!el || typeof width === 'number') return;
    const read = () => setMeasured(el.offsetWidth || 450);
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, [width]);

  const g = useMemo(() => ring(px, height, bend), [px, height, bend]);
  const buttonLength = showButton ? Math.min(labelWidth + 48, g.length * 0.6) : 0;
  const angle = (distance: number) => -g.spread + distance / g.radius;
  const iconAt = 34;
  const textFrom = showIcon ? 60 : 24;
  const textTo = Math.max(textFrom + 10, g.length - (showButton ? INSET + buttonLength + 14 : 24));
  const base = -fontSize * 0.34;
  const buttonFrom = angle(g.length - INSET - buttonLength);
  const buttonTo = angle(g.length - INSET);
  const bar = g.band(-height / 2, height / 2, -g.spread, g.spread, cornerRadius);
  const buttonShape = g.band(-height / 2 + INSET, height / 2 - INSET, buttonFrom, buttonTo, (cornerRadius * (height - INSET * 2)) / height);
  const iconPoint = g.at(0, angle(iconAt));
  const degrees = (rad: number) => (g.up * rad * 180) / Math.PI;
  const left = g.at(0, angle(textFrom))[0];
  const right = g.at(0, angle(textTo))[0];
  const corners = [g.at(height / 2, buttonFrom), g.at(-height / 2, buttonFrom), g.at(height / 2, buttonTo), g.at(-height / 2, buttonTo)];
  const box = {
    left: Math.min(...corners.map((c) => c[0])),
    top: Math.min(...corners.map((c) => c[1])),
    right: Math.max(...corners.map((c) => c[0])),
    bottom: Math.max(...corners.map((c) => c[1])),
  };

  useLayoutEffect(() => {
    const next = probe.current?.getComputedTextLength() ?? 0;
    if (next > 0 && Math.abs(next - labelWidth) > 0.5) setLabelWidth(next);
  }, [buttonText, fontSize, labelWidth]);

  // Long values keep their tail in view, like a scrolled input.
  useLayoutEffect(() => {
    const el = text.current;
    if (!el) return;
    const long = shown.length > 0 && el.getComputedTextLength() > textTo - textFrom + 0.5;
    if (long !== over) setOver(long);
  }, [shown, textTo, textFrom, fontSize, over]);

  useLayoutEffect(() => {
    const mark = caret.current;
    const el = text.current;
    const path = track.current;
    if (!mark || !el || !path || !focused) return;
    const count = shown.length;
    const index = Math.min(cursor, count);
    try {
      let point: { x: number; y: number };
      let turn: number;
      if (count === 0) {
        point = path.getPointAtLength(0);
        turn = degrees(angle(textFrom));
      } else {
        point = index < count ? el.getStartPositionOfChar(index) : el.getEndPositionOfChar(count - 1);
        turn = el.getRotationOfChar(Math.min(index, count - 1));
      }
      mark.setAttribute('transform', `translate(${point.x.toFixed(2)} ${point.y.toFixed(2)}) rotate(${turn.toFixed(2)})`);
      mark.style.visibility = 'visible';
    } catch {
      mark.style.visibility = 'hidden';
    }
  });

  const readCursor = () => {
    const el = input.current;
    if (!el) return;
    const from = el.selectionStart ?? el.value.length;
    const to = el.selectionEnd ?? from;
    setCursor(el.selectionDirection === 'backward' ? from : to);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit?.(current);
  };

  const lift = press === 'hover' ? 'brightness(1.08)' : press === 'down' ? 'brightness(0.92)' : 'none';

  return (
    <form ref={form} className={`${S.root} ${className}`} style={{ width, ...style }} onSubmit={submit} noValidate>
      <svg className={S.svg} width={px} height={g.height} viewBox={`0 0 ${px} ${g.height}`} aria-hidden="true">
        <path d={bar} fill={colors.bar} style={{ filter: SHADOWS[shadowSize] ? `drop-shadow(${SHADOWS[shadowSize]} ${colors.shadow})` : 'none' }} />
        <path
          d={bar}
          fill="none"
          stroke={colors.button}
          strokeWidth={borderWidth + 4}
          className={S.halo}
          style={{ opacity: focused ? 0.4 : 0, transition: 'opacity 180ms ease' }}
        />
        {borderWidth > 0 && <path d={bar} fill="none" stroke={colors.line} strokeWidth={borderWidth} />}
        {showIcon && (
          <g transform={`translate(${iconPoint[0].toFixed(2)} ${iconPoint[1].toFixed(2)}) rotate(${degrees(angle(iconAt)).toFixed(2)})`}>
            {icon ?? (
              <>
                <rect x={-14} y={-11} width={28} height={22} rx={6} fill={chip} />
                <rect x={-7.5} y={-5.5} width={15} height={11} rx={1.5} fill="none" stroke="#ffffff" strokeWidth={1.5} />
                <path d="M-7 -4.5 0 1 7 -4.5" fill="none" stroke="#ffffff" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
              </>
            )}
          </g>
        )}
        <path ref={track} id={`${id}-text`} d={g.line(base, angle(textFrom), angle(textTo))} fill="none" />
        <text ref={text} fontSize={fontSize} fill={shown ? colors.text : colors.hint} style={{ whiteSpace: 'pre' }}>
          <textPath href={`#${id}-text`} startOffset={over ? '100%' : '0%'} textAnchor={over ? 'end' : 'start'}>
            {shown || placeholder}
          </textPath>
        </text>
        <rect ref={caret} x={-0.75} y={-fontSize * 0.86} width={1.5} height={fontSize * 1.12} fill={colors.text} style={{ visibility: 'hidden', display: focused ? undefined : 'none' }}>
          <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.5;0.5;1" dur="1.1s" repeatCount="indefinite" />
        </rect>
        {showButton && (
          <>
            <path className={S.press} d={buttonShape} fill={colors.button} style={{ filter: lift, transition: 'filter 160ms ease' }} />
            {press === 'focus' && <path d={buttonShape} fill="none" stroke={colors.label} strokeWidth={2} opacity={0.7} />}
            <path id={`${id}-label`} d={g.line(base, buttonFrom, buttonTo)} fill="none" />
            <text fontSize={fontSize} fontWeight={600} fill={colors.label}>
              <textPath href={`#${id}-label`} startOffset="50%" textAnchor="middle">
                {buttonText}
              </textPath>
            </text>
            <text ref={probe} fontSize={fontSize} fontWeight={600} visibility="hidden">
              {buttonText}
            </text>
          </>
        )}
      </svg>
      <input
        ref={input}
        className={S.input}
        type={type === 'password' ? 'password' : 'text'}
        inputMode={KEYBOARDS[type]}
        name={name}
        value={current}
        aria-label={ariaLabel ?? placeholder}
        autoComplete="off"
        style={{ left, top: PAD, width: Math.max(0, right - left), height: g.height - PAD * 2, fontSize }}
        onChange={(event) => {
          if (value === undefined) setInner(event.target.value);
          const spot = event.target.selectionStart ?? event.target.value.length;
          setCursor(spot);
          onChange?.(event.target.value);
        }}
        onFocus={() => {
          setFocused(true);
          readCursor();
        }}
        onBlur={() => setFocused(false)}
        onSelect={readCursor}
        onKeyUp={readCursor}
        onClick={readCursor}
      />
      {showButton && (
        <button
          type="submit"
          className={S.button}
          aria-label={buttonText}
          style={{ left: box.left, top: box.top, width: box.right - box.left, height: box.bottom - box.top }}
          onPointerEnter={() => setPress('hover')}
          onPointerLeave={() => setPress('rest')}
          onPointerDown={() => setPress('down')}
          onPointerUp={() => setPress('hover')}
          onFocus={(event) => {
            if (event.currentTarget.matches(':focus-visible')) setPress('focus');
          }}
          onBlur={() => setPress('rest')}
        />
      )}
    </form>
  );
}
