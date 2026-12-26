'use client';

import { createContext, useContext, useEffect, useId, useRef, type ReactNode } from 'react';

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
  root: 'flex w-full min-w-0 flex-col gap-4 text-sm text-[color:var(--foreground)]',
  head: 'grid gap-1',
  title: 'm-0 text-base font-semibold leading-6',
  description: 'm-0 text-sm leading-5 text-[color:var(--muted-foreground)]',
  grid: 'grid gap-3',
  card: 'group/card relative box-border flex min-w-0 items-start gap-3 overflow-hidden rounded-xl border border-solid border-[var(--border)] bg-[var(--card)] p-4 text-[color:var(--card-foreground,var(--foreground))] no-underline outline-none transition-[border-color,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[color-mix(in_oklab,var(--foreground)_38%,var(--border))] focus-visible:border-[color-mix(in_oklab,var(--foreground)_38%,var(--border))] focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-60 data-[disabled=true]:hover:border-[var(--border)] motion-reduce:transition-none',
  chip: 'inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-solid border-[var(--border)] bg-[var(--muted)] text-[color:var(--foreground)] transition-transform duration-300 ease-[cubic-bezier(0.34,1.4,0.5,1)] group-hover/card:[transform:translateY(-2px)] group-focus-visible/card:[transform:translateY(-2px)] group-data-[disabled=true]/card:[transform:none] motion-reduce:transition-none [&_svg]:size-[18px]',
  text: 'grid min-w-0 flex-1 gap-0.5 pr-5',
  name: 'flex min-w-0 items-center gap-2 text-sm font-medium leading-5',
  label: 'min-w-0 [overflow-wrap:anywhere]',
  blurb: 'text-sm leading-5 text-[color:var(--muted-foreground)]',
  badge: 'inline-flex h-5 shrink-0 items-center rounded-full border border-solid border-[var(--border)] bg-[var(--muted)] px-2 text-[12px] font-medium leading-none text-[color:var(--muted-foreground)]',
  arrow: 'pointer-events-none absolute right-3.5 top-3.5 size-4 text-[color:var(--muted-foreground)] opacity-0 [&_svg]:size-full transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] [transform:translateX(-6px)] data-[external=true]:opacity-60 data-[external=true]:[transform:none] group-hover/card:text-[color:var(--foreground)] group-hover/card:opacity-100 group-hover/card:[transform:none] group-focus-visible/card:text-[color:var(--foreground)] group-focus-visible/card:opacity-100 group-focus-visible/card:[transform:none] group-data-[external=true]/card:group-hover/card:[transform:translate(2px,-2px)] group-data-[external=true]/card:group-focus-visible/card:[transform:translate(2px,-2px)] motion-reduce:transition-none',
  hidden: 'sr-only',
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
