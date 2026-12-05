'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type LiftFieldProps = {
  /** The palette the particles are coloured from. How it is spread depends on `colorMode`. */
  colors?: string[];
  /** A single colour for every particle. Overrides `colors` when set. */
  color?: string;
  /** Spreads the palette around the pointer, outward from the ring, or gives each particle a random colour from it. */
  colorMode?: 'conic' | 'radial' | 'random';
  /** How fast the conic palette turns around the pointer. 0 keeps it still. */
  colorSpeed?: number;
  /** The shape of the particles. Capsules stretch into dashes that point at the pointer. */
  particleShape?: 'capsule' | 'sphere' | 'box' | 'tetrahedron';
  /** The number of particles in the field. */
  count?: number;
  /** The size of the particles. */
  particleSize?: number;
  /** How much each particle pulses in size, 0 to 1. */
  particleVariance?: number;
  /** The size of the area around the pointer whose particles get pulled into the ring. */
  magnetRadius?: number;
  /** The radius of the ring the particles form. */
  ringRadius?: number;
  /** How tightly the particles line up on the ring. Lower values spread them into a wider band. */
  fieldStrength?: number;
  /** How much the ring ripples. 0 gives a clean circle. */
  waveAmplitude?: number;
  /** The number of ripples around the ring. */
  waveCount?: number;
  /** How fast the ripples travel around the ring. */
  waveSpeed?: number;
  /** How fast the particles orbit the pointer. Negative values orbit the other way. */
  rotationSpeed?: number;
  /** How fast the particles pulse in size. */
  pulseSpeed?: number;
  /** The strength of the depth: particles in front grow, particles behind shrink and soften. */
  depthFactor?: number;
  /** How visible the particles away from the ring are, 0 to 1. */
  ambient?: number;
  /** How quickly the particles follow the pointer. Lower values leave longer trails. */
  lerpSpeed?: number;
  /** The ring drifts around on its own after a couple of seconds without pointer movement. */
  autoAnimate?: boolean;
  /** The ring follows the pointer or finger. Turn off for a purely ambient background. */
  interactive?: boolean;
  /** Pressing pulls the ring in and spins it faster; releasing blasts the particles outward. */
  clickBurst?: boolean;
  /** The particles float up into place on mount. */
  intro?: boolean;
  /** Deepens pale colours so the particles stay visible on light backgrounds. */
  lightMode?: boolean;
  /** The overall opacity, 0 to 1. */
  opacity?: number;
  /** The highest pixel ratio the canvas renders at. */
  maxDevicePixelRatio?: number;
  className?: string;
  /** Inline styles for the container. */
  style?: CSSProperties;
};

type Cfg = Required<Omit<LiftFieldProps, 'className' | 'style' | 'maxDevicePixelRatio'>> & { dpr?: number; paused: boolean };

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

const STEPS = 48;

function makeAntiGravity(
  ctx: CanvasRenderingContext2D,
  pointer: Pointer,
  host: HTMLElement,
  read: () => Cfg,
): Scene {
  const first = read();
  const stops = (first.color ? [first.color] : first.colors.length ? first.colors : ['#ffffff']).map((value) => {
    const rgb = rgbOf(value, host);
    const pale = rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11 > 150;
    return first.lightMode && pale ? rgb.map((v) => Math.round(v * 0.55)) : rgb;
  });
  // The palette as a loop, so the conic spread has no seam.
  const table = Array.from({ length: STEPS }, (_, i) => {
    const at = (i / STEPS) * stops.length;
    const a = stops[Math.floor(at) % stops.length];
    const b = stops[(Math.floor(at) + 1) % stops.length];
    const k = at - Math.floor(at);
    return `rgb(${Math.round(a[0] + (b[0] - a[0]) * k)},${Math.round(a[1] + (b[1] - a[1]) * k)},${Math.round(a[2] + (b[2] - a[2]) * k)})`;
  });
  const n = Math.max(0, Math.min(6000, Math.round(first.count)));
  const hx = new Float32Array(n);
  const hy = new Float32Array(n);
  const hz = new Float32Array(n);
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  const z = new Float32Array(n);
  const kx = new Float32Array(n);
  const ky = new Float32Array(n);
  const glow = new Float32Array(n);
  const r1 = new Float32Array(n);
  const r2 = new Float32Array(n);
  let w = 0;
  let h = 0;
  let unit = 1;
  let cx = 0;
  let cy = -3;
  let lastX = -1;
  let lastY = -1;
  let idle = 99;
  let squeeze = 1;
  let turn = 0;
  let placed = false;

  return {
    resize: (width, height) => {
      w = width;
      h = height;
      unit = h / 32;
      const spanX = w / unit + 6;
      const spanY = h / unit + 6;
      for (let i = 0; i < n; i++) {
        hx[i] = (hash(i * 3 + 1) - 0.5) * spanX;
        hy[i] = (hash(i * 3 + 2) - 0.5) * spanY;
        hz[i] = (hash(i * 3 + 3) - 0.5) * 12;
        r1[i] = hash(i * 7 + 4);
        r2[i] = hash(i * 11 + 6);
        if (!placed) {
          x[i] = hx[i];
          y[i] = hy[i] + (read().intro ? 6 + r1[i] * 10 : 0);
          z[i] = hz[i];
        }
      }
      placed = true;
    },
    release: () => {
      const c = read();
      if (!c.clickBurst) return;
      for (let i = 0; i < n; i++) {
        const dx = x[i] - cx;
        const dy = y[i] - cy;
        const d = Math.sqrt(dx * dx + dy * dy) + 0.001;
        if (d > c.magnetRadius * 2.2) continue;
        const force = (11 + r1[i] * 8) * (1 - d / (c.magnetRadius * 2.2));
        kx[i] += (dx / d) * force;
        ky[i] += (dy / d) * force;
      }
    },
    draw: (t, dt) => {
      const c = read();
      const moved = pointer.inside && (pointer.x !== lastX || pointer.y !== lastY);
      lastX = pointer.x;
      lastY = pointer.y;
      idle = moved ? 0 : idle + dt;
      const follow = c.interactive && pointer.inside && (idle < 5 || !c.autoAnimate || pointer.down);
      let tx = cx;
      let ty = cy;
      if (follow) {
        tx = (pointer.x - w / 2) / unit;
        ty = (pointer.y - h / 2) / unit;
      } else if (c.autoAnimate) {
        tx = Math.sin(t * 0.43) * (w / unit) * 0.26;
        ty = Math.cos(t * 0.31) * (h / unit) * 0.2 - 1;
      } else if (!c.interactive) {
        tx = 0;
        ty = 0;
      }
      const chase = 1 - Math.pow(1 - 0.14, dt * 60);
      cx += (tx - cx) * chase;
      cy += (ty - cy) * chase;
      const pressed = pointer.down && c.clickBurst;
      squeeze += ((pressed ? 0.62 : 1) - squeeze) * Math.min(1, dt * 7);
      turn += dt * (c.rotationSpeed * 0.6 + (pressed ? 2.6 : 0));
      const settle = 1 - Math.pow(1 - clamp01(c.lerpSpeed), dt * 60);
      const drag = Math.exp(-dt * 3);
      const magnet = Math.max(c.magnetRadius, 0.01);
      const ring = c.ringRadius * squeeze;
      const tight = Math.max(c.fieldStrength, 0.2) * 0.42;
      const rise = c.intro ? 1 - Math.pow(1 - clamp01(t / 2), 3) : 1;
      const whole = clamp01(c.opacity) * rise;
      const capsule = c.particleShape === 'capsule';
      ctx.lineCap = 'round';

      for (let i = 0; i < n; i++) {
        const dx = hx[i] - cx;
        const dy = hy[i] - cy;
        const d = Math.sqrt(dx * dx + dy * dy);
        let gx = hx[i];
        let gy = hy[i];
        let gz = hz[i];
        let angle = Math.atan2(dy, dx);
        let reach = d;
        const caught = d < magnet * 1.45;
        if (caught) {
          angle += turn;
          const ripple = Math.sin(angle * c.waveCount + t * c.waveSpeed * 5 + r2[i]) * c.waveAmplitude;
          reach = ring + ripple * 0.5 + Math.pow(d / (magnet * 1.45), tight) * magnet * 0.62 + (r1[i] - 0.5) * 0.5;
          gx = cx + Math.cos(angle) * reach;
          gy = cy + Math.sin(angle) * reach;
          gz = hz[i] * 0.5 + ripple * 1.2;
        }
        if (dt > 0) {
          x[i] += (gx - x[i]) * settle + kx[i] * dt;
          y[i] += (gy - y[i]) * settle + ky[i] * dt;
          z[i] += (gz - z[i]) * settle;
          kx[i] *= drag;
          ky[i] *= drag;
          glow[i] += ((caught ? 1 : c.ambient) - glow[i]) * Math.min(1, dt * 5);
        } else if (glow[i] === 0) glow[i] = caught ? 1 : c.ambient;

        const front = 1 + (z[i] / 12) * c.depthFactor;
        const band = clamp01((reach - ring) / (magnet * 0.62));
        const bright = caught ? 1 - band * 0.85 : 1;
        const alpha = glow[i] * bright * (0.55 + 0.45 * clamp01(front)) * whole;
        if (alpha < 0.02) continue;
        const pulse = 1 + c.particleVariance * 0.4 * Math.sin(t * c.pulseSpeed + r2[i] * 6.283);
        const size = c.particleSize * (0.55 + r1[i] * 0.7) * pulse * Math.max(front, 0.3) * (0.22 + 0.78 * glow[i]) * unit;
        const sx = w / 2 + x[i] * unit;
        const sy = h / 2 + y[i] * unit;
        if (sx < -20 || sy < -20 || sx > w + 20 || sy > h + 20) continue;
        const px = x[i] - cx;
        const py = y[i] - cy;
        const live = Math.atan2(py, px);
        let slot = r1[i];
        if (c.colorMode === 'conic') slot = live / (Math.PI * 2) + 0.5 + t * c.colorSpeed;
        else if (c.colorMode === 'radial') slot = clamp01((Math.sqrt(px * px + py * py) - ring) / (magnet * 0.9)) * 0.999;
        const tone = table[Math.floor((((slot % 1) + 1) % 1) * STEPS)];
        ctx.globalAlpha = Math.min(1, alpha);
        if (capsule) {
          const len = size * 0.3 * glow[i];
          const ux = Math.cos(live) * len;
          const uy = Math.sin(live) * len;
          ctx.strokeStyle = tone;
          ctx.lineWidth = Math.max(0.6, size * 0.21);
          ctx.beginPath();
          ctx.moveTo(sx - ux, sy - uy);
          ctx.lineTo(sx + ux, sy + uy);
          ctx.stroke();
        } else {
          const r = Math.max(0.5, size * 0.16);
          ctx.fillStyle = tone;
          ctx.beginPath();
          if (c.particleShape === 'sphere') ctx.arc(sx, sy, r, 0, Math.PI * 2);
          else {
            const corners = c.particleShape === 'box' ? 4 : 3;
            for (let k = 0; k < corners; k++) {
              const a = live + r2[i] * 6 + (k / corners) * Math.PI * 2;
              ctx.lineTo(sx + Math.cos(a) * r * 1.5, sy + Math.sin(a) * r * 1.5);
            }
          }
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    },
  };
}

/** A field of particles that gather into a rippling ring around the pointer, trail behind it, and blast outward on a click. */
export function LiftField({
  colors = ['#5227FF', '#FF9FFC', '#B497CF'],
  color = '',
  colorMode = 'conic',
  colorSpeed = 0.05,
  particleShape = 'capsule',
  count = 1500,
  particleSize = 0.9,
  particleVariance = 1,
  magnetRadius = 9,
  ringRadius = 7,
  fieldStrength = 10,
  waveAmplitude = 1,
  waveCount = 3,
  waveSpeed = 0.4,
  rotationSpeed = 0,
  pulseSpeed = 3,
  depthFactor = 1,
  ambient = 0.25,
  lerpSpeed = 0.05,
  autoAnimate = true,
  interactive = true,
  clickBurst = true,
  intro = true,
  lightMode = false,
  opacity = 1,
  maxDevicePixelRatio = 2,
  className,
  style,
}: LiftFieldProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cfg: Cfg = {
    colors, color, colorMode, colorSpeed, particleShape, count, particleSize, particleVariance, magnetRadius, ringRadius,
    fieldStrength, waveAmplitude, waveCount, waveSpeed, rotationSpeed, pulseSpeed, depthFactor, ambient, lerpSpeed,
    autoAnimate, interactive, clickBurst, intro, lightMode, opacity, dpr: maxDevicePixelRatio, paused: false,
  };
  const live = useRef(cfg);
  const palette = colors.join('|');

  useEffect(() => {
    live.current = cfg;
  });

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    return mountCanvas(el, cv, (ctx, pointer) => makeAntiGravity(ctx, pointer, el, () => live.current), () => live.current);
  }, [palette, color, count, lightMode]);

  return (
    <div ref={box} aria-hidden data-slot="lift-field" className={cn('pointer-events-none relative block h-80 w-full', className)} style={style}>
      <canvas ref={canvas} className="absolute inset-0 block size-full" />
    </div>
  );
}
