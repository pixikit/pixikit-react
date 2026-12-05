'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type WaveLinesProps = {
  /** The colour of the lines; any CSS colour. */
  lineColor?: string;
  /** The colour lines take on where the pointer or a click pushes them. Follows `lineColor` when empty. */
  accentColor?: string;
  /** The background behind the lines. */
  backgroundColor?: string;
  /** Solid lines, or dashes that stream along them. */
  lineStyle?: 'solid' | 'dashed';
  /** The space between lines, in pixels. */
  spacing?: number;
  /** The width of the lines, in pixels. */
  lineWidth?: number;
  /** Turns the lines, in degrees. 90 lays them flat. */
  rotation?: number;
  /** How far the lines sway, in pixels. */
  amplitude?: number;
  /** The size of the wave pattern. Higher values make broader, calmer waves. */
  scale?: number;
  /** How much the waves twist the lines, gathering them into bright folds. */
  twist?: number;
  /** How fast the waves flow. 0 holds them still. */
  speed?: number;
  /** Picks a different wave pattern. */
  variation?: number;
  /** Moving the pointer drags the lines along with it. */
  mouseInteraction?: boolean;
  /** The radius around the pointer that drags the lines, in pixels. */
  mouseRadius?: number;
  /** How hard a moving pointer drags the lines. */
  mouseStrength?: number;
  /** How much the lines overshoot and wobble as they settle, 0 to 1. */
  bounce?: number;
  /** Roughly how long the lines take to settle back, in seconds. */
  returnDuration?: number;
  /** A click parts the lines in a soft ripple. */
  clickRipple?: boolean;
  /** Opens the lines from the centre and swells the waves in on mount. */
  intro?: boolean;
  /** Fades the edges into the page, 0 to 1. */
  fade?: number;
  /** The opacity of the whole effect. */
  opacity?: number;
  /** Draws the lines as ink for light backgrounds. */
  lightMode?: boolean;
  /** Freezes the waves. */
  paused?: boolean;
  /** The highest device pixel ratio drawn; the screen's by default, capped at 2. */
  dpr?: number;
  className?: string;
  /** Inline styles for the container. */
  style?: CSSProperties;
};

type Cfg = Required<Omit<WaveLinesProps, 'className' | 'style' | 'dpr'>> & { dpr?: number };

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
const smooth = (a: number, b: number, v: number) => {
  const k = clamp01((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};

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

const PERM = (() => {
  const p = new Uint8Array(512);
  for (let i = 0; i < 256; i++) p[i] = Math.floor(hash(i + 11) * 256);
  for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  return p;
})();
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => k * k * k * (k * (k * 6 - 15) + 10);
const grad = (h: number, x: number, y: number, z: number) => {
  const u = h < 8 ? x : y;
  const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
  return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
};

/** Gradient noise, about -1..1. */
function noise3(x: number, y: number, z: number): number {
  const X = Math.floor(x) & 255;
  const Y = Math.floor(y) & 255;
  const Z = Math.floor(z) & 255;
  x -= Math.floor(x);
  y -= Math.floor(y);
  z -= Math.floor(z);
  const u = ease(x);
  const v = ease(y);
  const w = ease(z);
  const a = PERM[X] + Y;
  const aa = PERM[a] + Z;
  const ab = PERM[a + 1] + Z;
  const b = PERM[X + 1] + Y;
  const ba = PERM[b] + Z;
  const bb = PERM[b + 1] + Z;
  return lerp(
    lerp(lerp(grad(PERM[aa] & 15, x, y, z), grad(PERM[ba] & 15, x - 1, y, z), u), lerp(grad(PERM[ab] & 15, x, y - 1, z), grad(PERM[bb] & 15, x - 1, y - 1, z), u), v),
    lerp(lerp(grad(PERM[aa + 1] & 15, x, y, z - 1), grad(PERM[ba + 1] & 15, x - 1, y, z - 1), u), lerp(grad(PERM[ab + 1] & 15, x, y - 1, z - 1), grad(PERM[bb + 1] & 15, x - 1, y - 1, z - 1), u), v),
    w,
  );
}

const STEP = 12;
const HOT = 4;

function makeWaveLines(
  ctx: CanvasRenderingContext2D,
  pointer: Pointer,
  host: HTMLElement,
  read: () => Cfg,
): Scene {
  const first = read();
  const ink = (rgb: [number, number, number]): [number, number, number] =>
    first.lightMode && rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11 > 150 ? [24, 24, 27] : rgb;
  const line = ink(rgbOf(first.lineColor, host));
  const accent = ink(rgbOf(first.accentColor || first.lineColor, host));
  const spacing = Math.max(3, first.spacing);
  const rings: { x: number; y: number; r: number }[] = [];
  const hot: number[][] = Array.from({ length: HOT }, () => []);
  let w = 0;
  let h = 0;
  let cols = 0;
  let rows = 0;
  let spanX = 0;
  let spanY = 0;
  let ox = new Float32Array(0);
  let oy = new Float32Array(0);
  let vx = new Float32Array(0);
  let vy = new Float32Array(0);
  let px = new Float32Array(0);
  let py = new Float32Array(0);

  return {
    resize: (width, height) => {
      w = width;
      h = height;
      const full = Math.hypot(w, h);
      spanX = first.rotation % 180 === 0 ? w + 240 : full + 240;
      spanY = first.rotation % 180 === 0 ? h + 80 : full + 80;
      cols = Math.ceil(spanX / spacing) + 1;
      rows = Math.ceil(spanY / STEP) + 1;
      const n = cols * rows;
      ox = new Float32Array(n);
      oy = new Float32Array(n);
      vx = new Float32Array(n);
      vy = new Float32Array(n);
      px = new Float32Array(n);
      py = new Float32Array(n);
    },
    press: (x, y) => {
      if (read().clickRipple) rings.push({ x, y, r: 0 });
    },
    draw: (t, dt) => {
      const c = read();
      const turn = (c.rotation * Math.PI) / 180;
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      // The pointer in the lines' own frame.
      const local = (x: number, y: number): [number, number] => {
        const dx = x - w / 2;
        const dy = y - h / 2;
        return [dx * cos + dy * sin, -dx * sin + dy * cos];
      };
      const [mx, my] = local(pointer.x, pointer.y);
      const mvx = pointer.vx * cos + pointer.vy * sin;
      const mvy = -pointer.vx * sin + pointer.vy * cos;
      const on = pointer.inside && c.mouseInteraction;
      const reach = Math.max(c.mouseRadius, 1);
      const omega = 4.2 / Math.max(c.returnDuration, 0.1);
      const spring = omega * omega;
      const damping = 2 * omega * (1 - 0.8 * clamp01(c.bounce));
      const open = c.intro ? smooth(0, 1.6, t) : 1;
      const twist = Math.min(Math.max(c.twist, 0), 1);
      const zoom = Math.max(c.scale, 0.05);
      const time = t * 0.11 * c.speed + c.variation * 17.3;
      for (let r = rings.length - 1; r >= 0; r--) {
        rings[r].r += 520 * dt;
        if (rings[r].r > 640) rings.splice(r, 1);
      }
      const waves = rings.map((ring) => [...local(ring.x, ring.y), ring.r]);

      for (let col = 0; col < cols; col++) {
        const hx = col * spacing - spanX / 2;
        for (let row = 0; row < rows; row++) {
          const i = col * rows + row;
          const hy = row * STEP - spanY / 2;
          const n = noise3((hx * 0.0017) / zoom, (hy * 0.001) / zoom, time);
          const angle = n * 5 * Math.max(c.twist, 0);
          const swayX = c.amplitude * 2.4 * open * (n * 1.6 * (1 - twist) + Math.cos(angle) * twist);
          const swayY = c.amplitude * open * 0.5 * Math.sin(angle) * twist;
          if (dt > 0) {
            if (on) {
              const dx = hx + swayX + ox[i] - mx;
              const dy = hy + swayY + oy[i] - my;
              const d2 = dx * dx + dy * dy;
              if (d2 < reach * reach) {
                const g = 1 - Math.sqrt(d2) / reach;
                const f = Math.sqrt(g * g * (3 - 2 * g));
                vx[i] += mvx * f * f * c.mouseStrength * 5.5 * dt;
                vy[i] += mvy * f * f * c.mouseStrength * 5.5 * dt;
              }
            }
            for (const [rx, ry, rr] of waves) {
              const dx = hx - rx;
              const dy = hy - ry;
              const d = Math.sqrt(dx * dx + dy * dy) + 0.001;
              const off = (d - rr) / 70;
              if (off > -2 && off < 2) {
                const push = Math.exp(-off * off) * 900 * Math.max(0, 1 - rr / 640);
                vx[i] += (dx / d) * push * dt;
                vy[i] += (dy / d) * push * dt;
              }
            }
            vx[i] += (-spring * ox[i] - damping * vx[i]) * dt;
            vy[i] += (-spring * oy[i] - damping * vy[i]) * dt;
            ox[i] += vx[i] * dt;
            oy[i] += vy[i] * dt;
          }
          px[i] = hx * open + swayX + ox[i];
          py[i] = hy + swayY + oy[i];
        }
      }

      ctx.globalAlpha = clamp01(c.opacity);
      if (c.backgroundColor && c.backgroundColor !== 'transparent') {
        ctx.fillStyle = c.backgroundColor;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(turn);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.lineWidth = c.lineWidth;
      if (c.lineStyle === 'dashed') {
        ctx.setLineDash([7, 9]);
        ctx.lineDashOffset = -t * 36 * c.speed;
      }
      ctx.strokeStyle = `rgba(${line[0]},${line[1]},${line[2]},0.5)`;
      for (const list of hot) list.length = 0;
      ctx.beginPath();
      for (let col = 0; col < cols; col++) {
        const from = col * rows;
        ctx.moveTo(px[from], py[from]);
        for (let row = 1; row < rows; row++) {
          const i = from + row;
          const j = i - 1;
          ctx.quadraticCurveTo(px[j], py[j], (px[j] + px[i]) / 2, (py[j] + py[i]) / 2);
          const push = Math.sqrt(ox[i] * ox[i] + oy[i] * oy[i]) / 34;
          if (push > 0.12) hot[Math.min(HOT - 1, Math.floor(push * HOT))].push(px[j], py[j], px[i], py[i]);
        }
      }
      ctx.stroke();
      ctx.lineWidth = c.lineWidth + 0.4;
      for (let level = 0; level < HOT; level++) {
        const list = hot[level];
        if (!list.length) continue;
        ctx.strokeStyle = `rgba(${accent[0]},${accent[1]},${accent[2]},${0.25 + (0.75 * (level + 1)) / HOT})`;
        ctx.beginPath();
        for (let q = 0; q < list.length; q += 4) {
          ctx.moveTo(list[q], list[q + 1]);
          ctx.lineTo(list[q + 2], list[q + 3]);
        }
        ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
      fadeEdges(ctx, w, h, c.fade);
    },
  };
}

/** A field of fine lines that sway on slow noise waves; the pointer drags them like fabric and a click parts them in a ripple. */
export function WaveLines({
  lineColor = '#ffffff',
  accentColor = '',
  backgroundColor = 'transparent',
  lineStyle = 'solid',
  spacing = 10,
  lineWidth = 1,
  rotation = 0,
  amplitude = 32,
  scale = 1,
  twist = 1,
  speed = 1,
  variation = 0,
  mouseInteraction = true,
  mouseRadius = 175,
  mouseStrength = 1,
  bounce = 0.5,
  returnDuration = 1.4,
  clickRipple = true,
  intro = true,
  fade = 0,
  opacity = 1,
  lightMode = false,
  paused = false,
  dpr,
  className,
  style,
}: WaveLinesProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cfg: Cfg = {
    lineColor, accentColor, backgroundColor, lineStyle, spacing, lineWidth, rotation, amplitude, scale, twist, speed, variation,
    mouseInteraction, mouseRadius, mouseStrength, bounce, returnDuration, clickRipple, intro, fade, opacity, lightMode, paused, dpr,
  };
  const live = useRef(cfg);

  useEffect(() => {
    live.current = cfg;
  });

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    return mountCanvas(el, cv, (ctx, pointer) => makeWaveLines(ctx, pointer, el, () => live.current), () => live.current);
  }, [lineColor, accentColor, spacing, rotation, lightMode]);

  return (
    <div ref={box} aria-hidden data-slot="wave-lines" className={cn('pointer-events-none relative block h-80 w-full', className)} style={style}>
      <canvas ref={canvas} className="absolute inset-0 block size-full" />
    </div>
  );
}
