'use client';

import { useEffect, useImperativeHandle, useRef, type CSSProperties, type ReactNode, type Ref } from 'react';
import { cn } from '@/lib/utils';

export type PixelSwapHandle = { reveal: () => void; trigger: () => void; play: () => void; reset: () => void; replay: () => void };

export type PixelSwapProps = {
  /** Shown at rest: any node, or an image address. */
  firstContent?: ReactNode;
  /** Revealed by the transition: any node, or an image address. */
  secondContent?: ReactNode;
  /** Pixels across the card; rows follow so every pixel stays square. */
  gridSize?: number;
  /** The pixels' colour; any CSS colour, variables included. */
  pixelColor?: string;
  /** Gives each pixel a slightly different tone, 0 to 1. */
  mosaic?: number;
  /** Seconds the pixels take to cover the card, and again to clear it. */
  animationStepDuration?: number;
  /** The order pixels appear in; ripple spreads from the pointer, wipe sweeps in from the edge it crossed. */
  pattern?: 'random' | 'dither' | 'ripple' | 'wipe';
  /** Breaks up the ripple and wipe fronts, 0 to 1. */
  randomness?: number;
  /** How each pixel appears and disappears. */
  pixelAnimation?: 'pop' | 'grow' | 'fade';
  /** The pixels' shape while the transition runs; they merge into a solid cover at the midpoint. */
  pixelShape?: 'square' | 'rounded' | 'circle';
  /** Space between pixels, in pixels. */
  gap?: number;
  /** Caps redraws per second for a choppy retro feel; 0 redraws every frame. */
  fps?: number;
  /** What starts the transition. */
  trigger?: 'hover' | 'click';
  /** Sets which content shows from outside; pair it with onActiveChange. */
  active?: boolean;
  /** Keeps the second content once it has been revealed. */
  once?: boolean;
  /** Called when hover, focus or a click asks for the other content. */
  onActiveChange?: (active: boolean) => void;
  /** An image address shown after the swap; shorthand for secondContent. */
  imageSrc?: string;
  /** Content drawn above the pixels; it ignores the pointer. */
  children?: ReactNode;
  /** The side the wipe pattern starts from: auto picks the edge the pointer crossed, down sweeps from the top. */
  direction?: 'auto' | 'up' | 'down' | 'left' | 'right';
  /** Thickness of the ragged front of the ripple and wipe patterns, from 0.05 to 0.6; 0 follows randomness. */
  edgeHeight?: number;
  /** How the pixels speed up and slow down across the swap. */
  easing?: 'linear' | 'easeIn' | 'easeOut' | 'easeInOut';
  /** Plays the swap by itself when the card scrolls into view. */
  autoTrigger?: boolean;
  /** With autoTrigger, plays only the first time the card comes into view. */
  triggerOnce?: boolean;
  /** How much of the card has to be in view before autoTrigger plays, from 0 to 1. */
  triggerThreshold?: number;
  /** Holds the swap where it is. */
  paused?: boolean;
  /** Corner radius of the card; unset is 15px. */
  borderRadius?: number | string;
  /** Width of the card; unset fills the container. */
  width?: number | string;
  /** Height of the card; unset follows aspectRatio. */
  height?: number | string;
  /** Called when the second content has been revealed. */
  onRevealComplete?: () => void;
  /** Handle with reveal, trigger, play, reset and replay. */
  ref?: Ref<PixelSwapHandle>;
  /** The card's height: a percent works like padding-top ("125%"), anything else is a CSS ratio ("4 / 5"). */
  aspectRatio?: string;
  className?: string;
  style?: CSSProperties;
};

const IMAGE = /^(data:image\/|https?:\/\/|\/)|\.(png|jpe?g|webp|avif|gif|svg)$/i;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function side(content: ReactNode, image: string) {
  // eslint-disable-next-line @next/next/no-img-element
  return typeof content === 'string' && IMAGE.test(content) ? <img src={content} alt="" draggable={false} className={image} /> : content;
}

/** Two contents that trade places behind a wave of pixels. */
export function PixelSwap({
  firstContent,
  secondContent,
  gridSize = 10,
  pixelColor = '#ffffff',
  mosaic = 0,
  animationStepDuration = 0.4,
  pattern = 'random',
  randomness = 0.3,
  pixelAnimation = 'pop',
  pixelShape = 'square',
  gap = 0,
  fps = 0,
  trigger = 'hover',
  active,
  once = false,
  onActiveChange,
  aspectRatio = '100%',
  imageSrc,
  children,
  direction = 'auto',
  edgeHeight = 0,
  easing = 'linear',
  autoTrigger = false,
  triggerOnce = false,
  triggerThreshold = 0,
  paused = false,
  borderRadius,
  width,
  height,
  onRevealComplete,
  ref,
  className,
  style,
}: PixelSwapProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const first = useRef<HTMLDivElement>(null);
  const second = useRef<HTMLDivElement>(null);
  const latest = useRef({ gridSize, pixelColor, mosaic, animationStepDuration, pattern, randomness, pixelAnimation, pixelShape, gap, fps, once, onActiveChange, active, direction, edgeHeight, easing, paused, onRevealComplete });
  const api = useRef<{ ask: (want: boolean, x?: number, y?: number) => void; want: boolean; reset: () => void } | null>(null);
  useImperativeHandle(
    ref,
    () => ({
      reveal: () => api.current?.ask(true),
      trigger: () => api.current?.ask(true),
      play: () => api.current?.ask(true),
      reset: () => api.current?.reset(),
      replay: () => {
        api.current?.reset();
        api.current?.ask(true);
      },
    }),
    [],
  );

  useEffect(() => {
    latest.current = { gridSize, pixelColor, mosaic, animationStepDuration, pattern, randomness, pixelAnimation, pixelShape, gap, fps, once, onActiveChange, active, direction, edgeHeight, easing, paused, onRevealComplete };
  });

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    const ctx = cv?.getContext('2d');
    if (!el || !cv || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let shown = false;
    let want = false;
    let phase: 'idle' | 'cover' | 'clear' = 'idle';
    let p = 0;
    let frame = 0;
    let last = 0;
    let drawn = 0;
    let cols = 1;
    let rows = 1;
    let order = new Float32Array(1);
    let tone = new Float32Array(1);
    let origin = { x: 0.5, y: 0.5 };

    const apply = () => {
      if (first.current) first.current.style.visibility = shown ? 'hidden' : 'visible';
      if (second.current) second.current.style.visibility = shown ? 'visible' : 'hidden';
      el.setAttribute('aria-pressed', String(shown));
    };

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.max(1, Math.round(el.clientWidth * dpr));
      cv.height = Math.max(1, Math.round(el.clientHeight * dpr));
    };

    // Each pixel gets the moment (0..1) it turns on.
    const plan = () => {
      const o = latest.current;
      cols = Math.max(1, Math.round(o.gridSize));
      rows = Math.max(1, Math.round((cols * el.clientHeight) / Math.max(1, el.clientWidth)));
      order = new Float32Array(cols * rows);
      tone = new Float32Array(cols * rows);
      const edges = [origin.x, 1 - origin.x, origin.y, 1 - origin.y];
      const edge = { auto: edges.indexOf(Math.min(...edges)), right: 0, left: 1, down: 2, up: 3 }[o.direction];
      const band = (o.edgeHeight > 0 ? o.edgeHeight : o.randomness * 0.6);
      let max = 0.0001;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const x = (c + 0.5) / cols;
          const y = (r + 0.5) / rows;
          const noise = Math.random();
          tone[i] = Math.random();
          let t = noise;
          if (o.pattern === 'dither') t = (BAYER[(r % 4) * 4 + (c % 4)] + noise * 0.9) / 16;
          else if (o.pattern === 'ripple') t = Math.hypot(x - origin.x, (y - origin.y) * (rows / cols)) + noise * band;
          else if (o.pattern === 'wipe') t = [x, 1 - x, y, 1 - y][edge] + noise * band;
          order[i] = t;
          max = Math.max(max, t);
        }
      }
      for (let i = 0; i < order.length; i++) order[i] /= max;
    };

    const draw = () => {
      const o = latest.current;
      const w = cv.width;
      const h = cv.height;
      ctx.clearRect(0, 0, w, h);
      if (p <= 0) return;
      ctx.fillStyle = o.pixelColor;
      const cw = w / cols;
      const ch = h / rows;
      const dpr = w / Math.max(1, el.clientWidth);
      // The cover turns solid at the midpoint.
      const closing = p > 0.95 ? 1 : 0;
      const g = o.gap * dpr * (1 - closing);
      const soft = o.pixelAnimation === 'pop' ? 0 : 0.3;
      const t = p;
      const pe = o.easing === 'easeIn' ? t * t : o.easing === 'easeOut' ? 1 - (1 - t) * (1 - t) : o.easing === 'easeInOut' ? (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)) : t;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const start = order[i] * (1 - soft);
          const k = closing ? 1 : soft ? Math.min(1, Math.max(0, (pe - start) / soft)) : pe >= start && pe > 0 ? 1 : 0;
          if (k <= 0) continue;
          const grow = o.pixelAnimation === 'grow' ? k : 1;
          const bw = (cw - g) * grow + 1;
          const bh = (ch - g) * grow + 1;
          const x = c * cw + (cw - bw) / 2;
          const y = r * ch + (ch - bh) / 2;
          ctx.globalAlpha = o.pixelAnimation === 'fade' ? k : 1;
          const round = o.pixelShape === 'square' ? 0 : (o.pixelShape === 'circle' ? 0.5 : 0.25) * (1 - closing);
          if (round > 0) {
            ctx.beginPath();
            ctx.roundRect(x, y, bw, bh, Math.min(bw, bh) * round);
            ctx.fill();
          } else ctx.fillRect(x, y, bw, bh);
          if (o.mosaic > 0) {
            const shade = (tone[i] - 0.5) * o.mosaic;
            ctx.globalAlpha *= Math.abs(shade) * 0.9;
            ctx.fillStyle = shade < 0 ? '#000' : '#fff';
            ctx.fillRect(x, y, bw, bh);
            ctx.fillStyle = o.pixelColor;
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      const o = latest.current;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const step = o.paused ? 0 : dt / Math.max(0.05, o.animationStepDuration);
      if (phase === 'cover') {
        p += step;
        if (p >= 1) {
          p = 1;
          shown = want;
          apply();
          phase = 'clear';
          if (shown) o.onRevealComplete?.();
        }
      } else if (phase === 'clear') {
        p -= step;
        if (p <= 0) {
          p = 0;
          phase = 'idle';
          if (shown !== want) begin();
        }
      }
      if (!o.fps || now - drawn >= 1000 / o.fps || phase === 'idle') {
        drawn = now;
        draw();
      }
      if (phase !== 'idle') frame = requestAnimationFrame(tick);
    };

    const begin = () => {
      if (still) {
        shown = want;
        apply();
        return;
      }
      size();
      plan();
      phase = 'cover';
      p = 0;
      last = performance.now();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(tick);
    };

    const handle = {
      want,
      reset() {
        cancelAnimationFrame(frame);
        phase = 'idle';
        p = 0;
        shown = false;
        want = false;
        handle.want = false;
        apply();
        draw();
      },
      ask(next: boolean, x?: number, y?: number) {
        if (latest.current.once && shown && !next) return;
        if (x !== undefined && y !== undefined) origin = { x, y };
        want = next;
        handle.want = next;
        if (phase === 'idle' && shown !== want) begin();
      },
    };
    api.current = handle;
    apply();
    size();
    const ro = new ResizeObserver(() => {
      size();
      if (phase !== 'idle') plan();
      draw();
    });
    ro.observe(el);
    if (latest.current.active) handle.ask(true);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      api.current = null;
    };
  }, []);

  useEffect(() => {
    if (active !== undefined) api.current?.ask(active);
  }, [active]);

  useEffect(() => {
    const el = root.current;
    if (!el || !autoTrigger) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          api.current?.ask(true);
          if (triggerOnce) io.disconnect();
        } else if (!triggerOnce) api.current?.ask(false);
      },
      { threshold: triggerThreshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [autoTrigger, triggerOnce, triggerThreshold]);

  const request = (next: boolean, event?: { clientX: number; clientY: number }) => {
    onActiveChange?.(next);
    if (active !== undefined) return;
    const rect = root.current?.getBoundingClientRect();
    if (event && rect && rect.width && rect.height) {
      api.current?.ask(next, (event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
    } else api.current?.ask(next);
  };
  const toggle = (event?: { clientX: number; clientY: number }) => request(!(api.current?.want ?? false), event);
  const percent = aspectRatio.trim().endsWith('%');

  return (
    <div
      ref={root}
      data-slot="pixel-swap"
      role="button"
      tabIndex={0}
      className={cn('relative block w-full max-w-full cursor-pointer overflow-hidden rounded-[15px] border border-[color:var(--border)] bg-[color:var(--card)] text-[color:var(--card-foreground)] outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring)]', className)}
      style={{ ...(percent ? null : { aspectRatio }), ...(width !== undefined ? { width } : null), ...(height !== undefined ? { height } : null), ...(borderRadius !== undefined ? { borderRadius } : null), ...style }}
      onPointerEnter={(event) => trigger === 'hover' && event.pointerType !== 'touch' && request(true, event)}
      onPointerLeave={(event) => trigger === 'hover' && event.pointerType !== 'touch' && request(false, event)}
      onFocus={(event) => trigger === 'hover' && event.target.matches(':focus-visible') && request(true)}
      onBlur={() => trigger === 'hover' && request(false)}
      onClick={(event) => {
        const touch = (event.nativeEvent as PointerEvent).pointerType === 'touch';
        if (trigger === 'click' || touch) toggle(event);
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        toggle();
      }}
    >
      {percent && <div aria-hidden style={{ paddingTop: aspectRatio }} />}
      <div ref={first} className="absolute inset-0 grid size-full place-items-center">
        {side(firstContent, 'block size-full object-cover')}
      </div>
      <div ref={second} className="absolute inset-0 grid size-full place-items-center" style={{ visibility: 'hidden' }}>
        {side(imageSrc ?? secondContent, 'block size-full object-cover')}
      </div>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 block size-full" />
      {children && <div className="pointer-events-none absolute inset-0">{children}</div>}
    </div>
  );
}
