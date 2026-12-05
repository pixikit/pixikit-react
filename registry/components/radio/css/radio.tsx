'use client';

import { useId, useRef, useState } from 'react';
import './radio.css';

export type RadioOption = {
  /** What `value` and `onValueChange` name the option by. */
  value: string;
  label: string;
  /** A line under the label. */
  description?: string;
  disabled?: boolean;
};

export type RadioGroupProps = {
  /** The question or title for the group. */
  legend?: string;
  /** The choices, in order. */
  options: RadioOption[];
  /** The chosen value, when you hold the state. */
  value?: string;
  /** The value chosen at first, when the group holds the state. */
  defaultValue?: string;
  /** Called with the value the user picks. */
  onValueChange?: (value: string) => void;
  /** The field name sent with a form. */
  name?: string;
  /** Whether the options stack or sit in a row. */
  orientation?: 'vertical' | 'horizontal';
  /** Which side of the text the dot is on. */
  side?: 'start' | 'end';
  /** Draws a line between the rows of a vertical group. */
  divided?: boolean;
  /** The size of the dot. */
  size?: 'sm' | 'md';
  /** An error message. It marks the group invalid and is linked to it. */
  error?: string;
  /** Turns every option off. */
  disabled?: boolean;
  className?: string;
};

const S = {
  root: 'pk-radio',
  legend: 'pk-radio__legend',
  list: 'pk-radio__list',
  item: 'pk-radio__item',
  control: 'pk-radio__control',
  input: 'pk-radio__input',
  ring: 'pk-radio__ring',
  dot: 'pk-radio__dot',
  text: 'pk-radio__text',
  label: 'pk-radio__label',
  description: 'pk-radio__description',
  error: 'pk-radio__error',
};

type ItemProps = {
  option: RadioOption;
  name: string;
  checked: boolean;
  disabled: boolean;
  invalid: boolean;
  describedBy?: string;
  orientation: 'vertical' | 'horizontal';
  side: 'start' | 'end';
  size: 'sm' | 'md';
  divided: boolean;
  onPick: (value: string) => void;
};

function RadioItem({ option, name, checked, disabled, invalid, describedBy, orientation, side, size, divided, onPick }: ItemProps) {
  const uid = useId();
  const input = useRef<HTMLInputElement>(null);
  const descId = option.description ? `${uid}-description` : undefined;

  return (
    <div data-side={side} data-orientation={orientation} data-divided={divided} className={S.item}>
      <span data-size={size} className={S.control}>
        <input
          ref={input}
          id={uid}
          type="radio"
          name={name}
          value={option.value}
          checked={checked}
          disabled={disabled}
          aria-describedby={[descId, describedBy].filter(Boolean).join(' ') || undefined}
          onChange={() => onPick(option.value)}
          className={S.input}
        />
        <span aria-hidden="true" data-checked={checked} data-invalid={invalid} className={S.ring}>
          <span data-checked={checked} className={S.dot} />
        </span>
      </span>
      <span data-disabled={disabled} className={S.text}>
        <label htmlFor={uid} data-disabled={disabled} className={S.label}>
          {option.label}
        </label>
        {option.description && (
          <span id={descId} data-disabled={disabled} onClick={() => !disabled && input.current?.click()} className={S.description}>
            {option.description}
          </span>
        )}
      </span>
    </div>
  );
}

/** A single choice out of a few, on native radios that share a name so the arrow keys move between them. */
export function RadioGroup({
  legend,
  options,
  value,
  defaultValue,
  onValueChange,
  name,
  orientation = 'vertical',
  side = 'start',
  divided = false,
  size = 'md',
  error,
  disabled = false,
  className,
}: RadioGroupProps) {
  const uid = useId();
  const [inner, setInner] = useState(defaultValue);
  const chosen = value ?? inner;
  const errorId = error ? `${uid}-error` : undefined;

  const pick = (next: string) => {
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  };

  return (
    <fieldset
      data-slot="radio"
      role="radiogroup"
      aria-invalid={error ? true : undefined}
      aria-describedby={errorId}
      className={[S.root, className].filter(Boolean).join(' ')}
    >
      {legend && <legend className={S.legend}>{legend}</legend>}
      <div data-orientation={orientation} data-divided={divided} className={S.list}>
        {options.map((option) => (
          <RadioItem
            key={option.value}
            option={option}
            name={name ?? uid}
            checked={option.value === chosen}
            disabled={disabled || !!option.disabled}
            invalid={!!error}
            orientation={orientation}
            side={side}
            size={size}
            divided={divided}
            onPick={pick}
          />
        ))}
      </div>
      {error && (
        <p id={errorId} className={S.error}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
