'use client';

import type { ComponentProps, MouseEvent, ReactNode } from 'react';
import './button.css';

export type ButtonProps = {
  /** The look of the button. */
  variant?: 'solid' | 'outline' | 'soft' | 'ghost' | 'danger';
  /** How big the button is. */
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /** The corners; `square` is for a button with only an icon. */
  shape?: 'rounded' | 'pill' | 'square';
  /** Shows a spinner in place of the leading icon, keeps the width and ignores clicks. */
  loading?: boolean;
  /** An icon before the label. */
  leading?: ReactNode;
  /** An icon after the label. */
  trailing?: ReactNode;
  /** Stretches the button to the width of its container. */
  fullWidth?: boolean;
  /** The label. */
  children?: ReactNode;
  className?: string;
} & ComponentProps<'button'>;

const S = {
  root: 'pk-button',
  slot: 'pk-button__slot',
  label: 'pk-button__label',
  wheel: 'pk-button__wheel',
  spin: 'pk-button__spin',
};

function Spinner({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className={className}>
      <circle cx="12" cy="12" r="9" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" />
    </svg>
  );
}

/** A button with variants, sizes, a loading state and icon slots. */
export function Button({
  variant = 'solid',
  size = 'md',
  shape = 'rounded',
  loading = false,
  leading,
  trailing,
  fullWidth = false,
  children,
  className,
  type = 'button',
  onClick,
  ...rest
}: ButtonProps) {
  const swap = loading && leading != null;
  const overlay = loading && !swap;
  const block = (event: MouseEvent<HTMLButtonElement>) => {
    if (loading) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };
  return (
    <button
      {...rest}
      type={type}
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-shape={shape}
      data-loading={loading}
      data-full={fullWidth}
      aria-busy={loading || undefined}
      onClick={block}
      className={[S.root, className].filter(Boolean).join(' ')}
    >
      {overlay && <Spinner className={S.spin} />}
      <span data-hidden={overlay} className={S.label}>
        {(swap || leading != null) && <span className={S.slot}>{swap ? <Spinner className={S.wheel} /> : leading}</span>}
        {children}
        {trailing != null && <span className={S.slot}>{trailing}</span>}
      </span>
    </button>
  );
}
