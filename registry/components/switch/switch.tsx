'use client';

import { useId, useState } from 'react';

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
  root: 'relative flex w-full cursor-pointer select-none items-start gap-3 data-[side=end]:flex-row-reverse data-[pending=true]:cursor-progress data-[disabled=true]:cursor-not-allowed [@media(pointer:coarse)]:py-3',
  control: 'relative inline-flex shrink-0 data-[size=sm]:mt-0.5 data-[size=sm]:h-4 data-[size=sm]:w-7 data-[size=sm]:[--w:0.75rem] data-[size=md]:h-5 data-[size=md]:w-9 data-[size=md]:[--w:1rem] data-[size=lg]:-mt-0.5 data-[size=lg]:h-6 data-[size=lg]:w-11 data-[size=lg]:[--w:1.25rem]',
  input: 'peer absolute inset-0 z-10 m-0 size-full appearance-none opacity-0',
  track: 'pointer-events-none relative size-full rounded-full bg-[color-mix(in_oklab,var(--muted-foreground)_35%,var(--background))] transition-[background-color] duration-200 data-[checked=true]:bg-[var(--primary)] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--ring)] data-[dim=true]:opacity-50 motion-reduce:transition-none',
  thumb: 'absolute left-0.5 top-0.5 flex h-[calc(100%-0.25rem)] w-[var(--tw)] items-center justify-center rounded-full bg-[var(--background)] text-[color:var(--muted-foreground)] shadow-[0_1px_2px_color-mix(in_oklab,var(--foreground)_30%,transparent)] transition-[left,width] duration-300 ease-[cubic-bezier(0.34,1.4,0.5,1)] [--tw:var(--w)] data-[checked=true]:left-[calc(100%-0.125rem-var(--tw))] data-[pressed=true]:[--tw:calc(var(--w)+0.1875rem)] motion-reduce:transition-none',
  icon: 'absolute size-[60%] opacity-0 transition-opacity duration-200 data-[kind=tick]:text-[color:var(--primary)] data-[on=true]:opacity-100 motion-reduce:transition-none',
  spin: 'absolute size-[65%] animate-spin opacity-0 transition-opacity duration-150 data-[on=true]:opacity-100',
  text: 'flex min-w-0 flex-1 flex-col gap-0.5 data-[disabled=true]:opacity-50',
  label: 'text-sm font-medium leading-5 text-[color:var(--foreground)]',
  description: 'text-sm leading-5 text-[color:var(--muted-foreground)]',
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
