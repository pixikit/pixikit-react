import { useId, type ElementType, type ReactNode } from 'react';
import './card.css';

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
  root: 'pk-card',
  card: 'pk-card__card',
  header: 'pk-card__header',
  body: 'pk-card__body',
  hit: 'pk-card__hit',
  footer: 'pk-card__footer',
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
          <div id={`${uid}-header`} data-padding={edge} className={S.header}>
            {header}
          </div>
        )}
        <div id={`${uid}-body`} data-padding={padding} data-full={fill} className={S.body}>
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
