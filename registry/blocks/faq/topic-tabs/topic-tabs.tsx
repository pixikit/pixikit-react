'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { Menu } from '@/components/pixikit/menu';
import { useTabFit } from '@/lib/pixikit/tab-fit';

export type TopicTabsItem = {
  /** The question, shown on the row. */
  question: string;
  /** The answer. Blank lines split it into paragraphs. */
  answer: string;
  /** An optional link shown under the answer. */
  link?: { label: string; href: string };
};

export type TopicTabsTopic = {
  /** The topic's name in the list. */
  title: string;
  /** A small picture before the name. */
  icon?: ReactNode;
  /** The topic's questions. */
  items: TopicTabsItem[];
};

export type TopicTabsContact = {
  /** The line above the link. */
  text: string;
  /** The link's label. */
  label: string;
  /** Where the link goes. */
  href: string;
};

export type TopicTabsProps = {
  /** The heading of the section. Leave empty for none. */
  heading?: string;
  /** The line under the heading. Leave empty for none. */
  lead?: string;
  /** The topics, each with its own questions. */
  topics?: TopicTabsTopic[];
  /** The topic that is shown at first. */
  defaultTopic?: number;
  /** A small card under the topic list; null hides it. */
  contact?: TopicTabsContact | null;
  className?: string;
};

const S = {
  root: '@container relative block w-full min-w-0 text-[color:var(--foreground)] [overflow-x:clip]',
  inner: 'mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-14 @[720px]:gap-12 @[720px]:px-8 @[720px]:py-20',
  head: 'mx-auto flex max-w-2xl flex-col items-center gap-3 text-center',
  title: 'm-0 text-balance text-3xl font-semibold tracking-tight @[720px]:text-4xl',
  lead: 'm-0 text-pretty text-base text-[color:var(--muted-foreground)]',
  grid: 'grid grid-cols-1 gap-6 @[720px]:grid-cols-[17rem_minmax(0,1fr)] @[720px]:grid-rows-[auto_1fr] @[720px]:gap-x-10',
  side: 'relative min-w-0 @[720px]:col-start-1 @[720px]:row-start-1 @[720px]:pl-4',
  rail: 'pointer-events-none absolute inset-y-0 left-0 hidden w-0.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_12%,transparent)] @[720px]:block',
  fill: 'block h-0 w-full rounded-full bg-[var(--primary)] transition-[height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:!transition-none',
  bar: 'flex min-w-0 items-center gap-1',
  more: '!h-auto min-h-10 !gap-1 !rounded-sm !border-0 !bg-transparent !px-1 !text-[0.875rem] !text-[color:var(--muted-foreground)] hover:!text-[color:var(--foreground)] data-[state=open]:!text-[color:var(--foreground)] [@media(pointer:coarse)]:!min-h-11',
  tabs: 'relative flex min-w-0 flex-1 gap-1 @[720px]:flex-col',
  marker:
    'pointer-events-none absolute left-0 top-0 rounded-lg bg-[color-mix(in_oklab,var(--primary)_12%,var(--background))] opacity-0 shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--primary)_30%,var(--border))] data-[ready=true]:opacity-100 data-[ready=true]:transition-[transform,width,height] data-[ready=true]:duration-300 data-[ready=true]:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:!transition-none',
  tab: 'relative z-[1] flex shrink-0 cursor-pointer items-center gap-2.5 rounded-lg border-0 bg-transparent px-3 py-2.5 text-left font-[inherit] text-sm font-medium text-[color:var(--muted-foreground)] outline-none transition-colors duration-200 hover:text-[color:var(--foreground)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)] data-[active=true]:text-[color:var(--primary)] motion-reduce:transition-none @[720px]:w-full [@media(pointer:coarse)]:min-h-11',
  glyph: 'inline-flex size-5 shrink-0 items-center justify-center [&>svg]:size-5',
  name: 'whitespace-nowrap',
  badge:
    'min-w-5 shrink-0 rounded-full bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)] px-1.5 text-center text-xs tabular-nums transition-colors duration-200 data-[active=true]:bg-[color-mix(in_oklab,var(--primary)_16%,transparent)] motion-reduce:transition-none @[720px]:ml-auto',
  contact:
    'flex flex-col gap-1 rounded-xl border border-solid border-[var(--border)] bg-[var(--card)] p-4 @[720px]:col-start-1 @[720px]:row-start-2 @[720px]:self-start',
  note: 'm-0 text-sm font-medium',
  reach: 'w-fit rounded-sm text-sm font-medium text-[color:var(--primary)] underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
  stage: 'relative min-w-0 @[720px]:col-start-2 @[720px]:row-span-2 @[720px]:row-start-1',
  frame: 'relative',
  ghost: 'pointer-events-none absolute left-0 top-0 w-full',
  content: 'block',
  list: 'm-0 flex list-none flex-col gap-2 p-0',
  item: 'm-0 list-none',
  row: 'relative overflow-hidden rounded-xl border border-solid border-[var(--border)] bg-[var(--card)] transition-[background-color,border-color] duration-300 hover:border-[color-mix(in_oklab,var(--foreground)_22%,var(--border))] data-[open=true]:border-[color-mix(in_oklab,var(--primary)_28%,var(--border))] data-[open=true]:bg-[color-mix(in_oklab,var(--primary)_5%,var(--card))] motion-reduce:transition-none',
  q: 'm-0 text-base font-medium',
  button:
    'flex w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-4 py-3.5 text-left font-[inherit] text-base font-medium text-[color:var(--foreground)] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)]',
  label: 'min-w-0 flex-1 text-pretty',
  plus: 'size-4 shrink-0 text-[color:var(--muted-foreground)] [fill:none] [stroke:currentColor] [stroke-width:1.75] [stroke-linecap:round] transition-colors duration-300 data-[open=true]:text-[color:var(--primary)] motion-reduce:transition-none',
  vert: 'origin-center [transform-box:fill-box] transition-[opacity,transform] duration-300 data-[open=true]:rotate-90 data-[open=true]:opacity-0 motion-reduce:transition-none',
  fold: 'grid grid-rows-[0fr] transition-[grid-template-rows] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[open=true]:grid-rows-[1fr] motion-reduce:!transition-none',
  clip: 'min-h-0 overflow-hidden',
  body: 'flex translate-y-1 flex-col gap-3 px-4 pb-4 text-sm leading-relaxed text-[color:var(--muted-foreground)] opacity-0 transition-[opacity,transform] duration-300 data-[open=true]:translate-y-0 data-[open=true]:opacity-100 data-[open=true]:delay-100 motion-reduce:!transition-none',
  para: 'm-0 text-pretty',
  link: 'w-fit rounded-sm text-sm font-medium text-[color:var(--primary)] underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
};

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const QUERY = '(prefers-reduced-motion: reduce)';

const subscribeCalm = (notify: () => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};
const readCalm = () => window.matchMedia(QUERY).matches;
const readCalmOnServer = () => false;

const glyph = (children: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const DEFAULT_TOPICS: TopicTabsTopic[] = [
  {
    title: 'Getting started',
    icon: glyph(
      <>
        <path d="M5 19l4-1 9-9a2.1 2.1 0 0 0-3-3l-9 9z" />
        <path d="M13 7l3 3" />
      </>,
    ),
    items: [
      {
        question: 'How do I create my first project?',
        answer:
          'Press New project on your home page, give it a name and pick a starting layout.\n\nYou can rename it or change the layout later without losing anything.',
        link: { label: 'Read the quick start', href: '#' },
      },
      { question: 'Do I need to install anything?', answer: 'No. Everything runs in your browser, so you can sign in from any computer and pick up where you left off.' },
      { question: 'Can I import what I already have?', answer: 'Yes. Upload a file or paste a list and we match the columns for you. You can review the result before it is saved.' },
      { question: 'Where can I find help?', answer: 'The help centre has short guides for every page, and the chat in the corner reaches a real person on working days.' },
    ],
  },
  {
    title: 'Billing',
    icon: glyph(
      <>
        <rect x="3.5" y="6" width="17" height="12" rx="2.5" />
        <path d="M3.5 10.5h17M7 15h3" />
      </>,
    ),
    items: [
      { question: 'Which payment methods do you accept?', answer: 'Major credit and debit cards. Teams on a yearly plan can also pay by bank transfer.' },
      { question: 'Can I change plans at any time?', answer: 'Yes. A change starts right away, and your next invoice is adjusted for the days left in the month.' },
      {
        question: 'Where do I find my invoices?',
        answer: 'Every invoice is listed on the billing page. Open one to download it as a file or send it to your accountant.',
        link: { label: 'Open billing', href: '#' },
      },
      { question: 'What happens if a payment fails?', answer: 'We try again a few days later and send you a note each time. Your work stays available while we do.' },
    ],
  },
  {
    title: 'Team',
    icon: glyph(
      <>
        <circle cx="9" cy="9" r="3" />
        <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
        <path d="M16 6.5a3 3 0 0 1 0 5.5M17.5 14a5.5 5.5 0 0 1 3 5" />
      </>,
    ),
    items: [
      { question: 'How do I invite someone?', answer: 'Open the team page, press Invite and enter their name. They get a link that lets them join in a few clicks.' },
      { question: 'What can each role do?', answer: 'Owners manage billing and people. Editors change content. Viewers can read and comment but not change anything.' },
      { question: 'Is there a limit on team size?', answer: 'Each plan lists how many people it includes. You can add more at any time and pay only for the days they are in the team.' },
    ],
  },
  {
    title: 'Security',
    icon: glyph(
      <>
        <path d="M12 3.5l7 2.5v5.5c0 4.2-3 7.2-7 9-4-1.8-7-4.8-7-9V6z" />
        <path d="M9 12l2.2 2.2L15.5 10" />
      </>,
    ),
    items: [
      { question: 'Is my data encrypted?', answer: 'Yes. Data is encrypted while it travels and while it is stored, with keys that are rotated on a schedule.' },
      { question: 'Can I turn on two-step sign-in?', answer: 'Yes. Open your account settings, choose two-step sign-in and scan the code with an authenticator app.', link: { label: 'Account settings', href: '#' } },
      { question: 'Who can see my content?', answer: 'Only the people you add to a project. Our staff can open it only when you ask for help, and every visit is logged.' },
      { question: 'How do I delete my account?', answer: 'Use the delete option in your account settings. Your data is removed from our systems within thirty days.' },
    ],
  },
];

const DEFAULT_CONTACT: TopicTabsContact = { text: 'Still have a question?', label: 'Contact us', href: '#' };

/** An FAQ grouped by topic: a topic list with a gliding highlight and the chosen topic's questions beside it. */
export function TopicTabs({
  heading = 'Answers by topic',
  lead = 'Pick a topic to see its questions.',
  topics = DEFAULT_TOPICS,
  defaultTopic = 0,
  contact = DEFAULT_CONTACT,
  className,
}: TopicTabsProps) {
  const calm = useSyncExternalStore(subscribeCalm, readCalm, readCalmOnServer);
  const uid = useId();
  const last = topics.length - 1;
  const [topic, setTopic] = useState(() => Math.min(Math.max(defaultTopic, 0), Math.max(last, 0)));
  const [open, setOpen] = useState<number | null>(0);
  const [narrow, setNarrow] = useState(false);

  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const tabsEl = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const tabEls = useRef<(HTMLButtonElement | null)[]>([]);
  const questions = useRef<(HTMLButtonElement | null)[]>([]);
  const frame = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const fromHeight = useRef<number | null>(null);
  const direction = useRef(1);
  const ghostPlayer = useRef<Animation | null>(null);
  const framePlayer = useRef<Animation | null>(null);

  const current = topics[topic];
  const shape = topics.map((item) => `${item.title}:${item.items.length}`).join('\u0001');
  const fit = useTabFit({ row: bar, list: tabsEl, count: topics.length, active: topic, shape, enabled: narrow });
  const layout = fit.shown.join();

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < 720));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(
    () => () => {
      ghostPlayer.current?.cancel();
      framePlayer.current?.cancel();
    },
    [],
  );

  useLayoutEffect(() => {
    const el = marker.current;
    const bar = fill.current;
    const tab = tabEls.current[topic];
    const list = tabsEl.current;
    if (!el || !tab || !list) return;
    const place = () => {
      el.style.width = `${tab.offsetWidth}px`;
      el.style.height = `${tab.offsetHeight}px`;
      el.style.transform = `translate(${tab.offsetLeft}px, ${tab.offsetTop}px)`;
      if (bar) bar.style.height = `${tab.offsetTop + tab.offsetHeight}px`;
    };
    place();
    const frameId = requestAnimationFrame(() => el.setAttribute('data-ready', 'true'));
    const observer = new ResizeObserver(place);
    observer.observe(list);
    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
    };
  }, [topic, topics.length, layout]);

  useLayoutEffect(() => {
    const from = fromHeight.current;
    fromHeight.current = null;
    const box = frame.current;
    const next = content.current;
    if (from === null || !box || !next) return;
    const to = box.offsetHeight;
    const dir = direction.current;
    next.animate(
      [
        { opacity: 0, transform: `translateY(${dir * 8}px)` },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 320, delay: 60, easing: EASE, fill: 'backwards' },
    );
    if (from === to) return;
    box.style.overflow = 'hidden';
    const grow = box.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 350, easing: EASE });
    const done = () => {
      box.style.overflow = '';
    };
    grow.onfinish = done;
    grow.oncancel = done;
    framePlayer.current = grow;
  }, [topic]);

  const select = (next: number) => {
    if (next === topic) return;
    const box = frame.current;
    const now = content.current;
    const layer = ghost.current;
    if (!calm && box && now && layer) {
      fromHeight.current = box.offsetHeight;
      framePlayer.current?.cancel();
      ghostPlayer.current?.cancel();
      layer.replaceChildren();
      const copy = now.cloneNode(true) as HTMLElement;
      copy.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
      copy.setAttribute('inert', '');
      copy.setAttribute('aria-hidden', 'true');
      layer.appendChild(copy);
      const dir = next > topic ? 1 : -1;
      direction.current = dir;
      const out = layer.animate(
        [
          { opacity: 1, transform: 'translateY(0)' },
          { opacity: 0, transform: `translateY(${-dir * 8}px)` },
        ],
        { duration: 220, easing: EASE, fill: 'forwards' },
      );
      out.onfinish = () => {
        layer.replaceChildren();
        out.cancel();
      };
      ghostPlayer.current = out;
    }
    setTopic(next);
    setOpen(0);
  };

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const row = fit.shown;
    const at = row.indexOf(index);
    let to = at;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') to = (at + 1) % row.length;
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') to = (at - 1 + row.length) % row.length;
    else if (event.key === 'Home') to = 0;
    else if (event.key === 'End') to = row.length - 1;
    else return;
    const next = row[to];
    event.preventDefault();
    select(next);
    tabEls.current[next]?.focus();
  };

  const onQuestionKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const end = current.items.length - 1;
    let next = index;
    if (event.key === 'ArrowDown') next = index === end ? 0 : index + 1;
    else if (event.key === 'ArrowUp') next = index === 0 ? end : index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = end;
    else return;
    event.preventDefault();
    questions.current[next]?.focus();
  };

  if (!current) return null;

  const panelId = `${uid}-panel`;

  return (
    <div ref={root} data-slot="faq-topic-tabs" className={[S.root, className].filter(Boolean).join(' ')}>
      <div className={S.inner}>
        {heading || lead ? (
          <div className={S.head}>
            {heading ? <h2 className={S.title}>{heading}</h2> : null}
            {lead ? <p className={S.lead}>{lead}</p> : null}
          </div>
        ) : null}
        <div className={S.grid}>
          <div className={S.side}>
            <span aria-hidden="true" className={S.rail}>
              <span ref={fill} className={S.fill} />
            </span>
            <div ref={bar} className={S.bar}>
              <div
                ref={tabsEl}
                role="tablist"
                aria-label={heading || undefined}
                aria-orientation={narrow ? 'horizontal' : 'vertical'}
                className={S.tabs}
              >
                <span ref={marker} aria-hidden="true" className={S.marker} />
                {fit.shown.map((index) => {
                  const item = topics[index];
                  const on = index === topic;
                  return (
                    <button
                      key={index}
                      ref={(el) => {
                        tabEls.current[index] = el;
                      }}
                      id={`${uid}-tab${index}`}
                      type="button"
                      role="tab"
                      aria-selected={on}
                      aria-controls={panelId}
                      tabIndex={on ? 0 : -1}
                      data-active={on}
                      className={S.tab}
                      onClick={() => select(index)}
                      onKeyDown={(event) => onTabKey(event, index)}
                    >
                      {item.icon ? <span aria-hidden="true" className={S.glyph}>{item.icon}</span> : null}
                      <span className={S.name}>{item.title}</span>
                      <span aria-hidden="true" data-active={on} className={S.badge}>
                        {item.items.length}
                      </span>
                    </button>
                  );
                })}
              </div>
              {fit.rest.length > 0 && (
                <Menu
                  placement="bottom-end"
                  width={200}
                  triggerClassName={S.more}
                  trigger={
                    <>
                      More
                      <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4.5 6.5L8 10l3.5-3.5" />
                      </svg>
                    </>
                  }
                  items={fit.rest.map((i) => ({ id: String(i), label: topics[i].title, onSelect: () => select(i) }))}
                />
              )}
            </div>
          </div>
          <div id={panelId} role="tabpanel" aria-labelledby={`${uid}-tab${topic}`} className={S.stage}>
            <div ref={frame} className={S.frame}>
              <div ref={ghost} aria-hidden="true" className={S.ghost} />
              <div ref={content} key={topic} className={S.content}>
                <ul role="list" className={S.list}>
                  {current.items.map((item, i) => {
                    const on = open === i;
                    const qid = `${uid}-${topic}-q${i}`;
                    const aid = `${uid}-${topic}-a${i}`;
                    return (
                      <li key={i} className={S.item}>
                        <div data-open={on} className={S.row}>
                          <h3 className={S.q}>
                            <button
                              ref={(el) => {
                                questions.current[i] = el;
                              }}
                              id={qid}
                              type="button"
                              aria-expanded={on}
                              aria-controls={aid}
                              className={S.button}
                              onClick={() => setOpen(on ? null : i)}
                              onKeyDown={(event) => onQuestionKey(event, i)}
                            >
                              <span className={S.label}>{item.question}</span>
                              <svg viewBox="0 0 16 16" aria-hidden="true" data-open={on} className={S.plus}>
                                <path d="M3 8h10" />
                                <path d="M8 3v10" data-open={on} className={S.vert} />
                              </svg>
                            </button>
                          </h3>
                          <div id={aid} role="region" aria-labelledby={qid} data-open={on} inert={!on} className={S.fold}>
                            <div className={S.clip}>
                              <div data-open={on} className={S.body}>
                                {item.answer.split(/\n\s*\n/).map((para, n) => (
                                  <p key={n} className={S.para}>
                                    {para}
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
              </div>
            </div>
          </div>
          {contact ? (
            <div className={S.contact}>
              <p className={S.note}>{contact.text}</p>
              <a href={contact.href} className={S.reach}>
                {contact.label}
              </a>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
