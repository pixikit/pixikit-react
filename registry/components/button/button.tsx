'use client';

import type { ComponentProps, ElementType, MouseEvent, ReactNode } from 'react';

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
  root: 'relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center whitespace-nowrap border border-solid border-transparent font-medium leading-none transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] no-underline disabled:pointer-events-none disabled:opacity-50 data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 data-[disabled=true]:focus-visible:outline-none data-[loading=true]:cursor-progress data-[full=true]:flex data-[full=true]:w-full data-[size=xs]:h-7 data-[size=xs]:gap-1.5 data-[size=xs]:px-2.5 data-[size=xs]:text-xs data-[size=sm]:h-8 data-[size=sm]:gap-1.5 data-[size=sm]:px-3 data-[size=sm]:text-sm data-[size=md]:h-9 data-[size=md]:gap-2 data-[size=md]:px-4 data-[size=md]:text-sm data-[size=lg]:h-11 data-[size=lg]:gap-2 data-[size=lg]:px-5 data-[size=lg]:text-base data-[shape=rounded]:rounded-lg data-[shape=pill]:rounded-full data-[shape=square]:aspect-square data-[shape=square]:rounded-lg data-[shape=square]:px-0! data-[variant=solid]:bg-[var(--primary)] data-[variant=solid]:text-[color:var(--primary-foreground)] data-[variant=solid]:hover:bg-[color-mix(in_oklab,var(--primary)_88%,var(--background))] data-[variant=outline]:border-[var(--border)] data-[variant=outline]:bg-[var(--background)] data-[variant=outline]:text-[color:var(--foreground)] data-[variant=outline]:hover:bg-[var(--muted)] data-[variant=soft]:bg-[var(--muted)] data-[variant=soft]:text-[color:var(--foreground)] data-[variant=soft]:hover:bg-[color-mix(in_oklab,var(--muted)_80%,var(--foreground))] data-[variant=ghost]:bg-transparent data-[variant=ghost]:text-[color:var(--foreground)] data-[variant=ghost]:hover:bg-[var(--muted)] data-[variant=danger]:bg-[var(--destructive,oklch(0.58_0.2_27))] data-[variant=danger]:text-[color:var(--destructive-foreground,oklch(0.985_0_0))] data-[variant=danger]:hover:bg-[color-mix(in_oklab,var(--destructive,oklch(0.58_0.2_27))_88%,black)] data-[tint=true]:after:pointer-events-none data-[tint=true]:after:absolute data-[tint=true]:after:inset-0 data-[tint=true]:after:rounded-[inherit] data-[tint=true]:after:bg-[currentColor] data-[tint=true]:after:opacity-0 data-[tint=true]:after:transition-opacity data-[tint=true]:after:duration-150 data-[tint=true]:after:content-[""] data-[tint=true]:hover:after:opacity-[0.14] data-[tint=true]:active:after:opacity-[0.24] motion-reduce:transition-none motion-reduce:active:scale-100 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:data-[shape=square]:min-w-11',
  slot: 'inline-flex shrink-0 items-center justify-center [&>svg]:size-[1.1em]',
  label: 'inline-flex items-center gap-[inherit] data-[hidden=true]:invisible',
  wheel: 'animate-spin motion-reduce:[animation-duration:1.8s]',
  spin: 'pointer-events-none absolute inset-0 m-auto size-[1.1em] animate-spin motion-reduce:[animation-duration:1.8s]',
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
