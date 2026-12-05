'use client';

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

export type StepTrackStep = {
  /** The step's name, next to its marker. */
  title: string;
  /** One or two sentences under the name. */
  text: string;
  /** Your own picture for the step. Leave out to get a built-in one. */
  visual?: ReactNode;
};

export type StepTrackProps = {
  /** Small label above the heading. Leave empty for none. */
  eyebrow?: string;
  /** The heading of the section. Leave empty for none. */
  heading?: string;
  /** The line under the heading. Leave empty for none. */
  lead?: string;
  /** The steps, three to five, in order. */
  steps?: StepTrackStep[];
  /** Steps side by side, stacked, or chosen from the container width. */
  orientation?: 'horizontal' | 'vertical' | 'auto';
  /** Move to the next step on its own while the section is on screen. */
  autoplay?: boolean;
  /** How long each step plays, in ms. */
  interval?: number;
  /** Start over after the last step. */
  loop?: boolean;
  className?: string;
};

const S = {
  root: '@container group relative block w-full min-w-0 text-[color:var(--foreground)]',
  inner: 'mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-14 @[720px]:gap-12 @[720px]:px-8 @[720px]:py-20',
  head: 'mx-auto flex max-w-2xl flex-col items-center gap-3 text-center',
  eyebrow:
    'inline-flex items-center rounded-full border border-solid border-[var(--border)] bg-[color-mix(in_oklab,var(--primary)_8%,transparent)] px-3 py-1 text-xs font-medium text-[color:var(--primary)]',
  heading: 'm-0 text-balance text-3xl font-semibold tracking-tight @[720px]:text-4xl',
  lead: 'm-0 text-pretty text-base text-[color:var(--muted-foreground)]',
  list: 'm-0 grid list-none grid-cols-1 p-0 data-[o=horizontal]:grid-cols-[repeat(var(--st-n),minmax(0,1fr))] data-[o=horizontal]:gap-x-6',
  step: 'relative min-w-0 data-[o=vertical]:pb-6 data-[o=vertical]:data-[last=true]:pb-0',
  btn: 'grid w-full min-w-0 cursor-pointer gap-y-1 rounded-xl border-0 bg-transparent p-0 text-left font-[inherit] text-[color:var(--foreground)] outline-none focus-visible:[outline:2px_solid_var(--ring)] focus-visible:[outline-offset:6px] data-[o=horizontal]:grid-cols-1 data-[o=vertical]:grid-cols-[2rem_minmax(0,1fr)] data-[o=vertical]:gap-x-4',
  marker:
    'relative inline-flex size-8 items-center justify-center rounded-full border border-solid border-[var(--border)] bg-[var(--background)] text-sm font-medium text-[color:var(--muted-foreground)] transition-[background-color,border-color,color] duration-300 data-[state=active]:border-[var(--primary)] data-[state=active]:bg-[color-mix(in_oklab,var(--primary)_12%,var(--background))] data-[state=active]:text-[color:var(--primary)] data-[state=done]:border-[var(--primary)] data-[state=done]:bg-[var(--primary)] data-[state=done]:text-[color:var(--primary-foreground)] data-[o=horizontal]:mb-2 data-[o=vertical]:row-span-2 data-[o=vertical]:self-start motion-reduce:transition-none',
  ring: 'pointer-events-none absolute inset-0 hidden rounded-full bg-[color-mix(in_oklab,var(--primary)_35%,transparent)] data-[state=active]:block data-[state=active]:animate-ping group-data-[running=false]:[animation-play-state:paused] motion-reduce:!hidden',
  num: 'relative transition-[opacity,transform] duration-200 data-[state=done]:scale-50 data-[state=done]:opacity-0 motion-reduce:transition-none',
  check: 'absolute size-[55%] [fill:none] [stroke:currentColor] [stroke-width:3] [stroke-linecap:round] [stroke-linejoin:round]',
  tick: '[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-0 data-[state=done]:[stroke-dashoffset:0] data-[state=done]:duration-[400ms] data-[state=done]:delay-100 motion-reduce:!transition-none',
  name: 'text-base font-semibold text-[color:var(--muted-foreground)] transition-colors duration-300 data-[state=active]:text-[color:var(--foreground)] motion-reduce:transition-none',
  text: 'text-sm leading-relaxed text-[color:var(--muted-foreground)] transition-colors duration-300 data-[state=active]:text-[color:var(--foreground)] motion-reduce:transition-none',
  seg: 'pointer-events-none absolute overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_12%,transparent)] data-[last=true]:invisible data-[o=horizontal]:left-10 data-[o=horizontal]:right-[-1rem] data-[o=horizontal]:top-[calc(1rem-1px)] data-[o=horizontal]:h-0.5 data-[o=vertical]:bottom-2 data-[o=vertical]:left-[calc(1rem-1px)] data-[o=vertical]:top-10 data-[o=vertical]:w-0.5',
  fill: 'block size-full origin-left rounded-full bg-[var(--primary)] data-[o=vertical]:origin-top',
  reveal:
    'grid transition-[grid-template-rows] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[o=horizontal]:grid-rows-[1fr] data-[o=vertical]:grid-rows-[0fr] data-[o=vertical]:data-[open=true]:grid-rows-[1fr] motion-reduce:!transition-none',
  fold: 'block min-h-0 overflow-hidden',
  art: 'mt-5 block aspect-[5/3] max-w-md overflow-hidden rounded-xl border border-solid border-[var(--border)] bg-[color-mix(in_oklab,var(--primary)_5%,var(--card))] opacity-60 transition-opacity duration-300 [container-type:inline-size] data-[state=active]:opacity-100 data-[o=vertical]:ml-12 data-[o=vertical]:mt-4 motion-reduce:transition-none',
  scene: 'flex size-full items-center justify-center [font-size:4cqw]',
  link: 'h-auto w-[86%] overflow-visible',
  track: '[fill:none] [stroke:color-mix(in_oklab,var(--foreground)_22%,transparent)] [stroke-width:2] [stroke-dasharray:2_5] [stroke-linecap:round]',
  wire: '[fill:none] [stroke:var(--primary)] [stroke-width:3] [stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-300 data-[on=true]:[stroke-dashoffset:0] data-[on=true]:delay-300 data-[on=true]:duration-[900ms] data-[on=true]:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:!transition-none',
  node: '[fill:var(--card)] [stroke:var(--border)] [stroke-width:1.5] transition-[fill,stroke] duration-300 data-[on=true]:[fill:color-mix(in_oklab,var(--primary)_10%,var(--card))] data-[on=true]:[stroke:var(--primary)] motion-reduce:!transition-none',
  core: '[fill:color-mix(in_oklab,var(--foreground)_25%,transparent)] transition-[fill] duration-300 data-[on=true]:[fill:var(--primary)] motion-reduce:!transition-none',
  sliders: 'flex w-[78%] flex-col gap-[1.3em]',
  slider: 'flex flex-col gap-[0.5em]',
  line: 'block h-[0.55em] rounded-full bg-[color-mix(in_oklab,var(--foreground)_14%,transparent)]',
  rail: 'relative block h-[0.5em] rounded-full bg-[color-mix(in_oklab,var(--foreground)_10%,transparent)]',
  level:
    'absolute inset-y-0 left-0 block rounded-full bg-[var(--primary)] transition-[width] duration-300 ease-out data-[on=true]:duration-[800ms] data-[on=true]:ease-[cubic-bezier(0.34,1.4,0.5,1)] motion-reduce:!transition-none',
  knob: 'absolute right-0 top-1/2 size-[1.5em] -translate-y-1/2 translate-x-1/2 rounded-full border border-solid border-[var(--border)] bg-[var(--card)] shadow-[0_1px_3px_rgb(0_0_0/0.18)]',
  card: 'relative flex w-[58%] flex-col gap-[0.8em] rounded-[1em] border border-solid border-[var(--border)] bg-[var(--card)] p-[1.1em] shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_20px_-8px_rgb(0_0_0/0.15)] transition-[border-color] duration-300 data-[on=true]:border-[color-mix(in_oklab,var(--primary)_45%,var(--border))] motion-reduce:!transition-none',
  top: 'flex items-center gap-[0.7em]',
  avatar: 'block size-[2.2em] shrink-0 rounded-full bg-[color-mix(in_oklab,var(--primary)_25%,var(--card))]',
  lines: 'flex flex-1 flex-col gap-[0.4em]',
  badge:
    'absolute -right-[0.9em] -top-[0.9em] flex size-[2.6em] scale-0 items-center justify-center rounded-full bg-[var(--primary)] text-[color:var(--primary-foreground)] shadow-[0_2px_6px_rgb(0_0_0/0.2)] transition-transform duration-200 data-[on=true]:scale-100 data-[on=true]:delay-500 data-[on=true]:duration-500 data-[on=true]:ease-[cubic-bezier(0.34,1.4,0.5,1)] motion-reduce:!transition-none',
  mark: 'size-[55%] [fill:none] [stroke:currentColor] [stroke-width:3] [stroke-linecap:round] [stroke-linejoin:round]',
  stamp:
    '[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-0 data-[on=true]:[stroke-dashoffset:0] data-[on=true]:delay-[800ms] data-[on=true]:duration-[400ms] motion-reduce:!transition-none',
};

const QUERY = '(prefers-reduced-motion: reduce)';

const subscribeCalm = (notify: () => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};
const readCalm = () => window.matchMedia(QUERY).matches;
const readCalmOnServer = () => false;

const DEFAULT_STEPS: StepTrackStep[] = [
  { title: 'Connect', text: 'Link the tools you already use. There is nothing to install and nothing to move.' },
  { title: 'Set up', text: 'Choose the options that fit your team. The defaults work well to start with.' },
  { title: 'Publish', text: 'Review the result, press publish and share the link with your team.' },
];

const SLIDERS = [
  { value: 72, label: 46 },
  { value: 44, label: 62 },
  { value: 86, label: 38 },
];

type ArtProps = { on: boolean };

function LinkArt({ on }: ArtProps) {
  return (
    <span className={S.scene}>
      <svg viewBox="0 0 200 100" aria-hidden="true" className={S.link}>
        <path d="M58 50 H142" className={S.track} />
        <path d="M58 50 H142" pathLength={1} data-on={on} className={S.wire} />
        <rect x="12" y="28" width="46" height="44" rx="11" data-on={on} className={S.node} />
        <circle cx="35" cy="50" r="6" data-on={on} className={S.core} />
        <rect x="142" y="28" width="46" height="44" rx="11" data-on={on} className={S.node} style={{ transitionDelay: on ? '1100ms' : '0ms' }} />
        <circle cx="165" cy="50" r="6" data-on={on} className={S.core} style={{ transitionDelay: on ? '1100ms' : '0ms' }} />
      </svg>
    </span>
  );
}

function SlidersArt({ on }: ArtProps) {
  return (
    <span className={S.scene}>
      <span aria-hidden="true" className={S.sliders}>
        {SLIDERS.map((row, i) => (
          <span key={i} className={S.slider}>
            <span className={S.line} style={{ width: `${row.label}%` }} />
            <span className={S.rail}>
              <span data-on={on} className={S.level} style={{ width: on ? `${row.value}%` : '14%', transitionDelay: on ? `${i * 160 + 200}ms` : '0ms' }}>
                <span className={S.knob} />
              </span>
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}

function CardArt({ on }: ArtProps) {
  return (
    <span className={S.scene}>
      <span aria-hidden="true" data-on={on} className={S.card}>
        <span className={S.top}>
          <span className={S.avatar} />
          <span className={S.lines}>
            <span className={S.line} style={{ width: '70%' }} />
            <span className={S.line} style={{ width: '45%' }} />
          </span>
        </span>
        <span className={S.line} style={{ width: '100%' }} />
        <span className={S.line} style={{ width: '82%' }} />
        <span data-on={on} className={S.badge}>
          <svg viewBox="0 0 24 24" className={S.mark}>
            <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} data-on={on} className={S.stamp} />
          </svg>
        </span>
      </span>
    </span>
  );
}

const BUILT_IN = [LinkArt, SlidersArt, CardArt];

/** A how-it-works section: numbered steps joined by a track that fills as each step plays. */
export function StepTrack({
  eyebrow = 'How it works',
  heading = 'Go from idea to live in three steps',
  lead = 'Connect your tools, tune the details and publish when you are ready.',
  steps = DEFAULT_STEPS,
  orientation = 'auto',
  autoplay = true,
  interval = 3200,
  loop = true,
  className,
}: StepTrackProps) {
  const calm = useSyncExternalStore(subscribeCalm, readCalm, readCalmOnServer);
  const count = steps.length;
  const [current, setCurrent] = useState(0);
  const index = Math.min(current, Math.max(count - 1, 0));
  const [narrow, setNarrow] = useState(false);
  const [inView, setInView] = useState(false);
  const [seen, setSeen] = useState(false);
  const [away, setAway] = useState(false);
  const [hover, setHover] = useState(false);
  const [focused, setFocused] = useState(false);

  const root = useRef<HTMLElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const fills = useRef<(HTMLSpanElement | null)[]>([]);
  const player = useRef<Animation | null>(null);

  const vertical = orientation === 'vertical' || (orientation === 'auto' && narrow);
  const o = vertical ? 'vertical' : 'horizontal';
  const auto = autoplay && !calm && count > 1;
  const running = auto && inView && !away && !hover && !focused;

  const advance = () => {
    if (index + 1 < count) setCurrent(index + 1);
    else if (loop) setCurrent(0);
  };
  const latest = useRef(advance);

  useEffect(() => {
    latest.current = advance;
  });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const view = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setSeen(true);
      },
      { threshold: 0.3 },
    );
    view.observe(el);
    const size = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < 720));
    size.observe(el);
    const onVisibility = () => setAway(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      view.disconnect();
      size.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    const fill = fills.current[index];
    if (!fill || !auto) return;
    const to = vertical ? 'scaleY' : 'scaleX';
    const animation = fill.animate([{ transform: `${to}(0)` }, { transform: `${to}(1)` }], {
      duration: interval,
      easing: 'linear',
      fill: 'both',
    });
    animation.onfinish = () => latest.current();
    player.current = animation;
    return () => {
      animation.cancel();
      player.current = null;
    };
  }, [index, interval, auto, vertical]);

  useEffect(() => {
    const animation = player.current;
    if (!animation || animation.playState === 'finished') return;
    if (running) animation.play();
    else animation.pause();
  }, [running, index, interval, auto, vertical]);

  const onKeyDown = (event: KeyboardEvent<HTMLOListElement>) => {
    const back = vertical ? 'ArrowUp' : 'ArrowLeft';
    const forward = vertical ? 'ArrowDown' : 'ArrowRight';
    const next =
      event.key === forward ? (index + 1) % count : event.key === back ? (index - 1 + count) % count : event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : -1;
    if (next < 0) return;
    event.preventDefault();
    setCurrent(next);
    buttons.current[next]?.focus();
  };

  const onFocus = (event: FocusEvent<HTMLElement>) => {
    if (event.target.matches(':focus-visible')) setFocused(true);
  };

  const onBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
  };

  if (!count) return null;

  return (
    <section
      ref={root}
      data-slot="steps-step-track"
      data-running={inView && !away}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={onFocus}
      onBlur={onBlur}
      className={[S.root, className].filter(Boolean).join(' ')}
    >
      <div className={S.inner}>
        {(eyebrow || heading || lead) && (
          <header className={S.head}>
            {eyebrow && <span className={S.eyebrow}>{eyebrow}</span>}
            {heading && <h2 className={S.heading}>{heading}</h2>}
            {lead && <p className={S.lead}>{lead}</p>}
          </header>
        )}
        <ol role="list" data-o={o} onKeyDown={onKeyDown} className={S.list} style={{ '--st-n': count } as CSSProperties}>
          {steps.map((step, i) => {
            const state = i < index ? 'done' : i === index ? 'active' : 'todo';
            const last = i === count - 1;
            const Art = BUILT_IN[i % BUILT_IN.length];
            return (
              <li key={i} data-o={o} data-last={last} className={S.step}>
                <button
                  ref={(node) => {
                    buttons.current[i] = node;
                  }}
                  type="button"
                  aria-current={state === 'active' ? 'step' : undefined}
                  tabIndex={state === 'active' ? 0 : -1}
                  data-o={o}
                  onClick={() => setCurrent(i)}
                  className={S.btn}
                >
                  <span data-state={state} data-o={o} className={S.marker}>
                    <span aria-hidden="true" data-state={state} className={S.ring} />
                    <span data-state={state} className={S.num}>
                      {i + 1}
                    </span>
                    <svg viewBox="0 0 24 24" aria-hidden="true" className={S.check}>
                      <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} data-state={state} className={S.tick} />
                    </svg>
                  </span>
                  <span data-state={state} className={S.name}>
                    {step.title}
                  </span>
                  <span data-state={state} className={S.text}>
                    {step.text}
                  </span>
                </button>
                <span aria-hidden="true" data-o={o} data-last={last} className={S.seg}>
                  <span
                    ref={(node) => {
                      fills.current[i] = node;
                    }}
                    data-o={o}
                    className={S.fill}
                    style={{ transform: i < index ? 'scale(1)' : vertical ? 'scaleY(0)' : 'scaleX(0)' }}
                  />
                </span>
                <div data-o={o} data-open={state === 'active'} className={S.reveal}>
                  <div className={S.fold}>
                    <div data-o={o} data-state={state} className={S.art}>
                      {step.visual ?? <Art on={state === 'active' && (seen || calm)} />}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
