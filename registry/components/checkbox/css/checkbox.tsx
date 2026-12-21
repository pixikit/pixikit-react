'use client';

import { useEffect, useId, useRef, useState } from 'react';
import './checkbox.css';

export type CheckboxProps = {
  /** Whether it is checked, when you hold the state. */
  checked?: boolean;
  /** Whether it starts checked, when the checkbox holds the state. */
  defaultChecked?: boolean;
  /** Called with the new state when the user toggles it. */
  onCheckedChange?: (checked: boolean) => void;
  /** Shows a dash for a mixed state, such as a parent of partly chosen items. */
  indeterminate?: boolean;
  /** The text next to the box. */
  label?: string;
  /** A line of help under the label. */
  description?: string;
  /** Sets the description on the same line as the label. */
  descriptionInline?: boolean;
  /** Which side of the text the box is on. */
  side?: 'start' | 'end';
  /** The size of the box. */
  size?: 'sm' | 'md';
  /** An error message. It marks the box invalid and is linked to the input. */
  error?: string;
  /** Turns the checkbox off. */
  disabled?: boolean;
  /** A name for the box when there is no `label`, read by screen readers. */
  ariaLabel?: string;
  /** The field name sent with a form. */
  name?: string;
  /** The value sent with a form when checked. */
  value?: string;
  className?: string;
};

export type CheckboxOption = {
  /** What `value` and `onValueChange` name the option by. */
  value: string;
  label: string;
  /** A line under the label. */
  description?: string;
  disabled?: boolean;
};

export type CheckboxGroupProps = {
  /** The question or title for the group. */
  legend?: string;
  /** The choices, in order. */
  options: CheckboxOption[];
  /** The chosen values, when you hold the state. */
  value?: string[];
  /** The values chosen at first, when the group holds the state. */
  defaultValue?: string[];
  /** Called with the chosen values when one changes. */
  onValueChange?: (value: string[]) => void;
  /** When set, adds a parent checkbox with this label that chooses or clears every option. */
  selectAllLabel?: string;
  /** Draws a line between the rows. */
  divided?: boolean;
  className?: string;
};

const S = {
  root: 'pk-checkbox',
  control: 'pk-checkbox__control',
  input: 'pk-checkbox__input',
  box: 'pk-checkbox__box',
  mark: 'pk-checkbox__mark',
  draw: 'pk-checkbox__draw',
  text: 'pk-checkbox__text',
  head: 'pk-checkbox__head',
  label: 'pk-checkbox__label',
  description: 'pk-checkbox__description',
  error: 'pk-checkbox__error',
  group: 'pk-checkbox__group',
  legend: 'pk-checkbox__legend',
  list: 'pk-checkbox__list',
  item: 'pk-checkbox__item',
};

/** A native checkbox with a box whose check draws itself and a dash for the mixed state. */
export function Checkbox({
  checked,
  defaultChecked = false,
  onCheckedChange,
  indeterminate = false,
  label,
  description,
  descriptionInline = false,
  side = 'start',
  size = 'md',
  error,
  disabled = false,
  ariaLabel,
  name,
  value,
  className,
}: CheckboxProps) {
  const uid = useId();
  const input = useRef<HTMLInputElement>(null);
  const [inner, setInner] = useState(defaultChecked);
  const on = checked ?? inner;
  const state = indeterminate ? 'indeterminate' : on ? 'checked' : 'unchecked';
  const descId = description ? `${uid}-description` : undefined;
  const errorId = error ? `${uid}-error` : undefined;

  useEffect(() => {
    if (input.current) input.current.indeterminate = indeterminate;
  }, [indeterminate]);

  return (
    <div data-slot="checkbox" data-side={side} data-state={state} className={[S.root, className].filter(Boolean).join(' ')}>
      <span data-size={size} className={S.control}>
        <input
          ref={input}
          id={uid}
          type="checkbox"
          name={name}
          value={value}
          checked={on}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-invalid={error ? true : undefined}
          aria-describedby={[descId, errorId].filter(Boolean).join(' ') || undefined}
          onChange={(event) => {
            if (checked === undefined) setInner(event.target.checked);
            onCheckedChange?.(event.target.checked);
          }}
          className={S.input}
        />
        <span aria-hidden="true" data-state={state} data-invalid={!!error} className={S.box}>
          <svg viewBox="0 0 16 16" fill="none" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" className={S.mark}>
            <path d="M3.5 8.5l3 3 6-7" pathLength={1} data-on={state === 'checked'} className={S.draw} />
            <path d="M4 8h8" pathLength={1} data-on={state === 'indeterminate'} className={S.draw} />
          </svg>
        </span>
      </span>
      {(label || description || error) && (
        <span data-disabled={disabled} className={S.text}>
          <span data-inline={descriptionInline} className={S.head}>
            {label && (
              <label htmlFor={uid} data-disabled={disabled} className={S.label}>
                {label}
              </label>
            )}
            {description && (
              <span id={descId} data-disabled={disabled} onClick={() => !disabled && input.current?.click()} className={S.description}>
                {description}
              </span>
            )}
          </span>
          {error && (
            <span id={errorId} className={S.error}>
              {error}
            </span>
          )}
        </span>
      )}
    </div>
  );
}

/** A list of checkboxes that share one set of chosen values, with an optional select all parent. */
export function CheckboxGroup({ legend, options, value, defaultValue = [], onValueChange, selectAllLabel, divided = false, className }: CheckboxGroupProps) {
  const [inner, setInner] = useState(defaultValue);
  const chosen = value ?? inner;
  const enabled = options.filter((option) => !option.disabled);
  const picked = enabled.filter((option) => chosen.includes(option.value)).length;
  const all = enabled.length > 0 && picked === enabled.length;

  const commit = (next: string[]) => {
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  };

  const toggle = (option: string, on: boolean) => {
    const set = new Set(chosen);
    if (on) set.add(option);
    else set.delete(option);
    commit(options.filter((o) => set.has(o.value)).map((o) => o.value));
  };

  const toggleAll = () => {
    const set = new Set(chosen);
    for (const option of enabled) {
      if (all) set.delete(option.value);
      else set.add(option.value);
    }
    commit(options.filter((o) => set.has(o.value)).map((o) => o.value));
  };

  return (
    <fieldset data-slot="checkbox-group" className={[S.group, className].filter(Boolean).join(' ')}>
      {legend && <legend className={S.legend}>{legend}</legend>}
      <div data-divided={divided} className={S.list}>
        {selectAllLabel && (
          <div data-divided={divided} className={S.item}>
            <Checkbox label={selectAllLabel} checked={all} indeterminate={picked > 0 && !all} onCheckedChange={toggleAll} />
          </div>
        )}
        {options.map((option) => (
          <div key={option.value} data-divided={divided} className={S.item}>
            <Checkbox
              label={option.label}
              description={option.description}
              value={option.value}
              disabled={option.disabled}
              checked={chosen.includes(option.value)}
              onCheckedChange={(on) => toggle(option.value, on)}
            />
          </div>
        ))}
      </div>
    </fieldset>
  );
}
