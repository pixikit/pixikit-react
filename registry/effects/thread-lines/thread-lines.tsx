'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type ThreadLinesProps = {
  /** The colour of the threads: any CSS colour, or an RGB array from 0 to 1. */
  color?: string | number[];
  /** The colour the outer threads blend toward. Leave it empty for a single colour. */
  accentColor?: string | number[];
  /** The number of threads. */
  lineCount?: number;
  /** The width of the threads. */
  thickness?: number;
  /** How much the threads soften as they separate. 0 keeps every thread crisp. */
  softness?: number;
  /** The height of the waves. */
  amplitude?: number;
  /** The spacing between the threads. 0 starts them all from a single line. */
  distance?: number;
  /** How many waves run along each thread. */
  waves?: number;
  /** The animation speed. 0 holds the threads still. */
  speed?: number;
  /** Where the first thread leaves the bundle, from 0 at the start to 1 at the end. */
  split?: number;
  /** How gradually the other threads peel away after the first one. */
  fray?: number;
  /** The direction of the threads, in degrees. */
  angle?: number;
  /** How much the outer threads fade away, from 0 for all equally bright to 1. */
  taper?: number;
  /** The brightness of the threads, 0.25 to 2. */
  brightness?: number;
  /** How far the threads move aside around the pointer, 0 to 1. */
  parting?: number;
  /** Lets the pointer steer the waves: sideways shifts them, up and down changes their height. */
  enableMouseInteraction?: boolean;
  /** Fades the edges into the page, 0 to 1. */
  fade?: number;
  /** The opacity of the whole effect. */
  opacity?: number;
  /** Changes the wave pattern. */
  seed?: number;
  /** Freezes the animation. */
  paused?: boolean;
  className?: string;
};

type Tracker = { x: number; y: number; vx: number; vy: number; inside: boolean; down: boolean; stop: () => void };

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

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

const FRAGMENT = `
uniform vec3 uColor;
uniform vec3 uAccent;
uniform float uCount;
uniform float uThick;
uniform float uSoft;
uniform float uAmp;
uniform float uDist;
uniform float uWaves;
uniform float uT;
uniform float uSplit;
uniform float uFray;
uniform float uAngle;
uniform float uTaper;
uniform float uBright;
uniform float uPart;
uniform vec2 uMouse;
uniform float uSteer;
uniform float uFade;
uniform float uAlpha;
uniform float uSeed;
void main() {
  float aspect = uResolution.x / uResolution.y;
  vec2 p = gl_FragCoord.xy / uResolution.y;
  vec2 dir = vec2(sin(uAngle), cos(uAngle));
  // The bundle starts in the corner the threads point away from.
  vec2 origin = vec2(dir.x >= 0.0 ? -0.02 : aspect + 0.02, dir.y >= 0.0 ? -0.02 : 1.02);
  float rot = uAngle - 0.4363;
  mat2 turn = mat2(cos(rot), -sin(rot), sin(rot), cos(rot));
  vec2 flip = vec2(dir.x >= 0.0 ? 1.0 : -1.0, dir.y >= 0.0 ? 1.0 : -1.0);
  vec2 q = turn * ((p - origin) * flip);
  vec2 m = turn * ((vec2(uMouse.x * aspect, uMouse.y) - origin) * flip);
  float u = q.x;
  float v = q.y;
  float phase = uT + uSeed * 4.7 + (uMouse.x - 0.5) * 3.0 * uSteer;
  float amp = uAmp * (1.0 + (uMouse.y - 0.5) * 1.2 * uSteer);
  float px = 1.0 / uResolution.y;
  float reach = 0.45 + 0.3 * uFray;
  float rise = smoothstep(uSplit - 0.04, uSplit + reach, u);
  float rise2 = smoothstep(uSplit - 0.04, uSplit + reach, u + 0.01);
  float sum = 0.0;
  float tint = 0.0;
  for (int n = 0; n < 160; n++) {
    float i = float(n);
    if (i >= uCount) break;
    float t = uCount > 1.5 ? i / (uCount - 1.0) : 0.0;
    float top = 0.86 - t * uDist * 1.75;
    float a1 = 6.2832 * (uWaves * u * 0.55 - 2.2 * t) + phase;
    float a2 = 6.2832 * (uWaves * u * 1.3 + 0.6 * t) - phase * 0.7;
    float at = rise * (top + amp * 0.038 * sin(a1) + amp * 0.02 * sin(a2));
    float next = rise2 * (top + amp * 0.038 * sin(a1 + 0.0346 * uWaves) + amp * 0.02 * sin(a2 + 0.0817 * uWaves));
    at += uPart * 0.12 * sign(at - m.y) * exp(-((u - m.x) * (u - m.x) * 8.0 + (at - m.y) * (at - m.y) * 30.0));
    float slope = (next - at) * 100.0;
    float blur = 1.0 + uSoft * 4.0 * rise * (0.2 + abs(sin(a1 * 0.5 + 0.8)));
    float w = max(uThick, 0.1) * 1.5 * px * blur;
    float line = 1.0 - smoothstep(w * 0.3, w * 1.3, abs(v - at) / sqrt(1.0 + slope * slope));
    float gain = (1.0 - uTaper * 0.6 * t) / pow(blur, 0.55);
    sum += line * gain;
    tint += line * gain * t;
  }
  float head = smoothstep(-0.02, 0.0, u);
  float edge = min(min(p.x / aspect, 1.0 - p.x / aspect), min(p.y, 1.0 - p.y));
  float fade = mix(1.0, smoothstep(0.0, 0.3, edge), uFade);
  float a = clamp(sum * uBright * 0.36, 0.0, 1.0) * head * fade * uAlpha;
  vec3 col = mix(uColor, uAccent, clamp(tint / max(sum, 1e-4), 0.0, 1.0));
  gl_FragColor = vec4(col * a, a);
}`;

const rgb = (value: string | number[], el: Element): [number, number, number] =>
  typeof value === 'string' ? cssColor(value, el) : [value[0] ?? 1, value[1] ?? 1, value[2] ?? 1];

/** A bundle of fine threads that peels apart into a waving sheet of light, folding where the threads cross. */
export function ThreadLines({
  color = '#ffffff',
  accentColor = '',
  lineCount = 90,
  thickness = 0.6,
  softness = 1.3,
  amplitude = 1.7,
  distance = 0.4,
  waves = 1.05,
  speed = 0.6,
  split = 0.04,
  fray = 0.5,
  angle = 25,
  taper = 0.85,
  brightness = 1.4,
  parting = 0,
  enableMouseInteraction = false,
  fade = 0,
  opacity = 1,
  seed = 0,
  paused = false,
  className,
}: ThreadLinesProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cfg = {
    color, accentColor, lineCount, thickness, softness, amplitude, distance, waves, speed, split, fray, angle, taper, brightness,
    parting, enableMouseInteraction, fade, opacity, seed, paused,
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
    const pointer = trackPointer(el);
    let flow = 0;
    let mx = 0.5;
    let my = 0.5;
    const stop = mountShader(cv, {
      fragment: FRAGMENT,
      uniforms: () => {
        const c = live.current;
        const [, dt] = clock(c.paused);
        flow += dt * c.speed;
        const k = Math.min(1, dt * 5);
        mx += ((pointer.inside ? pointer.x : 0.5) - mx) * k;
        my += ((pointer.inside ? pointer.y : 0.5) - my) * k;
        const tone = rgb(c.color, el);
        const empty = typeof c.accentColor === 'string' ? !c.accentColor : !c.accentColor.length;
        const values: Record<string, ShaderValue> = {
          uColor: tone,
          uAccent: empty ? tone : rgb(c.accentColor, el),
          uCount: Math.min(160, Math.max(1, Math.round(c.lineCount))),
          uThick: c.thickness,
          uSoft: Math.max(c.softness, 0),
          uAmp: c.amplitude,
          uDist: c.distance,
          uWaves: c.waves,
          uT: flow,
          uSplit: c.split,
          uFray: Math.max(c.fray, 0),
          uAngle: (c.angle * Math.PI) / 180,
          uTaper: clamp01(c.taper),
          uBright: Math.min(Math.max(c.brightness, 0.25), 2),
          uPart: clamp01(c.parting) * (pointer.inside ? 1 : 0),
          uMouse: [mx, my],
          uSteer: c.enableMouseInteraction ? 1 : 0,
          uFade: clamp01(c.fade),
          uAlpha: clamp01(c.opacity),
          uSeed: c.seed,
        };
        return values;
      },
    });
    return () => {
      stop();
      pointer.stop();
    };
  }, []);

  return (
    <div ref={box} aria-hidden data-slot="thread-lines" className={cn('pointer-events-none relative block h-80 w-full', className)}>
      <canvas ref={canvas} className="absolute inset-0 block size-full" />
    </div>
  );
}
