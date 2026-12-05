'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import './stream-chat.css';

export type StreamChatResult =
  | { kind: 'bars'; label: string; values: number[] }
  | { kind: 'list'; items: string[] }
  | { kind: 'none' };

export type StreamChatTurn = {
  /** The short suggestion shown on the chip. */
  chip: string;
  /** What the person asks. */
  prompt: string;
  /** What the assistant answers; it streams in word by word. */
  reply: string;
  /** A small card that draws in under the reply. */
  result?: StreamChatResult;
};

export type StreamChatProps = {
  /** The conversations, played one at a time. */
  turns?: StreamChatTurn[];
  /** The name in the top bar. */
  title?: string;
  /** Words per second while the reply streams. */
  speed?: number;
  /** Milliseconds to wait after a turn before the next one starts. */
  hold?: number;
  /** Plays on to the next turn on its own. */
  loop?: boolean;
  /** Starts when the scene scrolls into view; when off it waits for a chip or replay. */
  autoplay?: boolean;
  /** The height of the scene in px. */
  height?: number;
  /** The widest the scene grows, in px. */
  width?: number;
  /** What screen readers call the replay button. */
  replayLabel?: string;
  /** The turn on screen, as an index, when you control it. */
  turn?: number;
  /** The turn the scene opens on when you do not control it. */
  defaultTurn?: number;
  /** Called with the index when the turn changes. */
  onTurnChange?: (index: number) => void;
  className?: string;
};

type Phase = 'idle' | 'prompt' | 'thinking' | 'writing' | 'result' | 'hold';

const S = {
  root: 'pk-illustrations-stream-chat',
  card: 'pk-illustrations-stream-chat__card',
  top: 'pk-illustrations-stream-chat__top',
  mark: 'pk-illustrations-stream-chat__mark',
  icon: 'pk-illustrations-stream-chat__icon',
  name: 'pk-illustrations-stream-chat__name',
  status: 'pk-illustrations-stream-chat__status',
  dot: 'pk-illustrations-stream-chat__dot',
  log: 'pk-illustrations-stream-chat__log',
  lift: 'pk-illustrations-stream-chat__lift',
  flow: 'pk-illustrations-stream-chat__flow',
  row: 'pk-illustrations-stream-chat__row',
  stack: 'pk-illustrations-stream-chat__stack',
  bubble: 'pk-illustrations-stream-chat__bubble',
  dots: 'pk-illustrations-stream-chat__dots',
  pip: 'pk-illustrations-stream-chat__pip',
  word: 'pk-illustrations-stream-chat__word',
  caret: 'pk-illustrations-stream-chat__caret',
  result: 'pk-illustrations-stream-chat__result',
  caption: 'pk-illustrations-stream-chat__caption',
  bars: 'pk-illustrations-stream-chat__bars',
  bar: 'pk-illustrations-stream-chat__bar',
  list: 'pk-illustrations-stream-chat__list',
  item: 'pk-illustrations-stream-chat__item',
  check: 'pk-illustrations-stream-chat__check',
  tick: 'pk-illustrations-stream-chat__tick',
  stroke: 'pk-illustrations-stream-chat__stroke',
  text: 'pk-illustrations-stream-chat__text',
  foot: 'pk-illustrations-stream-chat__foot',
  chips: 'pk-illustrations-stream-chat__chips',
  pill: 'pk-illustrations-stream-chat__pill',
  chip: 'pk-illustrations-stream-chat__chip',
  replay: 'pk-illustrations-stream-chat__replay',
  progress: 'pk-illustrations-stream-chat__progress',
  hidden: 'pk-illustrations-stream-chat__hidden',
};

const DEFAULT_TURNS: StreamChatTurn[] = [
  {
    chip: 'Signups',
    prompt: 'How many people signed up last week?',
    reply: 'You had 482 new signups last week, up 12% on the week before. Most of them came on Wednesday, after the pricing page update.',
    result: { kind: 'bars', label: 'Signups per day', values: [48, 56, 92, 71, 64, 80, 71] },
  },
  {
    chip: 'Release',
    prompt: 'What is left before we ship 2.4?',
    reply: 'Three things are still open. The data migration needs one last run, the changelog is waiting for review, and the status note is not written yet.',
    result: { kind: 'list', items: ['Run the final migration', 'Approve the changelog', 'Write the status note'] },
  },
  {
    chip: 'Feedback',
    prompt: 'Sum up this week’s feedback.',
    reply: 'Most notes are about speed. People like the new search, and a few ask for keyboard shortcuts in the editor.',
    result: { kind: 'none' },
  },
];

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const PROMPT_MS = 520;
const THINK_MS = 900;
const LEAVE_MS = 280;
const QUERY = '(prefers-reduced-motion: reduce)';

const subscribeCalm = (notify: () => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};
const readCalm = () => window.matchMedia(QUERY).matches;
const serverCalm = () => false;

/** Flips to true one frame after mounting, so a transition has something to run from. */
function useDrawn(instant: boolean) {
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    if (instant) return;
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setDrawn(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [instant]);
  return drawn || instant;
}

function Word({ text, instant }: { text: string; instant: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (instant) return;
    ref.current?.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], {
      duration: 240,
      easing: EASE,
      fill: 'backwards',
    });
  }, [instant]);
  return (
    <span ref={ref} className={S.word}>
      {text}
    </span>
  );
}

function Dots() {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const runs = (Array.from(node.children) as HTMLElement[]).map((pip, i) =>
      pip.animate(
        [
          { opacity: 0.3, transform: 'translateY(0)' },
          { opacity: 1, transform: 'translateY(-3px)' },
          { opacity: 0.3, transform: 'translateY(0)' },
        ],
        { duration: 900, delay: i * 130, iterations: Infinity, easing: 'ease-in-out', fill: 'backwards' },
      ),
    );
    return () => runs.forEach((run) => run.cancel());
  }, []);
  return (
    <span ref={box} aria-hidden="true" className={S.dots}>
      <span className={S.pip} />
      <span className={S.pip} />
      <span className={S.pip} />
    </span>
  );
}

function Row({ side, instant, children }: { side: 'user' | 'assistant'; instant: boolean; children: ReactNode }) {
  const drawn = useDrawn(instant);
  return (
    <div data-side={side} data-drawn={drawn} className={S.row}>
      {children}
    </div>
  );
}

function Result({ result, instant }: { result: StreamChatResult; instant: boolean }) {
  const drawn = useDrawn(instant);
  if (result.kind === 'none') return null;
  if (result.kind === 'bars') {
    const top = Math.max(...result.values, 1);
    const peak = result.values.indexOf(Math.max(...result.values));
    return (
      <div data-drawn={drawn} className={S.result}>
        <p className={S.caption}>{result.label}</p>
        <div aria-hidden="true" className={S.bars}>
          {result.values.map((value, i) => (
            <span
              key={i}
              data-drawn={drawn}
              data-peak={i === peak}
              className={S.bar}
              style={{ height: `${Math.max(6, (value / top) * 100)}%`, ['--i' as string]: i }}
            />
          ))}
        </div>
        <span className={S.hidden}>{`${result.label}: ${result.values.join(', ')}`}</span>
      </div>
    );
  }
  return (
    <div data-drawn={drawn} className={S.result}>
      <ul className={S.list}>
        {result.items.map((item, i) => (
          <li key={i} className={S.item} style={{ ['--i' as string]: i }}>
            <span aria-hidden="true" className={S.check}>
              <svg viewBox="0 0 16 16" fill="none" className={S.tick}>
                <path
                  d="M3.75 8.5 6.75 11.5 12.25 5"
                  pathLength={1}
                  data-drawn={drawn}
                  className={S.stroke}
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span data-drawn={drawn} className={S.text}>
              {item}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A small self-playing scene of an assistant answering a question, with a result card, suggestion chips and replay. */
export function StreamChat({
  turns = DEFAULT_TURNS,
  title = 'Assistant',
  speed = 14,
  hold = 2600,
  loop = true,
  autoplay = true,
  height = 360,
  width = 560,
  replayLabel = 'Replay',
  turn,
  defaultTurn = 0,
  onTurnChange,
  className,
}: StreamChatProps) {
  const [inner, setInner] = useState(defaultTurn);
  const count = turns.length;
  const index = count ? Math.max(0, Math.min(count - 1, turn ?? inner)) : 0;
  const current: StreamChatTurn | undefined = turns[index];

  const [phase, setPhase] = useState<Phase>('idle');
  const [active, setActive] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [run, setRun] = useState(0);
  const [shownWords, setShownWords] = useState(0);
  const [seen, setSeen] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [offset, setOffset] = useState(0);
  const [pill, setPill] = useState<{ x: number; w: number; ready: boolean } | null>(null);

  const reduced = useSyncExternalStore(subscribeCalm, readCalm, serverCalm);

  const rootRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const flowRef = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const barRef = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const latest = useRef({ away: true, engaged: false, loop: true, speed: 14, hold: 2600, active: false, next: () => {} });

  const words = (current?.reply ?? '').split(/\s+/).filter(Boolean);
  const total = words.length;
  const result = current?.result && current.result.kind !== 'none' ? current.result : null;
  const resultMs = result ? 700 + (result.kind === 'bars' ? result.values.length : result.items.length) * 130 : 0;

  const live = active && !reduced;
  const view: Phase = live ? phase : 'hold';
  const away = !seen || tabHidden;
  const flowKey = `${index}:${run}:${live}`;

  const goTo = (next: number) => {
    window.clearTimeout(timer.current);
    if (reduced) {
      if (turn === undefined) setInner(next);
      onTurnChange?.(next);
      return;
    }
    setLeaving(true);
    timer.current = window.setTimeout(() => {
      if (turn === undefined) setInner(next);
      onTurnChange?.(next);
      setShownWords(0);
      setPhase('prompt');
      setRun((value) => value + 1);
      setActive(true);
      setLeaving(false);
    }, active ? LEAVE_MS : 0);
  };

  useEffect(() => {
    latest.current = {
      away,
      engaged,
      loop,
      speed,
      hold,
      active,
      next: () => goTo(count ? (index + 1) % count : 0),
    };
  });

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    const onChange = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onChange);
    const frame = requestAnimationFrame(onChange);
    return () => {
      document.removeEventListener('visibilitychange', onChange);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        setSeen(entry.isIntersecting);
        if (entry.isIntersecting && autoplay && !latest.current.active && !readCalm()) {
          setShownWords(0);
          setPhase('prompt');
          setRun((value) => value + 1);
          setActive(true);
        }
      },
      { threshold: 0.35 },
    );
    watcher.observe(node);
    return () => watcher.disconnect();
  }, [autoplay]);

  useEffect(() => {
    if (!active || reduced || leaving) return;
    const bar = barRef.current;
    if (bar) bar.style.transform = 'scaleX(0)';
    let stage: Phase = 'prompt';
    let elapsed = 0;
    let last: number | null = null;
    let shown = 0;
    let frame = 0;

    function tick(now: number) {
      const dt = last === null ? 0 : Math.min(now - last, 64);
      last = now;
      const f = latest.current;
      if (!f.away) {
        if (stage === 'prompt') {
          elapsed += dt;
          if (elapsed >= PROMPT_MS) {
            stage = 'thinking';
            elapsed = 0;
            setPhase('thinking');
          }
        } else if (stage === 'thinking') {
          elapsed += dt;
          if (elapsed >= THINK_MS) {
            stage = 'writing';
            elapsed = 0;
            setPhase('writing');
          }
        } else if (stage === 'writing') {
          elapsed += dt;
          const n = Math.min(total, Math.floor((elapsed / 1000) * f.speed));
          if (n !== shown) {
            shown = n;
            setShownWords(n);
          }
          if (n >= total) {
            stage = resultMs ? 'result' : 'hold';
            elapsed = 0;
            setPhase(stage);
          }
        } else if (stage === 'result') {
          elapsed += dt;
          if (elapsed >= resultMs) {
            stage = 'hold';
            elapsed = 0;
            setPhase('hold');
          }
        } else if (f.loop && !f.engaged) {
          elapsed += dt;
          if (bar) bar.style.transform = `scaleX(${Math.min(1, elapsed / f.hold)})`;
          if (elapsed >= f.hold) {
            f.next();
            return;
          }
        }
      }
      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, reduced, leaving, run, total, resultMs]);

  useEffect(() => {
    const log = logRef.current;
    const flow = flowRef.current;
    if (!log || !flow) return;
    const measure = () => setOffset(Math.max(0, flow.offsetHeight - log.clientHeight));
    const watcher = new ResizeObserver(measure);
    watcher.observe(log);
    watcher.observe(flow);
    return () => watcher.disconnect();
  }, [flowKey, height]);

  useEffect(() => {
    const box = chipsRef.current;
    if (!box) return;
    const measure = () => {
      const el = chipRefs.current[index];
      if (!el) return;
      setPill((prev) => (prev && prev.x === el.offsetLeft && prev.w === el.offsetWidth ? prev : { x: el.offsetLeft, w: el.offsetWidth, ready: prev !== null }));
    };
    const watcher = new ResizeObserver(measure);
    watcher.observe(box);
    chipRefs.current.forEach((el) => el && watcher.observe(el));
    const frame = requestAnimationFrame(() => {
      measure();
      const el = chipRefs.current[index];
      if (el) box.scrollTo({ left: Math.max(0, el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2), behavior: 'smooth' });
    });
    return () => {
      watcher.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [index, count]);

  const onFocus = (event: FocusEvent<HTMLElement>) => {
    if (event.target.matches(':focus-visible')) setEngaged(true);
  };
  const onBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setEngaged(false);
  };

  const onChipKey = (event: KeyboardEvent<HTMLElement>) => {
    const keys: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    let next = -1;
    if (event.key in keys) next = (index + keys[event.key] + count) % count;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = count - 1;
    if (next < 0) return;
    event.preventDefault();
    chipRefs.current[next]?.focus();
  };

  const tone = view === 'prompt' || view === 'thinking' || view === 'writing' ? 'busy' : 'done';
  const statusText = tone === 'busy' ? (view === 'writing' ? 'Writing' : 'Thinking') : 'Done';
  const visibleWords = live ? shownWords : total;
  const showReply = view === 'thinking' || view === 'writing' || view === 'result' || view === 'hold';

  return (
    <div
      ref={rootRef}
      data-slot="illustrations-stream-chat"
      data-phase={live ? phase : 'idle'}
      className={[S.root, className].filter(Boolean).join(' ')}
      style={{ maxWidth: width, ['--pk-sc-ok' as string]: 'var(--success, oklch(0.6 0.15 155))' }}
    >
      <div
        className={S.card}
        style={{ height }}
        onPointerEnter={() => setEngaged(true)}
        onPointerLeave={() => setEngaged(false)}
        onFocus={onFocus}
        onBlur={onBlur}
      >
        <div className={S.top}>
          <span aria-hidden="true" className={S.mark}>
            <svg viewBox="0 0 16 16" fill="currentColor" className={S.icon}>
              <path d="M8 1.5 9.6 6.4 14.5 8 9.6 9.6 8 14.5 6.4 9.6 1.5 8 6.4 6.4Z" />
            </svg>
          </span>
          <p className={S.name}>{title}</p>
          <span aria-live="polite" className={S.status}>
            <span aria-hidden="true" data-tone={tone} className={S.dot} />
            {statusText}
          </span>
        </div>

        <div ref={logRef} className={S.log}>
          {current && (
            <div data-leaving={leaving} className={S.lift}>
              <div key={flowKey} ref={flowRef} className={S.flow} style={{ transform: `translateY(${-offset}px)` }}>
                <Row side="user" instant={!live}>
                  <p data-side="user" className={S.bubble}>
                    {current.prompt}
                  </p>
                </Row>
                {showReply && (
                  <Row side="assistant" instant={!live}>
                    <div className={S.stack}>
                      <p data-side="assistant" className={S.bubble}>
                        {view === 'thinking' ? (
                          <Dots />
                        ) : (
                          <>
                            {words.slice(0, visibleWords).map((word, i) => (
                              <span key={i}>
                                <Word text={word} instant={!live} />{' '}
                              </span>
                            ))}
                            {view === 'writing' && <span aria-hidden="true" className={S.caret} />}
                          </>
                        )}
                      </p>
                      {result && (view === 'result' || view === 'hold') && <Result result={result} instant={!live} />}
                    </div>
                  </Row>
                )}
              </div>
            </div>
          )}
        </div>

        <div className={S.foot}>
          <div ref={chipsRef} role="group" aria-label={title} className={S.chips} onKeyDown={onChipKey}>
            <span
              aria-hidden="true"
              data-ready={pill?.ready ?? false}
              data-shown={pill !== null}
              className={S.pill}
              style={{ width: pill?.w ?? 0, transform: `translateX(${pill?.x ?? 0}px)` }}
            />
            {turns.map((item, i) => (
              <button
                key={i}
                type="button"
                ref={(el) => {
                  chipRefs.current[i] = el;
                }}
                aria-pressed={i === index}
                data-active={i === index}
                tabIndex={i === index ? 0 : -1}
                className={S.chip}
                onClick={() => goTo(i)}
              >
                {item.chip}
              </button>
            ))}
          </div>
          <button type="button" className={S.replay} onClick={() => goTo(index)}>
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={S.icon}>
              <path d="M3 8a5 5 0 1 0 1.6-3.7M3 2.5v3h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className={S.hidden}>{replayLabel}</span>
          </button>
        </div>

        <div ref={barRef} aria-hidden="true" className={S.progress} />
      </div>
    </div>
  );
}
