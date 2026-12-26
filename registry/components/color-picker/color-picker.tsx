'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { originFor, tabbables, useDismiss, usePortal, usePosition, usePresence } from '@/lib/pixikit/layer';
import { Popover } from '@/components/pixikit/popover';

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

const BOX =
  'box-border flex w-full items-center rounded-lg border border-solid border-[var(--border)] bg-[var(--field,var(--card))] text-sm text-[color:var(--foreground)] outline-none transition-[border-color,box-shadow,background-color] duration-200 data-[size=sm]:h-8 data-[size=md]:h-10 data-[size=lg]:h-12 data-[tone=error]:border-[var(--destructive,oklch(0.58_0.2_27))] data-[tone=none]:focus-visible:border-[var(--ring)] data-[tone=none]:data-[open=true]:border-[var(--ring)] focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ring)_30%,transparent)] data-[open=true]:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ring)_30%,transparent)] data-[tone=error]:focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_30%,transparent)] data-[tone=error]:data-[open=true]:shadow-[0_0_0_3px_color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_30%,transparent)] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none';

const THUMB = 'pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-solid border-white shadow-[0_0_0_1px_rgb(0_0_0/0.3),0_1px_3px_rgb(0_0_0/0.4)]';
const FOCUS = 'outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]';

const S = {
  root: 'flex w-full min-w-0 flex-col',
  label: 'mb-1.5 text-sm font-medium leading-5 text-[color:var(--foreground)] data-[disabled=true]:opacity-60',
  trigger: `${BOX} cursor-pointer select-none gap-2 px-3 text-start font-[inherit] hover:bg-[color-mix(in_oklab,var(--muted)_50%,var(--field,var(--card)))] [@media(pointer:coarse)]:min-h-11`,
  swatch: 'relative inline-block size-5 shrink-0 overflow-hidden rounded-md border border-solid border-[var(--border)]',
  fill: 'block size-full',
  value: 'min-w-0 flex-1 truncate font-mono text-[13px] uppercase',
  chevron: 'size-4 shrink-0 text-[color:var(--muted-foreground)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] data-[open=true]:rotate-180 motion-reduce:transition-none',
  panel:
    'z-[60] box-border w-64 max-w-[calc(100vw-1rem)] rounded-lg border border-solid border-[var(--border)] bg-[var(--popover,var(--card))] [--field:var(--background)] p-3 text-sm text-[color:var(--popover-foreground,var(--foreground))] shadow-[0_12px_32px_-8px_rgb(0_0_0/0.18),0_2px_6px_-2px_rgb(0_0_0/0.08)] outline-none transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=open]:duration-[200ms] data-[state=closed]:pointer-events-none data-[state=closed]:opacity-0 data-[state=closed]:duration-[130ms] data-[state=closed]:[transform:scale(0.95)] motion-reduce:transition-none',
  body: 'grid gap-3',
  area: `relative h-36 w-full cursor-crosshair touch-none rounded-lg ${FOCUS}`,
  areaThumb: THUMB,
  track: `relative h-4 w-full cursor-pointer touch-none rounded-full ${FOCUS} [@media(pointer:coarse)]:h-11`,
  bar: 'absolute inset-x-0 top-0.5 h-3 overflow-hidden rounded-full [@media(pointer:coarse)]:top-4',
  barFill: 'block size-full',
  trackThumb: `${THUMB} top-1/2`,
  hexRow: 'flex items-center gap-2',
  hexBox: 'box-border flex h-8 min-w-0 flex-1 items-center rounded-md border border-solid border-[var(--border)] bg-[var(--field,var(--card))] ps-2 data-[invalid=true]:border-[var(--destructive,oklch(0.58_0.2_27))] focus-within:border-[var(--ring)] focus-within:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ring)_30%,transparent)] [@media(pointer:coarse)]:min-h-11',
  hash: 'select-none text-[color:var(--muted-foreground)]',
  hex: 'm-0 h-full w-full min-w-0 border-0 bg-transparent px-1 font-mono text-[13px] uppercase text-[color:var(--foreground)] outline-none',
  presets: 'grid grid-cols-6 gap-1.5 [@media(pointer:coarse)]:grid-cols-5',
  preset:
    'relative size-8 cursor-pointer overflow-hidden rounded-md border border-solid border-[var(--border)] p-0 transition-transform duration-150 hover:scale-105 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] data-[selected=true]:ring-2 data-[selected=true]:ring-[var(--ring)] data-[selected=true]:ring-offset-2 data-[selected=true]:ring-offset-[var(--popover,var(--card))] motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100 [@media(pointer:coarse)]:size-11',
  message: 'mt-1.5 min-w-0 text-sm leading-5 text-[color:var(--muted-foreground)] data-[tone=error]:text-[color:color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_80%,var(--foreground))]',
  lock: 'inline-flex data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-60',
  sr: 'sr-only',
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
