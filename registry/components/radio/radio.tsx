'use client';

import { useId, useRef, useState } from 'react';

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
  root: 'm-0 min-w-0 border-0 p-0',
  legend: 'mb-3 p-0 text-sm font-medium text-[color:var(--foreground)]',
  list: 'flex data-[orientation=vertical]:flex-col data-[orientation=horizontal]:flex-row data-[orientation=horizontal]:flex-wrap data-[orientation=horizontal]:gap-x-6 data-[orientation=horizontal]:gap-y-3 data-[orientation=vertical]:data-[divided=false]:gap-3 [@media(pointer:coarse)]:data-[orientation=vertical]:data-[divided=false]:gap-0 [@media(pointer:coarse)]:data-[orientation=horizontal]:gap-y-0',
  item: 'relative flex items-start gap-3 data-[side=end]:flex-row-reverse data-[orientation=vertical]:data-[divided=true]:border-b data-[orientation=vertical]:data-[divided=true]:border-solid data-[orientation=vertical]:data-[divided=true]:border-[var(--border)] data-[orientation=vertical]:data-[divided=true]:py-3 data-[orientation=vertical]:data-[divided=true]:first:pt-0 data-[orientation=vertical]:data-[divided=true]:last:border-b-0 data-[orientation=vertical]:data-[divided=true]:last:pb-0 [@media(pointer:coarse)]:py-3',
  control: 'relative inline-flex shrink-0 data-[size=md]:size-5 data-[size=sm]:mt-0.5 data-[size=sm]:size-4',
  input: 'peer absolute inset-0 z-10 m-0 size-full cursor-pointer appearance-none opacity-0 disabled:cursor-not-allowed [@media(pointer:coarse)]:left-1/2 [@media(pointer:coarse)]:top-1/2 [@media(pointer:coarse)]:size-11 [@media(pointer:coarse)]:-translate-x-1/2 [@media(pointer:coarse)]:-translate-y-1/2',
  ring: 'pointer-events-none inline-flex size-full items-center justify-center rounded-full border border-solid border-[var(--border)] bg-[var(--field,var(--card))] transition-[border-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] data-[checked=true]:border-[var(--primary)] data-[invalid=true]:border-[var(--destructive,oklch(0.58_0.2_27))] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--ring)] peer-active:scale-90 peer-disabled:opacity-50 motion-reduce:transition-none motion-reduce:peer-active:scale-100',
  dot: 'size-1/2 rounded-full bg-[var(--primary)] [transform:scale(0)] transition-transform duration-300 ease-[cubic-bezier(0.34,1.4,0.5,1)] data-[checked=true]:[transform:scale(1)] motion-reduce:transition-none',
  text: 'flex min-w-0 flex-1 flex-col gap-0.5 data-[disabled=true]:opacity-50',
  label: 'cursor-pointer text-sm font-medium leading-5 text-[color:var(--foreground)] data-[disabled=true]:cursor-not-allowed',
  description: 'cursor-pointer text-sm leading-5 text-[color:var(--muted-foreground)] data-[disabled=true]:cursor-not-allowed',
  error: 'mt-2 text-sm leading-5 text-[color:color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_80%,var(--foreground))]',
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
