'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export type ParticleFieldProps = {
  /** How many particles there are. */
  particleCount?: number;
  /** How far the particles spread out from the centre. */
  particleSpread?: number;
  /** The speed of the floating motion, twinkle and rotation. */
  speed?: number;
  /** The colours the particles are picked from. */
  particleColors?: string[];
  /** The base size of the particles. Nearer particles are drawn larger. */
  particleBaseSize?: number;
  /** How much particle sizes vary. 0 draws every particle at the base size. */
  sizeRandomness?: number;
  /** The shape of each particle. */
  shape?: 'circle' | 'square' | 'ring' | 'sparkle';
  /** The soft glow around each particle. */
  glow?: number;
  /** How much the particles flicker, 0 to 1. */
  twinkle?: number;
  /** Blurs the nearest particles into soft bokeh, like a camera lens. */
  depthOfField?: number;
  /** Joins nearby particles with thin lines, like a constellation. */
  connections?: boolean;
  /** How close particles need to be to connect, in pixels. */
  connectionDistance?: number;
  /** Sends the particles drifting up like embers, down like snow, or toward you like a starfield. */
  drift?: 'none' | 'up' | 'down' | 'forward';
  /** How fast the particles drift. */
  driftSpeed?: number;
  /** Lets the pointer move the particles. */
  moveParticlesOnHover?: boolean;
  /** `parallax` shifts the whole field away from the pointer; `repel` and `attract` push or pull nearby particles. */
  hoverEffect?: 'parallax' | 'repel' | 'attract';
  /** The strength of the hover effect. */
  particleHoverFactor?: number;
  /** The radius around the pointer that repel and attract reach, in pixels. */
  hoverRadius?: number;
  /** A click sends a burst of light rippling through the particles. */
  clickBurst?: boolean;
  /** Draws softer, slightly see-through particles. */
  alphaParticles?: boolean;
  /** The distance from the camera to the particles. Lower values feel closer and deeper. */
  cameraDistance?: number;
  /** Stops the slow rotation of the whole field. */
  disableRotation?: boolean;
  /** Picks a different particle layout. */
  variation?: number;
  /** Flies the particles in from the distance on mount. */
  intro?: boolean;
  /** The opacity of the whole effect. */
  opacity?: number;
  /** Draws the particles as ink for light backgrounds. */
  lightMode?: boolean;
  /** Freezes the animation. */
  paused?: boolean;
  /** The highest device pixel ratio drawn; the screen's by default, capped at 2. */
  pixelRatio?: number;
  /** How far the particles sway sideways as they float. */
  sway?: number;
  /** How fast the sway moves; 1 is the normal rate. */
  swayRate?: number;
  /** Size of each particle's bright core; 1 is the normal size. */
  coreSize?: number;
  /** How quickly the glow around a particle fades out; higher keeps it tighter. */
  glowFalloff?: number;
  /** Colour of the far particles; the near ones keep the particle colours. Empty uses one colour for all. */
  farColor?: string;
  /** Fades the particles out towards the top and bottom edges, from 0 to 1. */
  fade?: number;
  /** Brightness multiplier for every particle. */
  gain?: number;
  /** Soft glow over the whole field; 0 is off. */
  bloom?: number;
  /** Fine film grain over the field, from 0 to 1. */
  grain?: number;
  /** Darkens the edges, from 0 to 1. */
  vignette?: number;
  /** Colour filled behind the particles. */
  backgroundColor?: string;
  /** Highest frame rate in frames per second; 0 leaves it uncapped. */
  targetFps?: number;
  /** Width as a number of pixels or any CSS length. Left out, it fills its container. */
  width?: number | string;
  /** Height as a number of pixels or any CSS length. Left out, it is 20rem tall. */
  height?: number | string;
  className?: string;
  /** Inline styles for the container. */
  style?: CSSProperties;
};

type Cfg = Required<Omit<ParticleFieldProps, 'className' | 'style' | 'pixelRatio' | 'width' | 'height'>> & { dpr?: number };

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
  state: () => { paused: boolean; dpr?: number; targetFps?: number },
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
    if (now_.targetFps && now - last < 1000 / now_.targetFps - 1) {
      frame = requestAnimationFrame(loop);
      return;
    }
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

const SPRITE = 96;

const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

function makeParticleField(
  ctx: CanvasRenderingContext2D,
  pointer: Pointer,
  host: HTMLElement,
  read: () => Cfg,
): Scene {
  const first = read();
  const farRgb = first.farColor ? rgbOf(first.farColor, host) : null;
  const colours = (first.particleColors.length ? first.particleColors : ['#ffffff']).slice(0, 12).map((value) => {
    const rgb = rgbOf(value, host);
    return first.lightMode && rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11 > 170 ? ([24, 24, 27] as [number, number, number]) : rgb;
  });

  // One sprite per colour: a core with its halo around it. The core fills 30% of the sprite.
  const toSprite = ([r, g, b]: [number, number, number]) => {
    const sprite = document.createElement('canvas');
    sprite.width = SPRITE;
    sprite.height = SPRITE;
    const s = sprite.getContext('2d');
    if (!s) return sprite;
    const mid = SPRITE / 2;
    const core = SPRITE * 0.15 * Math.max(first.coreSize, 0.1);
    const tone = (a: number) => `rgba(${r},${g},${b},${a})`;
    if (first.glow > 0 && !first.lightMode) {
      const halo = s.createRadialGradient(mid, mid, core * 0.6, mid, mid, mid);
      halo.addColorStop(0, tone(Math.min(1, first.glow * 0.55)));
      halo.addColorStop(Math.min(0.9, 0.35 / Math.max(first.glowFalloff, 0.2)), tone(Math.min(1, first.glow * 0.16)));
      halo.addColorStop(1, tone(0));
      s.fillStyle = halo;
      s.fillRect(0, 0, SPRITE, SPRITE);
    }
    if (first.alphaParticles) {
      const soft = s.createRadialGradient(mid, mid, 0, mid, mid, core * 1.5);
      soft.addColorStop(0, tone(0.85));
      soft.addColorStop(1, tone(0));
      s.fillStyle = soft;
    } else s.fillStyle = tone(1);
    s.strokeStyle = tone(1);
    s.beginPath();
    if (first.shape === 'square') s.rect(mid - core, mid - core, core * 2, core * 2);
    else if (first.shape === 'sparkle') {
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const reach = k % 2 === 0 ? core * 1.9 : core * 0.42;
        s.lineTo(mid + Math.cos(a) * reach, mid + Math.sin(a) * reach);
      }
      s.closePath();
    } else s.arc(mid, mid, first.alphaParticles ? core * 1.5 : core, 0, Math.PI * 2);
    if (first.shape === 'ring') {
      s.lineWidth = core * 0.42;
      s.stroke();
    } else s.fill();
    return sprite;
  };
  const sprites = colours.map(toSprite);
  const farSprite = farRgb ? toSprite(farRgb) : null;

  const n = Math.max(0, Math.min(4000, Math.round(first.particleCount)));
  const hx = new Float32Array(n);
  const hy = new Float32Array(n);
  const hz = new Float32Array(n);
  const seed = new Float32Array(n);
  const sx = new Float32Array(n);
  const sy = new Float32Array(n);
  const sa = new Float32Array(n);
  const tone = new Uint8Array(n);
  const salt = Math.round(first.variation * 1000);
  for (let i = 0; i < n; i++) {
    hx[i] = hash(i * 3 + 1 + salt) * 2 - 1;
    hy[i] = hash(i * 3 + 2 + salt) * 2 - 1;
    hz[i] = hash(i * 3 + 3 + salt) * 2 - 1;
    seed[i] = hash(i * 7 + 5 + salt);
    tone[i] = Math.floor(hash(i * 11 + 7 + salt) * sprites.length);
  }
  const bursts: { x: number; y: number; r: number }[] = [];
  let w = 0;
  let h = 0;
  let shiftX = 0;
  let shiftY = 0;
  let travel = 0;
  let spin = 0;

  return {
    resize: (width, height) => {
      w = width;
      h = height;
    },
    press: (x, y) => {
      if (read().clickBurst) bursts.push({ x, y, r: 0 });
    },
    draw: (t, dt) => {
      const c = read();
      const spread = Math.max(c.particleSpread, 0.1);
      const camera = Math.max(c.cameraDistance, 1);
      const focal = h * 1.27;
      const on = pointer.inside && c.moveParticlesOnHover;
      const parallax = on && c.hoverEffect === 'parallax';
      const k = Math.min(1, dt * 4);
      shiftX += ((parallax ? -(pointer.x / w - 0.5) * 2 * c.particleHoverFactor : 0) - shiftX) * k;
      shiftY += ((parallax ? -(pointer.y / h - 0.5) * 2 * c.particleHoverFactor : 0) - shiftY) * k;
      travel += dt * c.driftSpeed * 0.12;
      if (!c.disableRotation) spin += dt * c.speed;
      const ry = spin * 0.5;
      const rx = Math.sin(spin * 0.35) * 0.25;
      const rz = spin * 0.2;
      const cy = Math.cos(ry);
      const syn = Math.sin(ry);
      const cx = Math.cos(rx);
      const sxn = Math.sin(rx);
      const cz = Math.cos(rz);
      const szn = Math.sin(rz);
      const arrive = c.intro ? 1 - Math.pow(1 - clamp01(t / 1.8), 3) : 1;
      const far = hypotFar(w, h);
      for (let b = bursts.length - 1; b >= 0; b--) {
        bursts[b].r += 620 * dt;
        if (bursts[b].r > far) bursts.splice(b, 1);
      }
      const reach = Math.max(c.hoverRadius, 1);
      const push = on && c.hoverEffect !== 'parallax' ? (c.hoverEffect === 'repel' ? 1 : -1) * c.particleHoverFactor : 0;
      const wrap = (v: number) => v - 2 * Math.floor((v + 1) / 2);

      ctx.globalCompositeOperation = c.lightMode ? 'source-over' : 'lighter';
      const whole = clamp01(c.opacity) * arrive;
      for (let i = 0; i < n; i++) {
        const ux = hx[i];
        let uy = hy[i];
        let uz = hz[i];
        if (c.drift === 'up') uy = wrap(uy - travel * (0.6 + seed[i]));
        else if (c.drift === 'down') uy = wrap(uy + travel * (0.6 + seed[i]));
        else if (c.drift === 'forward') uz = wrap(uz + travel * (0.6 + seed[i]));
        const bob = t * c.speed * 3 * c.swayRate + seed[i] * 40;
        let x = (ux + Math.sin(bob) * c.sway) * spread;
        let y = (uy + Math.cos(bob * 0.8) * c.sway) * spread;
        let z = (uz + Math.sin(bob * 0.6) * c.sway) * spread;
        // Turn the whole field: y, then x, then z.
        const x1 = x * cy + z * syn;
        const z1 = -x * syn + z * cy;
        const y2 = y * cx - z1 * sxn;
        const z2 = y * sxn + z1 * cx;
        x = x1 * cz - y2 * szn + shiftX;
        y = x1 * szn + y2 * cz + shiftY;
        z = z2;
        const dist = camera - z + (1 - arrive) * 90;
        if (dist < 0.4) {
          sa[i] = 0;
          continue;
        }
        let px = w / 2 + (x / dist) * focal;
        let py = h / 2 + (y / dist) * focal;
        if (push !== 0) {
          const dx = px - pointer.x;
          const dy = py - pointer.y;
          const d = Math.sqrt(dx * dx + dy * dy) + 0.001;
          if (d < reach) {
            const f = (1 - d / reach) * (1 - d / reach) * 46 * push;
            px += (dx / d) * f;
            py += (dy / d) * f;
          }
        }
        const vary = 1 + c.sizeRandomness * (seed[i] * 1.6 - 0.8);
        let size = (c.particleBaseSize / 100) * Math.max(vary, 0.15) * (52 / dist);
        let alpha = 1;
        if (c.twinkle > 0) alpha *= 1 - clamp01(c.twinkle) * (0.5 + 0.5 * Math.sin(t * (2 + c.speed * 26) * (0.4 + seed[i]) + seed[i] * 90));
        if (c.depthOfField > 0) {
          const blur = Math.max(0, 1 - dist / (camera * 0.75)) * c.depthOfField;
          size *= 1 + blur * 5;
          alpha /= 1 + blur * 7;
        }
        for (const burst of bursts) {
          const off = (Math.hypot(px - burst.x, py - burst.y) - burst.r) / 70;
          if (off > -2 && off < 2) {
            const flash = Math.exp(-off * off) * (1 - burst.r / far);
            alpha = Math.min(1, alpha + flash * 0.3);
            size *= 1 + flash * 0.2;
          }
        }
        if (c.fade > 0) {
          const edge = Math.max(c.fade, 0.01) * h * 0.5;
          alpha *= clamp01(Math.min(py, h - py) / edge);
        }
        sx[i] = px;
        sy[i] = py;
        sa[i] = alpha;
        if (px < -40 || py < -40 || px > w + 40 || py > h + 40) continue;
        const side = Math.max(size, 0.5) / 0.3;
        const lum = Math.min(1, alpha * c.gain * whole * (size < 0.5 ? size * 2 : 1));
        if (farSprite) {
          const near = clamp01(0.5 + z / (2 * spread));
          ctx.globalAlpha = lum * near;
          ctx.drawImage(sprites[tone[i]], px - side / 2, py - side / 2, side, side);
          ctx.globalAlpha = lum * (1 - near);
          ctx.drawImage(farSprite, px - side / 2, py - side / 2, side, side);
        } else {
          ctx.globalAlpha = lum;
          ctx.drawImage(sprites[tone[i]], px - side / 2, py - side / 2, side, side);
        }
      }

      if (c.connections) {
        const near = Math.max(c.connectionDistance, 1);
        const limit = Math.min(n, 600);
        const [r, g, b] = colours[0];
        ctx.lineWidth = 0.6;
        for (let i = 0; i < limit; i++) {
          if (sa[i] <= 0) continue;
          for (let j = i + 1; j < limit; j++) {
            const dx = sx[i] - sx[j];
            if (dx > near || dx < -near) continue;
            const dy = sy[i] - sy[j];
            const d2 = dx * dx + dy * dy;
            if (d2 > near * near || sa[j] <= 0) continue;
            ctx.globalAlpha = (1 - Math.sqrt(d2) / near) * 0.5 * whole;
            ctx.strokeStyle = `rgb(${r},${g},${b})`;
            ctx.beginPath();
            ctx.moveTo(sx[i], sy[i]);
            ctx.lineTo(sx[j], sy[j]);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    },
  };
}

const hypotFar = (w: number, h: number) => Math.hypot(w, h) * 1.05;

const px = (v?: number | string) => (typeof v === 'string' && /^\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : v);

/** A slowly turning cloud of particles in depth that twinkles, shifts with the pointer and ripples with light on a click. */
export function ParticleField({
  particleCount = 200,
  particleSpread = 10,
  speed = 0.1,
  particleColors = ['#ffffff'],
  particleBaseSize = 100,
  sizeRandomness = 1,
  shape = 'circle',
  glow = 0.5,
  twinkle = 0.3,
  depthOfField = 0,
  connections = false,
  connectionDistance = 110,
  drift = 'none',
  driftSpeed = 1,
  moveParticlesOnHover = true,
  hoverEffect = 'parallax',
  particleHoverFactor = 1,
  hoverRadius = 140,
  clickBurst = true,
  alphaParticles = false,
  cameraDistance = 20,
  disableRotation = false,
  variation = 0,
  intro = true,
  opacity = 1,
  lightMode = false,
  paused = false,
  pixelRatio,
  sway = 0.02,
  swayRate = 1,
  coreSize = 1,
  glowFalloff = 1,
  farColor = '',
  fade = 0,
  gain = 1,
  bloom = 0,
  grain = 0,
  vignette = 0,
  backgroundColor = 'transparent',
  targetFps = 0,
  width,
  height,
  className,
  style,
}: ParticleFieldProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cfg: Cfg = {
    particleCount, particleSpread, speed, particleColors, particleBaseSize, sizeRandomness, shape, glow, twinkle, depthOfField,
    connections, connectionDistance, drift, driftSpeed, moveParticlesOnHover, hoverEffect, particleHoverFactor, hoverRadius,
    clickBurst, alphaParticles, cameraDistance, disableRotation, variation, intro, opacity, lightMode, paused, dpr: pixelRatio,
    sway, swayRate, coreSize, glowFalloff, farColor, fade, gain, bloom, grain, vignette, backgroundColor, targetFps,
  };
  const live = useRef(cfg);
  const palette = particleColors.join('|');

  useEffect(() => {
    live.current = cfg;
  });

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    return mountCanvas(el, cv, (ctx, pointer) => makeParticleField(ctx, pointer, el, () => live.current), () => live.current);
  }, [palette, particleCount, shape, glow, alphaParticles, variation, lightMode, coreSize, glowFalloff, farColor]);

  return (
    <div ref={box} aria-hidden data-slot="particle-field" className={cn('pointer-events-none relative block h-80 w-full', className)} style={{ width: px(width), height: px(height), backgroundColor: backgroundColor === 'transparent' ? undefined : backgroundColor, ...style }}>
      <canvas
        ref={canvas}
        className="absolute inset-0 block size-full"
        style={bloom > 0 ? { filter: `brightness(${1 + bloom * 0.25}) drop-shadow(0 0 ${bloom * 10}px rgb(255 255 255 / 0.35))` } : undefined}
      />
      {vignette > 0 ? (
        <div
          style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse at center, transparent 45%, rgb(0 0 0 / ${vignette * 0.7}) 100%)` }}
        />
      ) : null}
      {grain > 0 ? (
        <div
          style={{ position: 'absolute', inset: 0, opacity: Math.min(grain * 3, 1), mixBlendMode: 'overlay', backgroundImage: GRAIN }}
        />
      ) : null}
    </div>
  );
}
