'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from 'react';

export type FoldListItem = {
  /** The question, shown on the row. */
  question: string;
  /** The answer. Blank lines split it into paragraphs. */
  answer: string;
  /** An optional link shown under the answer. */
  link?: { label: string; href: string };
};

export type FoldListProps = {
  /** Small label above the heading. Leave empty for none. */
  eyebrow?: string;
  /** The heading of the section. Leave empty for none. */
  heading?: string;
  /** The line under the heading. Leave empty for none. */
  lead?: string;
  /** The questions and answers, one row each. */
  items?: FoldListItem[];
  /** Let several rows stay open; off, opening one closes the others. */
  multiple?: boolean;
  /** The row that is open at first, or null for none. */
  defaultOpen?: number | null;
  /** Show the search field. */
  searchable?: boolean;
  /** Placeholder and label of the search field. */
  searchPlaceholder?: string;
  /** Shown when nothing matches. */
  emptyText?: string;
  /** The line that announces the result count; {n} is the number. */
  countLabel?: string;
  /** Heading beside the list in a wide container, or everything in one centred column. */
  layout?: 'stack' | 'split';
  /** Show a small index before each question. */
  numbered?: boolean;
  className?: string;
};

const S = {
  root: '@container relative block w-full min-w-0 text-[color:var(--foreground)] [overflow-x:clip]',
  inner:
    'mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-14 data-[layout=stack]:max-w-3xl @[720px]:px-8 @[720px]:py-20 @[860px]:data-[layout=split]:grid @[860px]:data-[layout=split]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] @[860px]:data-[layout=split]:items-start @[860px]:data-[layout=split]:gap-14',
  head: 'flex min-w-0 flex-col gap-3 data-[layout=stack]:items-center data-[layout=stack]:text-center',
  eyebrow:
    'inline-flex w-fit items-center rounded-full border border-solid border-[var(--border)] bg-[color-mix(in_oklab,var(--primary)_8%,transparent)] px-3 py-1 text-xs font-medium text-[color:var(--primary)]',
  title: 'm-0 text-balance text-3xl font-semibold tracking-tight @[720px]:text-4xl',
  lead: 'm-0 text-pretty text-base text-[color:var(--muted-foreground)]',
  tools: 'mt-2 flex w-full max-w-md flex-col gap-2 data-[layout=stack]:mx-auto',
  field: 'relative flex min-w-0 items-center',
  glass: 'pointer-events-none absolute left-3 size-4 text-[color:var(--muted-foreground)] [fill:none] [stroke:currentColor] [stroke-width:2] [stroke-linecap:round]',
  input:
    'h-10 w-full min-w-0 rounded-lg border border-solid border-[var(--border)] bg-[var(--field,var(--card))] pl-9 pr-3 font-[inherit] text-sm text-[color:var(--foreground)] outline-none placeholder:text-[color:var(--muted-foreground)] focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
  count: 'm-0 text-sm tabular-nums text-[color:var(--muted-foreground)] data-[layout=stack]:text-center',
  main: 'min-w-0',
  list: 'm-0 flex list-none flex-col gap-2 p-0',
  item: 'm-0 list-none translate-y-2 opacity-0 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] data-[seen=true]:translate-y-0 data-[seen=true]:opacity-100 motion-reduce:!transition-none',
  row: 'relative overflow-hidden rounded-xl border border-solid border-[var(--border)] bg-[var(--card)] [--field:var(--background)] transition-[background-color,border-color] duration-300 hover:border-[color-mix(in_oklab,var(--foreground)_22%,var(--border))] data-[open=true]:border-[color-mix(in_oklab,var(--primary)_28%,var(--border))] data-[open=true]:bg-[color-mix(in_oklab,var(--primary)_5%,var(--card))] motion-reduce:transition-none',
  bar: 'pointer-events-none absolute inset-y-0 left-0 w-[3px] origin-center scale-y-0 bg-[var(--primary)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[open=true]:scale-y-100 motion-reduce:transition-none',
  q: 'm-0 text-base font-medium',
  button:
    'flex w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-4 py-3.5 text-left font-[inherit] text-base font-medium text-[color:var(--foreground)] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)]',
  index: 'shrink-0 font-mono text-xs tabular-nums text-[color:var(--muted-foreground)] transition-colors duration-300 data-[open=true]:text-[color:var(--primary)] motion-reduce:transition-none',
  label: 'min-w-0 flex-1 text-pretty',
  icon: 'size-4 shrink-0 text-[color:var(--muted-foreground)] [fill:none] [stroke:currentColor] [stroke-width:1.75] [stroke-linecap:round] transition-colors duration-300 data-[open=true]:text-[color:var(--primary)] motion-reduce:transition-none',
  vert: 'origin-center [transform-box:fill-box] transition-[opacity,transform] duration-300 data-[open=true]:rotate-90 data-[open=true]:opacity-0 motion-reduce:transition-none',
  panel:
    'grid grid-rows-[0fr] transition-[grid-template-rows] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[open=true]:grid-rows-[1fr] motion-reduce:!transition-none',
  clip: 'min-h-0 overflow-hidden',
  body: 'flex translate-y-1 flex-col gap-3 px-4 pb-4 text-sm leading-relaxed text-[color:var(--muted-foreground)] opacity-0 transition-[opacity,transform] duration-300 data-[open=true]:translate-y-0 data-[open=true]:opacity-100 data-[open=true]:delay-100 motion-reduce:!transition-none',
  para: 'm-0 text-pretty',
  link: 'w-fit rounded-sm text-sm font-medium text-[color:var(--primary)] underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
  mark: 'rounded-sm bg-[color-mix(in_oklab,var(--primary)_22%,transparent)] px-0.5 text-inherit',
  empty: 'm-0 flex min-h-40 items-center justify-center rounded-xl border border-dashed border-[var(--border)] p-8 text-sm text-[color:var(--muted-foreground)]',
};

const QUERY = '(prefers-reduced-motion: reduce)';

const subscribeCalm = (notify: () => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};
const readCalm = () => window.matchMedia(QUERY).matches;
const readCalmOnServer = () => false;

const DEFAULT_ITEMS: FoldListItem[] = [
  {
    question: 'How do I get started?',
    answer:
      'Create an account, add your first project and invite your team. It takes a few minutes and needs no setup on your side.\n\nYou can change every choice later, so there is nothing to get wrong.',
    link: { label: 'Read the quick start', href: '#' },
  },
  {
    question: 'Is there a free plan?',
    answer: 'Yes. The free plan covers one project and a small team. You can upgrade when you need more room.',
  },
  {
    question: 'Can I invite people from outside my company?',
    answer: 'Yes. Guests can view and comment on what you share with them, and you choose what each guest can see.',
  },
  {
    question: 'How do I change my plan?',
    answer: 'Open the billing page and pick a new plan. The change starts right away and your next invoice is adjusted.',
    link: { label: 'Go to billing', href: '#' },
  },
  {
    question: 'Where is my data stored?',
    answer: 'Your data is kept in encrypted storage in the region you pick when you create your workspace.',
  },
  {
    question: 'Can I export my work?',
    answer: 'Yes. You can export everything as files at any time, from the settings page, with no extra charge.',
  },
  {
    question: 'How do I reach support?',
    answer: 'Use the chat in the corner of the app or send us a message. We reply on working days, usually within a few hours.',
    link: { label: 'Contact support', href: '#' },
  },
];

const clean = (text: string) => text.trim().toLowerCase();
const has = (text: string, needle: string) => !needle || text.toLowerCase().includes(needle);

function marked(text: string, needle: string): ReactNode {
  if (!needle) return text;
  const lower = text.toLowerCase();
  const out: ReactNode[] = [];
  let from = 0;
  for (let at = lower.indexOf(needle); at !== -1; at = lower.indexOf(needle, from)) {
    if (at > from) out.push(text.slice(from, at));
    out.push(
      <mark key={at} className={S.mark}>
        {text.slice(at, at + needle.length)}
      </mark>,
    );
    from = at + needle.length;
  }
  out.push(text.slice(from));
  return out;
}

/** A question and answer accordion with search, highlighted matches and a gentle fold. */
export function FoldList({
  eyebrow = 'FAQ',
  heading = 'Questions, answered',
  lead = 'Short answers to what people ask us most.',
  items = DEFAULT_ITEMS,
  multiple = false,
  defaultOpen = 0,
  searchable = true,
  searchPlaceholder = 'Search questions',
  emptyText = 'No question matches',
  countLabel = 'Questions: {n}',
  layout = 'split',
  numbered = false,
  className,
}: FoldListProps) {
  const calm = useSyncExternalStore(subscribeCalm, readCalm, readCalmOnServer);
  const uid = useId();
  const [open, setOpen] = useState<number[]>(() =>
    defaultOpen !== null && defaultOpen >= 0 && defaultOpen < items.length ? [defaultOpen] : [],
  );
  const [saved, setSaved] = useState<number[] | null>(null);
  const [query, setQuery] = useState('');
  const [seen, setSeen] = useState(false);

  const list = useRef<HTMLUListElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const needle = clean(query);
  const visible = items.flatMap((item, i) => (has(item.question, needle) || has(item.answer, needle) ? [i] : []));
  const shown = seen || calm;

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const view = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        view.disconnect();
      },
      { threshold: 0.15 },
    );
    view.observe(el);
    return () => view.disconnect();
  }, []);

  const toggle = (i: number) => {
    setOpen((prev) => (prev.includes(i) ? prev.filter((n) => n !== i) : multiple ? [...prev, i] : [i]));
  };

  const search = (next: string) => {
    const now = clean(next);
    if (now) {
      if (!needle) setSaved(open);
      const hits = items.flatMap((item, i) => (has(item.answer, now) ? [i] : []));
      setOpen(multiple ? hits : hits.slice(0, 1));
    } else if (needle) {
      setOpen(saved ?? []);
      setSaved(null);
    }
    setQuery(next);
  };

  const onButtonKey = (event: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const at = visible.indexOf(i);
    const last = visible.length - 1;
    let next = at;
    if (event.key === 'ArrowDown') next = at === last ? 0 : at + 1;
    else if (event.key === 'ArrowUp') next = at === 0 ? last : at - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    else return;
    event.preventDefault();
    buttons.current[visible[next]]?.focus();
  };

  const onRootKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== '/' || !searchable) return;
    const target = event.target as HTMLElement;
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;
    event.preventDefault();
    input.current?.focus();
  };

  return (
    <div data-slot="faq-fold-list" className={[S.root, className].filter(Boolean).join(' ')} onKeyDown={onRootKey}>
      <div data-layout={layout} className={S.inner}>
        {eyebrow || heading || lead || searchable ? (
          <div data-layout={layout} className={S.head}>
            {eyebrow ? <span className={S.eyebrow}>{eyebrow}</span> : null}
            {heading ? <h2 className={S.title}>{heading}</h2> : null}
            {lead ? <p className={S.lead}>{lead}</p> : null}
            {searchable ? (
              <div data-layout={layout} className={S.tools}>
                <div role="search" className={S.field}>
                  <svg viewBox="0 0 24 24" aria-hidden="true" className={S.glass}>
                    <circle cx="11" cy="11" r="6.5" />
                    <path d="M16 16l4 4" />
                  </svg>
                  <input
                    ref={input}
                    type="text"
                    value={query}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    autoComplete="off"
                    spellCheck={false}
                    className={S.input}
                    onChange={(event) => search(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape' && query) {
                        event.preventDefault();
                        event.stopPropagation();
                        search('');
                      }
                    }}
                  />
                </div>
                <p role="status" aria-live="polite" data-layout={layout} className={S.count}>
                  {countLabel.replace('{n}', String(visible.length))}
                </p>
              </div>
            ) : null}
          </div>
        ) : null}
        <div className={S.main}>
          <ul ref={list} role="list" className={S.list}>
            {visible.map((i, pos) => {
              const item = items[i];
              const on = open.includes(i);
              const qid = `${uid}-q${i}`;
              const aid = `${uid}-a${i}`;
              return (
                <li
                  key={i}
                  data-seen={shown}
                  className={S.item}
                  style={{ transitionDelay: shown && !calm ? `${Math.min(pos, 12) * 40}ms` : '0ms' }}
                >
                  <div data-open={on} className={S.row}>
                    <span aria-hidden="true" data-open={on} className={S.bar} />
                    <h3 className={S.q}>
                      <button
                        ref={(el) => {
                          buttons.current[i] = el;
                        }}
                        id={qid}
                        type="button"
                        aria-expanded={on}
                        aria-controls={aid}
                        className={S.button}
                        onClick={() => toggle(i)}
                        onKeyDown={(event) => onButtonKey(event, i)}
                      >
                        {numbered ? (
                          <span aria-hidden="true" data-open={on} className={S.index}>
                            {String(i + 1).padStart(2, '0')}
                          </span>
                        ) : null}
                        <span className={S.label}>{marked(item.question, needle)}</span>
                        <svg viewBox="0 0 16 16" aria-hidden="true" data-open={on} className={S.icon}>
                          <path d="M3 8h10" />
                          <path d="M8 3v10" data-open={on} className={S.vert} />
                        </svg>
                      </button>
                    </h3>
                    <div id={aid} role="region" aria-labelledby={qid} data-open={on} inert={!on} className={S.panel}>
                      <div className={S.clip}>
                        <div data-open={on} className={S.body}>
                          {item.answer.split(/\n\s*\n/).map((para, n) => (
                            <p key={n} className={S.para}>
                              {marked(para, needle)}
                            </p>
                          ))}
                          {item.link ? (
                            <a href={item.link.href} className={S.link}>
                              {item.link.label}
                            </a>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          {visible.length === 0 ? <p className={S.empty}>{emptyText}</p> : null}
        </div>
      </div>
    </div>
  );
}
