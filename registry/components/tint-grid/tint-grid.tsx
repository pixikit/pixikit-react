'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type ChromaItem = { image: string; title?: string; subtitle?: string; accent?: string; url?: string };

export type TintGridProps = {
  /** The cards. Each takes image, title, subtitle, accent and url; with a url the whole card is a link. */
  items?: ChromaItem[];
  /** Reveals color in a soft spotlight that follows the cursor, or one whole card at a time on hover. */
  reveal?: 'spotlight' | 'card';
  /** The most columns the grid shows. */
  columns?: number;
  /** The narrowest a card can get, in pixels; the grid drops columns to keep cards this wide. */
  minCardWidth?: number;
  /** Space between cards, in pixels. */
  gap?: number;
  /** Size of the color spotlight, in pixels. */
  radius?: number;
  /** How gradually the spotlight fades at its edge, from 0 for a crisp circle to 1 for a soft glow. */
  softness?: number;
  /** How smoothly the spotlight trails the cursor; 0 follows it exactly. */
  damping?: number;
  /** How long the colors take to fade back after the cursor leaves, in seconds. */
  fadeOut?: number;
  /** How much color is drained outside the spotlight, from 0 to 1. */
  grayscale?: number;
  /** How much the images darken outside the spotlight. */
  dim?: number;
  /** Strength of each card's accent color glowing up from the bottom as it is revealed. */
  glow?: number;
  /** Strength of each card's border lighting up in its accent color near the cursor. */
  borderGlow?: number;
  /** Aspect ratio of the images, as a CSS aspect-ratio value. */
  aspectRatio?: string;
  /** Corner radius of the cards, in pixels. */
  cardRadius?: number;
  /** Shows the title and subtitle under each image. */
  showInfo?: boolean;
  /** Wraps the grid in a frosted panel. */
  frame?: boolean;
  /** Color theme of the cards. */
  theme?: 'dark' | 'light';
  className?: string;
};

const scene = (i: number, night: boolean) => {
  const h = (i * 67 + 205) % 360;
  const l = night ? 0.45 : 1;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h} 75% ${56 * l}%)"/><stop offset=".65" stop-color="hsl(${(h + 45) % 360} 85% ${76 * l}%)"/><stop offset="1" stop-color="hsl(${(h + 80) % 360} 90% ${82 * l}%)"/></linearGradient></defs><rect width="900" height="600" fill="url(#s)"/><circle cx="${620 - (i % 3) * 190}" cy="${170 + (i % 2) * 40}" r="${night ? 34 : 58}" fill="#fff" fill-opacity=".85"/><path d="M0 400Q220 300 450 380T900 340V600H0Z" fill="hsl(${(h + 25) % 360} 50% ${44 * l}%)"/><path d="M0 470Q260 380 520 450T900 420V600H0Z" fill="hsl(${(h + 12) % 360} 55% ${31 * l}%)"/><path d="M0 540Q300 470 560 525T900 505V600H0Z" fill="hsl(${h} 60% ${19 * l}%)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const DEFAULT_ITEMS: ChromaItem[] = [
  { title: 'Canola Field', subtitle: 'Midday', accent: '#facc15' },
  { title: 'The Pier', subtitle: 'Clear sky', accent: '#38bdf8' },
  { title: 'Open Sky', subtitle: 'Golden hour', accent: '#fb923c' },
  { title: 'Canola Field', subtitle: 'Moonrise', accent: '#818cf8' },
  { title: 'The Pier', subtitle: 'Dusk', accent: '#f472b6' },
  { title: 'Open Sky', subtitle: 'Blue hour', accent: '#6366f1' },
].map((item, i) => ({ ...item, image: scene(i % 3, i > 2) }));

const THEME = {
  dark: { '--cg-card': '#221f2b', '--cg-card2': '#1a1822', '--cg-line': 'rgb(255 255 255 / 0.1)', '--cg-fg': '#f5f4f8', '--cg-dim': 'rgb(245 244 248 / 0.55)', '--cg-frame': 'rgb(255 255 255 / 0.05)' },
  light: { '--cg-card': '#ffffff', '--cg-card2': '#f3f2f6', '--cg-line': 'rgb(20 16 30 / 0.12)', '--cg-fg': '#17151f', '--cg-dim': 'rgb(23 21 31 / 0.6)', '--cg-frame': 'rgb(20 16 30 / 0.04)' },
};

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A grid of image cards drained of color: a spotlight that trails the cursor brings the color back and lights each card's border and glow in its accent. */
export function TintGrid({
  items = DEFAULT_ITEMS,
  reveal = 'spotlight',
  columns = 3,
  minCardWidth = 180,
  gap = 12,
  radius = 260,
  softness = 0.6,
  damping = 0.45,
  fadeOut = 0.6,
  grayscale = 1,
  dim = 0.12,
  glow = 0.5,
  borderGlow = 1,
  aspectRatio = '3 / 2',
  cardRadius = 22,
  showInfo = true,
  frame = false,
  theme = 'dark',
  className,
}: TintGridProps) {
  const root = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLElement | null)[]>([]);
  const cfg = useRef({ damping, fadeOut, reveal });

  useEffect(() => {
    cfg.current = { damping, fadeOut, reveal };
  });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const s = { x: 0, y: 0, tx: 0, ty: 0, on: 0, inside: false, hover: -1, raf: 0, last: 0, placed: false };

    const still = calm();
    const paint = () => {
      const each = cfg.current.reveal === 'card';
      for (let i = 0; i < cards.current.length; i++) {
        const card = cards.current[i];
        if (!card) continue;
        card.style.setProperty('--mx', `${(s.x - card.offsetLeft).toFixed(1)}px`);
        card.style.setProperty('--my', `${(s.y - card.offsetTop).toFixed(1)}px`);
        card.style.setProperty('--on', each ? (s.hover === i ? '1' : '0') : s.on.toFixed(3));
      }
    };
    const frameLoop = (t: number) => {
      const dt = Math.min(0.05, (t - s.last) / 1000 || 0.016);
      s.last = t;
      const k = still || cfg.current.damping <= 0 ? 1 : 1 - Math.exp(-dt / (0.02 + cfg.current.damping * 0.22));
      s.x += (s.tx - s.x) * k;
      s.y += (s.ty - s.y) * k;
      const rate = still ? 1 : dt / Math.max(0.05, s.inside ? 0.2 : cfg.current.fadeOut);
      s.on = Math.min(1, Math.max(0, s.on + (s.inside ? rate : -rate)));
      paint();
      const settled = Math.abs(s.tx - s.x) < 0.2 && Math.abs(s.ty - s.y) < 0.2 && (s.inside ? s.on >= 1 : s.on <= 0);
      s.raf = settled ? 0 : requestAnimationFrame(frameLoop);
    };
    const wake = () => {
      if (s.raf) return;
      s.last = performance.now();
      s.raf = requestAnimationFrame(frameLoop);
    };
    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const ratio = el.offsetWidth ? rect.width / el.offsetWidth : 1;
      s.tx = (e.clientX - rect.left) / ratio;
      s.ty = (e.clientY - rect.top) / ratio;
      s.inside = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
      if (!s.placed) {
        s.placed = true;
        s.x = s.tx;
        s.y = s.ty;
      }
      s.hover = -1;
      if (s.inside) {
        for (let i = 0; i < cards.current.length; i++) {
          const c = cards.current[i];
          if (c && s.tx >= c.offsetLeft && s.tx <= c.offsetLeft + c.offsetWidth && s.ty >= c.offsetTop && s.ty <= c.offsetTop + c.offsetHeight) s.hover = i;
        }
      }
      wake();
    };
    const onLeave = () => {
      s.inside = false;
      s.hover = -1;
      wake();
    };
    paint();
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(s.raf);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  const soft = Math.min(1, Math.max(0, softness));
  const spot =
    reveal === 'card'
      ? 'linear-gradient(#000, #000)'
      : `radial-gradient(circle ${radius}px at var(--mx) var(--my), #000 ${Math.round((1 - soft) * 100)}%, transparent 100%)`;

  const inner = spot.replace('var(--mx) var(--my)', 'calc(var(--mx) - 8px) calc(var(--my) - 8px)');

  return (
    <div
      className={cn('w-full', className)}
      style={
        {
          padding: frame ? 12 : 0,
          borderRadius: cardRadius + 12,
          background: frame ? 'var(--cg-frame)' : undefined,
          boxShadow: frame ? 'inset 0 0 0 1px var(--cg-line)' : undefined,
          backdropFilter: frame ? 'blur(18px)' : undefined,
          ...(THEME[theme] as CSSProperties),
        } as CSSProperties
      }
    >
      <div
        ref={root}
        data-slot="tint-grid"
        className={'relative grid w-full'}
        style={{
          gap,
          gridTemplateColumns: `repeat(auto-fill, minmax(max(${minCardWidth}px, calc((100% - ${(Math.max(1, columns) - 1) * gap}px) / ${Math.max(1, columns)})), 1fr))`,
        }}
      >
        {items.map((item, i) => {
          const Tag = item.url ? 'a' : 'article';
          const accent = item.accent ?? 'var(--cg-fg)';
          return (
            <Tag
              key={i}
              ref={(node: HTMLElement | null) => {
                cards.current[i] = node;
              }}
              href={item.url}
              className={'relative flex flex-col gap-2.5 bg-[linear-gradient(to_bottom,var(--cg-card),var(--cg-card2))] p-2 text-[var(--cg-fg)] no-underline outline-none focus-visible:ring-2 focus-visible:ring-[var(--cg-fg)]'}
              style={{ borderRadius: cardRadius, boxShadow: 'inset 0 0 0 1px var(--cg-line)', '--accent': accent } as CSSProperties}
            >
              <span
                aria-hidden
                className={'pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,var(--accent),transparent_62%)]'}
                style={{ borderRadius: cardRadius, opacity: `calc(var(--on, 0) * ${glow * 0.5})`, maskImage: spot, WebkitMaskImage: spot }}
              />
              <span className={'relative block overflow-hidden'} style={{ aspectRatio, borderRadius: Math.max(0, cardRadius - 8) }}>
                <img
                  src={item.image}
                  alt={showInfo ? '' : (item.title ?? '')}
                  draggable={false}
                  className={'absolute inset-0 size-full object-cover motion-reduce:!transition-none'}
                  style={{ filter: `grayscale(${grayscale}) brightness(${1 - dim})` }}
                />
                <img
                  src={item.image}
                  alt=""
                  aria-hidden
                  draggable={false}
                  className={'absolute inset-0 size-full object-cover motion-reduce:!transition-none'}
                  style={{
                    opacity: 'var(--on, 0)',
                    maskImage: inner,
                    WebkitMaskImage: inner,
                    transition: reveal === 'card' ? `opacity ${fadeOut}s ease` : undefined,
                  }}
                />
              </span>
              {showInfo && (item.title || item.subtitle) && (
                <span className={'relative flex flex-col gap-0.5 px-1.5 pb-1.5'}>
                  {item.title && <span className={'text-sm font-semibold leading-tight'}>{item.title}</span>}
                  {item.subtitle && <span className={'text-xs leading-tight text-[var(--cg-dim)]'}>{item.subtitle}</span>}
                </span>
              )}
              <span
                aria-hidden
                className={'pointer-events-none absolute inset-0 [mask-composite:exclude] [mask:linear-gradient(#000_0_0)_content-box,linear-gradient(#000_0_0)] motion-reduce:!transition-none'}
                style={{
                  borderRadius: cardRadius,
                  padding: 1.5,
                  opacity: `calc(var(--on, 0) * ${borderGlow})`,
                  background:
                    reveal === 'card'
                      ? 'var(--accent)'
                      : `radial-gradient(circle ${Math.round(radius * 0.9)}px at var(--mx) var(--my), var(--accent), transparent 100%)`,
                  transition: reveal === 'card' ? `opacity ${fadeOut}s ease` : undefined,
                }}
              />
            </Tag>
          );
        })}
      </div>
    </div>
  );
}
