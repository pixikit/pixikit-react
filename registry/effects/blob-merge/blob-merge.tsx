'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type BlobMergeProps = {
  /** The colour of the blobs; any CSS colour. */
  color?: string;
  /** The colour of the pointer blob. It blends smoothly into any blob it merges with. */
  cursorBallColor?: string;
  /** Filled blobs, a single outline, or an outline with contour rings around it. */
  variant?: 'solid' | 'outline' | 'contour';
  /** How the blobs move: orbiting a cluster, drifting across the area, or rising and sinking like a lava lamp. */
  motion?: 'orbit' | 'drift' | 'lava';
  /** The speed of the motion. */
  speed?: number;
  /** The size of the world shown in the view. Higher values zoom out and make the blobs smaller. */
  animationSize?: number;
  /** The number of blobs, up to 50. */
  ballCount?: number;
  /** How far the blobs travel from the centre. Lower values pack them together. */
  clumpFactor?: number;
  /** How far blobs reach toward each other before merging, 0 to 1. */
  gooeyness?: number;
  /** How strongly merged blobs cling together before the neck between them snaps, 0 to 1. */
  stickiness?: number;
  /** How much blobs stretch in the direction they move, 0 to 1. */
  stretch?: number;
  /** How much blobs jiggle after stretching or being pushed, 0 to 1. */
  wobble?: number;
  /** The pointer blob follows the pointer and pushes the others aside. It orbits on its own otherwise. */
  enableMouseInteraction?: boolean;
  /** The size of the pointer blob. */
  cursorBallSize?: number;
  /** How quickly the pointer blob catches up with the pointer. Lower is smoother. */
  hoverSmoothness?: number;
  /** A click makes the pointer blob pulse and splash the others outward before they flow back. */
  clickBurst?: boolean;
  /** The width of the lines in the outline and contour variants, in pixels. */
  lineWidth?: number;
  /** The number of contour rings around the outline. */
  rings?: number;
  /** Starts as a single drop that buds into the blobs the first time it comes into view. */
  intro?: boolean;
  /** Renders on a transparent background instead of black. */
  enableTransparency?: boolean;
  /** Freezes the animation. */
  paused?: boolean;
  /** The highest device pixel ratio drawn; the screen's by default, capped at 2. */
  dpr?: number;
  className?: string;
  /** Inline styles for the container. */
  style?: CSSProperties;
};

type Tracker = { x: number; y: number; vx: number; vy: number; inside: boolean; down: boolean; stop: () => void };

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** A repeatable 0..1 value for an integer. */
function hash(n: number): number {
  let h = (n | 0) * 374761393 + 668265263;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Follows the pointer over an element in 0..1 units with y up, in layout pixels so ancestor transforms do not skew it. */
function trackPointer(el: HTMLElement, press?: (x: number, y: number) => void, release?: (x: number, y: number) => void): Tracker {
  const state: Tracker = { x: 0.5, y: 0.5, vx: 0, vy: 0, inside: false, down: false, stop: () => {} };
  let stamp = 0;
  const locate = (event: PointerEvent) => {
    const r = el.getBoundingClientRect();
    const x = (event.clientX - r.left) / Math.max(r.width, 1);
    const y = 1 - (event.clientY - r.top) / Math.max(r.height, 1);
    const now = performance.now();
    const gap = Math.max((now - stamp) / 1000, 0.008);
    if (state.inside && gap < 0.2) {
      state.vx += ((x - state.x) / gap - state.vx) * 0.4;
      state.vy += ((y - state.y) / gap - state.vy) * 0.4;
    }
    stamp = now;
    state.x = x;
    state.y = y;
    state.inside = x >= 0 && y >= 0 && x <= 1 && y <= 1;
  };
  const onDown = (event: PointerEvent) => {
    locate(event);
    if (!state.inside) return;
    state.down = true;
    press?.(state.x, state.y);
  };
  const onUp = (event: PointerEvent) => {
    locate(event);
    if (state.down) release?.(state.x, state.y);
    state.down = false;
  };
  const onLeave = () => {
    state.inside = false;
    state.down = false;
  };
  window.addEventListener('pointermove', locate, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  window.addEventListener('blur', onLeave);
  state.stop = () => {
    window.removeEventListener('pointermove', locate);
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('blur', onLeave);
  };
  return state;
}

/** A clock read once per frame: `[seconds, delta]`. It stops while paused and rests on a settled frame for reduced motion. */
function makeClock(): (paused: boolean) => [number, number] {
  const still = reducedMotion();
  let last = 0;
  let t = still ? 8 : 0;
  return (paused) => {
    const now = performance.now();
    const dt = last && !paused && !still ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    t += dt;
    return [t, dt];
  };
}

const MAX = 51;

const FRAGMENT = `
uniform vec4 uB[${MAX}];
uniform vec2 uD[${MAX}];
uniform float uCount;
uniform vec3 uColor;
uniform vec3 uCursor;
uniform float uPow;
uniform float uIso;
uniform float uVariant;
uniform float uLine;
uniform float uRings;
uniform float uMean;
uniform float uOpaque;
void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y;
  float f = 0.0;
  float fc = 0.0;
  vec2 g = vec2(0.0);
  for (int i = 0; i < ${MAX}; i++) {
    if (float(i) >= uCount) break;
    vec4 b = uB[i];
    vec2 dir = uD[i];
    vec2 d = p - b.xy;
    float along = dot(d, dir);
    float s = 1.0 + b.w;
    vec2 q = dir * (along / s) + (d - dir * along) * s;
    float d2 = dot(q, q) + 1e-7;
    float v = pow(b.z * b.z / d2, uPow);
    vec2 gq = -2.0 * uPow * v * q / d2;
    float ga = dot(gq, dir);
    g += dir * (ga / s) + (gq - dir * ga) * s;
    f += v;
    if (float(i) > uCount - 1.5) fc = v;
  }
  float px = 1.0 / uResolution.y;
  float sd = (f - uIso) / max(length(g), 1e-4);
  float a;
  if (uVariant < 0.5) {
    a = smoothstep(-px, px, sd);
  } else {
    float hw = uLine * 0.5;
    a = 1.0 - smoothstep(hw - px, hw + px, abs(sd));
    if (uVariant > 1.5) {
      float out_ = (pow(max(f / uIso, 1e-5), -0.5 / uPow) - 1.0) * uMean;
      for (int k = 1; k <= 12; k++) {
        if (float(k) > uRings) break;
        float at = out_ - float(k) * 0.03;
        float w = (1.0 + float(k) * 0.35) * px;
        float ring = 1.0 - smoothstep(hw * 0.7 + w * 0.2, hw * 0.7 + w * 1.6, abs(at));
        a = max(a, ring * (1.0 - float(k) / (uRings + 1.0)) * 0.8 * step(0.0, out_));
      }
    }
  }
  vec3 col = mix(uColor, uCursor, smoothstep(0.25, 0.75, fc / max(f, 1e-5)));
  gl_FragColor = vec4(col * a, mix(a, 1.0, uOpaque));
}`;

/** Gooey blobs that drift, merge and split; one follows the pointer and pushes the rest, and a click splashes them apart. */
export function BlobMerge({
  color = '#ffffff',
  cursorBallColor = '#ffffff',
  variant = 'solid',
  motion = 'orbit',
  speed = 0.3,
  animationSize = 30,
  ballCount = 15,
  clumpFactor = 1,
  gooeyness = 0.5,
  stickiness = 0.5,
  stretch = 0.5,
  wobble = 0.5,
  enableMouseInteraction = true,
  cursorBallSize = 3,
  hoverSmoothness = 0.1,
  clickBurst = true,
  lineWidth = 1.5,
  rings = 4,
  intro = true,
  enableTransparency = false,
  paused = false,
  dpr,
  className,
  style,
}: BlobMergeProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cfg = {
    color, cursorBallColor, variant, motion, speed, animationSize, ballCount, clumpFactor, gooeyness, stickiness, stretch, wobble,
    enableMouseInteraction, cursorBallSize, hoverSmoothness, clickBurst, lineWidth, rings, intro, enableTransparency, paused,
  };
  const live = useRef(cfg);

  useEffect(() => {
    live.current = cfg;
  });

  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const clock = makeClock();
    const x = new Float32Array(MAX);
    const y = new Float32Array(MAX);
    const ox = new Float32Array(MAX);
    const oy = new Float32Array(MAX);
    const kx = new Float32Array(MAX);
    const ky = new Float32Array(MAX);
    const dx = new Float32Array(MAX).fill(1);
    const dy = new Float32Array(MAX);
    const sq = new Float32Array(MAX);
    let cx = 0;
    let cy = 0;
    let pulse = 0;
    let travel = 0;
    let started = false;
    const values: Record<string, ShaderValue> = {};

    const pointer = trackPointer(el, () => {
      const c = live.current;
      if (!c.clickBurst) return;
      pulse = 1;
      const n = Math.min(MAX - 1, Math.max(0, Math.round(c.ballCount)));
      for (let i = 0; i < n; i++) {
        const ux = x[i] - cx;
        const uy = y[i] - cy;
        const d = Math.hypot(ux, uy) + 0.001;
        const force = (c.animationSize * 1.1) / (1 + d * 0.25);
        kx[i] += (ux / d) * force;
        ky[i] += (uy / d) * force;
      }
    });

    const stop = mountShader(cv, {
      fragment: FRAGMENT,
      maxDpr: Math.min(Math.max(dpr || 2, 0.5), 2),
      uniforms: () => {
        const c = live.current;
        const [t, dt] = clock(c.paused);
        const world = Math.max(c.animationSize, 1);
        const aspect = el.clientWidth / Math.max(el.clientHeight, 1);
        const n = Math.min(MAX - 1, Math.max(0, Math.round(c.ballCount)));
        travel += dt * c.speed;
        const bud = c.intro ? 1 - Math.pow(1 - clamp01(t / 1.8), 3) : 1;
        const reach = world * 0.33 * c.clumpFactor;
        const spring = 30 - 18 * clamp01(c.wobble);
        const damping = 9 - 6.5 * clamp01(c.wobble);
        let mean = 0;

        // The pointer blob: it follows the pointer, or wanders when there is none.
        let tx = Math.cos(travel * 1.3) * reach * 0.8;
        let ty = Math.sin(travel * 1.7) * reach * 0.6;
        if (c.enableMouseInteraction && pointer.inside) {
          tx = (pointer.x - 0.5) * world * aspect;
          ty = (pointer.y - 0.5) * world;
        }
        const chase = started ? 1 - Math.pow(1 - clamp01(c.hoverSmoothness), dt * 60) : 1;
        cx += (tx - cx) * chase;
        cy += (ty - cy) * chase;
        started = true;
        pulse *= Math.exp(-dt * 4);
        const cursorR = c.cursorBallSize * 0.55 * (1 + pulse * 0.7);

        for (let i = 0; i <= n; i++) {
          const a = hash(i * 5 + 1);
          const b = hash(i * 5 + 2);
          const r = i === n ? cursorR : 0.6 + hash(i * 5 + 3) * 1.25;
          let gx = cx;
          let gy = cy;
          if (i < n) {
            const turn = travel * (0.7 + b * 1.6) * (i % 2 ? -1 : 1) + a * 6.283;
            if (c.motion === 'drift') {
              const span = world * aspect * 0.5 * c.clumpFactor;
              const tall = world * 0.5 * c.clumpFactor;
              const ux = (a * 2 - 1) * span + travel * (0.6 + b) * 4 * (i % 2 ? -1 : 1);
              const uy = (b * 2 - 1) * tall + travel * (0.4 + a) * 3 * (i % 3 ? 1 : -1);
              gx = Math.abs(((ux / span + 1) % 4 + 4) % 4 - 2) * span - span;
              gy = Math.abs(((uy / tall + 1) % 4 + 4) % 4 - 2) * tall - tall;
            } else if (c.motion === 'lava') {
              gx = (a * 2 - 1) * world * aspect * 0.32 * c.clumpFactor + Math.sin(turn * 0.6) * 1.2;
              gy = Math.sin(travel * (0.5 + b * 0.9) + a * 6.283) * world * 0.42 * c.clumpFactor;
            } else {
              const far = reach * (0.25 + 0.75 * b);
              gx = Math.cos(turn) * far + Math.cos(turn * 0.63 + b * 9) * far * 0.45;
              gy = Math.sin(turn) * far * 0.8 + Math.sin(turn * 0.71 + a * 9) * far * 0.45;
            }
            // Blobs step aside for the pointer blob and settle back.
            const ux = gx + ox[i] - cx;
            const uy = gy + oy[i] - cy;
            const d = Math.hypot(ux, uy) + 0.001;
            const room = (r + cursorR) * 1.15;
            if (c.enableMouseInteraction && d < room) {
              kx[i] += (ux / d) * (room - d) * 60 * dt;
              ky[i] += (uy / d) * (room - d) * 60 * dt;
            }
            kx[i] += (-spring * ox[i] - damping * kx[i]) * dt;
            ky[i] += (-spring * oy[i] - damping * ky[i]) * dt;
            ox[i] += kx[i] * dt;
            oy[i] += ky[i] * dt;
            gx = (gx + ox[i]) * bud;
            gy = (gy + oy[i]) * bud;
          }
          if (dt > 0) {
            const vx = (gx - x[i]) / dt;
            const vy = (gy - y[i]) / dt;
            const pace = Math.hypot(vx, vy);
            if (pace > 0.05) {
              dx[i] += (vx / pace - dx[i]) * 0.2;
              dy[i] += (vy / pace - dy[i]) * 0.2;
            }
            const goal = Math.min(0.45, (pace / world) * 0.9) * clamp01(c.stretch) * 2;
            sq[i] += (goal - sq[i]) * Math.min(1, dt * (10 - 6 * clamp01(c.wobble)));
          }
          x[i] = gx;
          y[i] = gy;
          const norm = Math.hypot(dx[i], dy[i]) || 1;
          const jiggle = 1 + clamp01(c.wobble) * 0.05 * Math.sin(t * 4 + a * 40);
          const size = (i < n ? r * (0.55 + 0.45 * bud) * (i === 0 ? 1 + (1 - bud) * 1.4 : 1) : r) * jiggle;
          values[`uB[${i}]`] = [x[i] / world, y[i] / world, size / world, sq[i]];
          values[`uD[${i}]`] = [dx[i] / norm, dy[i] / norm];
          mean += size / world;
        }
        values.uCount = n + 1;
        values.uColor = cssColor(c.color, el);
        values.uCursor = cssColor(c.cursorBallColor, el);
        values.uPow = 1.9 - 1.0 * clamp01(c.gooeyness);
        values.uIso = 1.2 - 0.4 * clamp01(c.stickiness);
        values.uVariant = c.variant === 'solid' ? 0 : c.variant === 'outline' ? 1 : 2;
        values.uLine = Math.max(c.lineWidth, 0.5) / Math.max(el.clientHeight, 1);
        values.uRings = Math.min(12, Math.max(0, Math.round(c.rings)));
        values.uMean = mean / (n + 1);
        values.uOpaque = c.enableTransparency ? 0 : 1;
        return values;
      },
    });
    return () => {
      stop();
      pointer.stop();
    };
  }, [dpr]);

  return (
    <div ref={box} aria-hidden data-slot="blob-merge" className={cn('pointer-events-none relative block h-80 w-full', className)} style={style}>
      <canvas ref={canvas} className="absolute inset-0 block size-full" />
    </div>
  );
}
