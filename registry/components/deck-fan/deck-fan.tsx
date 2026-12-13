'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type DeckFanCard = { src: string; alt: string; id?: string };

export type DeckFanProps = {
  /** Images laid out along the arc, left to right. Each entry takes src, alt and an optional id. */
  cards?: DeckFanCard[];
  /** Width of a single card in pixels. */
  cardWidth?: number;
  /** Height of a single card in pixels. */
  cardHeight?: number;
  /** Corner radius of a card in pixels. */
  cardRadius?: number;
  /** Radius of the invisible circle the cards hang from. Larger values flatten the fan. */
  radius?: number;
  /** Total angle the fan covers, in degrees. */
  arc?: number;
  /** Frame colour behind each image. */
  cardColor?: string;
  /** Padding between the frame edge and the image, in pixels. */
  cardPadding?: number;
  /** Hairline border drawn around each card. */
  borderColor?: string;
  /** Drop shadow strength. Set to 0 to remove it. */
  shadow?: number;
  /** How far a hovered card slides outward along its own axis, in pixels. */
  lift?: number;
  /** Degrees the nearest neighbour is pushed aside on hover. */
  push?: number;
  /** How many neighbours on each side react to a hover. */
  pushReach?: number;
  /** Opacity applied to the cards that are not hovered. */
  restOpacity?: number;
  /** Spring stiffness of the fan and hover motion. */
  stiffness?: number;
  /** Spring damping of the fan and hover motion. */
  damping?: number;
  /** Spring mass of the fan and hover motion. */
  mass?: number;
  /** Delay between one card and the next when the fan opens, in seconds. */
  stagger?: number;
  /** Scales the whole fan down to fit its container. */
  fit?: boolean;
  /** Largest scale the fit may apply. */
  maxScale?: number;
  /** Enable pointer and keyboard interaction. */
  interactive?: boolean;
  className?: string;
  style?: CSSProperties;
};

const scene = (i: number) => {
  const h = (i * 47 + 205) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 336 504" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h} 70% 62%)"/><stop offset="1" stop-color="hsl(${(h + 40) % 360} 80% 84%)"/></linearGradient></defs><rect width="336" height="504" fill="url(#g)"/><circle cx="${90 + (i % 3) * 80}" cy="120" r="34" fill="#fff" fill-opacity=".8"/><rect x="${40 + (i % 4) * 14}" y="230" width="90" height="274" fill="hsl(${h} 38% 30%)"/><rect x="150" y="290" width="70" height="214" fill="hsl(${(h + 20) % 360} 40% 22%)"/><rect x="232" y="260" width="74" height="244" fill="hsl(${h} 44% 38%)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};
const DEFAULT_CARDS: DeckFanCard[] = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh'].map((name, i) => ({ src: scene(i), alt: `${name} card`, id: `card-${i}` }));

const S = {
  root: 'relative h-[360px] w-full touch-pan-y select-none overflow-visible',
  deck: 'absolute left-1/2 top-1/2 size-0',
  card: 'absolute box-border overflow-hidden border border-solid will-change-transform outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
  image: 'pointer-events-none block size-full max-w-none select-none object-cover',
};

type Spring = { x: number; v: number };
const rest = (s: Spring, to: number) => Math.abs(s.x - to) < 0.005 && Math.abs(s.v) < 0.005;

export function DeckFan({
  cards = DEFAULT_CARDS,
  cardWidth = 168,
  cardHeight = 252,
  cardRadius = 12,
  radius = 440,
  arc = 88,
  cardColor = '#ffffff',
  cardPadding = 0,
  borderColor = 'transparent',
  shadow = 0.28,
  lift = 26,
  push = 3.6,
  pushReach = 3,
  restOpacity = 1,
  stiffness = 150,
  damping = 16,
  mass = 1,
  stagger = 0.06,
  fit = true,
  maxScale = 1,
  interactive = true,
  className,
  style,
}: DeckFanProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const els = useRef<(HTMLDivElement | null)[]>([]);
  const [active, setActive] = useState(-1);
  const [size, setSize] = useState<[number, number]>([0, 0]);
  const n = cards.length;

  const thetas = cards.map((_, i) => (n > 1 ? -arc / 2 + (i * arc) / (n - 1) : 0));
  const geom = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    return { x: radius * Math.sin(a), y: radius * (1 - Math.cos(a)) };
  };
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  thetas.forEach((t) => {
    const g = geom(t);
    const a = (t * Math.PI) / 180;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const lx = (sx * cardWidth) / 2;
        const ly = (sy * cardHeight) / 2;
        const px = g.x + lx * Math.cos(a) - ly * Math.sin(a);
        const py = g.y + lx * Math.sin(a) + ly * Math.cos(a);
        minX = Math.min(minX, px);
        maxX = Math.max(maxX, px);
        minY = Math.min(minY, py);
        maxY = Math.max(maxY, py);
      }
    }
  });
  const bw = Math.max(1, maxX - minX);
  const bh = Math.max(1, maxY - minY);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const scale = fit && size[0] > 0 ? Math.min(maxScale, (size[0] * 0.94) / bw, (size[1] * 0.94) / bh) : 1;

  const cfg = { thetas, radius, cardWidth, cardHeight, lift, push, pushReach, restOpacity, stiffness, damping, mass, stagger, shadow, n };
  const cfgRef = useRef(cfg);
  const activeRef = useRef(-1);
  const kick = useRef<() => void>(() => {});
  useEffect(() => {
    cfgRef.current = cfg;
    kick.current();
  });

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => setSize([el.clientWidth, el.clientHeight]);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const off: Spring[] = [];
    const lf: Spring[] = [];
    const op: Spring[] = [];
    let raf = 0;
    let last = 0;
    let clock = 0;
    let seen = false;
    let inited = false;

    const targets = (i: number, c: typeof cfgRef.current) => {
      const h = activeRef.current;
      if (h < 0) return { off: 0, lf: 0, op: 1 };
      const k = i - h;
      if (k === 0) return { off: 0, lf: c.lift, op: 1 };
      const a = Math.abs(k);
      const reach = Math.max(1, c.pushReach);
      const fall = a <= reach ? 1 - (a - 1) / reach : 0;
      return { off: Math.sign(k) * c.push * fall, lf: 0, op: c.restOpacity };
    };
    const startOf = (i: number, c: typeof cfgRef.current) => ({ off: c.thetas[0] - c.thetas[i], op: 0 });

    const render = () => {
      const c = cfgRef.current;
      for (let i = 0; i < c.n; i++) {
        const node = els.current[i];
        if (!node || !off[i]) continue;
        const deg = c.thetas[i] + off[i].x;
        const a = (deg * Math.PI) / 180;
        const px = c.radius * Math.sin(a) + Math.sin(a) * lf[i].x;
        const py = c.radius * (1 - Math.cos(a)) - Math.cos(a) * lf[i].x;
        node.style.transform = `translate(${px - c.cardWidth / 2}px, ${py - c.cardHeight / 2}px) rotate(${deg}deg)`;
        node.style.opacity = String(Math.max(0, Math.min(1, op[i].x)));
      }
    };

    const step = (now: number) => {
      raf = 0;
      const c = cfgRef.current;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      clock += dt;
      let moving = false;
      const sub = 4;
      const h = dt / sub;
      for (let i = 0; i < c.n; i++) {
        const wait = clock < i * c.stagger && !inited;
        const t = wait ? { ...startOf(i, c), lf: 0 } : targets(i, c);
        const pairs: [Spring, number][] = [[off[i], t.off], [lf[i], t.lf], [op[i], t.op]];
        for (const [s, to] of pairs) {
          if (still) {
            s.x = to;
            s.v = 0;
            continue;
          }
          for (let k = 0; k < sub; k++) {
            const acc = (-c.stiffness * (s.x - to) - c.damping * s.v) / Math.max(0.05, c.mass);
            s.v += acc * h;
            s.x += s.v * h;
          }
          if (!rest(s, to)) moving = true;
        }
        if (wait) moving = true;
      }
      render();
      if (clock > c.n * c.stagger + 0.01) inited = true;
      if (moving) raf = requestAnimationFrame(step);
    };
    const run = () => {
      if (raf || !seen) return;
      last = performance.now();
      raf = requestAnimationFrame(step);
    };

    const init = () => {
      const c = cfgRef.current;
      for (let i = 0; i < c.n; i++) {
        const s = startOf(i, c);
        off[i] = { x: still ? 0 : s.off, v: 0 };
        lf[i] = { x: 0, v: 0 };
        op[i] = { x: still ? 1 : s.op, v: 0 };
      }
      inited = still;
      render();
    };
    init();
    kick.current = () => {
      const c = cfgRef.current;
      while (off.length < c.n) {
        const i = off.length;
        const s = startOf(i, c);
        off.push({ x: s.off, v: 0 });
        lf.push({ x: 0, v: 0 });
        op.push({ x: 0, v: 0 });
      }
      run();
    };
    const io = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen) run();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      kick.current = () => {};
    };
  }, []);

  const set = (i: number) => {
    activeRef.current = i;
    setActive(i);
    kick.current();
  };
  const mid = (n - 1) / 2;
  const shade = Math.max(0, shadow);

  return (
    <div
      ref={rootRef}
      data-slot="deck-fan"
      role="group"
      aria-label="Fanned cards"
      className={cn(S.root, className)}
      style={style}
      onPointerLeave={(event) => {
        if (interactive && event.pointerType !== 'touch') set(-1);
      }}
      onPointerDown={(event) => {
        if (interactive && event.target === event.currentTarget) set(-1);
      }}
    >
      <div className={S.deck} style={{ transform: `scale(${scale}) translate(${-cx}px, ${-cy}px)` }}>
        {cards.map((card, i) => (
          <div
            key={card.id ?? `${card.src}-${i}`}
            ref={(node) => {
              els.current[i] = node;
            }}
            className={S.card}
            style={{
              width: cardWidth,
              height: cardHeight,
              borderRadius: cardRadius,
              padding: cardPadding,
              background: cardColor,
              borderColor,
              zIndex: active === i ? n + 1 : n - Math.round(Math.abs(i - mid)),
              opacity: 0,
              boxShadow: shade > 0 ? `0 ${12 * (0.5 + shade)}px ${26 * (0.5 + shade)}px -${6}px rgb(0 0 0 / ${shade}), 0 2px 6px rgb(0 0 0 / ${shade * 0.35})` : 'none',
            }}
            tabIndex={interactive ? 0 : undefined}
            onFocus={() => interactive && set(i)}
            onBlur={() => interactive && set(-1)}
            onPointerEnter={(event) => {
              if (interactive && event.pointerType !== 'touch') set(i);
            }}
            onPointerDown={(event) => {
              if (interactive && event.pointerType === 'touch') set(active === i ? -1 : i);
            }}
          >
            <img className={S.image} src={card.src} alt={card.alt} draggable={false} style={{ borderRadius: Math.max(0, cardRadius - cardPadding) }} />
          </div>
        ))}
      </div>
    </div>
  );
}
