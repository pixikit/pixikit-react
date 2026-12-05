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
import './command-cta.css';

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
  root: 'pk-cta-command-cta',
  inner: 'pk-cta-command-cta__inner',
  grid: 'pk-cta-command-cta__grid',
  text: 'pk-cta-command-cta__text',
  eyebrow: 'pk-cta-command-cta__eyebrow',
  title: 'pk-cta-command-cta__title',
  lead: 'pk-cta-command-cta__lead',
  actions: 'pk-cta-command-cta__actions',
  primary: 'pk-cta-command-cta__primary',
  secondary: 'pk-cta-command-cta__secondary',
  stage: 'pk-cta-command-cta__stage',
  box: 'pk-cta-command-cta__box',
  top: 'pk-cta-command-cta__top',
  tabs: 'pk-cta-command-cta__tabs',
  marker: 'pk-cta-command-cta__marker',
  tab: 'pk-cta-command-cta__tab',
  row: 'pk-cta-command-cta__row',
  field: 'pk-cta-command-cta__field',
  prompt: 'pk-cta-command-cta__prompt',
  code: 'pk-cta-command-cta__code',
  caret: 'pk-cta-command-cta__caret',
  copy: 'pk-cta-command-cta__copy',
  icon: 'pk-cta-command-cta__icon',
  swap: 'pk-cta-command-cta__swap',
  draw: 'pk-cta-command-cta__draw',
  stack: 'pk-cta-command-cta__stack',
  label: 'pk-cta-command-cta__label',
  status: 'pk-cta-command-cta__status',
  notes: 'pk-cta-command-cta__notes',
  note: 'pk-cta-command-cta__note',
  check: 'pk-cta-command-cta__check',
  hidden: 'pk-cta-command-cta__hidden',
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
  eyebrow = 'Get started',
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
