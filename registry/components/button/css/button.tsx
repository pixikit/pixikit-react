'use client';

import type { ComponentProps, ElementType, MouseEvent, ReactNode } from 'react';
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
  /** Makes the button a link to this address; it keeps the look, sizes, loading and icon slots. */
  href?: string;
  /** Where a link opens, such as `_blank`. */
  target?: string;
  /** The relationship of a link, such as `noreferrer`. */
  rel?: string;
  /** Makes a link download its target; a string names the file. */
  download?: string | boolean;
  /** Any CSS background for the fill, such as a gradient; hover, pressed, focus and disabled keep working over it. */
  background?: string;
  /** The text colour, any CSS colour. */
  color?: string;
  /** The component to render instead of the button or the plain link, such as a framework's `Link`, so navigation stays client-side. It receives `href` and the button's props. */
  render?: ElementType;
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
  href,
  target,
  rel,
  download,
  render,
  background,
  color,
  style,
  disabled,
  ...rest
}: ButtonProps) {
  const link = href !== undefined || render !== undefined;
  const Tag: ElementType = render ?? (href !== undefined ? 'a' : 'button');
  const swap = loading && leading != null;
  const overlay = loading && !swap;
  const block = (event: MouseEvent<HTMLButtonElement>) => {
    if (loading || (link && disabled)) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };
  const own = link ? { href, target, rel, download, 'aria-disabled': disabled || undefined, tabIndex: disabled ? -1 : rest.tabIndex } : { type, disabled };
  return (
    <Tag
      {...rest}
      {...own}
      data-disabled={link && disabled ? true : undefined}
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-shape={shape}
      data-loading={loading}
      data-full={fullWidth}
      data-tint={background ? true : undefined}
      style={background || color ? { ...(background ? { background, backgroundOrigin: 'border-box' } : null), ...(color ? { color } : null), ...style } : style}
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
    </Tag>
  );
}
