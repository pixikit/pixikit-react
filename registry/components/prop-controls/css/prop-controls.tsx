'use client';

import { useState, type CSSProperties } from 'react';
import './prop-controls.css';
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
      className="pk-prop-controls__cell pk-prop-controls__cell--slider"
    >
      <span
        aria-hidden
        className="pk-prop-controls__fill"
        style={{ width: `${((n - min) / (max - min || 1)) * 100}%` }}
      />
      <span className="pk-prop-controls__label pk-prop-controls__label--over">{label}</span>
      <span className="pk-prop-controls__value">{display}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={n}
        onChange={(event) => onChange(parseFloat(event.target.value))}
        aria-label={label}
        aria-valuetext={display}
        className="pk-prop-controls__range"
      />
    </div>
  );
}

function ColorCell({ label, value, onChange }: CellProps) {
  const hex = typeof value === 'string' ? value : '#000000';
  const [draft, setDraft] = useState<string>();
  return (
    <div className="pk-prop-controls__cell">
      <span className="pk-prop-controls__label">{label}</span>
      <span className="pk-prop-controls__color">
        <label className="pk-prop-controls__swatch" style={{ background: hex }}>
          <input
            type="color"
            value={HEX.test(hex) ? hex : '#000000'}
            onChange={(event) => {
              setDraft(undefined);
              onChange(event.target.value);
            }}
            aria-label={`Pick ${label}`}
            className="pk-prop-controls__picker"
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
          className="pk-prop-controls__hex"
        />
      </span>
    </div>
  );
}

function ColorsCell({ label, value, onChange }: CellProps) {
  const list = Array.isArray(value) ? value.filter((c): c is string => typeof c === 'string') : [];
  return (
    <div className="pk-prop-controls__cell">
      <span className="pk-prop-controls__label">{label}</span>
      <span className="pk-prop-controls__swatches">
        {list.map((hex, i) => (
          <label key={i} className="pk-prop-controls__swatch" style={{ background: hex }}>
            <input
              type="color"
              value={HEX.test(hex) ? hex : '#000000'}
              onChange={(event) => onChange(list.map((h, j) => (j === i ? event.target.value : h)))}
              aria-label={`${label} ${i + 1}`}
              className="pk-prop-controls__picker"
            />
          </label>
        ))}
      </span>
      <span className="pk-prop-controls__count">
        {list.length} of {MAX_COLORS}
      </span>
      <span className="pk-prop-controls__steppers">
        <button
          type="button"
          aria-label="Remove a colour"
          disabled={list.length <= 1}
          onClick={() => onChange(list.slice(0, -1))}
          className="pk-prop-controls__icon-button"
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden className="pk-prop-controls__icon">
            <path d="M3.5 8h9" />
          </svg>
        </button>
        <button
          type="button"
          aria-label="Add a colour"
          disabled={list.length >= MAX_COLORS}
          onClick={() => onChange([...list, PALETTE[list.length % PALETTE.length]])}
          className="pk-prop-controls__icon-button"
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden className="pk-prop-controls__icon">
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
    <div className="pk-prop-controls__cell">
      <span className="pk-prop-controls__label">{label}</span>
      <span className="pk-prop-controls__select">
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
    <div className="pk-prop-controls__cell">
      <span className="pk-prop-controls__label">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        onClick={() => onChange(!on)}
        className={on ? 'pk-prop-controls__switch pk-prop-controls__switch--on' : 'pk-prop-controls__switch'}
      >
        <span
          aria-hidden
          className="pk-prop-controls__knob"
        />
      </button>
    </div>
  );
}

function TextCell({ label, value, onChange }: CellProps) {
  return (
    <label className="pk-prop-controls__cell">
      <span className="pk-prop-controls__label">{label}</span>
      <input
        type="text"
        value={String(value ?? '')}
        onChange={(event) => onChange(event.target.value)}
        spellCheck={false}
        className="pk-prop-controls__text"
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
      className={['pk-prop-controls', className].filter(Boolean).join(' ')}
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
          <div key={spec.name} data-wide={wide ? '' : undefined} className="pk-prop-controls__slot">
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
