import type { ReactNode } from 'react';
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
  className?: string;
};

const S = {
  root: 'pk-card',
  card: 'pk-card__card',
  header: 'pk-card__header',
  body: 'pk-card__body',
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
  className,
}: CardProps) {
  const edge = padding === 'none' ? 'md' : padding;
  return (
    <div data-slot="card" className={[S.root, className].filter(Boolean).join(' ')}>
      <div data-tone={tone} data-bleed={bleed} data-interactive={interactive} className={S.card}>
        {header != null && (
          <div data-padding={edge} className={S.header}>
            {header}
          </div>
        )}
        <div data-padding={padding} className={S.body}>
          {children}
        </div>
        {footer != null && (
          <div data-tone={footerTone} data-padding={edge} className={S.footer}>
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
