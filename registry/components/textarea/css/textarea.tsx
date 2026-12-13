'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ChangeEvent, ComponentProps } from 'react';
import './textarea.css';

export type TextareaProps = {
  /** The text that names the field. */
  label?: string;
  /** Where the label sits: above the box, gliding up from inside it, small inside it above the value, or hidden from sight but still read. */
  labelStyle?: 'above' | 'floating' | 'inset' | 'hidden';
  /** Help text under the field. */
  hint?: string;
  /** An error message. It marks the field invalid, is linked to the textarea and slides in under it. */
  error?: string;
  /** Marks the field as correct with a check and a green edge. */
  success?: boolean;
  /** `outline` draws a border; `filled` uses a muted background with an underline that grows on focus. */
  variant?: 'outline' | 'filled';
  /** The padding of the box. */
  size?: 'sm' | 'md' | 'lg';
  /** Shows how many characters there are, out of `maxLength` when it is set. */
  showCount?: boolean;
  /** Grows with the text, from `minRows` up to `maxRows`. */
  autoResize?: boolean;
  /** The fewest lines shown. */
  minRows?: number;
  /** The most lines shown before it scrolls, when it grows. */
  maxRows?: number;
  /** Whether the user can drag the corner to change the height. Ignored when it grows by itself. */
  resize?: 'none' | 'vertical';
  className?: string;
};

const S = {
  root: 'pk-textarea',
  label: 'pk-textarea__label',
  box: 'pk-textarea__box',
  area: 'pk-textarea__area',
  inlabel: 'pk-textarea__inlabel',
  status: 'pk-textarea__status',
  line: 'pk-textarea__line',
  foot: 'pk-textarea__foot',
  message: 'pk-textarea__message',
  count: 'pk-textarea__count',
};


const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const svg = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

/** A multi-line text input with a label, hint, error and count, in the same family as Field, with optional growth from `minRows` to `maxRows`. */
export function Textarea({
  label,
  labelStyle = 'above',
  hint,
  error,
  success = false,
  variant = 'outline',
  size = 'md',
  showCount = false,
  autoResize = false,
  minRows = 3,
  maxRows,
  resize = 'vertical',
  className,
  id: idProp,
  disabled,
  ref,
  value,
  defaultValue,
  maxLength,
  rows,
  onChange,
  onFocus,
  onBlur,
  'aria-describedby': describedBy,
  ...rest
}: TextareaProps & Omit<ComponentProps<'textarea'>, keyof TextareaProps>) {
  const uid = useId();
  const id = idProp ?? uid;
  const messageId = `${id}-message`;
  const [text, setText] = useState(() => String(defaultValue ?? ''));
  const [focused, setFocused] = useState(false);
  const area = useRef<HTMLTextAreaElement | null>(null);
  const message = useRef<HTMLDivElement>(null);

  const current = value !== undefined ? String(value) : text;
  const filled = current.length > 0;
  const stack = !!label && (labelStyle === 'floating' || labelStyle === 'inset');
  const up = labelStyle === 'inset' || focused || filled;
  const tone = error ? 'error' : success ? 'success' : 'none';

  const fit = useCallback(() => {
    const el = area.current;
    if (!el || !autoResize) return;
    const css = getComputedStyle(el);
    const line = parseFloat(css.lineHeight) || 20;
    const pad = (parseFloat(css.paddingTop) || 0) + (parseFloat(css.paddingBottom) || 0);
    const min = line * minRows + pad;
    const max = maxRows ? line * maxRows + pad : Infinity;
    el.style.height = 'auto';
    const full = el.scrollHeight;
    el.style.height = `${Math.min(Math.max(full, min), max)}px`;
    el.style.overflowY = full > max ? 'auto' : 'hidden';
  }, [autoResize, minRows, maxRows]);

  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    if (autoResize) fit();
    else {
      el.style.height = '';
      el.style.overflowY = '';
    }
  }, [fit, autoResize, current, size, stack]);

  useEffect(() => {
    const el = area.current;
    if (!el || !autoResize) return;
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      fit();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [autoResize, fit]);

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

  const setRef = (node: HTMLTextAreaElement | null) => {
    area.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  };

  const change = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setText(event.target.value);
    onChange?.(event);
  };

  const count = maxLength !== undefined ? `${current.length}/${maxLength}` : String(current.length);

  return (
    <div data-slot="textarea" className={[S.root, className].filter(Boolean).join(' ')}>
      {label && (labelStyle === 'above' || labelStyle === 'hidden') && (
        <label htmlFor={id} data-hidden={labelStyle === 'hidden'} data-disabled={!!disabled} className={S.label}>
          {label}
        </label>
      )}
      <div data-variant={variant} data-tone={tone} data-focused={focused} data-disabled={!!disabled} className={S.box}>
        {stack && (
          <label htmlFor={id} data-up={up} data-size={size} className={S.inlabel}>
            {label}
          </label>
        )}
        <textarea
          {...rest}
          ref={setRef}
          id={id}
          value={value}
          defaultValue={defaultValue}
          maxLength={maxLength}
          rows={rows ?? minRows}
          disabled={disabled}
          data-size={size}
          data-stack={stack}
          data-tone={tone}
          data-rest={labelStyle === 'floating' && !!label && !up}
          data-resize={autoResize ? 'none' : resize}
          aria-invalid={error ? true : undefined}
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
          className={S.area}
        />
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
