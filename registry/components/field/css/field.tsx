'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { ChangeEvent, ComponentProps, ReactNode } from 'react';
import './field.css';

export type FieldProps = {
  /** The text that names the field. */
  label?: string;
  /** Where the label sits: above the box, gliding up from inside it, small inside it above the value, or hidden from sight but still read. */
  labelStyle?: 'above' | 'floating' | 'inset' | 'hidden';
  /** Help text under the field. */
  hint?: string;
  /** Short text opposite the label, such as Optional. */
  cornerHint?: string;
  /** An error message. It marks the field invalid, is linked to the input and slides in under it. */
  error?: string;
  /** Marks the field as correct with a check and a green edge. */
  success?: boolean;
  /** An icon or other node at the start, inside the box. */
  leading?: ReactNode;
  /** An icon or other node at the end, inside the box. */
  trailing?: ReactNode;
  /** Text before the value, such as a currency sign. */
  prefix?: string;
  /** Text after the value, such as a unit or domain. */
  suffix?: string;
  /** `inline` sets the add-ons in the box; `attached` joins them as cells with their own background. */
  addonStyle?: 'inline' | 'attached';
  /** The corner shape of the box. */
  shape?: 'rounded' | 'pill';
  /** `outline` draws a border; `filled` uses a muted background with an underline that grows on focus. */
  variant?: 'outline' | 'filled';
  /** The height of the field. */
  size?: 'sm' | 'md' | 'lg';
  /** Shows a button that empties the field when it has a value. */
  clearable?: boolean;
  /** For a password field: a button that shows or hides the text. */
  revealable?: boolean;
  /** Shows how many characters there are, out of `maxLength` when it is set. */
  showCount?: boolean;
  /** Shows a small spinner at the end. */
  loading?: boolean;
  /** A key hint at the end, such as /. */
  shortcut?: string;
  className?: string;
};

const S = {
  root: 'pk-field',
  head: 'pk-field__head',
  label: 'pk-field__label',
  corner: 'pk-field__corner',
  box: 'pk-field__box',
  cell: 'pk-field__cell',
  addon: 'pk-field__addon',
  leading: 'pk-field__leading',
  control: 'pk-field__control',
  input: 'pk-field__input',
  inlabel: 'pk-field__inlabel',
  end: 'pk-field__end',
  status: 'pk-field__status',
  tool: 'pk-field__tool',
  kbd: 'pk-field__kbd',
  spin: 'pk-field__spin',
  line: 'pk-field__line',
  foot: 'pk-field__foot',
  message: 'pk-field__message',
  count: 'pk-field__count',
  hidden: 'pk-field__hidden',
};

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const svg = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

/** A text input with a label, hint and error, add-ons, a clear button, a password reveal and a count, on a native input. */
export function Field({
  label,
  labelStyle = 'above',
  hint,
  cornerHint,
  error,
  success = false,
  leading,
  trailing,
  prefix,
  suffix,
  addonStyle = 'inline',
  shape = 'rounded',
  variant = 'outline',
  size = 'md',
  clearable = false,
  revealable = false,
  showCount = false,
  loading = false,
  shortcut,
  className,
  id: idProp,
  type = 'text',
  disabled,
  ref,
  value,
  defaultValue,
  maxLength,
  onChange,
  onFocus,
  onBlur,
  'aria-describedby': describedBy,
  ...rest
}: FieldProps & Omit<ComponentProps<'input'>, keyof FieldProps>) {
  const uid = useId();
  const id = idProp ?? uid;
  const messageId = `${id}-message`;
  const [text, setText] = useState(() => String(defaultValue ?? ''));
  const [focused, setFocused] = useState(false);
  const [shown, setShown] = useState(false);
  const input = useRef<HTMLInputElement | null>(null);
  const message = useRef<HTMLDivElement>(null);

  const current = value !== undefined ? String(value) : text;
  const filled = current.length > 0;
  const stack = !!label && (labelStyle === 'floating' || labelStyle === 'inset');
  const up = labelStyle === 'inset' || focused || filled;
  const tone = error ? 'error' : success ? 'success' : 'none';
  const attached = addonStyle === 'attached';
  const inlinePrefix = !!prefix && !attached;
  const inlineSuffix = !!suffix && !attached;
  const canReveal = revealable && type === 'password';
  const canClear = clearable && !disabled && !rest.readOnly;
  const hasEnd = loading || canClear || canReveal || !!shortcut || !!trailing || tone !== 'none';

  useEffect(() => {
    const el = message.current;
    if (!error || !el || calm()) return;
    const run = el.animate(
      [
        { opacity: 0, transform: 'translateY(-6px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
    return () => run.cancel();
  }, [error]);

  const setRef = (node: HTMLInputElement | null) => {
    input.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  const change = (event: ChangeEvent<HTMLInputElement>) => {
    setText(event.target.value);
    onChange?.(event);
  };

  // Goes through the native setter so controlled and uncontrolled fields both see a real change.
  const clear = () => {
    const el = input.current;
    if (!el) return;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(el, '');
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.focus();
  };

  const count = maxLength !== undefined ? `${current.length}/${maxLength}` : String(current.length);

  return (
    <div data-slot="field" className={[S.root, className].filter(Boolean).join(' ')}>
      {label && labelStyle === 'hidden' && (
        <label htmlFor={id} data-hidden="true" className={S.label}>
          {label}
        </label>
      )}
      {((label && labelStyle === 'above') || cornerHint) && (
        <div className={S.head}>
          {label && labelStyle === 'above' && (
            <label htmlFor={id} data-disabled={!!disabled} className={S.label}>
              {label}
            </label>
          )}
          {cornerHint && <span className={S.corner}>{cornerHint}</span>}
        </div>
      )}
      <div
        data-slot="field-box"
        data-variant={variant}
        data-shape={shape}
        data-size={size}
        data-tone={tone}
        data-stack={stack}
        data-focused={focused}
        data-disabled={!!disabled}
        className={S.box}
      >
        {attached && prefix && (
          <span data-side="start" className={S.cell}>
            {prefix}
          </span>
        )}
        {leading && <span className={S.leading}>{leading}</span>}
        {inlinePrefix && (
          <span data-side="start" className={S.addon}>
            {prefix}
          </span>
        )}
        <div data-lead={!!leading || inlinePrefix} data-tail={hasEnd || inlineSuffix} className={S.control}>
          {stack && (
            <label htmlFor={id} data-up={up} data-lead={!!leading || inlinePrefix} className={S.inlabel}>
              {label}
            </label>
          )}
          <input
            {...rest}
            ref={setRef}
            id={id}
            type={canReveal && shown ? 'text' : type}
            value={value}
            defaultValue={defaultValue}
            maxLength={maxLength}
            disabled={disabled}
            data-stack={stack}
            data-rest={labelStyle === 'floating' && !!label && !up}
            aria-invalid={error ? true : undefined}
            aria-busy={loading || undefined}
            aria-describedby={[describedBy, hint || error ? messageId : undefined].filter(Boolean).join(' ') || undefined}
            onChange={change}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            className={S.input}
          />
        </div>
        {inlineSuffix && (
          <span data-side="end" className={S.addon}>
            {suffix}
          </span>
        )}
        {hasEnd && (
          <span className={S.end}>
            {loading && (
              <svg {...svg} className={S.spin}>
                <path d="M12 3a9 9 0 1 0 9 9" />
              </svg>
            )}
            {canClear && (
              <button type="button" data-show={filled} inert={!filled} onClick={clear} className={S.tool}>
                <svg {...svg}>
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
                <span className={S.hidden}>Clear</span>
              </button>
            )}
            {canReveal && (
              <button type="button" data-show="true" aria-pressed={shown} onClick={() => setShown((on) => !on)} className={S.tool}>
                <svg {...svg}>
                  <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z" />
                  <circle cx="12" cy="12" r="3" />
                  {shown && <path d="M4 4l16 16" />}
                </svg>
                <span className={S.hidden}>{shown ? 'Hide password' : 'Show password'}</span>
              </button>
            )}
            {shortcut && <kbd className={S.kbd}>{shortcut}</kbd>}
            {trailing}
            {tone !== 'none' && (
              <span data-tone={tone} aria-hidden="true" className={S.status}>
                <svg {...svg}>
                  {tone === 'error' ? (
                    <>
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 7.5v5.5M12 16.5h.01" />
                    </>
                  ) : (
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  )}
                </svg>
              </span>
            )}
          </span>
        )}
        {attached && suffix && (
          <span data-side="end" className={S.cell}>
            {suffix}
          </span>
        )}
        {variant === 'filled' && <span aria-hidden="true" data-on={focused} data-tone={tone} className={S.line} />}
      </div>
      <div className={S.foot}>
        <div ref={message} id={messageId} aria-live="polite" data-on={!!(error || hint)} data-tone={error ? 'error' : 'none'} className={S.message}>
          {error ?? hint}
        </div>
        {showCount && (
          <span aria-hidden="true" className={S.count}>
            {count}
          </span>
        )}
      </div>
    </div>
  );
}
