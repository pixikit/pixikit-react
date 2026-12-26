'use client';

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react';

export type PinStoryChapter = {
  /** The chapter's heading. */
  title: string;
  /** One or two sentences under the heading. */
  text: string;
  /** Short points that draw a check as the chapter becomes active. */
  points?: string[];
  /** Your own picture for the media panel. Wins over `image`. */
  media?: ReactNode;
  /** An image address for the media panel. */
  image?: string;
  /** The image's description. Leave empty when it is decoration. */
  alt?: string;
};

export type PinStoryProps = {
  /** Small label above the heading. Leave empty for none. */
  eyebrow?: string;
  /** The heading of the section. Leave empty for none. */
  heading?: string;
  /** The line under the heading. Leave empty for none. */
  lead?: string;
  /** The chapters, in order. A chapter without media or image gets a built-in panel. */
  chapters?: PinStoryChapter[];
  /** Which side the pinned media panel sits on. */
  side?: 'left' | 'right';
  /** Watch the page scroll, or the nearest scrolling parent. */
  scrollTarget?: 'window' | 'parent';
  /** Show the progress rail with a button per chapter. */
  progress?: boolean;
  className?: string;
};

const S = {
  root: '@container relative block w-full min-w-0 [overflow-x:clip] text-[color:var(--foreground)]',
  inner: 'mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-14 @[720px]:gap-12 @[720px]:px-8 @[720px]:py-20',
  head: 'mx-auto flex max-w-2xl flex-col items-center gap-3 text-center',
  eyebrow:
    'inline-flex items-center rounded-full border border-solid border-[var(--border)] bg-[color-mix(in_oklab,var(--primary)_8%,transparent)] px-3 py-1 text-xs font-medium text-[color:var(--primary)]',
  heading: 'm-0 text-balance text-3xl font-semibold tracking-tight @[720px]:text-4xl',
  lead: 'm-0 text-pretty text-base text-[color:var(--muted-foreground)]',
  body: 'grid grid-cols-1 gap-x-12 @[820px]:grid-cols-2',
  main: 'relative min-w-0 data-[rail=true]:pl-10',
  rail: 'pointer-events-none absolute inset-y-0 left-0 w-6',
  nav: 'pointer-events-auto sticky top-28 flex w-6 flex-col items-center gap-3',
  track:
    'pointer-events-none absolute bottom-3 left-1/2 top-3 w-0.5 -translate-x-1/2 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_12%,transparent)]',
  fill: 'block size-full origin-top rounded-full bg-[var(--primary)] transition-transform duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:!transition-none',
  dot: 'group relative z-[1] flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 outline-none focus-visible:[outline:2px_solid_var(--ring)] focus-visible:[outline-offset:2px] [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:content-[""] [@media(pointer:coarse)]:after:-inset-x-2.5 [@media(pointer:coarse)]:after:-inset-y-1.5',
  pip: 'block size-2.5 rounded-full border border-solid border-[var(--border)] bg-[var(--background)] transition-[background-color,border-color,transform] duration-300 group-hover:border-[var(--primary)] data-[state=done]:border-[var(--primary)] data-[state=done]:bg-[var(--primary)] data-[state=active]:scale-125 data-[state=active]:border-[var(--primary)] data-[state=active]:bg-[var(--primary)] motion-reduce:transition-none',
  hidden: 'sr-only',
  list: 'm-0 list-none p-0',
  item: 'relative flex min-w-0 flex-col justify-center gap-3 py-10 opacity-45 transition-opacity duration-300 data-[active=true]:opacity-100 @[820px]:min-h-[26rem] motion-reduce:transition-none',
  title: 'm-0 text-balance text-2xl font-semibold tracking-tight',
  text: 'm-0 max-w-prose text-pretty text-base leading-relaxed text-[color:var(--muted-foreground)]',
  points: 'm-0 mt-1 flex list-none flex-col gap-2 p-0',
  point: 'flex items-start gap-2.5 text-sm',
  glyph: 'mt-0.5 size-4 shrink-0 [fill:none] [stroke-width:2] [stroke-linecap:round] [stroke-linejoin:round]',
  ring: '[stroke:var(--border)] [stroke-width:1.5]',
  tick: '[stroke:var(--primary)] [stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-0 data-[on=true]:[stroke-dashoffset:0] data-[on=true]:duration-[400ms] motion-reduce:!transition-none',
  side: 'min-w-0 data-[side=left]:@[820px]:order-first',
  stick: 'sticky top-20 py-6',
  frame:
    'relative block aspect-[5/4] w-full overflow-hidden rounded-2xl border border-solid border-[var(--border)] transition-[background-color] duration-500 motion-reduce:transition-none',
  inline: 'block w-full max-w-md',
  panel:
    'absolute inset-0 block [container-type:size] transition-[opacity,transform] duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=before]:pointer-events-none data-[state=before]:-translate-y-3 data-[state=before]:opacity-0 data-[state=after]:pointer-events-none data-[state=after]:translate-y-3 data-[state=after]:opacity-0 motion-reduce:!transition-none',
  media: 'block size-full',
  img: 'block size-full object-cover',
  scene: 'flex size-full items-center justify-center [font-size:clamp(9px,min(4.2cqw,5.5cqh),22px)]',
  rows: 'flex w-[76%] flex-col gap-[0.7em]',
  row: 'flex items-center gap-[0.7em] rounded-[0.7em] border border-solid border-[var(--border)] bg-[var(--card)] p-[0.7em]',
  avatar: 'block size-[1.6em] shrink-0 rounded-full bg-[color-mix(in_oklab,var(--primary)_22%,var(--card))]',
  bar: 'block h-[0.5em] flex-1 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_10%,transparent)]',
  level: 'block size-full origin-left rounded-full bg-[var(--primary)]',
  chart: 'flex h-[62%] w-[76%] items-end gap-[0.7em] border-b border-solid border-[var(--border)]',
  col: 'block flex-1 origin-bottom rounded-t-[0.4em] bg-[color-mix(in_oklab,var(--primary)_30%,transparent)] data-[hot=true]:bg-[var(--primary)]',
  pair: 'flex w-[84%] items-center',
  card: 'flex w-[34%] shrink-0 flex-col gap-[0.5em] rounded-[0.9em] border border-solid border-[var(--border)] bg-[var(--card)] p-[0.8em] shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_20px_-8px_rgb(0_0_0/0.15)]',
  wire: 'relative mx-[0.4em] block h-[0.2em] flex-1 rounded-full bg-[color-mix(in_oklab,var(--foreground)_15%,transparent)]',
  spark: 'absolute left-1/2 top-1/2 block size-[0.9em] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--primary)]',
  tasks: 'flex w-[76%] flex-col gap-[0.8em]',
  task: 'flex items-center gap-[0.8em]',
  box: 'relative block size-[1.7em] shrink-0 overflow-hidden rounded-[0.5em] border border-solid border-[var(--border)] bg-[var(--card)]',
  pop: 'absolute inset-0 flex items-center justify-center bg-[var(--primary)] text-[color:var(--primary-foreground)]',
  mark: 'size-[70%] [fill:none] [stroke:currentColor] [stroke-width:3] [stroke-linecap:round] [stroke-linejoin:round]',
  line: 'block h-[0.5em] rounded-full bg-[color-mix(in_oklab,var(--foreground)_14%,transparent)]',
};

const QUERY = '(prefers-reduced-motion: reduce)';

const subscribeCalm = (notify: () => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};
const readCalm = () => window.matchMedia(QUERY).matches;
const readCalmOnServer = () => false;

const DEFAULT_CHAPTERS: PinStoryChapter[] = [
  {
    title: 'Gather everything in one list',
    text: 'Add your items once and they line up in a single place, ready to sort and share.',
    points: ['Import from a file', 'Group by team or topic', 'Share a read-only view'],
  },
  {
    title: 'Watch the numbers move',
    text: 'See progress as it happens, with a simple chart that updates as work lands.',
    points: ['Daily and weekly views', 'Compare with last month'],
  },
  {
    title: 'Link related work',
    text: 'Connect two pieces of work so a change in one reaches the other.',
    points: ['One click to link', 'See what depends on what'],
  },
  {
    title: 'Check it off together',
    text: 'Walk through a short list, tick each item and finish with a clear record.',
    points: ['Give each item an owner', 'Get a summary when the list is done'],
  },
];

const FILL: Keyframe[] = [{ transform: 'scaleX(0.2)' }, { transform: 'scaleX(1)' }];
const RISE: Keyframe[] = [{ transform: 'scaleY(0.55)' }, { transform: 'scaleY(1)' }];
const FLOAT: Keyframe[] = [{ transform: 'translateY(0)' }, { transform: 'translateY(-0.35em)' }];
const TRAVEL: Keyframe[] = [{ left: '0%' }, { left: '100%' }];
const POP: Keyframe[] = [
  { transform: 'scale(0)' },
  { transform: 'scale(1)', offset: 0.18 },
  { transform: 'scale(1)', offset: 0.8 },
  { transform: 'scale(0)' },
];

function loop(duration: number, delay: number, direction: PlaybackDirection = 'normal'): KeyframeAnimationOptions {
  return { duration, delay, direction, iterations: Infinity, fill: 'backwards', easing: 'ease-in-out' };
}

const FILL_TIMING = [0, 1, 2, 3].map((i) => loop(2200, i * 300, 'alternate'));
const RISE_TIMING = [0, 1, 2, 3, 4, 5].map((i) => loop(1800, i * 220, 'alternate'));
const FLOAT_TIMING = [loop(2400, 0, 'alternate'), loop(2400, 600, 'alternate')];
const TRAVEL_TIMING = loop(2200, 0);
const POP_TIMING = [0, 1, 2, 3].map((i) => loop(4000, i * 450));

const ROW_WIDTHS = [70, 55, 80, 48];
const COLUMNS = [38, 55, 44, 72, 60, 90];

type LoopProps = {
  cls: string;
  on: boolean;
  frames: Keyframe[];
  timing: KeyframeAnimationOptions;
  style?: CSSProperties;
  children?: ReactNode;
};

function Loop({ cls, on, frames, timing, style, children }: LoopProps) {
  const node = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = node.current;
    if (!el || !on) return;
    const animation = el.animate(frames, timing);
    return () => animation.cancel();
  }, [on, frames, timing]);
  return (
    <span ref={node} className={cls} style={style}>
      {children}
    </span>
  );
}

type ArtProps = { on: boolean };

function ListArt({ on }: ArtProps) {
  return (
    <span aria-hidden="true" className={S.scene}>
      <span className={S.rows}>
        {FILL_TIMING.map((timing, i) => (
          <span key={i} className={S.row}>
            <span className={S.avatar} />
            <span className={S.bar}>
              <Loop cls={S.level} on={on} frames={FILL} timing={timing} />
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}

function ChartArt({ on }: ArtProps) {
  return (
    <span aria-hidden="true" className={S.scene}>
      <span className={S.chart}>
        {COLUMNS.map((height, i) => (
          <Loop
            key={i}
            cls={S.col}
            on={on}
            frames={RISE}
            timing={RISE_TIMING[i]}
            style={{ height: `${height}%` }}
          />
        ))}
      </span>
    </span>
  );
}

function CardArt() {
  return (
    <>
      <span className={S.avatar} />
      <span className={S.line} style={{ width: '80%' }} />
      <span className={S.line} style={{ width: '50%' }} />
    </>
  );
}

function LinkArt({ on }: ArtProps) {
  return (
    <span aria-hidden="true" className={S.scene}>
      <span className={S.pair}>
        <Loop cls={S.card} on={on} frames={FLOAT} timing={FLOAT_TIMING[0]}>
          <CardArt />
        </Loop>
        <span className={S.wire}>
          <Loop cls={S.spark} on={on} frames={TRAVEL} timing={TRAVEL_TIMING} />
        </span>
        <Loop cls={S.card} on={on} frames={FLOAT} timing={FLOAT_TIMING[1]}>
          <CardArt />
        </Loop>
      </span>
    </span>
  );
}

function TasksArt({ on }: ArtProps) {
  return (
    <span aria-hidden="true" className={S.scene}>
      <span className={S.tasks}>
        {POP_TIMING.map((timing, i) => (
          <span key={i} className={S.task}>
            <span className={S.box}>
              <Loop cls={S.pop} on={on} frames={POP} timing={timing}>
                <svg viewBox="0 0 24 24" className={S.mark}>
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </Loop>
            </span>
            <span className={S.line} style={{ width: `${ROW_WIDTHS[i]}%` }} />
          </span>
        ))}
      </span>
    </span>
  );
}

const ARTS = [ListArt, ChartArt, LinkArt, TasksArt];

type VisualProps = { chapter: PinStoryChapter; index: number; on: boolean };

function Visual({ chapter, index, on }: VisualProps) {
  if (chapter.media) return <span className={S.media}>{chapter.media}</span>;
  if (chapter.image) return <img src={chapter.image} alt={chapter.alt ?? ''} className={S.img} />;
  const Art = ARTS[index % ARTS.length];
  return <Art on={on} />;
}

const tint = (index: number): CSSProperties => ({
  backgroundColor: `color-mix(in oklab, var(--primary) ${5 + (index % 4) * 3}%, var(--card))`,
});

function findScroller(from: HTMLElement): HTMLElement | null {
  for (let node = from.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY !== 'visible' && overflowY !== 'clip' && node.scrollHeight > node.clientHeight + 1) return node;
  }
  return null;
}

/** A long-form section: chapters scroll past while one media panel stays pinned and follows the chapter in view. */
export function PinStory({
  eyebrow = '',
  heading = 'From first draft to final check',
  lead = 'Four short chapters that follow one piece of work from start to finish.',
  chapters = DEFAULT_CHAPTERS,
  side = 'right',
  scrollTarget = 'window',
  progress = true,
  className,
}: PinStoryProps) {
  const calm = useSyncExternalStore(subscribeCalm, readCalm, readCalmOnServer);
  const count = chapters.length;
  const [active, setActive] = useState(0);
  const index = Math.min(active, Math.max(count - 1, 0));
  const [wide, setWide] = useState(false);

  const root = useRef<HTMLElement>(null);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const scroller = useRef<HTMLElement | null>(null);
  const target = useRef<number | null>(null);
  const lockTimer = useRef(0);

  useEffect(() => {
    const el = root.current;
    if (!el || !count) return;
    const parent = scrollTarget === 'parent' ? findScroller(el) : null;
    scroller.current = parent;
    const view = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const next = Number((entry.target as HTMLElement).dataset.index);
          const lock = target.current;
          if (lock !== null) {
            if (next === lock) target.current = null;
            continue;
          }
          setActive((prev) => (prev === next ? prev : next));
        }
      },
      { root: parent, rootMargin: '-50% 0px -50% 0px', threshold: 0 },
    );
    items.current.forEach((node) => node && view.observe(node));
    const size = new ResizeObserver(([entry]) => setWide(entry.contentRect.width >= 820));
    size.observe(el);
    return () => {
      view.disconnect();
      size.disconnect();
      window.clearTimeout(lockTimer.current);
    };
  }, [scrollTarget, count]);

  const goTo = (i: number) => {
    const node = items.current[i];
    if (!node) return;
    setActive(i);
    target.current = i;
    window.clearTimeout(lockTimer.current);
    lockTimer.current = window.setTimeout(() => {
      target.current = null;
    }, 1200);
    const rect = node.getBoundingClientRect();
    const behavior = calm ? 'auto' : 'smooth';
    const parent = scroller.current;
    if (parent) {
      const box = parent.getBoundingClientRect();
      parent.scrollTo({ top: parent.scrollTop + rect.top + rect.height / 2 - box.top - parent.clientHeight / 2, behavior });
    } else if (scrollTarget !== 'parent') {
      window.scrollTo({ top: window.scrollY + rect.top + rect.height / 2 - window.innerHeight / 2, behavior });
    }
  };

  if (!count) return null;

  const showRail = progress && count > 1;
  const stateOf = (i: number) => (i < index ? 'done' : i === index ? 'active' : 'todo');

  return (
    <section
      ref={root}
      data-slot="content-pin-story"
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
        <div className={S.body}>
          <div data-rail={showRail} className={S.main}>
            {showRail && (
              <div className={S.rail}>
                <div role="group" aria-label={heading || undefined} className={S.nav}>
                  <span aria-hidden="true" className={S.track}>
                    <span className={S.fill} style={{ transform: `scaleY(${index / (count - 1)})` }} />
                  </span>
                  {chapters.map((chapter, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-current={i === index ? 'true' : undefined}
                      onClick={() => goTo(i)}
                      className={S.dot}
                    >
                      <span data-state={stateOf(i)} className={S.pip} />
                      <span className={S.hidden}>{chapter.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <ol role="list" className={S.list}>
              {chapters.map((chapter, i) => (
                <li
                  key={i}
                  ref={(node) => {
                    items.current[i] = node;
                  }}
                  data-index={i}
                  data-active={i === index}
                  className={S.item}
                >
                  {!wide && (
                    <div className={S.inline}>
                      <div className={S.frame} style={tint(i)}>
                        <div data-state="active" className={S.panel}>
                          <Visual chapter={chapter} index={i} on={i === index && !calm} />
                        </div>
                      </div>
                    </div>
                  )}
                  <h3 className={S.title}>{chapter.title}</h3>
                  <p className={S.text}>{chapter.text}</p>
                  {chapter.points && chapter.points.length > 0 && (
                    <ul role="list" className={S.points}>
                      {chapter.points.map((point, j) => (
                        <li key={j} className={S.point}>
                          <svg viewBox="0 0 16 16" aria-hidden="true" className={S.glyph}>
                            <circle cx="8" cy="8" r="7" className={S.ring} />
                            <path
                              d="M5 8.2l2.1 2.1L11 6"
                              pathLength={1}
                              data-on={i === index}
                              className={S.tick}
                              style={{ transitionDelay: i === index ? `${150 + j * 90}ms` : '0ms' }}
                            />
                          </svg>
                          {point}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ol>
          </div>
          {wide && (
            <div data-side={side} className={S.side}>
              <div className={S.stick}>
                <div className={S.frame} style={tint(index)}>
                  {chapters.map((chapter, i) => (
                    <div
                      key={i}
                      data-state={i < index ? 'before' : i > index ? 'after' : 'active'}
                      aria-hidden={i === index ? undefined : true}
                      className={S.panel}
                    >
                      <Visual chapter={chapter} index={i} on={i === index && !calm} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
