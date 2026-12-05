'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from 'react';
import './fold-list.css';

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
  root: 'pk-faq-fold-list',
  inner: 'pk-faq-fold-list__inner',
  head: 'pk-faq-fold-list__head',
  eyebrow: 'pk-faq-fold-list__eyebrow',
  title: 'pk-faq-fold-list__title',
  lead: 'pk-faq-fold-list__lead',
  tools: 'pk-faq-fold-list__tools',
  field: 'pk-faq-fold-list__field',
  glass: 'pk-faq-fold-list__glass',
  input: 'pk-faq-fold-list__input',
  count: 'pk-faq-fold-list__count',
  main: 'pk-faq-fold-list__main',
  list: 'pk-faq-fold-list__list',
  item: 'pk-faq-fold-list__item',
  row: 'pk-faq-fold-list__row',
  bar: 'pk-faq-fold-list__bar',
  q: 'pk-faq-fold-list__q',
  button: 'pk-faq-fold-list__button',
  index: 'pk-faq-fold-list__index',
  label: 'pk-faq-fold-list__label',
  icon: 'pk-faq-fold-list__icon',
  vert: 'pk-faq-fold-list__vert',
  panel: 'pk-faq-fold-list__panel',
  clip: 'pk-faq-fold-list__clip',
  body: 'pk-faq-fold-list__body',
  para: 'pk-faq-fold-list__para',
  link: 'pk-faq-fold-list__link',
  mark: 'pk-faq-fold-list__mark',
  empty: 'pk-faq-fold-list__empty',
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
