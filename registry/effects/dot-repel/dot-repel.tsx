'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type DotRepelProps = {
  /** A resting dot's colour; any CSS colour, `currentColor` and variables included. */
  baseColor?: string;
  /** The colour dots light up to while they move or sit near the pointer. */
  activeColor?: string;
  /** The shape of each dot. */
  shape?: 'circle' | 'square';
  /** A dot's size in pixels at rest. */
  dotSize?: number;
  /** The space between dots, in pixels. */
  gap?: number;
  /** The radius around the pointer that lights and pushes dots, in pixels. */
  proximity?: number;
  /** How hard a moving pointer pushes the dots. */
  strength?: number;
  /** How much dots overshoot and wobble as they settle, 0 to 1. */
  bounce?: number;
  /** How strongly a dot pulls on its neighbours, so a push travels through the grid like jelly. */
  tension?: number;
  /** Roughly how long dots take to settle back, in seconds. */
  returnDuration?: number;
  /** How far a click shockwave travels, in pixels. */
  shockRadius?: number;
  /** How hard a click shockwave pushes. */
  shockStrength?: number;
  /** How much dots grow while they are lit. */
  swell?: number;
  /** How much moving dots stretch into short streaks along their motion. */
  stretch?: number;
  /** The soft halo around lit dots, 0 to 1. */
  glow?: number;
  /** Fades the grid out toward the edges, 0 to 1. */
  fade?: number;
  /** The opacity of the whole grid. */
  opacity?: number;
  /** Pops the dots in from the centre when the grid first appears. */
  intro?: boolean;
  /** Lets the pointer push the dots and light them up. */
  mouseInteraction?: boolean;
  /** Sends a shockwave out from each click. */
  clickShock?: boolean;
  /** Freezes the animation. */
  paused?: boolean;
  /** The highest device pixel ratio drawn; the screen's by default, capped at 2. */
  dpr?: number;
  className?: string;
  /** Inline styles for the container. */
  style?: CSSProperties;
};

type Cfg = Required<Omit<DotRepelProps, 'className' | 'style' | 'dpr'>> & { dpr?: number };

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

const LEVELS = 8;

function makeDotRepel(
  ctx: CanvasRenderingContext2D,
  pointer: Pointer,
  host: HTMLElement,
  read: () => Cfg,
): Scene {
  const first = read();
  const base = rgbOf(first.baseColor, host);
  const active = rgbOf(first.activeColor, host);
  const ramp = Array.from({ length: LEVELS + 1 }, (_, i) => {
    const k = i / LEVELS;
    const mix = (a: number, b: number) => Math.round(a + (b - a) * k);
    return `rgb(${mix(base[0], active[0])},${mix(base[1], active[1])},${mix(base[2], active[2])})`;
  });
  const step = Math.max(4, first.dotSize + first.gap);
  const buckets: number[][] = Array.from({ length: LEVELS + 1 }, () => []);
  const shocks: { x: number; y: number; r: number }[] = [];
  let n = 0;
  let cols = 0;
  let rows = 0;
  let w = 0;
  let h = 0;
  let hx = new Float32Array(0);
  let hy = new Float32Array(0);
  let ox = new Float32Array(0);
  let oy = new Float32Array(0);
  let vx = new Float32Array(0);
  let vy = new Float32Array(0);
  let heat = new Float32Array(0);
  let delay = new Float32Array(0);

  return {
    resize: (width, height) => {
      w = width;
      h = height;
      cols = Math.max(1, Math.floor(w / step) + 1);
      rows = Math.max(1, Math.floor(h / step) + 1);
      const left = (w - (cols - 1) * step) / 2;
      const top = (h - (rows - 1) * step) / 2;
      n = cols * rows;
      hx = new Float32Array(n);
      hy = new Float32Array(n);
      ox = new Float32Array(n);
      oy = new Float32Array(n);
      vx = new Float32Array(n);
      vy = new Float32Array(n);
      heat = new Float32Array(n);
      delay = new Float32Array(n);
      const far = Math.hypot(w, h) / 2 || 1;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          hx[i] = left + c * step;
          hy[i] = top + r * step;
          delay[i] = (Math.hypot(hx[i] - w / 2, hy[i] - h / 2) / far) * 0.7;
        }
      }
    },
    press: (x, y) => {
      if (read().clickShock) shocks.push({ x, y, r: -1 });
    },
    draw: (t, dt) => {
      const c = read();
      const on = pointer.inside && c.mouseInteraction;
      const reach = Math.max(c.proximity, 1);
      const omega = 7 / Math.max(c.returnDuration, 0.1);
      const spring = omega * omega;
      const damping = 2 * omega * (1 - 0.8 * clamp01(c.bounce));
      const pull = spring * 1.4 * Math.max(c.tension, 0);
      const radius = Math.max(c.shockRadius, 1);
      for (let s = shocks.length - 1; s >= 0; s--) {
        shocks[s].r = shocks[s].r < 0 ? 70 : shocks[s].r + 560 * dt;
        if (shocks[s].r > radius + 60) shocks.splice(s, 1);
      }
      const rise = Math.min(1, dt * 16);
      const fall = Math.min(1, dt * 11);
      for (const list of buckets) list.length = 0;
      const half = c.dotSize / 2;
      const limit = c.dotSize * 2.4;

      for (let i = 0; i < n; i++) {
        let goal = 0;
        if (on) {
          const dx = hx[i] + ox[i] - pointer.x;
          const dy = hy[i] + oy[i] - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < reach * reach) {
            const f = 1 - Math.sqrt(d2) / reach;
            goal = f * f;
            vx[i] += pointer.vx * f * f * c.strength * 2.4 * dt;
            vy[i] += pointer.vy * f * f * c.strength * 2.4 * dt;
          }
        }
        for (const shock of shocks) {
          const dx = hx[i] - shock.x;
          const dy = hy[i] - shock.y;
          const d = Math.sqrt(dx * dx + dy * dy) + 0.001;
          const off = (d - shock.r) / 18;
          const left = Math.max(0, 1 - shock.r / radius) ** 2;
          if (shock.r === 70 && d < 70) {
            // The first frame kicks everything inside the ring outward.
            const kick = c.shockStrength * 45 * (d / 70);
            vx[i] += (dx / d) * kick;
            vy[i] += (dy / d) * kick;
            heat[i] = Math.max(heat[i], d / 70);
          } else if (off > -2 && off < 2) {
            const wave = Math.exp(-off * off) * left;
            vx[i] += (dx / d) * wave * c.shockStrength * 2400 * dt;
            vy[i] += (dy / d) * wave * c.shockStrength * 2400 * dt;
            if (wave > heat[i]) heat[i] = wave;
          }
        }
        if (dt > 0) {
          let ax = -spring * ox[i] - damping * vx[i];
          let ay = -spring * oy[i] - damping * vy[i];
          if (pull > 0) {
            const col = i % cols;
            const l = col > 0 ? i - 1 : i;
            const r = col < cols - 1 ? i + 1 : i;
            const u = i >= cols ? i - cols : i;
            const d = i + cols < n ? i + cols : i;
            ax += pull * ((ox[l] + ox[r] + ox[u] + ox[d]) / 4 - ox[i]);
            ay += pull * ((oy[l] + oy[r] + oy[u] + oy[d]) / 4 - oy[i]);
          }
          vx[i] += ax * dt;
          vy[i] += ay * dt;
          ox[i] += vx[i] * dt;
          oy[i] += vy[i] * dt;
        }
        const speed = Math.sqrt(vx[i] * vx[i] + vy[i] * vy[i]);
        goal = Math.max(goal, Math.min(1, speed / 320));
        heat[i] += (goal - heat[i]) * (goal > heat[i] ? rise : fall);

        let size = half * (1 + c.swell * heat[i]);
        if (c.intro && t < 1.4) {
          const k = clamp01((t - delay[i]) / 0.45);
          size *= 1 + 2.2 * (k - 1) * (k - 1) * (k - 1) + 1.2 * (k - 1) * (k - 1);
        }
        let sx = vx[i] * c.stretch * 0.035;
        let sy = vy[i] * c.stretch * 0.035;
        const len = Math.sqrt(sx * sx + sy * sy);
        if (len > limit) {
          sx *= limit / len;
          sy *= limit / len;
        }
        buckets[Math.round(heat[i] * LEVELS)].push(hx[i] + ox[i], hy[i] + oy[i], size, sx, sy);
      }

      ctx.globalAlpha = clamp01(c.opacity);
      const square = c.shape === 'square';
      ctx.lineCap = square ? 'butt' : 'round';
      for (let b = 0; b <= LEVELS; b++) {
        const list = buckets[b];
        if (!list.length) continue;
        ctx.fillStyle = ramp[b];
        ctx.strokeStyle = ramp[b];
        ctx.shadowColor = ramp[LEVELS];
        ctx.shadowBlur = b > 1 ? c.glow * 14 * (b / LEVELS) : 0;
        ctx.beginPath();
        for (let q = 0; q < list.length; q += 5) {
          const x = list[q];
          const y = list[q + 1];
          const r = list[q + 2];
          const sx = list[q + 3];
          const sy = list[q + 4];
          if (r <= 0.05) continue;
          if (Math.abs(sx) + Math.abs(sy) < 0.6) {
            if (square) ctx.rect(x - r, y - r, r * 2, r * 2);
            else {
              ctx.moveTo(x + r, y);
              ctx.arc(x, y, r, 0, Math.PI * 2);
            }
          } else {
            // A streak along the motion, as wide as the dot.
            const nx = -sy;
            const ny = sx;
            const m = r / (Math.sqrt(nx * nx + ny * ny) || 1);
            ctx.moveTo(x - sx + nx * m, y - sy + ny * m);
            ctx.lineTo(x + sx + nx * m, y + sy + ny * m);
            if (square) ctx.lineTo(x + sx - nx * m, y + sy - ny * m);
            else ctx.arc(x + sx, y + sy, r, Math.atan2(ny, nx), Math.atan2(ny, nx) + Math.PI, true);
            ctx.lineTo(x - sx - nx * m, y - sy - ny * m);
            if (!square) ctx.arc(x - sx, y - sy, r, Math.atan2(-ny, -nx), Math.atan2(-ny, -nx) + Math.PI, true);
            ctx.closePath();
          }
        }
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
      fadeEdges(ctx, w, h, c.fade);
    },
  };
}

/** A springy dot grid the pointer lights up, flicks and drags through like jelly, with a shockwave on click. */
export function DotRepel({
  baseColor = '#3a3446',
  activeColor = '#ffffff',
  shape = 'circle',
  dotSize = 5,
  gap = 18,
  proximity = 140,
  strength = 1,
  bounce = 0.6,
  tension = 0.4,
  returnDuration = 0.8,
  shockRadius = 320,
  shockStrength = 5,
  swell = 0.8,
  stretch = 0.5,
  glow = 0.5,
  fade = 0,
  opacity = 1,
  intro = true,
  mouseInteraction = true,
  clickShock = true,
  paused = false,
  dpr,
  className,
  style,
}: DotRepelProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cfg: Cfg = {
    baseColor, activeColor, shape, dotSize, gap, proximity, strength, bounce, tension, returnDuration,
    shockRadius, shockStrength, swell, stretch, glow, fade, opacity, intro, mouseInteraction, clickShock, paused, dpr,
  };
  const live = useRef(cfg);

  useEffect(() => {
    live.current = cfg;
  });

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    return mountCanvas(el, cv, (ctx, pointer) => makeDotRepel(ctx, pointer, el, () => live.current), () => live.current);
  }, [baseColor, activeColor, dotSize, gap]);

  return (
    <div ref={box} aria-hidden data-slot="dot-repel" className={cn('pointer-events-none relative block h-80 w-full', className)} style={style}>
      <canvas ref={canvas} className="absolute inset-0 block size-full" />
    </div>
  );
}
