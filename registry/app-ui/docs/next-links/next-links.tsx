'use client';

import { useId, useState, type MouseEvent } from 'react';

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
  root: 'box-border grid w-full min-w-0 gap-6 text-sm text-[color:var(--foreground)] [container-type:inline-size]',
  related: 'min-w-0 rounded-xl border border-solid border-[var(--border)] bg-[var(--card)]',
  toggle: 'flex w-full cursor-pointer select-none items-center gap-2 rounded-xl border-0 bg-transparent px-4 py-3 text-left font-[inherit] text-sm font-medium text-[color:var(--foreground)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
  count: 'inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--muted)] px-1.5 text-[12px] font-normal leading-none tabular-nums text-[color:var(--muted-foreground)]',
  chevron: 'ml-auto size-4 shrink-0 text-[color:var(--muted-foreground)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[open=true]:rotate-180 motion-reduce:transition-none',
  collapse: 'grid grid-rows-[0fr] invisible transition-[grid-template-rows,visibility] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[open=true]:visible data-[open=true]:grid-rows-[1fr] motion-reduce:!transition-none',
  clip: 'min-h-0 overflow-hidden',
  list: 'm-0 grid list-none gap-0.5 p-1 pt-0',
  link: 'group/link flex min-w-0 items-start gap-2 rounded-lg px-3 py-2 text-[color:var(--foreground)] no-underline outline-none transition-colors duration-150 hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none',
  text: 'grid min-w-0 flex-1 gap-0.5',
  name: 'font-medium [overflow-wrap:anywhere]',
  blurb: 'text-xs leading-4 text-[color:var(--muted-foreground)] [overflow-wrap:anywhere]',
  go: 'mt-0.5 size-4 shrink-0 text-[color:var(--muted-foreground)] opacity-0 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] [transform:translateX(-4px)] group-hover/link:opacity-100 group-hover/link:[transform:none] group-focus-visible/link:opacity-100 group-focus-visible/link:[transform:none] motion-reduce:transition-none',
  pager: 'grid grid-cols-1 gap-3 @[32rem]:grid-cols-2',
  step: 'group/step box-border flex min-w-0 flex-col gap-1 rounded-xl border border-solid border-[var(--border)] bg-[var(--card)] p-4 text-[color:var(--foreground)] no-underline outline-none transition-colors duration-200 hover:border-[color-mix(in_oklab,var(--foreground)_38%,var(--border))] focus-visible:border-[color-mix(in_oklab,var(--foreground)_38%,var(--border))] focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-60 data-[disabled=true]:hover:border-[var(--border)] data-[side=next]:@[32rem]:col-start-2 data-[side=next]:@[32rem]:items-end data-[side=next]:@[32rem]:text-right motion-reduce:transition-none',
  tag: 'flex items-center gap-1.5 text-xs text-[color:var(--muted-foreground)] data-[side=next]:flex-row-reverse',
  arrow: 'size-3.5 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.34,1.4,0.5,1)] group-hover/step:[transform:translateX(-3px)] group-focus-visible/step:[transform:translateX(-3px)] group-data-[side=next]/step:group-hover/step:[transform:translateX(3px)] group-data-[side=next]/step:group-focus-visible/step:[transform:translateX(3px)] group-data-[disabled=true]/step:[transform:none] motion-reduce:transition-none',
  title: 'min-w-0 max-w-full text-sm font-medium leading-5',
  section: 'font-normal text-[color:var(--muted-foreground)]',
  foot: 'flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[color:var(--muted-foreground)]',
  edit: 'rounded text-[color:var(--foreground)] underline underline-offset-2 outline-none hover:no-underline focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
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
