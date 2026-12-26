import { useId, type ElementType, type ReactNode } from 'react';

export type CardProps = {
  /** A title row above the content, set off by a line. */
  header?: ReactNode;
  /** A row below the content, set off by a line. */
  footer?: ReactNode;
  /** The content. */
  children?: ReactNode;
  /** `plain` is a card surface, `muted` is a recessed well. */
  tone?: 'plain' | 'muted';
  /** `muted` tints the footer row. */
  footerTone?: 'plain' | 'muted';
  /** The space around the content; `none` lets an image or a table touch the edges. */
  padding?: 'none' | 'sm' | 'md' | 'lg';
  /** Goes edge to edge, with no radius or side borders, when its container is narrow. */
  bleed?: boolean;
  /** Lifts a little and strengthens the border on hover, and rings when a link inside has focus. */
  interactive?: boolean;
  /** Makes the whole card one link to this address. Links or buttons inside the card still work on their own. */
  href?: string;
  /** What `href` renders as, such as a framework's Link. */
  linkComponent?: ElementType;
  /** Makes the whole card one button, or runs on the click of the link when `href` is set too. */
  onClick?: () => void;
  /** Fills the height of its grid cell, and the body stretches so a footer or `margin-top: auto` content lines up across cards in a row. */
  fill?: boolean;
  className?: string;
};

const S = {
  root: '@container block w-full min-w-0 data-[full=true]:h-full',
  card: '[--field:var(--background)] flex min-w-0 flex-col overflow-hidden data-[full=true]:h-full data-[action=true]:relative data-[action=true]:[&_a:not([data-slot=card-hit])]:relative data-[action=true]:[&_a:not([data-slot=card-hit])]:z-10 data-[action=true]:[&_button:not([data-slot=card-hit])]:relative data-[action=true]:[&_button:not([data-slot=card-hit])]:z-10 rounded-xl border border-solid border-[var(--border)] text-sm text-[color:var(--card-foreground,var(--foreground))] data-[tone=plain]:bg-[var(--card)] data-[tone=muted]:bg-[var(--muted)] data-[bleed=true]:@max-[30rem]:rounded-none data-[bleed=true]:@max-[30rem]:border-x-0 data-[interactive=true]:transition-[transform,border-color,box-shadow] data-[interactive=true]:duration-200 data-[interactive=true]:ease-[cubic-bezier(0.22,1,0.36,1)] data-[interactive=true]:hover:-translate-y-0.5 data-[interactive=true]:hover:border-[color-mix(in_oklab,var(--foreground)_30%,var(--border))] data-[interactive=true]:hover:shadow-[0_6px_18px_-8px_color-mix(in_oklab,var(--foreground)_28%,transparent)] data-[interactive=true]:has-[a:focus-visible]:outline data-[interactive=true]:has-[a:focus-visible]:outline-2 data-[interactive=true]:has-[a:focus-visible]:outline-offset-2 data-[interactive=true]:has-[a:focus-visible]:outline-[var(--ring)] data-[interactive=true]:has-[button:focus-visible]:outline data-[interactive=true]:has-[button:focus-visible]:outline-2 data-[interactive=true]:has-[button:focus-visible]:outline-offset-2 data-[interactive=true]:has-[button:focus-visible]:outline-[var(--ring)] motion-reduce:!transition-none motion-reduce:hover:!translate-y-0',
  header: '[&:has(+[data-body]:empty)]:border-b-0 border-b border-solid border-[var(--border)] font-medium text-[color:var(--foreground)] data-[padding=sm]:px-3 data-[padding=sm]:py-2.5 data-[padding=md]:px-5 data-[padding=md]:py-3.5 data-[padding=lg]:px-6 data-[padding=lg]:py-4',
  body: 'min-w-0 flex-1 [[data-head]+&:empty:not([data-full=true])]:hidden data-[full=true]:flex data-[full=true]:flex-col data-[padding=none]:p-0 data-[padding=sm]:p-3 data-[padding=md]:p-5 data-[padding=lg]:p-6',
  hit: 'absolute inset-0 z-[5] m-0 block cursor-pointer rounded-[inherit] border-0 bg-transparent p-0 outline-none',
  footer: 'border-t border-solid border-[var(--border)] data-[tone=muted]:bg-[color-mix(in_oklab,var(--muted)_70%,transparent)] data-[padding=sm]:px-3 data-[padding=sm]:py-2.5 data-[padding=md]:px-5 data-[padding=md]:py-3.5 data-[padding=lg]:px-6 data-[padding=lg]:py-4',
};

/** A framed surface with an optional header and footer, plain or as a well. */
export function Card({
  header,
  footer,
  children,
  tone = 'plain',
  footerTone = 'plain',
  padding = 'md',
  bleed = false,
  interactive = false,
  href,
  linkComponent,
  onClick,
  fill = false,
  className,
}: CardProps) {
  const uid = useId();
  const edge = padding === 'none' ? 'md' : padding;
  const action = Boolean(href || onClick);
  const Anchor: ElementType = linkComponent ?? 'a';
  const nameId = header != null ? `${uid}-header` : `${uid}-body`;
  return (
    <div data-slot="card" data-full={fill} className={[S.root, className].filter(Boolean).join(' ')}>
      <div data-tone={tone} data-bleed={bleed} data-interactive={interactive || action} data-action={action} data-full={fill} className={S.card}>
        {header != null && (
          <div id={`${uid}-header`} data-head="" data-padding={edge} className={S.header}>
            {header}
          </div>
        )}
        <div id={`${uid}-body`} data-padding={padding} data-full={fill} data-body="" className={S.body}>
          {children}
        </div>
        {footer != null && (
          <div data-tone={footerTone} data-padding={edge} className={S.footer}>
            {footer}
          </div>
        )}
        {href ? (
          <Anchor href={href} data-slot="card-hit" aria-labelledby={nameId} onClick={onClick} className={S.hit} />
        ) : onClick ? (
          <button type="button" data-slot="card-hit" aria-labelledby={nameId} onClick={onClick} className={S.hit} />
        ) : null}
      </div>
    </div>
  );
}
