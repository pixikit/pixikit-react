'use client';

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Tooltip } from '@/components/pixikit/tooltip';

export type LogoShuffleItem = {
  /** The company name, shown as the wordmark and in the tooltip. */
  name: string;
  /** A small mark drawn in currentColor, shown before the name. */
  mark?: ReactNode;
  /** Makes the cell a link. */
  href?: string;
};

export type LogoShuffleProps = {
  /** The line above the logos. Leave empty for none. */
  text?: string;
  /** The pool of logos. Cells swap through it. */
  logos?: LogoShuffleItem[];
  /** How many cells are visible. */
  cells?: number;
  /** Milliseconds between swaps. */
  interval?: number;
  /** How a cell swaps: the old logo rises out, the cell flips, or the logos cross-fade through a blur. */
  effect?: 'rise' | 'flip' | 'blur';
  /** `muted` shows logos in the muted colour and full strength on hover; `full` always uses full strength. */
  tone?: 'muted' | 'full';
  /** Draws 1px lines between cells in one bordered box. */
  dividers?: boolean;
  className?: string;
};

type Mode = 'wide' | 'mid' | 'narrow';
type Effect = NonNullable<LogoShuffleProps['effect']>;

const S = {
  root: '@container relative block w-full min-w-0 text-[color:var(--foreground)] [overflow-x:clip]',
  inner: 'mx-auto box-border flex w-full max-w-6xl flex-col items-center gap-6 px-4 py-14 @xl:px-6 @3xl:py-20',
  text: 'm-0 text-balance text-center text-sm font-medium text-[color:var(--muted-foreground)]',
  box: 'box-border grid w-full min-w-0 overflow-hidden data-[dividers=true]:gap-px data-[dividers=true]:rounded-xl data-[dividers=true]:border data-[dividers=true]:border-solid data-[dividers=true]:border-[var(--border)] data-[dividers=true]:bg-[var(--border)] data-[dividers=false]:gap-2',
  cell: 'relative h-20 min-w-0 bg-[var(--background)] text-[color:var(--muted-foreground)] transition-colors duration-200 [perspective:600px] data-[dividers=false]:bg-transparent data-[tone=full]:text-[color:var(--foreground)] data-[tone=muted]:hover:text-[color:var(--foreground)] data-[tone=muted]:focus-within:text-[color:var(--foreground)] @3xl:h-24 motion-reduce:transition-none',
  layer: 'absolute inset-0 box-border flex items-center justify-center gap-2 px-3 text-base font-semibold tracking-tight whitespace-nowrap text-[color:inherit] no-underline outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)]',
  mark: 'inline-flex shrink-0 items-center',
  word: 'min-w-0 truncate',
  hidden: 'sr-only',
};

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribeCalm(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

const useCalm = () => useSyncExternalStore(subscribeCalm, () => window.matchMedia(QUERY).matches, () => false);

const glyph = (...shapes: ReactNode[]) => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
    {shapes}
  </svg>
);

const DEFAULT_LOGOS: LogoShuffleItem[] = [
  { name: 'Lumora', mark: glyph(<circle key="a" cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="3" />, <circle key="b" cx="12" cy="12" r="2.5" />) },
  { name: 'Kestrel', mark: glyph(<path key="a" d="M3 20 12 4l9 16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />, <circle key="b" cx="12" cy="16" r="2" />) },
  { name: 'Brightpath', mark: glyph(<rect key="a" x="3" y="13" width="5" height="8" rx="1.5" />, <rect key="b" x="9.5" y="8" width="5" height="13" rx="1.5" />, <rect key="c" x="16" y="3" width="5" height="18" rx="1.5" />) },
  { name: 'Quillon', mark: glyph(<rect key="a" x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="3" />, <path key="b" d="m8 16 8-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />) },
  { name: 'Harborline', mark: glyph(<path key="a" d="M2 9q2.5-3 5 0t5 0 5 0 5 0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />, <path key="b" d="M2 16q2.5-3 5 0t5 0 5 0 5 0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />) },
  { name: 'Tessera', mark: glyph(<rect key="a" x="3" y="3" width="8" height="8" rx="2" />, <rect key="b" x="13" y="3" width="8" height="8" rx="4" />, <rect key="c" x="3" y="13" width="8" height="8" rx="4" />, <rect key="d" x="13" y="13" width="8" height="8" rx="2" />) },
  { name: 'Fernlight', mark: glyph(<path key="a" d="M6 19C6 10 11 5 20 4c0 9-5 15-14 15z" />, <path key="b" d="M3 21l7-7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />) },
  { name: 'Orbitly', mark: glyph(<circle key="a" cx="12" cy="12" r="4" />, <ellipse key="b" cx="12" cy="12" rx="10" ry="5" fill="none" stroke="currentColor" strokeWidth="2" transform="rotate(-30 12 12)" />) },
  { name: 'Cobaltrow', mark: glyph(<circle key="a" cx="5" cy="9" r="3" />, <circle key="b" cx="12" cy="9" r="3" />, <circle key="c" cx="19" cy="9" r="3" />, <rect key="d" x="3" y="16" width="18" height="3" rx="1.5" />) },
  { name: 'Mintwave', mark: glyph(<path key="a" d="M3 14a9 9 0 0 1 18 0z" />, <path key="b" d="M3 19q3-3 6 0t6 0 6 0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />) },
  { name: 'Alderly', mark: glyph(<path key="a" d="M12 3 21 12 12 21 3 12z" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />, <circle key="b" cx="12" cy="12" r="2.5" />) },
  { name: 'Sundial', mark: glyph(<circle key="a" cx="12" cy="15" r="5" />, <path key="b" d="M12 3v4M4 7l3 3M20 7l-3 3" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />) },
];

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const SEED = 0x2f6e2b1;

const LEAVE: Record<Effect, { frames: Keyframe[]; duration: number; delay: number }> = {
  rise: { frames: [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-70%)', opacity: 0 }], duration: 520, delay: 0 },
  flip: { frames: [{ transform: 'rotateX(0)', opacity: 1 }, { transform: 'rotateX(90deg)', opacity: 0 }], duration: 240, delay: 0 },
  blur: { frames: [{ filter: 'blur(0)', opacity: 1 }, { filter: 'blur(8px)', opacity: 0 }], duration: 520, delay: 0 },
};

const ENTER: Record<Effect, { frames: Keyframe[]; duration: number; delay: number }> = {
  rise: { frames: [{ transform: 'translateY(70%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], duration: 520, delay: 0 },
  flip: { frames: [{ transform: 'rotateX(-90deg)', opacity: 0 }, { transform: 'rotateX(0)', opacity: 1 }], duration: 240, delay: 240 },
  blur: { frames: [{ filter: 'blur(8px)', opacity: 0 }, { filter: 'blur(0)', opacity: 1 }], duration: 520, delay: 0 },
};

const fresh = (n: number) => Array.from({ length: n }, (_, i) => i);

function Face({ logo, face }: { logo: LogoShuffleItem; face: 'now' | 'was' }) {
  const body = (
    <>
      {logo.mark && <span className={S.mark}>{logo.mark}</span>}
      <span className={S.word}>{logo.name}</span>
    </>
  );
  if (face === 'now' && logo.href) {
    return (
      <a href={logo.href} aria-label={logo.name} data-face="now" className={S.layer}>
        {body}
      </a>
    );
  }
  return (
    <span data-face={face} aria-hidden={face === 'was' ? true : undefined} className={S.layer}>
      {body}
    </span>
  );
}

type Swap = { now: LogoShuffleItem; was: LogoShuffleItem | null; id: number };

function Cell({ logo, effect, tone, dividers }: { logo: LogoShuffleItem; effect: Effect; tone: 'muted' | 'full'; dividers: boolean }) {
  const cell = useRef<HTMLDivElement>(null);
  const [swap, setSwap] = useState<Swap>({ now: logo, was: null, id: 0 });
  if (swap.now !== logo) setSwap({ now: logo, was: swap.now, id: swap.id + 1 });

  const { id, was } = swap;
  useLayoutEffect(() => {
    const el = cell.current;
    if (!el || !was) return;
    const outgoing = el.querySelector('[data-face="was"]');
    const incoming = el.querySelector('[data-face="now"]');
    if (!outgoing || !incoming) return;
    const leave = LEAVE[effect];
    const enter = ENTER[effect];
    const out = outgoing.animate(leave.frames, { duration: leave.duration, delay: leave.delay, easing: EASE, fill: 'forwards' });
    const inn = incoming.animate(enter.frames, { duration: enter.duration, delay: enter.delay, easing: EASE, fill: 'backwards' });
    inn.onfinish = () => setSwap((s) => (s.id === id ? { ...s, was: null } : s));
    return () => {
      out.cancel();
      inn.cancel();
    };
  }, [id, was, effect]);

  return (
    <Tooltip content={swap.now.name} placement="bottom" delay={150}>
      <div ref={cell} data-tone={tone} data-dividers={dividers} aria-hidden={swap.now.href ? undefined : true} className={S.cell}>
        {swap.was && <Face logo={swap.was} face="was" />}
        <Face key={swap.id} logo={swap.now} face="now" />
      </div>
    </Tooltip>
  );
}

/** A logo cloud in a fixed grid where, every few seconds, one cell swaps its logo for another from the pool. */
export function LogoShuffle({
  text = 'Trusted by teams at',
  logos = DEFAULT_LOGOS,
  cells = 6,
  interval = 2200,
  effect = 'rise',
  tone = 'muted',
  dividers = true,
  className,
}: LogoShuffleProps) {
  const calm = useCalm();
  const root = useRef<HTMLElement>(null);
  const live = useRef<number[]>([]);
  const rng = useRef(SEED);
  const last = useRef(-1);
  const held = useRef({ hover: false, focus: false });
  const [mode, setMode] = useState<Mode>('wide');
  const [inView, setInView] = useState(false);

  const n = Math.max(1, Math.min(Math.round(cells), logos.length));
  const [slots, setSlots] = useState(() => fresh(n));
  if (slots.length !== n || slots.some((i) => i >= logos.length)) setSlots(fresh(n));

  const base = mode === 'wide' ? n : mode === 'mid' ? 3 : 2;
  const cols = Math.min(n, base);
  const shown = Math.floor(n / cols) * cols;

  useEffect(() => {
    live.current = slots;
  }, [slots]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width;
      setMode(w >= n * 128 + 48 ? 'wide' : w >= 420 ? 'mid' : 'narrow');
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [n]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.2 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const active = inView && !calm && logos.length > n && interval > 0;
  useEffect(() => {
    if (!active) return;
    const next = () => {
      rng.current = (Math.imul(rng.current, 1664525) + 1013904223) >>> 0;
      return rng.current >>> 8;
    };
    const timer = window.setInterval(() => {
      if (document.hidden || held.current.hover || held.current.focus) return;
      const cur = live.current;
      const cell = shown > 1 ? (last.current + 1 + (next() % (shown - 1))) % shown : 0;
      const pool = fresh(logos.length).filter((i) => !cur.includes(i));
      if (!pool.length) return;
      const out = cur.slice();
      out[cell] = pool[next() % pool.length];
      last.current = cell;
      live.current = out;
      setSlots(out);
    }, interval);
    return () => window.clearInterval(timer);
  }, [active, interval, logos.length, shown]);

  return (
    <section ref={root} data-slot="proof-logo-shuffle" className={[S.root, className].filter(Boolean).join(' ')}>
      <div className={S.inner}>
        {text && <p className={S.text}>{text}</p>}
        <div
          data-dividers={dividers}
          className={S.box}
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          onPointerEnter={() => {
            held.current.hover = true;
          }}
          onPointerLeave={() => {
            held.current.hover = false;
          }}
          onFocus={() => {
            held.current.focus = true;
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) held.current.focus = false;
          }}
        >
          {slots.slice(0, shown).map((slot, i) => (
            <Cell key={i} logo={logos[slot]} effect={effect} tone={tone} dividers={dividers} />
          ))}
        </div>
        <ul className={S.hidden}>
          {logos.map((logo) => (
            <li key={logo.name}>{logo.name}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
