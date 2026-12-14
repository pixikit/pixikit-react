'use client';

import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type TiltWallItem = { image: string; title?: string; href?: string };

export type TiltWallProps = {
  /** The tiles: an image, and optionally a title and a link. */
  items?: TiltWallItem[];
  /** Number of drifting columns. */
  columns?: number;
  /** Width of each tile, in pixels. */
  tileWidth?: number;
  /** Height of each tile, in pixels. */
  tileHeight?: number;
  /** Space between tiles and columns, in pixels. */
  gap?: number;
  /** Corner radius of each tile, in pixels. */
  radius?: number;
  /** Pitch of the wall, in degrees. */
  tilt?: number;
  /** Yaw of the wall, in degrees. */
  turn?: number;
  /** In-plane rotation of the wall, in degrees. */
  roll?: number;
  /** Perspective distance in pixels; smaller is more dramatic. */
  perspective?: number;
  /** How far the wall sits back from the viewer, in pixels. */
  depth?: number;
  /** Base drift speed, in pixels per second. */
  speed?: number;
  /** The main drift direction; columns alternate around it. */
  direction?: 'up' | 'down';
  /** How much column speeds differ from each other, from 0 to 1. */
  variance?: number;
  /** How strongly the wall tilts toward the pointer; 0 turns it off. */
  parallax?: number;
  /** Pauses the whole wall while the pointer is over it. */
  pauseOnHover?: boolean;
  /** How far a hovered tile lifts toward the viewer, in pixels. */
  lift?: number;
  /** Strength of the edge and depth dissolve, from 0 to 1. */
  fade?: number;
  /** Resting opacity of tiles that are not hovered, from 0 to 1. */
  dim?: number;
  /** Drains the color from resting tiles; hover restores it. */
  grayscale?: boolean;
  /** Tint laid over resting tiles, cleared on hover. */
  overlayColor?: string;
  /** Space between rows of tiles, in pixels; unset follows gap. */
  rowGap?: number;
  /** Space between columns, in pixels; unset follows gap. */
  columnGap?: number;
  /** Tiles in each column before it repeats; 0 picks the number from the items. */
  tilesPerColumn?: number;
  /** Moves the wall sideways in its frame, in pixels. */
  offsetX?: number;
  /** Moves the wall up or down in its frame, in pixels. */
  offsetY?: number;
  /** Moves the wall toward or away from the viewer, in pixels. */
  offsetZ?: number;
  /** Seconds a column takes to travel its full length; 0 uses speed instead. */
  duration?: number;
  /** Shifts each column's starting position by this many pixels more than the one before. */
  stagger?: number;
  /** Runs neighbouring columns in opposite directions; off, they all drift the same way. */
  alternate?: boolean;
  /** Height of the dissolve at the top edge, as a percent of the wall. */
  fadeTop?: number;
  /** Height of the dissolve at the bottom edge, as a percent of the wall. */
  fadeBottom?: number;
  /** Most degrees the pointer can add to the tilt, on top of parallax. */
  parallaxStrength?: number;
  /** Color strength of the tiles, from 0 for grey to 2 for vivid. */
  saturation?: number;
  /** Width of the wall; unset fills the container. */
  width?: number | string;
  /** Height of the wall; unset is 600px unless className sets one. */
  height?: number | string;
  className?: string;
};

const scene = (i: number) => {
  const h = (i * 47 + 190) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h} 72% 56%)"/><stop offset=".65" stop-color="hsl(${(h + 40) % 360} 82% 75%)"/><stop offset="1" stop-color="hsl(${(h + 75) % 360} 88% 83%)"/></linearGradient></defs><rect width="600" height="400" fill="url(#s)"/><circle cx="${430 - (i % 3) * 130}" cy="${100 + (i % 2) * 36}" r="40" fill="#fff" fill-opacity=".85"/><path d="M0 260Q150 195 300 245T600 220V400H0Z" fill="hsl(${(h + 25) % 360} 48% 42%)"/><path d="M0 310Q170 250 340 295T600 275V400H0Z" fill="hsl(${(h + 12) % 360} 54% 30%)"/><path d="M0 360Q200 310 370 350T600 335V400H0Z" fill="hsl(${h} 58% 18%)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const DEFAULT_ITEMS: TiltWallItem[] = Array.from({ length: 15 }, (_, i) => ({ image: scene(i), title: `Tile ${i + 1}` }));

const seeded = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** A tilted wall of image tiles whose columns drift past each other; it leans toward the pointer and the hovered tile lifts and lights up. */
export function TiltWall({
  items = DEFAULT_ITEMS,
  columns = 5,
  tileWidth = 200,
  tileHeight = 132,
  gap = 18,
  radius = 14,
  tilt = 16,
  turn = -14,
  roll = 0,
  perspective = 1200,
  depth = 120,
  speed = 42,
  direction = 'up',
  variance = 0.45,
  parallax = 0.6,
  pauseOnHover = false,
  lift = 64,
  fade = 0.6,
  dim = 0.55,
  grayscale = false,
  overlayColor = '#060010',
  rowGap,
  columnGap,
  tilesPerColumn = 0,
  offsetX = 0,
  offsetY = 0,
  offsetZ = 0,
  duration = 0,
  stagger = 0,
  alternate = true,
  fadeTop = 0,
  fadeBottom = 0,
  parallaxStrength = 0,
  saturation = 1,
  width,
  height,
  className,
}: TiltWallProps) {
  const root = useRef<HTMLDivElement>(null);
  const wall = useRef<HTMLDivElement>(null);
  const tracks = useRef<(HTMLDivElement | null)[]>([]);
  const rows = rowGap ?? gap;
  const cells = columnGap ?? gap;
  const cfg = useRef({ speed, direction, variance, parallax, pauseOnHover, tilt, turn, roll, depth, offsetX, offsetY, offsetZ, duration, alternate, parallaxStrength });
  const cols = Math.max(1, Math.round(columns));
  const perSet = tilesPerColumn > 0 ? Math.round(tilesPerColumn) : Math.max(6, Math.ceil(items.length / cols) + 4);
  const setHeight = perSet * (tileHeight + rows);

  const sets = useMemo(
    () =>
      Array.from({ length: cols }, (_, c) =>
        Array.from({ length: perSet }, (_, r) => (items.length ? items[(c * 4 + r * (cols > 1 ? 1 : 1) + c * r) % items.length] : null)),
      ),
    [items, cols, perSet],
  );

  useEffect(() => {
    cfg.current = { speed, direction, variance, parallax, pauseOnHover, tilt, turn, roll, depth, offsetX, offsetY, offsetZ, duration, alternate, parallaxStrength };
  });

  useEffect(() => {
    const el = root.current;
    const w = wall.current;
    if (!el || !w) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const offsets = Array.from({ length: cols }, (_, i) => seeded(i + 3) * setHeight + i * stagger);
    const s = { raf: 0, last: 0, visible: false, hover: false, px: 0, py: 0, tx: 0, ty: 0 };

    const draw = (dt: number) => {
      const c = cfg.current;
      const k = 1 - Math.exp(-dt * 6);
      s.px += (s.tx - s.px) * k;
      s.py += (s.ty - s.py) * k;
      w.style.transform = `translate3d(${c.offsetX}px, ${c.offsetY}px, ${c.offsetZ - c.depth}px) rotateX(${(c.tilt - s.py * (c.parallax * 7 + c.parallaxStrength)).toFixed(3)}deg) rotateY(${(c.turn + s.px * (c.parallax * 9 + c.parallaxStrength)).toFixed(3)}deg) rotateZ(${c.roll}deg)`;
      const main = c.direction === 'down' ? -1 : 1;
      for (let i = 0; i < cols; i++) {
        const track = tracks.current[i];
        if (!track) continue;
        const base = c.duration > 0 ? setHeight / c.duration : c.speed;
        const rate = base * (1 + (seeded(i + 11) * 2 - 1) * c.variance) * (c.alternate && i % 2 ? -main : main);
        if (!(c.pauseOnHover && s.hover)) offsets[i] = (((offsets[i] + rate * dt) % setHeight) + setHeight) % setHeight;
        track.style.transform = `translate3d(0, ${(-offsets[i]).toFixed(2)}px, 0)`;
      }
    };
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - s.last) / 1000);
      s.last = now;
      draw(dt);
      s.raf = requestAnimationFrame(loop);
    };
    const run = () => {
      cancelAnimationFrame(s.raf);
      if (still || !s.visible) return;
      s.last = performance.now();
      s.raf = requestAnimationFrame(loop);
    };
    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const inside = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
      s.hover = inside;
      s.tx = inside ? ((e.clientX - rect.left) / rect.width) * 2 - 1 : 0;
      s.ty = inside ? ((e.clientY - rect.top) / rect.height) * 2 - 1 : 0;
    };
    draw(0);
    const io = new IntersectionObserver(([entry]) => {
      s.visible = entry.isIntersecting;
      run();
    });
    io.observe(el);
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(s.raf);
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
    };
  }, [cols, setHeight, stagger]);

  const f = Math.min(1, Math.max(0, fade));
  const layers = [
    f > 0 ? `radial-gradient(ellipse at center, #000 ${Math.round(72 - f * 42)}%, transparent ${Math.round(128 - f * 34)}%)` : '',
    fadeTop > 0 || fadeBottom > 0 ? `linear-gradient(to bottom, ${fadeTop > 0 ? `transparent, #000 ${fadeTop}%` : '#000 0%'}, ${fadeBottom > 0 ? `#000 ${100 - fadeBottom}%, transparent` : '#000 100%'})` : '',
  ].filter(Boolean);
  const mask = layers.length ? layers.join(', ') : undefined;

  return (
    <div
      ref={root}
      role="group"
      aria-label="Drifting wall of tiles"
      data-slot="tilt-wall"
      className={cn('relative h-[600px] w-full overflow-hidden bg-[var(--dw-overlay)]', className)}
      style={
        {
          perspective,
          maskImage: mask,
          WebkitMaskImage: mask,
          maskComposite: layers.length > 1 ? 'intersect' : undefined,
          WebkitMaskComposite: layers.length > 1 ? 'source-in' : undefined,
          width,
          height,
          '--dw-sat': saturation,
          '--dw-lift': `${lift}px`,
          '--dw-dim': dim,
          '--dw-overlay': overlayColor,
          '--dw-gray': grayscale ? 1 : 0,
        } as CSSProperties
      }
    >
      <div
        ref={wall}
        className={'absolute left-1/2 top-1/2 flex will-change-transform [transform-style:preserve-3d]'}
        style={{ gap: cells, marginLeft: -(cols * tileWidth + (cols - 1) * cells) / 2, marginTop: -setHeight }}
      >
        {sets.map((set, c) => (
          <div
            key={c}
            ref={(node) => {
              tracks.current[c] = node;
            }}
            className={'flex flex-col will-change-transform [transform-style:preserve-3d]'}
            style={{ gap: rows, width: tileWidth, paddingTop: setHeight / 2 }}
          >
            {[0, 1].map((copy) =>
              set.map((item, r) => {
                if (!item) return null;
                const Tag = item.href ? 'a' : 'div';
                return (
                  <Tag
                    key={`${copy}-${r}`}
                    href={item.href}
                    aria-hidden={copy === 1 || undefined}
                    tabIndex={item.href && copy === 0 ? 0 : undefined}
                    aria-label={item.title}
                    className={'group relative block shrink-0 overflow-hidden opacity-[var(--dw-dim)] outline-none transition-[transform,opacity,box-shadow] duration-300 ease-out hover:opacity-100 hover:shadow-[0_30px_50px_-20px_rgb(0_0_0/0.55)] hover:[transform:translateZ(var(--dw-lift))] focus-visible:opacity-100 focus-visible:[transform:translateZ(var(--dw-lift))] motion-reduce:transition-none'}
                    style={{ height: tileHeight, borderRadius: radius }}
                  >
                    <img
                      src={item.image}
                      alt=""
                      draggable={false}
                      className={'size-full object-cover grayscale-[var(--dw-gray)] saturate-[var(--dw-sat)] transition-[filter] duration-300 group-hover:grayscale-0'}
                    />
                    <span aria-hidden className={'pointer-events-none absolute inset-0 bg-[var(--dw-overlay)] opacity-35 transition-opacity duration-300 group-hover:opacity-0'} />
                  </Tag>
                );
              }),
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
