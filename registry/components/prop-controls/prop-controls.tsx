'use client';

import { useState, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { Select } from '@/components/pixikit/select';

export type ControlSpec = {
  /** The key the value is stored under. */
  name: string;
  /** What the control says; defaults to the name in words. */
  label?: string;
  type: 'slider' | 'color' | 'colors' | 'select' | 'switch' | 'text';
  /** For a slider. */
  min?: number;
  max?: number;
  step?: number;
  /** Shown after a slider's value, e.g. `px`. */
  unit?: string;
  /** For a select. */
  options?: (string | number)[];
};

export type PropControlsProps = {
  /** The controls, in order. */
  controls?: ControlSpec[];
  /** The values by name, for a controlled panel. */
  values?: Record<string, unknown>;
  /** The starting values by name when uncontrolled. */
  defaultValues?: Record<string, unknown>;
  /** Called with a control's name and its new value. */
  onChange?: (name: string, value: unknown) => void;
  /** The most controls in a row; fewer fit when the panel is narrow. Text and colour lists take two. */
  columns?: number;
  /** The panel's largest width in pixels; it shrinks with a narrower container. */
  width?: number;
  className?: string;
};

type CellProps = { spec: ControlSpec; label: string; value: unknown; onChange: (value: unknown) => void };

const CONTROLS: ControlSpec[] = [
  { name: 'radius', type: 'slider', min: 0, max: 32, step: 1, unit: 'px' },
  { name: 'color', type: 'color' },
  { name: 'shape', type: 'select', options: ['square', 'circle', 'squircle'] },
  { name: 'title', type: 'text' },
  { name: 'tilt', type: 'switch' },
  { name: 'palette', type: 'colors' },
];

const VALUES: Record<string, unknown> = {
  radius: 12,
  color: '#7c3aed',
  shape: 'square',
  title: 'Hello',
  tilt: false,
  palette: ['#7c3aed', '#2563eb', '#0f766e'],
};

const PALETTE = ['#171717', '#7c3aed', '#2563eb', '#0f766e', '#b45309', '#be123c', '#525252'];
const MAX_COLORS = 10;
const HEX = /^#[0-9a-f]{6}$/i;
// The narrowest a control gets before the row wraps.
const MIN_CELL = 200;

const CELL =
  'relative flex h-[42px] [@media(pointer:coarse)]:h-12 min-w-0 items-center gap-2 rounded-[10px] border border-border bg-background ps-3 pe-1.5 text-[13px] transition-[border-color,box-shadow] hover:border-muted-foreground/40 focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/20 motion-reduce:transition-none';
const LABEL = 'shrink-0 text-muted-foreground';
const ICON_BUTTON =
  'inline-grid size-[26px] [@media(pointer:coarse)]:size-11 shrink-0 cursor-pointer place-items-center rounded-[7px] text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent';
const SWATCH = 'relative size-5 [@media(pointer:coarse)]:size-7 shrink-0 cursor-pointer overflow-hidden rounded-md border border-border';
const PICKER = 'absolute inset-0 size-full cursor-pointer opacity-0';

const labelOf = (name: string) => {
  const words = name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[-_]+/g, ' ').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};
const decimals = (step: number) => (String(step).split('.')[1] ?? '').length;

function Slider({ spec, label, value, onChange }: CellProps) {
  const { min = 0, max = 100, step = 1, unit = '' } = spec;
  const n = typeof value === 'number' ? value : min;
  const display = `${n.toFixed(decimals(step))}${unit}`;
  return (
    <div
      className={cn(CELL, 'cursor-ew-resize overflow-hidden pe-3')}
      style={{
        backgroundImage:
          'repeating-linear-gradient(90deg, transparent 0 calc(10% - 1px), var(--border) calc(10% - 1px) 10%)',
        backgroundSize: '100% 10px',
        backgroundPosition: '0 50%',
        backgroundRepeat: 'no-repeat',
      }}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 start-0 bg-muted shadow-[inset_-2px_0_0_var(--foreground)] rtl:shadow-[inset_2px_0_0_var(--foreground)]"
        style={{ width: `${((n - min) / (max - min || 1)) * 100}%` }}
      />
      <span className={cn(LABEL, 'pointer-events-none relative')}>{label}</span>
      <span className="pointer-events-none relative ms-auto font-mono text-xs text-foreground">{display}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={n}
        onChange={(event) => onChange(parseFloat(event.target.value))}
        aria-label={label}
        aria-valuetext={display}
        className="absolute inset-0 m-0 size-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}

function ColorCell({ label, value, onChange }: CellProps) {
  const hex = typeof value === 'string' ? value : '#000000';
  const [draft, setDraft] = useState<string>();
  return (
    <div className={CELL}>
      <span className={LABEL}>{label}</span>
      <span className="ms-auto flex items-center gap-1.5">
        <label className={SWATCH} style={{ background: hex }}>
          <input
            type="color"
            value={HEX.test(hex) ? hex : '#000000'}
            onChange={(event) => {
              setDraft(undefined);
              onChange(event.target.value);
            }}
            aria-label={`Pick ${label}`}
            className={PICKER}
          />
        </label>
        <input
          type="text"
          value={draft ?? hex.toUpperCase()}
          onChange={(event) => {
            const next = event.target.value.trim();
            if (/^#?[0-9a-f]{6}$/i.test(next)) {
              setDraft(undefined);
              onChange(`#${next.replace('#', '').toLowerCase()}`);
            } else setDraft(next);
          }}
          onBlur={() => setDraft(undefined)}
          aria-label={`${label} hex`}
          spellCheck={false}
          className="h-7 w-[78px] rounded-[7px] bg-muted px-2 font-mono text-xs text-foreground outline-none"
        />
      </span>
    </div>
  );
}

function ColorsCell({ label, value, onChange }: CellProps) {
  const list = Array.isArray(value) ? value.filter((c): c is string => typeof c === 'string') : [];
  return (
    <div className={CELL}>
      <span className={LABEL}>{label}</span>
      <span className="ms-auto flex min-w-0 gap-1 overflow-hidden">
        {list.map((hex, i) => (
          <label key={i} className={SWATCH} style={{ background: hex }}>
            <input
              type="color"
              value={HEX.test(hex) ? hex : '#000000'}
              onChange={(event) => onChange(list.map((h, j) => (j === i ? event.target.value : h)))}
              aria-label={`${label} ${i + 1}`}
              className={PICKER}
            />
          </label>
        ))}
      </span>
      <span className="shrink-0 font-mono text-[12px] text-muted-foreground">
        {list.length} of {MAX_COLORS}
      </span>
      <span className="flex shrink-0 gap-0.5">
        <button
          type="button"
          aria-label="Remove a colour"
          disabled={list.length <= 1}
          onClick={() => onChange(list.slice(0, -1))}
          className={ICON_BUTTON}
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden className="size-3.5">
            <path d="M3.5 8h9" />
          </svg>
        </button>
        <button
          type="button"
          aria-label="Add a colour"
          disabled={list.length >= MAX_COLORS}
          onClick={() => onChange([...list, PALETTE[list.length % PALETTE.length]])}
          className={ICON_BUTTON}
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden className="size-3.5">
            <path d="M3.5 8h9M8 3.5v9" />
          </svg>
        </button>
      </span>
    </div>
  );
}

function SelectCell({ spec, label, value, onChange }: CellProps) {
  const options = spec.options ?? [];
  return (
    <div className={CELL}>
      <span className={LABEL}>{label}</span>
      <span className="ms-auto min-w-0">
        <Select
          size="sm"
          variant="ghost"
          ariaLabel={label}
          menuWidth={140}
          value={String(value ?? options[0] ?? '')}
          onValueChange={(raw) => onChange(options.find((o) => String(o) === raw) ?? raw)}
          options={options.map((option) => ({ value: String(option), label: labelOf(String(option)) }))}
        />
      </span>
    </div>
  );
}

function SwitchCell({ label, value, onChange }: CellProps) {
  const on = Boolean(value);
  return (
    <div className={CELL}>
      <span className={LABEL}>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        onClick={() => onChange(!on)}
        className={cn(
          'relative ms-auto me-1.5 h-5 [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:left-1/2 [@media(pointer:coarse)]:after:top-1/2 [@media(pointer:coarse)]:after:size-11 [@media(pointer:coarse)]:after:-translate-x-1/2 [@media(pointer:coarse)]:after:-translate-y-1/2 [@media(pointer:coarse)]:after:content-[""] w-[34px] shrink-0 cursor-pointer rounded-full transition-colors outline-none motion-reduce:transition-none',
          on ? 'bg-foreground' : 'bg-muted-foreground/35',
        )}
      >
        <span
          aria-hidden
          className={cn(
            'absolute start-0.5 top-0.5 size-4 rounded-full bg-background transition-transform motion-reduce:transition-none',
            on && 'translate-x-3.5 rtl:-translate-x-3.5',
          )}
        />
      </button>
    </div>
  );
}

function TextCell({ label, value, onChange }: CellProps) {
  return (
    <label className={CELL}>
      <span className={LABEL}>{label}</span>
      <input
        type="text"
        value={String(value ?? '')}
        onChange={(event) => onChange(event.target.value)}
        spellCheck={false}
        className="h-[30px] min-w-0 flex-1 rounded-[7px] bg-transparent px-1.5 text-end text-[13px] text-foreground outline-none focus:bg-muted"
      />
    </label>
  );
}

const KINDS = {
  slider: Slider,
  color: ColorCell,
  colors: ColorsCell,
  select: SelectCell,
  switch: SwitchCell,
  text: TextCell,
};

/** A panel of hand-written controls driven by a schema: ruler slider, colour, colour list, select, switch and text. */
export function PropControls({
  controls = CONTROLS,
  values,
  defaultValues = VALUES,
  onChange,
  columns = 3,
  width = 640,
  className,
}: PropControlsProps) {
  const [own, setOwn] = useState(defaultValues);
  const current = values ?? own;
  const cols = Math.max(1, Math.round(columns));

  const set = (name: string, value: unknown) => {
    if (values === undefined) setOwn((prev) => ({ ...prev, [name]: value }));
    onChange?.(name, value);
  };

  return (
    <div
      data-slot="prop-controls"
      className={cn('@container grid w-full max-w-[var(--pc-width)] gap-2 rounded-[14px] border border-border bg-[color-mix(in_oklab,var(--muted)_40%,var(--background))] p-2', className)}
      style={
        {
          '--pc-width': `${width}px`,
          gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, max(${MIN_CELL}px, calc((100% - ${cols - 1} * 0.5rem) / ${cols}))), 1fr))`,
        } as CSSProperties
      }
    >
      {controls.map((spec) => {
        const Cell = KINDS[spec.type];
        if (!Cell) return null;
        const wide = cols > 1 && (spec.type === 'text' || spec.type === 'colors');
        return (
          <div key={spec.name} data-wide={wide ? '' : undefined} className="min-w-0 @min-[408px]:data-[wide]:col-span-2">
            <Cell
              spec={spec}
              label={spec.label ?? labelOf(spec.name)}
              value={current[spec.name]}
              onChange={(value) => set(spec.name, value)}
            />
          </div>
        );
      })}
    </div>
  );
}
