'use client';

import { createContext, useContext, useEffect, useId, useRef, type ReactNode } from 'react';
import './link-cards.css';

export type LinkCardPage = {
  title: string;
  description?: string;
  /** A small icon for the card's chip. */
  icon?: ReactNode;
};

export type LinkCardsProps = {
  /** How many columns the grid has at most; `auto` fits as many as `minColumnWidth` allows. */
  columns?: 1 | 2 | 3 | 'auto';
  /** The narrowest a card may get in px when `columns` is `auto`. */
  minColumnWidth?: number;
  /** A heading above the grid. */
  title?: string;
  /** A line under the heading. */
  description?: string;
  /** Page content by href: a card given only an `href` takes its title, description and icon from here. */
  pages?: Record<string, LinkCardPage>;
  className?: string;
  /** The cards. */
  children?: ReactNode;
};

export type LinkCardProps = {
  /** Where the card points; also the key into the `pages` of the grid. */
  href: string;
  /** The card's title; falls back to the page map. */
  title?: string;
  /** A line under the title; falls back to the page map. */
  description?: string;
  /** A small icon for the card's chip; falls back to the page map. */
  icon?: ReactNode;
  /** A short label at the end of the title row, such as `New`. */
  badge?: string;
  /** Opens in a new tab and shows an out arrow. */
  external?: boolean;
  /** Renders a static card that is not a link. */
  disabled?: boolean;
  /** Called with the href when the card is clicked. */
  onSelect?: (href: string) => void;
};

const S = {
  root: 'pk-link-cards',
  head: 'pk-link-cards__head',
  title: 'pk-link-cards__title',
  description: 'pk-link-cards__description',
  grid: 'pk-link-cards__grid',
  card: 'pk-link-cards__card',
  chip: 'pk-link-cards__chip',
  text: 'pk-link-cards__text',
  name: 'pk-link-cards__name',
  label: 'pk-link-cards__label',
  blurb: 'pk-link-cards__blurb',
  badge: 'pk-link-cards__badge',
  arrow: 'pk-link-cards__arrow',
  hidden: 'pk-link-cards__hidden',
};

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const PagesContext = createContext<Record<string, LinkCardPage> | undefined>(undefined);

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

function Arrow({ external }: { external: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" {...stroke}>
      {external ? <path d="M5 11l6-6M6 5h5v5" /> : <path d="M3.5 8h9M8.5 4l4 4-4 4" />}
    </svg>
  );
}

/** A grid of cards that link to pages, for the index page of a section. Cards enter with a short stagger; hover or focus lifts the icon and slides an arrow in. */
export function LinkCards({
  columns = 'auto',
  minColumnWidth = 260,
  title,
  description,
  pages,
  className,
  children,
}: LinkCardsProps) {
  const uid = useId();
  const grid = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (calm()) return;
    const cards = Array.from(grid.current?.querySelectorAll<HTMLElement>('[data-card]') ?? []);
    cards.forEach((card, i) => {
      card.animate(
        [
          { opacity: 0, transform: 'translateY(8px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 380, delay: Math.min(i, 12) * 45, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' },
      );
    });
  }, []);

  const template =
    columns === 'auto'
      ? `repeat(auto-fit, minmax(min(100%, ${minColumnWidth}px), 1fr))`
      : `repeat(auto-fit, minmax(min(100%, max(200px, calc((100% - ${(columns - 1) * 12}px) / ${columns}))), 1fr))`;

  return (
    <PagesContext.Provider value={pages}>
      <section
        data-slot="link-cards"
        aria-labelledby={title ? `${uid}-title` : undefined}
        className={[S.root, className].filter(Boolean).join(' ')}
      >
        {(title || description) && (
          <div className={S.head}>
            {title && (
              <h3 id={`${uid}-title`} className={S.title}>
                {title}
              </h3>
            )}
            {description && <p className={S.description}>{description}</p>}
          </div>
        )}
        <div ref={grid} className={S.grid} style={{ gridTemplateColumns: template }}>
          {children}
        </div>
      </section>
    </PagesContext.Provider>
  );
}

/** One card in a `LinkCards` grid. */
export function LinkCard({ href, title, description, icon, badge, external = false, disabled = false, onSelect }: LinkCardProps) {
  const page = useContext(PagesContext)?.[href];
  const name = title ?? page?.title ?? href;
  const blurb = description ?? page?.description;
  const glyph = icon ?? page?.icon;

  const body = (
    <>
      {glyph && <span className={S.chip}>{glyph}</span>}
      <span className={S.text}>
        <span className={S.name}>
          <span className={S.label}>{name}</span>
          {badge && <span className={S.badge}>{badge}</span>}
        </span>
        {blurb && <span className={S.blurb}>{blurb}</span>}
      </span>
      {!disabled && (
        <span data-external={external} className={S.arrow}>
          <Arrow external={external} />
        </span>
      )}
    </>
  );

  if (disabled) {
    return (
      <div data-card="" data-disabled="true" aria-disabled="true" className={S.card}>
        {body}
      </div>
    );
  }

  return (
    <a
      data-card=""
      data-disabled="false"
      data-external={external}
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      onClick={() => onSelect?.(href)}
      className={S.card}
    >
      {body}
      {external && <span className={S.hidden}>(opens in a new tab)</span>}
    </a>
  );
}
