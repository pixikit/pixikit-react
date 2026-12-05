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
import './step-track.css';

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
  root: 'pk-steps-step-track',
  inner: 'pk-steps-step-track__inner',
  head: 'pk-steps-step-track__head',
  eyebrow: 'pk-steps-step-track__eyebrow',
  heading: 'pk-steps-step-track__heading',
  lead: 'pk-steps-step-track__lead',
  list: 'pk-steps-step-track__list',
  step: 'pk-steps-step-track__step',
  btn: 'pk-steps-step-track__btn',
  marker: 'pk-steps-step-track__marker',
  ring: 'pk-steps-step-track__ring',
  num: 'pk-steps-step-track__num',
  check: 'pk-steps-step-track__check',
  tick: 'pk-steps-step-track__tick',
  name: 'pk-steps-step-track__name',
  text: 'pk-steps-step-track__text',
  seg: 'pk-steps-step-track__seg',
  fill: 'pk-steps-step-track__fill',
  reveal: 'pk-steps-step-track__reveal',
  fold: 'pk-steps-step-track__fold',
  art: 'pk-steps-step-track__art',
  scene: 'pk-steps-step-track__scene',
  link: 'pk-steps-step-track__link',
  track: 'pk-steps-step-track__track',
  wire: 'pk-steps-step-track__wire',
  node: 'pk-steps-step-track__node',
  core: 'pk-steps-step-track__core',
  sliders: 'pk-steps-step-track__sliders',
  slider: 'pk-steps-step-track__slider',
  line: 'pk-steps-step-track__line',
  rail: 'pk-steps-step-track__rail',
  level: 'pk-steps-step-track__level',
  knob: 'pk-steps-step-track__knob',
  card: 'pk-steps-step-track__card',
  top: 'pk-steps-step-track__top',
  avatar: 'pk-steps-step-track__avatar',
  lines: 'pk-steps-step-track__lines',
  badge: 'pk-steps-step-track__badge',
  mark: 'pk-steps-step-track__mark',
  stamp: 'pk-steps-step-track__stamp',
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
