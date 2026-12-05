'use client';

import { useId, useState, type MouseEvent } from 'react';
import './next-links.css';

export type NextLinksRelated = {
  href: string;
  title: string;
  /** A line under the title. */
  description?: string;
};

export type NextLinksStep = {
  /** Where the page is; a step without one shows as a static card. */
  href?: string;
  title: string;
  /** The section the page belongs to, shown before the title as "Section / Page". */
  section?: string;
};

export type NextLinksProps = {
  /** Related pages, two to eight, in a collapsible list; more than eight are cut. */
  related?: NextLinksRelated[];
  /** The heading of the related list. */
  relatedTitle?: string;
  /** Whether the related list starts open. */
  defaultRelatedOpen?: boolean;
  /** The page before this one. */
  prev?: NextLinksStep;
  /** The page after this one. */
  next?: NextLinksStep;
  /** Called with the href when a link is clicked; a plain click is then handled by you instead of the browser. */
  onNavigate?: (href: string) => void;
  /** A "Last updated" stamp with an optional edit link. */
  edited?: { label: string; href?: string };
  className?: string;
};

const S = {
  root: 'pk-next-links',
  related: 'pk-next-links__related',
  toggle: 'pk-next-links__toggle',
  count: 'pk-next-links__count',
  chevron: 'pk-next-links__chevron',
  collapse: 'pk-next-links__collapse',
  clip: 'pk-next-links__clip',
  list: 'pk-next-links__list',
  link: 'pk-next-links__link',
  text: 'pk-next-links__text',
  name: 'pk-next-links__name',
  blurb: 'pk-next-links__blurb',
  go: 'pk-next-links__go',
  pager: 'pk-next-links__pager',
  step: 'pk-next-links__step',
  tag: 'pk-next-links__tag',
  arrow: 'pk-next-links__arrow',
  title: 'pk-next-links__title',
  section: 'pk-next-links__section',
  foot: 'pk-next-links__foot',
  edit: 'pk-next-links__edit',
};

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

function Chevron({ open }: { open: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" data-open={open} className={S.chevron} {...stroke}>
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}

function Go() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={S.go} {...stroke}>
      <path d="M3.5 8h9M8.5 4l4 4-4 4" />
    </svg>
  );
}

function Step({ side, step, onNavigate }: { side: 'prev' | 'next'; step: NextLinksStep; onNavigate?: (href: string) => void }) {
  const inner = (
    <>
      <span data-side={side} className={S.tag}>
        <svg aria-hidden="true" viewBox="0 0 16 16" data-side={side} className={S.arrow} {...stroke}>
          <path d={side === 'prev' ? 'M12.5 8h-9M7.5 4l-4 4 4 4' : 'M3.5 8h9M8.5 4l4 4-4 4'} />
        </svg>
        {side === 'prev' ? 'Previous' : 'Next'}
      </span>
      <span className={S.title}>
        {step.section && (
          <>
            <span className={S.section}>{step.section}</span>
            <span className={S.section}> / </span>
          </>
        )}
        {step.title}
      </span>
    </>
  );

  if (!step.href) {
    return (
      <div data-side={side} data-disabled="true" aria-disabled="true" className={S.step}>
        {inner}
      </div>
    );
  }
  const href = step.href;
  return (
    <a
      href={href}
      rel={side}
      data-side={side}
      data-disabled="false"
      onClick={(event) => handle(event, href, onNavigate)}
      className={S.step}
    >
      {inner}
    </a>
  );
}

function handle(event: MouseEvent<HTMLAnchorElement>, href: string, onNavigate?: (href: string) => void) {
  if (!onNavigate) return;
  const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
  if (plain) event.preventDefault();
  onNavigate(href);
}

/** The foot of a docs page: a collapsible list of related pages, previous and next cards, and a last-updated row. */
export function NextLinks({
  related,
  relatedTitle = 'Related',
  defaultRelatedOpen = true,
  prev,
  next,
  onNavigate,
  edited,
  className,
}: NextLinksProps) {
  const uid = useId();
  const [open, setOpen] = useState(defaultRelatedOpen);
  const links = (related ?? []).slice(0, 8);

  return (
    <nav data-slot="next-links" aria-label="Page navigation" className={[S.root, className].filter(Boolean).join(' ')}>
      {links.length > 0 && (
        <div className={S.related}>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`${uid}-related`}
            onClick={() => setOpen(!open)}
            className={S.toggle}
          >
            {relatedTitle}
            <span className={S.count}>{links.length}</span>
            <Chevron open={open} />
          </button>
          <div id={`${uid}-related`} data-open={open} className={S.collapse}>
            <div className={S.clip}>
              <ul className={S.list}>
                {links.map((item) => (
                  <li key={item.href}>
                    <a href={item.href} onClick={(event) => handle(event, item.href, onNavigate)} className={S.link}>
                      <span className={S.text}>
                        <span className={S.name}>{item.title}</span>
                        {item.description && <span className={S.blurb}>{item.description}</span>}
                      </span>
                      <Go />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
      {(prev || next) && (
        <div className={S.pager}>
          {prev && <Step side="prev" step={prev} onNavigate={onNavigate} />}
          {next && <Step side="next" step={next} onNavigate={onNavigate} />}
        </div>
      )}
      {edited && (
        <div className={S.foot}>
          <span>Last updated {edited.label}</span>
          {edited.href && (
            <a href={edited.href} className={S.edit}>
              Edit this page
            </a>
          )}
        </div>
      )}
    </nav>
  );
}
