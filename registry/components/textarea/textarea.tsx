'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ChangeEvent, ComponentProps } from 'react';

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
  root: 'flex w-full min-w-0 flex-col',
  label: 'mb-1.5 text-sm font-medium leading-5 text-[color:var(--foreground)] data-[hidden=true]:sr-only data-[disabled=true]:opacity-60',
  box: 'relative flex w-full items-stretch overflow-hidden rounded-lg border border-solid border-[var(--border)] bg-[var(--field,var(--card))] text-sm text-[color:var(--foreground)] transition-[border-color,box-shadow] duration-200 data-[variant=filled]:border-transparent data-[variant=filled]:bg-[var(--muted)] data-[tone=success]:border-[var(--success,oklch(0.6_0.15_155))] data-[tone=error]:border-[var(--destructive,oklch(0.58_0.2_27))] data-[tone=none]:data-[focused=true]:border-[var(--ring)] data-[focused=true]:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ring)_30%,transparent)] data-[tone=error]:data-[focused=true]:shadow-[0_0_0_3px_color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_30%,transparent)] data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-60 motion-reduce:transition-none',
  area: 'm-0 block w-full min-w-0 border-0 bg-transparent px-3 text-sm leading-5 text-[color:var(--foreground)] outline-none placeholder:text-[color:var(--muted-foreground)] disabled:cursor-not-allowed data-[size=sm]:py-1.5 data-[size=md]:py-2.5 data-[size=lg]:py-3.5 data-[stack=true]:data-[size=sm]:pt-[1.4rem] data-[stack=true]:data-[size=md]:pt-6 data-[stack=true]:data-[size=lg]:pt-7 data-[tone=error]:pr-9 data-[tone=success]:pr-9 data-[rest=true]:placeholder:text-transparent data-[resize=vertical]:resize-y data-[resize=none]:resize-none [@media(pointer:coarse)]:text-[16px] [@media(pointer:coarse)]:min-h-[2.625rem]',
  inlabel: 'pointer-events-none absolute left-3 top-[var(--rest)] max-w-[calc(100%-1.5rem)] origin-top-left truncate text-sm leading-5 text-[color:var(--muted-foreground)] [transform:scale(1)] transition-[top,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] data-[size=sm]:[--rest:0.375rem] data-[size=md]:[--rest:0.625rem] data-[size=lg]:[--rest:0.875rem] data-[up=true]:top-1.5 data-[up=true]:[transform:scale(0.8)] motion-reduce:transition-none',
  status: 'pointer-events-none absolute right-3 top-2.5 inline-flex data-[tone=error]:text-[color:color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_80%,var(--foreground))] data-[tone=success]:text-[color:color-mix(in_oklab,var(--success,oklch(0.6_0.15_155))_75%,var(--foreground))] [&_svg]:size-4',
  line: 'pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-[var(--ring)] [transform:scaleX(0)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[on=true]:[transform:scaleX(1)] data-[tone=error]:bg-[var(--destructive,oklch(0.58_0.2_27))] motion-reduce:transition-none',
  foot: 'flex items-start justify-between gap-3',
  message: 'min-w-0 flex-1 text-sm leading-5 text-[color:var(--muted-foreground)] data-[on=true]:mt-1.5 data-[tone=error]:text-[color:color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_80%,var(--foreground))]',
  count: 'ml-auto mt-1.5 shrink-0 text-xs leading-5 tabular-nums text-[color:var(--muted-foreground)]',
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
