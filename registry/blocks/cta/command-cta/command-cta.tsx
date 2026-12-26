'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from 'react';

export type CommandCtaCommand = {
  /** Name on the tab, such as the package manager. */
  label: string;
  /** The command the visitor copies. */
  command: string;
};

export type CommandCtaLink = {
  /** Text of the button. */
  label: string;
  /** Where the button goes. */
  href: string;
};

export type CommandCtaProps = {
  /** Small label above the heading. Leave empty for none. */
  eyebrow?: string;
  /** The heading of the section. Leave empty for none. */
  heading?: string;
  /** The line under the heading. Leave empty for none. */
  text?: string;
  /** One tab per command. */
  commands?: CommandCtaCommand[];
  /** The main button. Null for none. */
  primary?: CommandCtaLink | null;
  /** The quiet button beside it. Null for none. */
  secondary?: CommandCtaLink | null;
  /** Label of the copy button. */
  copyLabel?: string;
  /** Label of the copy button for a moment after copying. */
  copiedLabel?: string;
  /** Type the command in the first time the block enters view. */
  typing?: boolean;
  /** Short points shown as a row of checks under the command. */
  notes?: string[];
  /** Which side of the text the command sits on, in a wide container. */
  side?: 'left' | 'right';
  className?: string;
};

const S = {
  root: '@container relative block w-full min-w-0 text-[color:var(--foreground)]',
  inner: 'mx-auto w-full max-w-6xl px-4 py-14 @[760px]:px-8 @[760px]:py-20',
  grid: 'grid items-center gap-10 @[760px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @[760px]:gap-14',
  text: 'flex min-w-0 flex-col items-start gap-4',
  eyebrow:
    'inline-flex items-center rounded-full border border-solid border-[var(--border)] bg-[color-mix(in_oklab,var(--primary)_8%,transparent)] px-3 py-1 text-xs font-medium text-[color:var(--primary)]',
  title: 'm-0 text-balance text-3xl font-semibold tracking-tight @[760px]:text-4xl',
  lead: 'm-0 text-pretty text-base text-[color:var(--muted-foreground)]',
  actions: 'mt-2 flex flex-wrap items-center gap-3',
  primary:
    'inline-flex h-10 items-center justify-center rounded-lg bg-[var(--primary)] px-5 text-sm font-medium text-[color:var(--primary-foreground)] no-underline outline-none transition-[opacity,transform] duration-200 hover:opacity-90 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  secondary:
    'inline-flex h-10 items-center justify-center rounded-lg border border-solid border-[var(--border)] bg-transparent px-5 text-sm font-medium text-[color:var(--foreground)] no-underline outline-none transition-colors duration-200 hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11',
  stage: 'flex min-w-0 flex-col gap-3 data-[side=left]:@[760px]:order-first',
  box: 'relative flex min-w-0 flex-col overflow-hidden rounded-xl border border-solid border-[var(--border)] bg-[var(--foreground)] text-[color:var(--background)] shadow-[0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-12px_rgb(0_0_0/0.25)]',
  top: 'flex items-stretch border-0 border-b border-solid border-[color-mix(in_oklab,var(--background)_16%,transparent)]',
  tabs: 'relative flex min-w-0 flex-1 overflow-x-auto [scrollbar-width:none]',
  marker:
    'pointer-events-none absolute bottom-0 left-0 h-0.5 rounded-full bg-[var(--background)] opacity-0 data-[ready=true]:opacity-100 data-[ready=true]:transition-[transform,width] data-[ready=true]:duration-300 data-[ready=true]:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:!transition-none',
  tab: 'relative shrink-0 cursor-pointer whitespace-nowrap border-0 bg-transparent px-4 py-3 font-mono text-[13px] font-medium text-[color:color-mix(in_oklab,var(--background)_66%,transparent)] outline-none transition-colors duration-200 hover:text-[color:var(--background)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)] data-[active=true]:text-[color:var(--background)] motion-reduce:transition-none',
  row: 'flex items-center gap-2 py-4 pl-5 pr-3',
  field:
    'flex min-w-0 flex-1 cursor-text items-center gap-3 rounded-md py-1 outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
  prompt:
    'size-4 shrink-0 text-[color:color-mix(in_oklab,var(--background)_50%,transparent)] [fill:none] [stroke:currentColor] [stroke-width:2] [stroke-linecap:round] [stroke-linejoin:round]',
  code: 'min-w-0 flex-1 overflow-x-auto whitespace-pre font-mono text-sm leading-6 [scrollbar-width:none]',
  caret:
    'ml-px inline-block h-[1.1em] w-0.5 translate-y-[0.2em] rounded-full bg-[var(--background)] data-[busy=false]:animate-pulse motion-reduce:!animate-none',
  copy: 'inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border-0 bg-transparent px-2.5 font-[inherit] text-xs font-medium text-[color:color-mix(in_oklab,var(--background)_75%,transparent)] outline-none transition-colors duration-200 hover:bg-[color-mix(in_oklab,var(--background)_14%,transparent)] hover:text-[color:var(--background)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[copied=true]:text-[color:var(--background)] motion-reduce:transition-none relative [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:content-[""] [@media(pointer:coarse)]:after:inset-x-0 [@media(pointer:coarse)]:after:-inset-y-1.5',
  icon: 'size-4 shrink-0 overflow-visible [fill:none] [stroke:currentColor] [stroke-width:2] [stroke-linecap:round] [stroke-linejoin:round]',
  swap: 'transition-opacity duration-200 data-[on=false]:opacity-0 motion-reduce:transition-none',
  draw: '[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[on=true]:[stroke-dashoffset:0] motion-reduce:transition-none',
  stack: 'relative grid',
  label:
    'col-start-1 row-start-1 transition-[opacity,transform] duration-200 data-[show=false]:translate-y-1 data-[show=false]:opacity-0 motion-reduce:transition-none',
  status: 'm-0 min-h-4 text-xs text-[color:color-mix(in_oklab,var(--muted-foreground)_80%,transparent)]',
  notes: 'm-0 flex list-none flex-wrap gap-x-5 gap-y-2 p-0',
  note: 'flex items-center gap-2 text-sm text-[color:var(--muted-foreground)]',
  check:
    'size-4 shrink-0 text-[color:var(--primary)] [fill:none] [stroke:currentColor] [stroke-width:2] [stroke-linecap:round] [stroke-linejoin:round]',
  hidden: 'sr-only',
};

const QUERY = '(prefers-reduced-motion: reduce)';

const subscribeCalm = (notify: () => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};
const readCalm = () => window.matchMedia(QUERY).matches;
const readCalmOnServer = () => false;

const DEFAULT_COMMANDS: CommandCtaCommand[] = [
  { label: 'npm', command: 'npm install acme' },
  { label: 'pnpm', command: 'pnpm add acme' },
  { label: 'yarn', command: 'yarn add acme' },
  { label: 'bun', command: 'bun add acme' },
];

const DEFAULT_PRIMARY: CommandCtaLink = { label: 'Read the docs', href: '#' };
const DEFAULT_SECONDARY: CommandCtaLink = { label: 'See examples', href: '#' };
const DEFAULT_NOTES = ['No account needed', 'Types included', 'Free to try'];

type View = { head: string; tail: string };

function commonSuffix(a: string, b: string) {
  let n = 0;
  while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n += 1;
  return n;
}

/** A call to action with a copyable install command: package-manager tabs, a command that types itself and a copy button. */
export function CommandCta({
  eyebrow = '',
  heading = 'Start building in one command',
  text = 'Install the package, import it and ship. It works with the tools you already use.',
  commands = DEFAULT_COMMANDS,
  primary = DEFAULT_PRIMARY,
  secondary = DEFAULT_SECONDARY,
  copyLabel = 'Copy',
  copiedLabel = 'Copied',
  typing = true,
  notes = DEFAULT_NOTES,
  side = 'right',
  className,
}: CommandCtaProps) {
  const uid = useId();
  const calm = useSyncExternalStore(subscribeCalm, readCalm, readCalmOnServer);
  const [index, setIndex] = useState(0);
  const [view, setView] = useState<View>(() => ({ head: typing ? '' : (commands[0]?.command ?? ''), tail: '' }));
  const [copied, setCopied] = useState(false);
  const [inView, setInView] = useState(false);
  const [away, setAway] = useState(false);

  const rootEl = useRef<HTMLDivElement>(null);
  const tabsEl = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const tabEls = useRef<(HTMLButtonElement | null)[]>([]);
  const codeEl = useRef<HTMLElement>(null);
  const cur = useRef<View>({ head: typing ? '' : (commands[0]?.command ?? ''), tail: '' });
  const copyTimer = useRef(0);

  const count = commands.length;
  const at = Math.min(index, Math.max(count - 1, 0));
  const active = commands[at];
  const target = active?.command ?? '';
  const typingOn = typing && !calm;
  const shownHead = typingOn ? view.head : target;
  const shownTail = typingOn ? view.tail : '';
  const busy = typingOn && view.head + view.tail !== target;

  const copy = () => {
    if (!target || typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard.writeText(target).then(
      () => {
        setCopied(true);
        window.clearTimeout(copyTimer.current);
        copyTimer.current = window.setTimeout(() => setCopied(false), 1600);
      },
      () => {},
    );
  };

  const selectCommand = () => {
    const el = codeEl.current;
    const selection = window.getSelection();
    if (!el || !selection) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    selection.removeAllRanges();
    selection.addRange(range);
  };

  const onBoxKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key.toLowerCase() !== 'c' || event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    event.preventDefault();
    copy();
  };

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const last = count - 1;
    let next = i;
    if (event.key === 'ArrowRight') next = i === last ? 0 : i + 1;
    else if (event.key === 'ArrowLeft') next = i === 0 ? last : i - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    else return;
    event.preventDefault();
    setIndex(next);
    tabEls.current[next]?.focus();
  };

  useEffect(() => {
    const el = rootEl.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.3 });
    observer.observe(el);
    const onVisibility = () => setAway(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  useLayoutEffect(() => {
    const el = marker.current;
    const tab = tabEls.current[at];
    if (!el || !tab) return;
    const place = () => {
      el.style.width = `${tab.offsetWidth}px`;
      el.style.transform = `translateX(${tab.offsetLeft}px)`;
    };
    place();
    const frame = requestAnimationFrame(() => el.setAttribute('data-ready', 'true'));
    const observer = new ResizeObserver(place);
    if (tabsEl.current) observer.observe(tabsEl.current);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [at, count]);

  useEffect(() => {
    if (!typingOn || !inView || away) return;
    const now = cur.current;
    const full = now.head + now.tail;
    if (full === target) return;
    const keep = commonSuffix(full, target);
    const tail = target.slice(target.length - keep);
    const goal = target.slice(0, target.length - keep);
    let head = full.slice(0, full.length - keep);
    let timer = 0;
    const step = () => {
      let wait = 12;
      if (!goal.startsWith(head)) {
        head = head.slice(0, -1);
      } else {
        head = goal.slice(0, head.length + 1);
        wait = 26 + ((head.length * 2654435761) >>> 0) % 40;
      }
      cur.current = { head, tail };
      setView(cur.current);
      if (head !== goal) timer = window.setTimeout(step, wait);
    };
    timer = window.setTimeout(step, full === '' ? 400 : 120);
    return () => window.clearTimeout(timer);
  }, [target, typingOn, inView, away]);

  return (
    <div
      ref={rootEl}
      data-slot="cta-command-cta"
      className={[S.root, className].filter(Boolean).join(' ')}
    >
      <div className={S.inner}>
        <div className={S.grid}>
          <div className={S.text}>
            {eyebrow ? <span className={S.eyebrow}>{eyebrow}</span> : null}
            {heading ? <h2 className={S.title}>{heading}</h2> : null}
            {text ? <p className={S.lead}>{text}</p> : null}
            {primary || secondary ? (
              <div className={S.actions}>
                {primary ? (
                  <a href={primary.href} className={S.primary}>
                    {primary.label}
                  </a>
                ) : null}
                {secondary ? (
                  <a href={secondary.href} className={S.secondary}>
                    {secondary.label}
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
          {active ? (
            <div data-side={side} className={S.stage}>
              <div className={S.box} onKeyDown={onBoxKey}>
                <div className={S.top}>
                  <div ref={tabsEl} role="tablist" aria-label={heading || eyebrow || undefined} className={S.tabs}>
                    <span ref={marker} aria-hidden="true" className={S.marker} />
                    {commands.map((item, i) => (
                      <button
                        key={item.label}
                        ref={(el) => {
                          tabEls.current[i] = el;
                        }}
                        id={`${uid}-t-${i}`}
                        type="button"
                        role="tab"
                        aria-selected={i === at}
                        aria-controls={`${uid}-p`}
                        tabIndex={i === at ? 0 : -1}
                        data-active={i === at}
                        className={S.tab}
                        onClick={() => setIndex(i)}
                        onKeyDown={(event) => onTabKey(event, i)}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div id={`${uid}-p`} role="tabpanel" aria-labelledby={`${uid}-t-${at}`} className={S.row}>
                  <div role="group" aria-label={active.label} tabIndex={0} className={S.field} onClick={selectCommand}>
                    <svg viewBox="0 0 24 24" aria-hidden="true" className={S.prompt}>
                      <path d="M5 7l5 5-5 5" />
                      <path d="M13 17h6" />
                    </svg>
                    <code ref={codeEl} aria-hidden="true" className={S.code}>
                      {shownHead}
                      {busy ? <span data-busy="true" className={S.caret} /> : null}
                      {shownTail}
                      {busy ? null : <span data-busy="false" className={S.caret} />}
                    </code>
                    <span className={S.hidden}>{target}</span>
                  </div>
                  <button type="button" data-copied={copied} className={S.copy} onClick={copy}>
                    <svg viewBox="0 0 24 24" aria-hidden="true" className={S.icon}>
                      <g data-on={!copied} className={S.swap}>
                        <rect x="9" y="9" width="11" height="11" rx="2.5" />
                        <path d="M5 15V6a2 2 0 0 1 2-2h8" />
                      </g>
                      <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} data-on={copied} className={S.draw} />
                    </svg>
                    <span className={S.stack}>
                      <span data-show={!copied} className={S.label}>
                        {copyLabel}
                      </span>
                      <span data-show={copied} aria-hidden={!copied} className={S.label}>
                        {copiedLabel}
                      </span>
                    </span>
                  </button>
                </div>
              </div>
              <p aria-live="polite" className={S.status}>
                {copied ? copiedLabel : ''}
              </p>
              {notes.length ? (
                <ul className={S.notes}>
                  {notes.map((note) => (
                    <li key={note} className={S.note}>
                      <svg viewBox="0 0 24 24" aria-hidden="true" className={S.check}>
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                      </svg>
                      {note}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
