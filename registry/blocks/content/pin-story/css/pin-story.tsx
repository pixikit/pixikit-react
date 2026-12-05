'use client';

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react';
import './pin-story.css';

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
  root: 'pk-content-pin-story',
  inner: 'pk-content-pin-story__inner',
  head: 'pk-content-pin-story__head',
  eyebrow: 'pk-content-pin-story__eyebrow',
  heading: 'pk-content-pin-story__heading',
  lead: 'pk-content-pin-story__lead',
  body: 'pk-content-pin-story__body',
  main: 'pk-content-pin-story__main',
  rail: 'pk-content-pin-story__rail',
  nav: 'pk-content-pin-story__nav',
  track: 'pk-content-pin-story__track',
  fill: 'pk-content-pin-story__fill',
  dot: 'pk-content-pin-story__dot',
  pip: 'pk-content-pin-story__pip',
  hidden: 'pk-content-pin-story__hidden',
  list: 'pk-content-pin-story__list',
  item: 'pk-content-pin-story__item',
  title: 'pk-content-pin-story__title',
  text: 'pk-content-pin-story__text',
  points: 'pk-content-pin-story__points',
  point: 'pk-content-pin-story__point',
  glyph: 'pk-content-pin-story__glyph',
  ring: 'pk-content-pin-story__ring',
  tick: 'pk-content-pin-story__tick',
  side: 'pk-content-pin-story__side',
  stick: 'pk-content-pin-story__stick',
  frame: 'pk-content-pin-story__frame',
  inline: 'pk-content-pin-story__inline',
  panel: 'pk-content-pin-story__panel',
  media: 'pk-content-pin-story__media',
  img: 'pk-content-pin-story__img',
  scene: 'pk-content-pin-story__scene',
  rows: 'pk-content-pin-story__rows',
  row: 'pk-content-pin-story__row',
  avatar: 'pk-content-pin-story__avatar',
  bar: 'pk-content-pin-story__bar',
  level: 'pk-content-pin-story__level',
  chart: 'pk-content-pin-story__chart',
  col: 'pk-content-pin-story__col',
  pair: 'pk-content-pin-story__pair',
  card: 'pk-content-pin-story__card',
  wire: 'pk-content-pin-story__wire',
  spark: 'pk-content-pin-story__spark',
  tasks: 'pk-content-pin-story__tasks',
  task: 'pk-content-pin-story__task',
  box: 'pk-content-pin-story__box',
  pop: 'pk-content-pin-story__pop',
  mark: 'pk-content-pin-story__mark',
  line: 'pk-content-pin-story__line',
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
  eyebrow = 'How it comes together',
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
