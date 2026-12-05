'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type FocusEvent, type PointerEvent, type ReactNode } from 'react';

/** The drawings built into the grid. */
export type SceneGridSceneName = 'inbox' | 'meter' | 'cursors' | 'toggles' | 'timeline';
import './scene-grid.css';

export type SceneGridTile = {
  /** The tile's heading. */
  title: string;
  /** One line under the heading. */
  description?: string;
  /** A built-in drawing for the scene area. */
  scene?: SceneGridSceneName;
  /** Your own scene; wins over `scene`. */
  art?: ReactNode;
  /** Makes the whole tile a link. */
  href?: string;
};

export type SceneGridProps = {
  /** The small label above the title. Leave empty for none. */
  eyebrow?: string;
  /** The heading above the grid. Leave empty for none. */
  title?: string;
  /** The line under the heading. Leave empty for none. */
  description?: string;
  /** Where the heading block sits. */
  align?: 'start' | 'center';
  /** The tiles, in reading order. Three to nine lay out best. */
  tiles?: SceneGridTile[];
  /** `spotlight` makes the first tile big, `mosaic` varies the widths, `columns` keeps three equal columns. */
  layout?: 'spotlight' | 'mosaic' | 'columns';
  /** Puts the big tile of `spotlight` on the right. */
  flip?: boolean;
  /** The space between tiles, in px. */
  gap?: number;
  /** Turns the pointer light and the hover beat of the scenes on or off. */
  interactive?: boolean;
  className?: string;
};

const S = {
  root: 'pk-.-scene-grid',
  inner: 'pk-.-scene-grid__inner',
  head: 'pk-.-scene-grid__head',
  eyebrow: 'pk-.-scene-grid__eyebrow',
  title: 'pk-.-scene-grid__title',
  desc: 'pk-.-scene-grid__desc',
  grid: 'pk-.-scene-grid__grid',
  tile: 'pk-.-scene-grid__tile',
  card: 'pk-.-scene-grid__card',
  glow: 'pk-.-scene-grid__glow',
  scene: 'pk-.-scene-grid__scene',
  dots: 'pk-.-scene-grid__dots',
  stage: 'pk-.-scene-grid__stage',
  art: 'pk-.-scene-grid__art',
  body: 'pk-.-scene-grid__body',
  name: 'pk-.-scene-grid__name',
  link: 'pk-.-scene-grid__link',
  arrow: 'pk-.-scene-grid__arrow',
  text: 'pk-.-scene-grid__text',
  list: 'pk-.-scene-grid__list',
  msg: 'pk-.-scene-grid__msg',
  avatar: 'pk-.-scene-grid__avatar',
  mtext: 'pk-.-scene-grid__mtext',
  mwho: 'pk-.-scene-grid__mwho',
  msub: 'pk-.-scene-grid__msub',
  tick: 'pk-.-scene-grid__tick',
  draw: 'pk-.-scene-grid__draw',
  gauge: 'pk-.-scene-grid__gauge',
  arc: 'pk-.-scene-grid__arc',
  groove: 'pk-.-scene-grid__groove',
  value: 'pk-.-scene-grid__value',
  num: 'pk-.-scene-grid__num',
  cap: 'pk-.-scene-grid__cap',
  doc: 'pk-.-scene-grid__doc',
  ln: 'pk-.-scene-grid__ln',
  ptr: 'pk-.-scene-grid__ptr',
  cursor: 'pk-.-scene-grid__cursor',
  pill: 'pk-.-scene-grid__pill',
  bubble: 'pk-.-scene-grid__bubble',
  rows: 'pk-.-scene-grid__rows',
  row: 'pk-.-scene-grid__row',
  label: 'pk-.-scene-grid__label',
  sw: 'pk-.-scene-grid__sw',
  knob: 'pk-.-scene-grid__knob',
  rail: 'pk-.-scene-grid__rail',
  bar: 'pk-.-scene-grid__bar',
  node: 'pk-.-scene-grid__node',
  legend: 'pk-.-scene-grid__legend',
};

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const QUERY = '(prefers-reduced-motion: reduce)';

function subscribeCalm(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

const useCalm = () => useSyncExternalStore(subscribeCalm, () => window.matchMedia(QUERY).matches, () => false);

/** Counts up every `ms` while `run` is true. */
function useTick(run: boolean, ms: number) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!run) return;
    const id = window.setInterval(() => setCount((v) => v + 1), ms);
    return () => window.clearInterval(id);
  }, [run, ms]);
  return count;
}

/** True from the first time `flag` is true. */
function useEver(flag: boolean) {
  const [ever, setEver] = useState(false);
  useEffect(() => {
    if (!flag || ever) return;
    const frame = requestAnimationFrame(() => setEver(true));
    return () => cancelAnimationFrame(frame);
  }, [flag, ever]);
  return ever;
}

/** Eases a number toward `target`. */
function useCountTo(target: number, instant: boolean) {
  const [value, setValue] = useState(0);
  const at = useRef(0);
  useEffect(() => {
    const from = at.current;
    let start = 0;
    let frame = 0;
    const step = (now: number) => {
      if (!start) start = now;
      const t = instant ? 1 : Math.min(1, (now - start) / 900);
      at.current = from + (target - from) * (1 - Math.pow(1 - t, 3));
      setValue(at.current);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, instant]);
  return value;
}

type SceneProps = {
  /** `idle` loops, `active` is the hover beat, `done` is the still finished state. */
  mode: 'idle' | 'active' | 'done';
  live: boolean;
};

const MAIL = [
  { who: 'Ines Varga', sub: 'Invoice 2041 approved' },
  { who: 'Theo Marsh', sub: 'New comment on Launch plan' },
  { who: 'Ada Lindqvist', sub: 'Weekly report is ready' },
  { who: 'Kofi Mensah', sub: 'Can you review this?' },
  { who: 'Lena Brandt', sub: 'Shared a file with you' },
];

function Msg({ id, pos, done, fresh }: { id: number; pos: number; done: boolean; fresh: boolean }) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!fresh) return;
    row.current?.animate([{ opacity: 0, translate: '0 -1.2em' }, { opacity: 1, translate: '0 0' }], { duration: 450, easing: EASE });
  }, [fresh]);
  const mail = MAIL[id % MAIL.length];
  return (
    <div ref={row} data-pos={pos} data-done={done} className={S.msg} style={{ ['--p' as string]: pos }}>
      <span className={S.avatar}>{mail.who[0]}</span>
      <span className={S.mtext}>
        <span className={S.mwho}>{mail.who}</span>
        <span className={S.msub}>{mail.sub}</span>
      </span>
      <svg viewBox="0 0 24 24" data-done={done} className={S.tick}>
        <path d="M7 12.5 10.5 16 17 8.5" pathLength={1} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" data-done={done} className={S.draw} />
      </svg>
    </div>
  );
}

function InboxScene({ mode, live }: SceneProps) {
  const n = useTick(live && mode === 'idle', 2600) + 3;
  return (
    <div className={S.list}>
      {[0, 1, 2, 3].map((pos) => (
        <Msg key={n - pos} id={n - pos} pos={pos} done={pos === 0 && mode !== 'idle'} fresh={n - pos > 3 && pos === 0 && mode !== 'done'} />
      ))}
    </div>
  );
}

function MeterScene({ mode, live }: SceneProps) {
  const n = useTick(live && mode === 'idle', 2400);
  const started = useEver(live);
  const target = mode !== 'idle' ? 100 : started ? (n % 2 ? 91 : 74) : 0;
  const shown = useCountTo(target, mode === 'done');
  return (
    <div className={S.gauge}>
      <svg viewBox="0 0 120 70" aria-hidden="true" className={S.arc}>
        <path d="M14 62A46 46 0 0 1 106 62" pathLength={100} strokeWidth={9} strokeLinecap="round" className={S.groove} />
        <path d="M14 62A46 46 0 0 1 106 62" pathLength={100} strokeWidth={9} strokeLinecap="round" strokeDasharray="100" strokeDashoffset={100 - shown} className={S.value} />
      </svg>
      <span className={S.num}>{Math.round(shown)}%</span>
      <span data-done={mode !== 'idle'} className={S.cap}>
        {mode !== 'idle' ? 'All checks pass' : 'Checks passing'}
      </span>
    </div>
  );
}

const DOC_LINES = [38, 92, 78, 86, 54];
const PEN = [[1, 60], [3, 34], [2, 74], [4, 48]];
const PAL = [[3, 28], [1, 70], [4, 44], [2, 82]];

function CursorsScene({ mode, live }: SceneProps) {
  const n = useTick(live && mode === 'idle', 2200);
  const together = mode !== 'idle';
  const a = together ? [2, 62] : PEN[n % 4];
  const b = together ? [2, 22] : PAL[n % 4];
  const mark = (name: string, who: number[], color: string) => (
    <span className={S.ptr} style={{ left: `${who[1]}%`, top: `calc(1em + ${who[0]} * 1.6em)`, ['--c' as string]: color }}>
      <svg viewBox="0 0 16 16" aria-hidden="true" className={S.cursor}>
        <path d="M2.5 1.5 13 7l-4.6 1.4L6.6 13z" fill="currentColor" />
      </svg>
      <span className={S.pill}>{name}</span>
    </span>
  );
  return (
    <div className={S.doc}>
      {DOC_LINES.map((w, i) => (
        <span key={i} data-head={i === 0} data-sel={a[0] === i} className={S.ln} style={{ width: `${w}%` }} />
      ))}
      {mark('Mira', a, 'var(--primary)')}
      {mark('Jonas', b, 'var(--info, oklch(0.6 0.15 250))')}
      <span data-show={together} className={S.bubble} style={{ top: 'calc(1em + 2 * 1.6em - 2.4em)' }}>
        Looks good
      </span>
    </div>
  );
}

const SETTINGS = ['Email digest', 'Auto-assign', 'Weekly report'];

function TogglesScene({ mode, live }: SceneProps) {
  const n = useTick(live && mode === 'idle', 800) % 6;
  return (
    <div className={S.rows}>
      {SETTINGS.map((label, i) => {
        const on = mode !== 'idle' || i < n;
        return (
          <div key={label} className={S.row}>
            <span className={S.label}>{label}</span>
            <span data-on={on} className={S.sw} style={{ transitionDelay: mode === 'active' ? `${i * 90}ms` : '0ms' }}>
              <span data-on={on} className={S.knob} style={{ transitionDelay: mode === 'active' ? `${i * 90}ms` : '0ms' }} />
            </span>
          </div>
        );
      })}
    </div>
  );
}

const STEPS = ['Draft', 'Review', 'Approve', 'Ship'];

function TimelineScene({ mode, live }: SceneProps) {
  const n = useTick(live && mode === 'idle', 1100) % 7;
  const at = mode !== 'idle' ? 3 : Math.min(n, 3);
  const fast = mode === 'active';
  return (
    <div className={S.rail}>
      <span data-fast={fast} className={S.bar} style={{ width: `${(at / 3) * 100}%` }} />
      {STEPS.map((step, i) => {
        const reached = i <= at;
        return (
          <span key={step} data-reached={reached} className={S.node} style={{ left: `${(i / 3) * 100}%`, transitionDelay: reached && !fast && mode !== 'done' ? '450ms' : '0ms' }}>
            {i === 3 && (
              <svg viewBox="0 0 24 24" aria-hidden="true" width="100%" height="100%">
                <path d="M7 12.5 10.5 16 17 8.5" pathLength={1} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" data-done={mode !== 'idle'} className={S.draw} />
              </svg>
            )}
            <span data-reached={reached} className={S.legend}>
              {step}
            </span>
          </span>
        );
      })}
    </div>
  );
}

const SCENES: Record<SceneGridSceneName, (props: SceneProps) => ReactNode> = {
  inbox: InboxScene,
  meter: MeterScene,
  cursors: CursorsScene,
  toggles: TogglesScene,
  timeline: TimelineScene,
};

const DEFAULT_TILES: SceneGridTile[] = [
  { title: 'One inbox for every request', description: 'Mail, forms and chat land in a single queue.', scene: 'inbox' },
  { title: 'Checks that run themselves', description: 'Know the state of every service at a glance.', scene: 'meter' },
  { title: 'Edit together, live', description: 'See who is where, and talk in the margin.', scene: 'cursors' },
  { title: 'Settings per team', description: 'Switch a feature on for one team at a time.', scene: 'toggles' },
  { title: 'Releases you can follow', description: 'Every change moves along a clear path to done.', scene: 'timeline' },
];

type Cell = { cs: number; c: number; rs: number; r: number; tall: boolean };

/** Splits `count` tiles into rows of at most three, as even as possible. */
function balance(count: number) {
  const rows = Math.ceil(count / 3);
  return Array.from({ length: rows }, (_, i) => Math.floor(count / rows) + (i < count % rows ? 1 : 0));
}

const MOSAIC = [[2, 4], [4, 2], [3, 3]];

/** Places every tile on a six column grid with no holes. */
function plan(layout: NonNullable<SceneGridProps['layout']>, count: number, flip: boolean): Cell[] {
  const cells: Cell[] = [];
  const row = (spans: number[], rs: number, tallMiddle = false) => {
    let cs = 1;
    spans.forEach((c, i) => {
      cells.push({ cs, c, rs, r: 1, tall: tallMiddle && spans.length === 3 && i === 1 });
      cs += c;
    });
  };
  if (layout === 'spotlight' && count >= 3) {
    cells.push({ cs: flip ? 3 : 1, c: 4, rs: 1, r: 2, tall: false });
    cells.push({ cs: flip ? 1 : 5, c: 2, rs: 1, r: 1, tall: false });
    cells.push({ cs: flip ? 1 : 5, c: 2, rs: 2, r: 1, tall: false });
    let rs = 3;
    for (const size of balance(count - 3)) row(Array(size).fill(6 / size), rs++);
    return cells;
  }
  let left = count;
  let rs = 1;
  while (left > 0) {
    if (layout === 'mosaic') {
      const pattern = MOSAIC[(rs - 1) % MOSAIC.length];
      const spans = left >= pattern.length ? pattern : [6];
      row(spans, rs++);
      left -= spans.length;
    } else {
      const size = Math.min(3, left);
      row(Array(size).fill(6 / size), rs++, true);
      left -= size;
    }
  }
  return cells;
}

function Tile({ tile, cell, index, count, shown, live, interactive, calm }: { tile: SceneGridTile; cell: Cell; index: number; count: number; shown: boolean; live: boolean; interactive: boolean; calm: boolean }) {
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const hot = hover || focus;
  const active = interactive && hot;
  const mode = calm ? 'done' : active ? 'active' : 'idle';
  const Scene = tile.scene ? SCENES[tile.scene] : null;
  const wide = index === 0 || (index === count - 1 && (count - 1) % 2 === 1);

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--x', `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty('--y', `${event.clientY - rect.top}px`);
  };
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocus(false);
  };

  return (
    <li
      data-seen={shown}
      className={S.tile}
      style={{
        transitionDelay: shown && !calm ? `${index * 70}ms` : '0ms',
        ['--sg-cs' as string]: cell.cs,
        ['--sg-c' as string]: cell.c,
        ['--sg-rs' as string]: cell.rs,
        ['--sg-r' as string]: cell.r,
        ['--sg-m' as string]: wide ? 2 : 1,
      }}
    >
      <div
        data-hot={hot}
        data-active={active}
        onPointerEnter={() => setHover(true)}
        onPointerLeave={() => setHover(false)}
        onPointerMove={onMove}
        onFocus={() => setFocus(true)}
        onBlur={onBlur}
        className={S.card}
      >
        <span aria-hidden="true" data-active={active} className={S.glow} />
        <div data-tall={cell.tall} className={S.scene}>
          <span aria-hidden="true" className={S.dots} />
          {tile.art != null ? (
            <div className={S.art}>{tile.art}</div>
          ) : (
            Scene && (
              <div aria-hidden="true" className={S.stage}>
                <Scene mode={mode} live={live} />
              </div>
            )
          )}
        </div>
        <div className={S.body}>
          <h3 className={S.name}>
            {tile.href ? (
              <a href={tile.href} className={S.link}>
                {tile.title}
              </a>
            ) : (
              tile.title
            )}
            {tile.href && (
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-show={hot} className={S.arrow}>
                <path d="M3.5 8h9M8.5 4l4 4-4 4" />
              </svg>
            )}
          </h3>
          {tile.description && <p className={S.text}>{tile.description}</p>}
        </div>
      </div>
    </li>
  );
}

/** A feature section of uneven tiles, each with a scene that idles in a loop and plays a short beat on hover. */
export function SceneGrid({
  eyebrow = 'Platform',
  title = 'Everything your team ships with',
  description,
  align = 'start',
  tiles = DEFAULT_TILES,
  layout = 'spotlight',
  flip = false,
  gap = 16,
  interactive = true,
  className,
}: SceneGridProps) {
  const calm = useCalm();
  const root = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [inView, setInView] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setSeen(true);
      },
      { threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onChange = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  const cells = plan(layout, tiles.length, flip);
  const shown = seen || calm;
  const live = inView && visible && !calm;

  return (
    <section ref={root} data-slot="bento-scene-grid" className={[S.root, className].filter(Boolean).join(' ')}>
      <div className={S.inner}>
        {(eyebrow || title || description) && (
          <header data-align={align} className={S.head}>
            {eyebrow && <p className={S.eyebrow}>{eyebrow}</p>}
            {title && <h2 className={S.title}>{title}</h2>}
            {description && <p className={S.desc}>{description}</p>}
          </header>
        )}
        <ul className={S.grid} style={{ gap }}>
          {tiles.map((tile, i) => (
            <Tile key={i} tile={tile} cell={cells[i]} index={i} count={tiles.length} shown={shown} live={live} interactive={interactive} calm={calm} />
          ))}
        </ul>
      </div>
    </section>
  );
}
