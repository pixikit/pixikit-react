'use client';

import { useCallback, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type GlintHoverProps = {
  /** The content the glare passes over. */
  children?: ReactNode;
  /** Sweep on hover, follow the pointer, shine on a timer, or sweep on click. */
  mode?: 'hover' | 'follow' | 'loop' | 'click';
  /** The shape of the light: one bright streak, a twin streak like glass, or a soft wide sheen. */
  variant?: 'streak' | 'twin' | 'sheen';
  /** The glare's colour; any CSS colour, variables included. */
  glareColor?: string;
  /** How bright the glare is, 0 to 1. */
  glareOpacity?: number;
  /** The width of the glare, as a percent of the box's diagonal. */
  glareSize?: number;
  /** How soft the core of the glare is, 0 to 1. */
  softness?: number;
  /** The direction the glare travels, in degrees. */
  glareAngle?: number;
  /** How the glare mixes with the content. */
  blendMode?: 'screen' | 'normal' | 'overlay' | 'soft-light';
  /** Lets the edge catch the light where the glare crosses it. */
  rimGlint?: boolean;
  /** Milliseconds one sweep takes. */
  transitionDuration?: number;
  /** Seconds between shines in loop mode. */
  interval?: number;
  /** In hover mode, sweeps only on the way in instead of again on the way out. */
  playOnce?: boolean;
  /** Sweeps once when the box first scrolls into view. */
  intro?: boolean;
  /** The box's width, any CSS length. */
  width?: string;
  /** The box's height, any CSS length. */
  height?: string;
  /** The box's background, any CSS background. */
  background?: string;
  /** The box's corner radius, any CSS length. */
  borderRadius?: string;
  /** The box's border colour. */
  borderColor?: string;
  className?: string;
  style?: CSSProperties;
};

const mix = (colour: string, alpha: number) =>
  `color-mix(in srgb, ${colour} ${Math.round(Math.min(1, Math.max(0, alpha)) * 100)}%, transparent)`;

/** The gradient across the band, centred, for a band `w` pixels wide. */
function light(variant: string, colour: string, alpha: number, w: number, softness: number, css: number) {
  const at = (px: number) => `calc(50% + ${px.toFixed(1)}px)`;
  const h = w / 4;
  const core = h * (1 - Math.min(1, Math.max(0, softness))) * 0.3;
  const stops: string[] = [];
  const streak = (centre: number, half: number, inner: number, a: number) => {
    stops.push(
      `transparent ${at(centre - half)}`,
      `${mix(colour, a * 0.16)} ${at(centre - (half + inner) / 2)}`,
      `${mix(colour, a)} ${at(centre - inner)}`,
      `${mix(colour, a)} ${at(centre + inner)}`,
      `${mix(colour, a * 0.16)} ${at(centre + (half + inner) / 2)}`,
      `transparent ${at(centre + half)}`,
    );
  };
  if (variant === 'sheen') {
    stops.push(`transparent ${at(-w * 1.4)}`, `${mix(colour, alpha * 0.3)} ${at(-w * 0.6)}`, `${mix(colour, alpha * 0.7)} 50%`, `${mix(colour, alpha * 0.3)} ${at(w * 0.6)}`, `transparent ${at(w * 1.4)}`);
  } else if (variant === 'twin') {
    streak(-w * 0.62, h * 0.24, core * 0.12, alpha * 0.7);
    streak(w * 0.12, h * 0.7, core * 0.7, alpha);
  } else {
    streak(0, h, core, alpha * 0.85);
  }
  return `linear-gradient(${css}deg, ${stops.join(', ')})`;
}

/** A box whose surface catches a streak of light. */
export function GlintHover({
  children,
  mode = 'hover',
  variant = 'streak',
  glareColor = '#ffffff',
  glareOpacity = 0.5,
  glareSize = 30,
  softness = 0.6,
  glareAngle = -45,
  blendMode = 'screen',
  rimGlint = true,
  transitionDuration = 650,
  interval = 3,
  playOnce = false,
  intro = false,
  width = 'auto',
  height = 'auto',
  background = 'transparent',
  borderRadius = '10px',
  borderColor = 'transparent',
  className,
  style,
}: GlintHoverProps) {
  const root = useRef<HTMLDivElement>(null);
  const band = useRef<HTMLDivElement>(null);
  const rim = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const rimLayer = useRef<HTMLDivElement>(null);
  const geo = useRef({ vx: 0, vy: 0, travel: 0 });
  const runs = useRef<Animation[]>([]);

  // Sizes the bands and parks them just outside the box.
  const shape = useCallback(() => {
    const el = root.current;
    if (!el || !band.current) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const diag = Math.hypot(w, h);
    const size = (diag * glareSize) / 100;
    const rad = (glareAngle * Math.PI) / 180;
    const g = geo.current;
    g.vx = -Math.sin(rad);
    g.vy = Math.cos(rad);
    const reach = variant === 'sheen' ? size * 1.5 : size;
    g.travel = (Math.abs(g.vx) * w + Math.abs(g.vy) * h) / 2 + reach;
    const side = diag * 2 + reach * 2;
    const place = (node: HTMLDivElement | null, colour: string, alpha: number, bandWidth: number) => {
      if (!node) return;
      node.style.width = node.style.height = `${side}px`;
      node.style.marginLeft = node.style.marginTop = `${-side / 2}px`;
      node.style.backgroundImage = light(variant, colour, alpha, bandWidth, softness, glareAngle + 180);
      if (!runs.current.length) node.style.transform = `translate(${g.vx * g.travel}px, ${g.vy * g.travel}px)`;
    };
    place(band.current, glareColor, glareOpacity, size);
    place(rim.current, glareColor, Math.min(1, glareOpacity * 2.2), size * 1.15);
  }, [glareAngle, glareColor, glareOpacity, glareSize, softness, variant]);

  const sweep = useCallback(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    shape();
    const g = geo.current;
    runs.current.forEach((run) => run.cancel());
    runs.current = [band.current, rim.current].flatMap((node) =>
      node
        ? [
            node.animate(
              [
                { transform: `translate(${g.vx * g.travel}px, ${g.vy * g.travel}px)` },
                { transform: `translate(${-g.vx * g.travel}px, ${-g.vy * g.travel}px)` },
              ],
              { duration: transitionDuration, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' },
            ),
          ]
        : [],
    );
    const first = runs.current[0];
    if (first) first.onfinish = () => (runs.current = []);
  }, [shape, transitionDuration]);

  useEffect(() => {
    shape();
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(shape);
    ro.observe(el);
    return () => ro.disconnect();
  }, [shape]);

  // Loop mode and the intro both wait for the box to be on screen.
  useEffect(() => {
    const el = root.current;
    if (!el || (mode !== 'loop' && !intro)) return;
    let timer = 0;
    let played = false;
    const io = new IntersectionObserver(([entry]) => {
      window.clearInterval(timer);
      if (!entry.isIntersecting) return;
      if (intro && !played) {
        played = true;
        sweep();
      }
      if (mode === 'loop') {
        if (!intro) sweep();
        timer = window.setInterval(sweep, Math.max(0.3, interval) * 1000);
      }
    });
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearInterval(timer);
    };
  }, [interval, intro, mode, sweep]);

  useEffect(() => () => runs.current.forEach((run) => run.cancel()), []);

  const show = (on: boolean) => {
    for (const node of [layer.current, rimLayer.current]) if (node) node.style.opacity = on ? '1' : '0';
  };
  const follow = (clientX: number, clientY: number) => {
    const el = root.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const k = rect.width ? el.offsetWidth / rect.width : 1;
    const g = geo.current;
    const along = ((clientX - rect.left) * k - el.offsetWidth / 2) * g.vx + ((clientY - rect.top) * k - el.offsetHeight / 2) * g.vy;
    for (const node of [band.current, rim.current]) {
      if (node) node.style.transform = `translate(${g.vx * along}px, ${g.vy * along}px)`;
    }
  };

  const following = mode === 'follow';
  return (
    <div
      ref={root}
      data-slot="glint-hover"
      className={cn('relative grid max-w-full place-items-center overflow-hidden border border-solid', className)}
      style={{ width, height, background, borderRadius, borderColor, ...style }}
      onPointerEnter={(event) => {
        if (mode === 'hover') sweep();
        if (following) {
          shape();
          follow(event.clientX, event.clientY);
          show(true);
        }
      }}
      onPointerMove={(event) => following && follow(event.clientX, event.clientY)}
      onPointerLeave={() => {
        if (mode === 'hover' && !playOnce) sweep();
        if (following) show(false);
      }}
      onFocus={() => mode === 'hover' && sweep()}
      onClick={() => mode === 'click' && sweep()}
    >
      {children}
      <div
        ref={layer}
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
        style={{ mixBlendMode: blendMode, opacity: following ? 0 : 1, transition: 'opacity 250ms ease' }}
      >
        <div ref={band} className="absolute left-1/2 top-1/2 will-change-transform" />
      </div>
      {rimGlint && (
        <div ref={rimLayer} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] p-[1.5px] [mask-clip:content-box,border-box] [mask-composite:exclude] [mask-image:linear-gradient(#000_0_0),linear-gradient(#000_0_0)]" style={{ opacity: following ? 0 : 1, transition: 'opacity 250ms ease' }}>
          <div ref={rim} className="absolute left-1/2 top-1/2 will-change-transform" />
        </div>
      )}
    </div>
  );
}
