'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

export type PixelFlurryProps = {
  /** The colour of the snow; any CSS colour. */
  color?: string;
  /** The shape of the flakes: pixel crystals, square pixels or round pixels. */
  variant?: 'snowflake' | 'square' | 'round';
  /** How much snow is falling, 0 to 1. */
  density?: number;
  /** How fast the snow falls. Negative values make it rise. */
  speed?: number;
  /** Sideways drift. Negative values blow to the left. */
  wind?: number;
  /** How much each flake swings as it falls. */
  sway?: number;
  /** The size of the flakes, 0 for mostly tiny specks to 2 for mostly large crystals. */
  flakeSize?: number;
  /** The size of one snow pixel, in pixels. */
  pixelSize?: number;
  /** How strongly far flakes fall slower and dimmer than near ones, 0 to 1. */
  depth?: number;
  /** The overall brightness of the snow. */
  brightness?: number;
  /** The strength of the soft light around each flake. */
  glow?: number;
  /** How often flakes catch the light and sparkle, 0 to 1. */
  twinkle?: number;
  /** Lets the snow pile up in soft drifts along the bottom edge. */
  accumulate?: boolean;
  /** Lets the pointer brush the snow aside and stir it as it moves. */
  mouseInteraction?: boolean;
  /** Lets the snow drift in from the top on mount. */
  intro?: boolean;
  /** Fades the edges into the page, 0 to 1. */
  fade?: number;
  /** The opacity of the whole effect. */
  opacity?: number;
  /** Draws the snow as coloured pixels for light backgrounds. */
  lightMode?: boolean;
  /** Freezes the snow in place. */
  paused?: boolean;
  /** The highest device pixel ratio drawn; the screen's by default, capped at 2. */
  dpr?: number;
  className?: string;
};

type Cfg = Required<Omit<PixelFlurryProps, 'className' | 'dpr'>> & { dpr?: number };

type Pointer = { x: number; y: number; vx: number; vy: number; inside: boolean; down: boolean };

type Scene = {
  resize: (w: number, h: number) => void;
  draw: (t: number, dt: number) => void;
  press?: (x: number, y: number) => void;
  release?: (x: number, y: number) => void;
};

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let swatch: CanvasRenderingContext2D | null = null;

/** Any CSS colour, `var()` and `currentColor` included, as 0..255 `[r, g, b]`. */
function rgbOf(value: string, host: Element): [number, number, number] {
  const probe = document.createElement('span');
  probe.style.color = value;
  probe.style.display = 'none';
  host.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  swatch ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!swatch) return [0, 0, 0];
  swatch.clearRect(0, 0, 1, 1);
  swatch.fillStyle = '#000';
  swatch.fillStyle = computed || value;
  swatch.fillRect(0, 0, 1, 1);
  const [r, g, b] = swatch.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** A repeatable 0..1 value for an integer. */
function hash(n: number): number {
  let h = (n | 0) * 374761393 + 668265263;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Fades the drawn frame out toward the edges; `amount` 0..1. */
function fadeEdges(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number, reach = 0.5) {
  if (amount <= 0) return;
  const k = Math.min(amount, 1) * reach;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  for (const horizontal of [true, false]) {
    const g = horizontal ? ctx.createLinearGradient(0, 0, w, 0) : ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(k, '#000');
    g.addColorStop(1 - k, '#000');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

/** Sizes the canvas to its box, runs the scene while visible, and returns the cleanup. */
function mountCanvas(
  box: HTMLElement,
  cv: HTMLCanvasElement,
  make: (ctx: CanvasRenderingContext2D, pointer: Pointer) => Scene,
  state: () => { paused: boolean; dpr?: number },
): () => void {
  const ctx = cv.getContext('2d');
  if (!ctx) return () => {};
  const pointer: Pointer = { x: -9999, y: -9999, vx: 0, vy: 0, inside: false, down: false };
  const scene = make(ctx, pointer);
  const still = reducedMotion();
  let frame = 0;
  let visible = false;
  let last = 0;
  let elapsed = still ? 6 : 0;
  let w = 0;
  let h = 0;
  let ratio = 0;
  let px = 0;
  let py = 0;
  let seen = false;

  const measure = () => {
    w = box.clientWidth;
    h = box.clientHeight;
    ratio = Math.min(window.devicePixelRatio || 1, Math.max(state().dpr || 2, 0.5), 2);
    const dpr = ratio;
    cv.width = Math.max(1, Math.round(w * dpr));
    cv.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scene.resize(w, h);
  };
  const paint = (dt: number) => {
    ctx.clearRect(0, 0, w, h);
    scene.draw(elapsed, dt);
  };
  const loop = (now: number) => {
    const now_ = state();
    if (Math.min(window.devicePixelRatio || 1, Math.max(now_.dpr || 2, 0.5), 2) !== ratio) measure();
    const dt = now_.paused ? 0 : Math.min((now - last) / 1000, 0.05);
    last = now;
    elapsed += dt;
    if (dt > 0) {
      const tracked = pointer.inside && seen;
      const k = tracked ? 0.45 : 1;
      pointer.vx += ((tracked ? (pointer.x - px) / dt : 0) - pointer.vx) * k;
      pointer.vy += ((tracked ? (pointer.y - py) / dt : 0) - pointer.vy) * k;
      px = pointer.x;
      py = pointer.y;
      seen = pointer.inside;
    }
    paint(dt);
    frame = requestAnimationFrame(loop);
  };
  const run = () => {
    cancelAnimationFrame(frame);
    if (still || !visible) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  };

  // Layout pixels, so an ancestor transform does not skew the pointer.
  const locate = (event: PointerEvent) => {
    const r = cv.getBoundingClientRect();
    const sx = r.width / (cv.offsetWidth || 1) || 1;
    const sy = r.height / (cv.offsetHeight || 1) || 1;
    const x = (event.clientX - r.left) / sx;
    const y = (event.clientY - r.top) / sy;
    pointer.x = x;
    pointer.y = y;
    pointer.inside = x >= 0 && y >= 0 && x <= w && y <= h;
  };
  const onLeave = () => {
    pointer.inside = false;
    pointer.down = false;
  };
  const onDown = (event: PointerEvent) => {
    locate(event);
    if (!pointer.inside) return;
    pointer.down = true;
    scene.press?.(pointer.x, pointer.y);
  };
  const onUp = (event: PointerEvent) => {
    locate(event);
    if (pointer.down) scene.release?.(pointer.x, pointer.y);
    pointer.down = false;
  };

  measure();
  paint(0);
  const ro = new ResizeObserver(() => {
    measure();
    paint(0);
  });
  ro.observe(box);
  const io =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          run();
        });
  if (io) io.observe(box);
  else {
    visible = true;
    run();
  }
  window.addEventListener('pointermove', locate, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  window.addEventListener('blur', onLeave);

  return () => {
    cancelAnimationFrame(frame);
    ro.disconnect();
    io?.disconnect();
    window.removeEventListener('pointermove', locate);
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('blur', onLeave);
  };
}

// Crystal bitmaps, smallest to largest; `#` is a snow pixel.
const CRYSTALS = [
  ['#'],
  ['.#.', '###', '.#.'],
  ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
  ['#..#..#', '.#.#.#.', '..###..', '#######', '..###..', '.#.#.#.', '#..#..#'],
  ['....#....', '.#.###.#.', '..#.#.#..', '.#.###.#.', '#########', '.#.###.#.', '..#.#.#..', '.#.###.#.', '....#....'],
];

function makePixelSnow(
  ctx: CanvasRenderingContext2D,
  pointer: Pointer,
  host: HTMLElement,
  read: () => Cfg,
): Scene {
  const first = read();
  let rgb = rgbOf(first.color, host);
  if (first.lightMode && rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11 > 190) rgb = [120, 144, 180];
  const colour = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
  const px = Math.max(1, Math.round(first.pixelSize));
  const pad = Math.ceil(px * 3 + first.glow * px * 3);

  // One sprite per size, glow baked in.
  const sprites = CRYSTALS.map((rowsOf, level) => {
    const cells = first.variant === 'snowflake' ? rowsOf.length : level + 1;
    const side = cells * px + pad * 2;
    const sprite = document.createElement('canvas');
    sprite.width = side;
    sprite.height = side;
    const s = sprite.getContext('2d');
    if (!s) return sprite;
    s.fillStyle = colour;
    const paint = () => {
      if (first.variant === 'snowflake') {
        rowsOf.forEach((line, y) => {
          for (let x = 0; x < line.length; x++) if (line[x] === '#') s.fillRect(pad + x * px, pad + y * px, px, px);
        });
      } else if (first.variant === 'square') s.fillRect(pad, pad, cells * px, cells * px);
      else {
        s.beginPath();
        s.arc(side / 2, side / 2, (cells * px) / 2, 0, Math.PI * 2);
        s.fill();
      }
    };
    if (first.glow > 0 && !first.lightMode) {
      s.shadowColor = colour;
      s.shadowBlur = first.glow * px * 1.7;
      s.globalAlpha = Math.min(1, first.glow * 0.7);
      paint();
      s.shadowBlur = 0;
      s.globalAlpha = 1;
    }
    paint();
    return sprite;
  });

  let w = 0;
  let h = 0;
  let n = 0;
  let x = new Float32Array(0);
  let y = new Float32Array(0);
  let z = new Float32Array(0);
  let kx = new Float32Array(0);
  let ky = new Float32Array(0);
  let phase = new Float32Array(0);
  let level = new Uint8Array(0);
  let pile = new Float32Array(0);

  const sizeOf = (seed: number, bias: number) => {
    // bias 0 = specks, 2 = large crystals
    const r = Math.pow(hash(seed), 4.2 - Math.min(Math.max(bias, 0), 2) * 1.6);
    return Math.min(CRYSTALS.length - 1, Math.floor(r * CRYSTALS.length));
  };

  return {
    resize: (width, height) => {
      const c = read();
      w = width;
      h = height;
      n = Math.round(clamp01(c.density) * 520 * ((w * h) / (756 * 600)));
      x = new Float32Array(n);
      y = new Float32Array(n);
      z = new Float32Array(n);
      kx = new Float32Array(n);
      ky = new Float32Array(n);
      phase = new Float32Array(n);
      level = new Uint8Array(n);
      pile = new Float32Array(Math.ceil(w / px) + 1);
      for (let i = 0; i < n; i++) {
        x[i] = hash(i * 3 + 1) * w;
        y[i] = hash(i * 3 + 2) * h - (c.intro ? h * (0.35 + hash(i * 5) * 0.9) : 0);
        z[i] = hash(i * 3 + 3);
        phase[i] = hash(i * 7 + 5) * 40;
        level[i] = sizeOf(i * 11 + 9, c.flakeSize);
      }
    },
    draw: (t, dt) => {
      const c = read();
      const on = pointer.inside && c.mouseInteraction;
      const far = clamp01(c.depth);
      const ease = Math.exp(-dt * 2.2);
      const stir = Math.min(1, Math.hypot(pointer.vx, pointer.vy) / 500);
      ctx.imageSmoothingEnabled = false;
      const alphaAll = clamp01(c.opacity) * Math.max(c.brightness, 0);
      for (let i = 0; i < n; i++) {
        const near = 1 - far * (1 - z[i]) * 0.75;
        if (dt > 0) {
          if (on) {
            const dx = x[i] - pointer.x;
            const dy = y[i] - pointer.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < 80 * 80) {
              const d = Math.sqrt(d2) + 0.001;
              const f = 1 - d / 80;
              kx[i] += ((dx / d) * 200 * f * stir + pointer.vx * 0.6 * f) * dt * 6;
              ky[i] += ((dy / d) * 200 * f * stir + pointer.vy * 0.6 * f) * dt * 6;
            }
          }
          kx[i] *= ease;
          ky[i] *= ease;
          const swing = Math.sin(t * (0.9 + (phase[i] % 1)) + phase[i]) * c.sway * 26;
          x[i] += (c.wind * 70 * near + swing * near + kx[i]) * dt;
          y[i] += ((34 + 62 * z[i]) * c.speed * near + ky[i]) * dt;
          const size = sprites[level[i]].width;
          const col = Math.max(0, Math.min(pile.length - 1, Math.round(x[i] / px)));
          const floor = c.accumulate ? h - pile[col] : h + size;
          if (c.speed >= 0 ? y[i] > floor : y[i] < -size) {
            if (c.accumulate && c.speed >= 0 && pile[col] < h * 0.16) {
              const add = px * (0.35 + level[i] * 0.25);
              pile[col] += add;
              if (col > 0) pile[col - 1] += add * 0.5;
              if (col < pile.length - 1) pile[col + 1] += add * 0.5;
            }
            y[i] = c.speed >= 0 ? -size - Math.random() * 40 : h + size;
            x[i] = Math.random() * w;
          }
          if (x[i] > w + size) x[i] = -size;
          else if (x[i] < -size) x[i] = w + size;
        }
        let alpha = near * (0.55 + 0.45 * z[i]);
        if (c.twinkle > 0) {
          const spark = Math.pow(Math.max(0, Math.sin(t * 1.7 + phase[i] * 3)), 10);
          alpha = alpha * (1 - 0.3 * c.twinkle) + spark * c.twinkle;
        }
        ctx.globalAlpha = Math.min(1, alpha * alphaAll);
        const sprite = sprites[level[i]];
        const half = sprite.width / 2;
        ctx.drawImage(sprite, Math.round((x[i] - half) / px) * px, Math.round((y[i] - half) / px) * px);
      }
      if (c.accumulate) {
        ctx.globalAlpha = Math.min(1, alphaAll);
        ctx.fillStyle = colour;
        for (let col = 0; col < pile.length; col++) {
          const height = Math.round(pile[col] / px) * px;
          if (height > 0) ctx.fillRect(col * px, h - height, px, height);
        }
      }
      ctx.globalAlpha = 1;
      fadeEdges(ctx, w, h, c.fade);
    },
  };
}

/** Pixel-art snow that falls in depth with wind and sway, sparkles, parts around the pointer and can pile up along the bottom. */
export function PixelFlurry({
  color = '#ffffff',
  variant = 'snowflake',
  density = 0.5,
  speed = 1,
  wind = 0.25,
  sway = 0.5,
  flakeSize = 1,
  pixelSize = 3,
  depth = 0.6,
  brightness = 1,
  glow = 0.8,
  twinkle = 0.35,
  accumulate = false,
  mouseInteraction = true,
  intro = true,
  fade = 0,
  opacity = 1,
  lightMode = false,
  paused = false,
  dpr,
  className,
}: PixelFlurryProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cfg: Cfg = {
    color, variant, density, speed, wind, sway, flakeSize, pixelSize, depth, brightness, glow, twinkle, accumulate,
    mouseInteraction, intro, fade, opacity, lightMode, paused, dpr,
  };
  const live = useRef(cfg);

  useEffect(() => {
    live.current = cfg;
  });

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    return mountCanvas(el, cv, (ctx, pointer) => makePixelSnow(ctx, pointer, el, () => live.current), () => live.current);
  }, [color, variant, density, flakeSize, pixelSize, glow, lightMode, accumulate]);

  return (
    <div ref={box} aria-hidden data-slot="pixel-flurry" className={cn('pointer-events-none relative block h-80 w-full', className)}>
      <canvas ref={canvas} className="absolute inset-0 block size-full" />
    </div>
  );
}
