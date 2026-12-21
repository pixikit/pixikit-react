'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { originFor, tabbables, useDismiss, usePortal, usePosition, usePresence } from '@/lib/pixikit/layer';
import { Popover } from '@/components/pixikit/popover';
import './color-picker.css';

export type ColorPickerProps = {
  /** The color as hex, `#rrggbb` or `#rrggbbaa`, when you hold the state. */
  value?: string;
  /** The color at first, when the picker holds the state. */
  defaultValue?: string;
  /** Called with the new hex. With `alpha` on it has two more digits when the color is not fully opaque. */
  onChange?: (value: string) => void;
  /** Adds an opacity slider. */
  alpha?: boolean;
  /** The swatches in the row under the picker. */
  presets?: string[];
  /** `field` shows a box with the swatch, the hex and a chevron; `button` shows only a small swatch button. */
  triggerStyle?: 'field' | 'button';
  /** The height of the box when `triggerStyle` is `field`. */
  size?: 'sm' | 'md' | 'lg';
  /** The text that names the field. */
  label?: string;
  /** Help text under the field. */
  hint?: string;
  /** An error message. It marks the field invalid and is linked to it. */
  error?: string;
  /** Stops the user from changing the color. */
  disabled?: boolean;
  /** Posts the hex under this name in a form, through a hidden input. */
  name?: string;
  className?: string;
  id?: string;
};

type Hsva = { h: number; s: number; v: number; a: number };

const PRESETS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#6366f1', '#a855f7', '#ec4899', '#64748b', '#111827', '#ffffff'];

const CHECK = 'repeating-conic-gradient(#8884 0% 25%, transparent 0% 50%) 50% / 10px 10px';

const S = {
  root: 'pk-color-picker',
  label: 'pk-color-picker__label',
  trigger: 'pk-color-picker__trigger',
  swatch: 'pk-color-picker__swatch',
  fill: 'pk-color-picker__fill',
  value: 'pk-color-picker__value',
  chevron: 'pk-color-picker__chevron',
  panel: 'pk-color-picker__panel',
  body: 'pk-color-picker__body',
  area: 'pk-color-picker__area',
  areaThumb: 'pk-color-picker__thumb',
  track: 'pk-color-picker__track',
  bar: 'pk-color-picker__bar',
  barFill: 'pk-color-picker__fill',
  trackThumb: 'pk-color-picker__thumb pk-color-picker__thumb--track',
  hexRow: 'pk-color-picker__hex-row',
  hexBox: 'pk-color-picker__hex-box',
  hash: 'pk-color-picker__hash',
  hex: 'pk-color-picker__hex',
  presets: 'pk-color-picker__presets',
  preset: 'pk-color-picker__preset',
  message: 'pk-color-picker__message',
  lock: 'pk-color-picker__lock',
  sr: 'pk-color-picker__sr',
};

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const two = (n: number) => n.toString(16).padStart(2, '0');

function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return [f(5), f(3), f(1)].map((x) => Math.round(x * 255)) as [number, number, number];
}

function rgbToHsv(r: number, g: number, b: number) {
  const [rr, gg, bb] = [r / 255, g / 255, b / 255];
  const max = Math.max(rr, gg, bb);
  const d = max - Math.min(rr, gg, bb);
  let h = 0;
  if (d) {
    if (max === rr) h = ((gg - bb) / d + 6) % 6;
    else if (max === gg) h = (bb - rr) / d + 2;
    else h = (rr - gg) / d + 4;
  }
  return { h: h * 60, s: max ? d / max : 0, v: max };
}

function parseHex(input: string): Hsva | null {
  let t = input.trim().replace(/^#/, '');
  if (!/^[0-9a-f]+$/i.test(t)) return null;
  if (t.length === 3 || t.length === 4) t = [...t].map((c) => c + c).join('');
  if (t.length !== 6 && t.length !== 8) return null;
  const n = (i: number) => parseInt(t.slice(i, i + 2), 16);
  return { ...rgbToHsv(n(0), n(2), n(4)), a: t.length === 8 ? n(6) / 255 : 1 };
}

function toHex(c: Hsva, alpha: boolean) {
  const rgb = hsvToRgb(c.h, c.s, c.v).map(two).join('');
  return `#${rgb}${alpha && c.a < 1 ? two(Math.round(c.a * 255)) : ''}`;
}

function useDrag(onMove: (x: number, y: number) => void) {
  const move = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    onMove(clamp((event.clientX - box.left) / box.width, 0, 1), clamp((event.clientY - box.top) / box.height, 0, 1));
  };
  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.focus();
      move(event);
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) move(event);
    },
  };
}

const arrows = (event: KeyboardEvent<HTMLElement>) => {
  const step = event.shiftKey ? 10 : 1;
  const map: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
  return map[event.key];
};

const Chevron = ({ open }: { open?: boolean }) => (
  <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" data-open={open} className={S.chevron}>
    <path d="M4 6.25l4 4 4-4" />
  </svg>
);

const Swatch = ({ color }: { color: string }) => (
  <span aria-hidden="true" className={S.swatch} style={{ background: CHECK }}>
    <span className={S.fill} style={{ background: color }} />
  </span>
);

function Panel({ color, alpha, presets, current, onColor }: { color: Hsva; alpha: boolean; presets: string[]; current: string; onColor: (next: Hsva) => void }) {
  const uid = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [h, s, v, a] = [color.h, color.s, color.v, color.a];
  const rgb = hsvToRgb(h, s, v).join(' ');
  const pure = `rgb(${hsvToRgb(h, 1, 1).join(' ')})`;

  const area = useDrag((x, y) => onColor({ ...color, s: x, v: 1 - y }));
  const hue = useDrag((x) => onColor({ ...color, h: x * 360 }));
  const opacity = useDrag((x) => onColor({ ...color, a: x }));

  const commit = () => {
    const parsed = draft === null ? null : parseHex(draft);
    if (parsed) onColor(alpha ? parsed : { ...parsed, a: 1 });
    setDraft(null);
  };
  const shown = draft ?? current.slice(1);
  const invalid = draft !== null && !parseHex(draft);

  const onArea = (event: KeyboardEvent<HTMLElement>) => {
    const move = arrows(event);
    if (!move) return;
    event.preventDefault();
    onColor({ ...color, s: clamp(s + move[0] / 100, 0, 1), v: clamp(v + move[1] / 100, 0, 1) });
  };
  const onHue = (event: KeyboardEvent<HTMLElement>) => {
    const move = arrows(event);
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      onColor({ ...color, h: event.key === 'Home' ? 0 : 360 });
    } else if (move) {
      event.preventDefault();
      onColor({ ...color, h: clamp(h + (move[0] || move[1]) * 3.6, 0, 360) });
    }
  };
  const onAlpha = (event: KeyboardEvent<HTMLElement>) => {
    const move = arrows(event);
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      onColor({ ...color, a: event.key === 'Home' ? 0 : 1 });
    } else if (move) {
      event.preventDefault();
      onColor({ ...color, a: clamp(a + (move[0] || move[1]) / 100, 0, 1) });
    }
  };

  return (
    <div className={S.body} dir="ltr">
      <div
        role="slider"
        tabIndex={0}
        aria-label="Saturation and brightness"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(s * 100)}
        aria-valuetext={`Saturation ${Math.round(s * 100)}%, brightness ${Math.round(v * 100)}%`}
        className={S.area}
        style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${pure})` }}
        onKeyDown={onArea}
        {...area}
      >
        <span aria-hidden="true" className={S.areaThumb} style={{ left: `${s * 100}%`, top: `${(1 - v) * 100}%`, background: `rgb(${rgb})` }} />
      </div>
      <div role="slider" tabIndex={0} aria-label="Hue" aria-valuemin={0} aria-valuemax={360} aria-valuenow={Math.round(h)} className={S.track} onKeyDown={onHue} {...hue}>
        <span aria-hidden="true" className={S.bar}>
          <span className={S.barFill} style={{ background: 'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)' }} />
        </span>
        <span aria-hidden="true" className={S.trackThumb} style={{ left: `${(h / 360) * 100}%`, background: pure }} />
      </div>
      {alpha && (
        <div role="slider" tabIndex={0} aria-label="Opacity" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(a * 100)} aria-valuetext={`${Math.round(a * 100)}%`} className={S.track} onKeyDown={onAlpha} {...opacity}>
          <span aria-hidden="true" className={S.bar} style={{ background: CHECK }}>
            <span className={S.barFill} style={{ background: `linear-gradient(to right, rgb(${rgb} / 0), rgb(${rgb}))` }} />
          </span>
          <span aria-hidden="true" className={S.trackThumb} style={{ left: `${a * 100}%`, background: `rgb(${rgb} / ${a})` }} />
        </div>
      )}
      <div className={S.hexRow}>
        <Swatch color={current} />
        <label className={S.hexBox} data-invalid={invalid}>
          <span aria-hidden="true" className={S.hash}>
            #
          </span>
          <input
            id={`${uid}-hex`}
            aria-label="Hex color"
            aria-invalid={invalid || undefined}
            spellCheck={false}
            autoComplete="off"
            maxLength={9}
            value={shown}
            className={S.hex}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commit}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                commit();
              }
            }}
          />
        </label>
      </div>
      {presets.length > 0 && (
        <div role="group" aria-label="Preset colors" className={S.presets}>
          {presets.map((preset) => {
            const parsed = parseHex(preset);
            const hex = parsed ? toHex(parsed, alpha) : preset;
            return (
              <button key={preset} type="button" aria-label={hex} aria-pressed={hex === current} data-selected={hex === current} className={S.preset} style={{ background: CHECK }} onClick={() => parsed && onColor(alpha ? parsed : { ...parsed, a: 1 })}>
                <span className={S.fill} style={{ background: preset }} />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Picks a color as hex: a saturation and brightness area, a hue slider, optional opacity, a hex field and preset swatches, opened from a field box or a small swatch button. */
export function ColorPicker({
  value: valueProp,
  defaultValue = '#7c3aed',
  onChange,
  alpha = false,
  presets = PRESETS,
  triggerStyle = 'field',
  size = 'md',
  label,
  hint,
  error,
  disabled = false,
  name,
  className,
  id: idProp,
}: ColorPickerProps) {
  const uid = useId();
  const id = idProp ?? uid;
  const labelId = `${id}-label`;
  const valueId = `${id}-value`;
  const messageId = `${id}-message`;
  const panelId = `${id}-panel`;
  const [inner, setInner] = useState(defaultValue);
  const value = valueProp ?? inner;
  const [color, setColor] = useState<Hsva>(() => parseHex(value) ?? { h: 0, s: 0, v: 0, a: 1 });
  const [seen, setSeen] = useState(value);
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const { mounted, state } = usePresence(open, 130);
  const place = usePortal(true);
  const pos = usePosition(anchor, panel, { open: mounted, placement: 'bottom-start', offset: 6 });
  const tone = error ? 'error' : 'none';
  const current = toHex(color, alpha);

  if (value !== seen) {
    setSeen(value);
    const parsed = parseHex(value);
    if (parsed && toHex(parsed, alpha) !== current) setColor(parsed);
  }

  const update = (next: Hsva) => {
    setColor(next);
    const hex = toHex(next, alpha);
    if (hex === current) return;
    if (valueProp === undefined) setInner(hex);
    onChange?.(hex);
  };

  const close = () => {
    const active = document.activeElement;
    if (!active || active === document.body || panel.current?.contains(active)) anchor.current?.focus();
    setOpen(false);
  };
  useDismiss(open, close, [panel, anchor]);

  useEffect(() => {
    const el = panel.current;
    if (open && el) (tabbables(el)[0] ?? el).focus({ preventScroll: true });
  }, [open, mounted]);

  const onPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !panel.current) return;
    const items = tabbables(panel.current);
    const edge = event.shiftKey ? items[0] : items[items.length - 1];
    if (!edge || document.activeElement === edge || document.activeElement === panel.current) close();
  };

  const body = <Panel color={color} alpha={alpha} presets={presets} current={current} onColor={update} />;
  const described = error || hint ? messageId : undefined;
  const text = error ?? hint;

  return (
    <div data-slot="color-picker" className={[S.root, className].filter(Boolean).join(' ')}>
      {label && (
        <div id={labelId} data-disabled={disabled} className={S.label}>
          {label}
        </div>
      )}
      {triggerStyle === 'button' ? (
        <span aria-describedby={described} data-disabled={disabled} inert={disabled || undefined} className={S.lock}>
          <Popover
            width={256}
            placement="bottom-start"
            trigger={
              <>
                <Swatch color={current} />
                <span className={S.sr}>{`${label ?? 'Color'}: ${current}`}</span>
              </>
            }
          >
            {body}
          </Popover>
        </span>
      ) : (
        <button
          ref={anchor}
          id={id}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          aria-labelledby={label ? `${labelId} ${valueId}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={described}
          disabled={disabled}
          data-size={size}
          data-tone={tone}
          data-open={open}
          onClick={() => (open ? close() : setOpen(true))}
          className={S.trigger}
        >
          <Swatch color={current} />
          <span id={valueId} className={S.value}>
            {current}
          </span>
          <Chevron open={open} />
        </button>
      )}
      {name && <input type="hidden" name={name} value={current} disabled={disabled} />}
      {text && (
        <div id={messageId} data-tone={tone} className={S.message} role={error ? 'alert' : undefined}>
          {text}
        </div>
      )}
      {triggerStyle === 'field' &&
        place(
          mounted && (
            <div
              ref={panel}
              id={panelId}
              role="dialog"
              aria-label={label ?? 'Color'}
              tabIndex={-1}
              data-slot="color-picker-panel"
              data-state={state}
              onKeyDown={onPanelKeyDown}
              className={S.panel}
              style={{ ...pos.style, transformOrigin: originFor(pos.placement) }}
            >
              {body}
            </div>
          ),
        )}
    </div>
  );
}
