'use client';

import { useId, useState } from 'react';
import './switch.css';

export type SwitchProps = {
  /** Whether it is on, when you hold the state. */
  checked?: boolean;
  /** Whether it starts on, when the switch holds the state. */
  defaultChecked?: boolean;
  /** Called with the new state when the user flips it. */
  onCheckedChange?: (checked: boolean) => void;
  /** The text next to the switch. Clicking it flips the switch. */
  label?: string;
  /** A line of help under the label. */
  description?: string;
  /** Which side of the text the switch is on. */
  side?: 'start' | 'end';
  /** The size of the switch. */
  size?: 'sm' | 'md' | 'lg';
  /** Shows a check and a cross inside the thumb that cross-fade as it moves. */
  icons?: boolean;
  /** Shows a spinner in the thumb and ignores clicks, for a setting that is saving. */
  pending?: boolean;
  /** Turns the switch off. */
  disabled?: boolean;
  /** The field name sent with a form. */
  name?: string;
  className?: string;
};

const S = {
  root: 'pk-switch',
  control: 'pk-switch__control',
  input: 'pk-switch__input',
  track: 'pk-switch__track',
  thumb: 'pk-switch__thumb',
  icon: 'pk-switch__icon',
  spin: 'pk-switch__spin',
  text: 'pk-switch__text',
  label: 'pk-switch__label',
  description: 'pk-switch__description',
};

/** A native switch with a thumb that slides on a light spring and stretches while pressed. */
export function Switch({
  checked,
  defaultChecked = false,
  onCheckedChange,
  label,
  description,
  side = 'start',
  size = 'md',
  icons = false,
  pending = false,
  disabled = false,
  name,
  className,
}: SwitchProps) {
  const uid = useId();
  const [inner, setInner] = useState(defaultChecked);
  const [pressed, setPressed] = useState(false);
  const on = checked ?? inner;
  const labelId = label ? `${uid}-label` : undefined;
  const descId = description ? `${uid}-description` : undefined;
  const live = !disabled && !pending;

  return (
    <label
      data-slot="switch"
      data-side={side}
      data-pending={pending}
      data-disabled={disabled}
      onPointerDown={() => live && setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      className={[S.root, className].filter(Boolean).join(' ')}
    >
      <span data-size={size} className={S.control}>
        <input
          type="checkbox"
          role="switch"
          name={name}
          checked={on}
          disabled={disabled}
          aria-disabled={pending || undefined}
          aria-busy={pending || undefined}
          aria-labelledby={labelId}
          aria-describedby={descId}
          onChange={(event) => {
            if (pending) return;
            if (checked === undefined) setInner(event.target.checked);
            onCheckedChange?.(event.target.checked);
          }}
          className={S.input}
        />
        <span aria-hidden="true" data-checked={on} data-dim={disabled} className={S.track}>
          <span data-checked={on} data-pressed={pressed && live} className={S.thumb}>
            {icons && (
              <>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" data-kind="tick" data-on={on && !pending} className={S.icon}>
                  <path d="M3.5 8.5l3 3 6-7" />
                </svg>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" data-on={!on && !pending} className={S.icon}>
                  <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
                </svg>
              </>
            )}
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" data-on={pending} className={S.spin}>
              <path d="M8 2a6 6 0 1 0 6 6" />
            </svg>
          </span>
        </span>
      </span>
      {(label || description) && (
        <span data-disabled={disabled} className={S.text}>
          {label && (
            <span id={labelId} className={S.label}>
              {label}
            </span>
          )}
          {description && (
            <span id={descId} className={S.description}>
              {description}
            </span>
          )}
        </span>
      )}
    </label>
  );
}
