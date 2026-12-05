'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type StrandWebProps = {
  /** The gradient across the threads, from the first thread to the last. Up to six colours. */
  colors?: string[];
  /** The hot colour where threads overlap and converge. */
  coreColor?: string;
  /** Fills the canvas behind the threads. `transparent` lets the page show through. */
  backgroundColor?: string;
  /** Draws crisp ink strokes for light backgrounds instead of glowing light. */
  lightMode?: boolean;
  /** The number of threads, up to 24. */
  threadCount?: number;
  /** How fast the threads weave. */
  speed?: number;
  /** How many waves fit across the width. */
  frequency?: number;
  /** How far the threads fan away from the pinch. */
  spread?: number;
  /** How much wider each next thread swings, nesting them inside each other. */
  taper?: number;
  /** The height of the weave, from bottom 0 to top 1. */
  position?: number;
  /** Where the threads converge across the width, 0 to 1. */
  pinch?: number;
  /** The number of pinch points. More than one braids the threads through each of them. */
  nodes?: number;
  /** The rotation of the whole weave, in degrees. */
  angle?: number;
  /** The strength of the light around each thread. */
  glow?: number;
  /** How quickly the glow fades. Higher is tighter. */
  falloff?: number;
  /** The width of the threads. */
  thickness?: number;
  /** The overall brightness. */
  brightness?: number;
  /** The opacity of the whole effect. */
  opacity?: number;
  /** Twists the threads in 3D, so strands behind the bundle turn thinner and dimmer. */
  depth?: number;
  /** The strength of light pulses that travel along the threads toward the pinch. */
  pulses?: number;
  /** Weaves each side of the pinch as a mirror. */
  mirror?: boolean;
  /** Adds a gentle, uneven sway to each thread. */
  shimmer?: boolean;
  /** Fades the threads out toward both ends so they melt into the page. */
  fade?: number;
  /** Film grain in the light. 0 turns it off. */
  grain?: number;
  /** Draws the threads in one after another the first time they come into view, each led by a soft light. */
  intro?: boolean;
  /** The strand nearest the pointer lights up while the others recede. */
  mouseInteraction?: boolean;
  /** How strongly the focused strand stands out from the rest. */
  mouseStrength?: number;
  /** A click sends light along every thread, gathering in the pinch and fading out the far side. */
  pulseOnClick?: boolean;
  /** Freezes the weaving. */
  paused?: boolean;
  /** The highest device pixel ratio of the canvas. */
  dpr?: number;
  className?: string;
  /** Inline styles for the container. */
  style?: CSSProperties;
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
uniform vec3 uC0; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3; uniform vec3 uC4; uniform vec3 uC5;
uniform float uColors;
uniform vec3 uCore;
uniform float uInk;
uniform float uCount;
uniform float uT;
uniform float uFreq;
uniform float uSpread;
uniform float uTaper;
uniform float uPos;
uniform float uPinch;
uniform float uNodes;
uniform float uAngle;
uniform float uGlow;
uniform float uFalloff;
uniform float uThick;
uniform float uBright;
uniform float uAlpha;
uniform float uDepth;
uniform float uPulses;
uniform float uMirror;
uniform float uShimmer;
uniform float uFade;
uniform float uGrain;
uniform float uIntro;
uniform vec2 uMouse;
uniform float uFocus;
uniform float uClick;
vec3 ramp(float k) {
  float at = clamp(k, 0.0, 1.0) * (uColors - 1.0);
  vec3 c = uC0;
  c = mix(c, uC1, clamp(at, 0.0, 1.0));
  c = mix(c, uC2, clamp(at - 1.0, 0.0, 1.0));
  c = mix(c, uC3, clamp(at - 2.0, 0.0, 1.0));
  c = mix(c, uC4, clamp(at - 3.0, 0.0, 1.0));
  c = mix(c, uC5, clamp(at - 4.0, 0.0, 1.0));
  return c;
}
float rnd(float n) { return fract(sin(n * 91.345) * 47453.5453); }
// Height of thread i at x, and its place in depth (-1 back .. 1 front).
vec2 strand(float i, float x) {
  float k = (i + 1.0) / uCount;
  float off = x - uPinch;
  float xm = mix(off, abs(off), uMirror);
  float env = abs(sin(3.14159 * uNodes * off));
  float swing = uSpread * mix(1.0, 0.35 + 1.9 * k, uTaper);
  float arg = uFreq * xm * (0.55 + 0.9 * rnd(i + 3.0)) + uT * (0.6 + rnd(i + 7.0)) * (mod(i, 2.0) < 0.5 ? 1.0 : -1.0) + rnd(i) * 6.283;
  float wave = sin(arg) + uShimmer * 0.25 * sin(xm * 13.0 + uT * 2.3 + i * 5.1);
  return vec2(uPos + swing * env * wave, cos(arg));
}
void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  float aspect = uResolution.x / uResolution.y;
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  float ca = cos(uAngle);
  float sa = sin(uAngle);
  p = vec2(ca * p.x + sa * p.y, -sa * p.x + ca * p.y);
  float x = p.x / aspect + 0.5;
  float y = p.y + 0.5;
  float px = 1.0 / uResolution.y;
  vec3 light = vec3(0.0);
  float total = 0.0;
  float inkA = 0.0;
  vec3 inkC = vec3(0.0);
  for (int n = 0; n < 24; n++) {
    float i = float(n);
    if (i >= uCount) break;
    vec2 s = strand(i, x);
    float d = abs(y - s.x);
    float back = mix(1.0, 0.45 + 0.55 * (0.5 + 0.5 * s.y), uDepth);
    float w = max(uThick * 1.1 * back, 0.4) * px;
    float line = 1.0 - smoothstep(w * 0.4, w * 1.4, d);
    float halo = uGlow / pow(d + 0.004, 0.4 + uFalloff);
    float gain = back;
    // The strand nearest the pointer stands out.
    float near = exp(-pow((strand(i, uMouse.x).x - uMouse.y) * 16.0, 2.0));
    gain *= mix(1.0, mix(1.0 - 0.3 * uFocus, 1.0 + 0.5 * uFocus, near), step(0.001, uFocus));
    float xm = abs(x - uPinch);
    gain *= 1.0 + uPulses * 3.0 * pow(max(0.0, sin(xm * 9.0 + uT * 6.0 + i * 2.1)), 14.0);
    gain *= 1.0 + 1.2 * exp(-pow((xm - (0.75 - uClick * 0.9)) * 9.0, 2.0)) * step(uClick, 1.6) * step(0.0001, uClick);
    // Intro: each thread is drawn from the left, led by a light.
    float head = uIntro * 1.6 - i * 0.07;
    float drawn = smoothstep(head, head - 0.04, x);
    gain = gain * drawn + 5.0 * exp(-pow((x - head) * 30.0, 2.0)) * step(uIntro, 0.999);
    vec3 c = ramp(uCount > 1.5 ? i / (uCount - 1.0) : 0.0);
    light += c * (line + halo) * gain;
    total += (line + halo) * gain;
    inkC = mix(inkC, c, line * clamp(gain, 0.0, 1.0));
    inkA = max(inkA, line * clamp(gain, 0.0, 1.0));
  }
  float ends = 1.0 - uFade * (1.0 - smoothstep(0.0, 0.35, 0.5 - abs(x - 0.5)));
  vec3 col;
  float a;
  if (uInk > 0.5) {
    col = inkC;
    a = inkA;
  } else {
    col = light * uBright * 1.35;
    col = mix(col, uCore * max(max(col.r, col.g), col.b), smoothstep(0.9, 2.4, total * uBright * 1.7));
    col *= 1.0 + uGrain * (rnd(dot(gl_FragCoord.xy, vec2(0.37, 0.71)) + uT) - 0.5) * 2.0;
    a = clamp(max(max(col.r, col.g), col.b), 0.0, 1.0);
    col = min(col, vec3(1.0)) * 1.0;
    gl_FragColor = vec4(col, a) * ends * uAlpha;
    return;
  }
  gl_FragColor = vec4(col * a, a) * ends * uAlpha;
}`;

/** Glowing threads that weave across the section and converge at a pinch; the strand under the pointer lights up and a click sends light along them. */
export function StrandWeb({
  colors = ['#5227FF', '#FF9FFC'],
  coreColor = '#FFFFFF',
  backgroundColor = 'transparent',
  lightMode = false,
  threadCount = 6,
  speed = 0.2,
  frequency = 5,
  spread = 0.18,
  taper = 1,
  position = 0.5,
  pinch = 0.5,
  nodes = 1,
  angle = 0,
  glow = 0.02,
  falloff = 0.6,
  thickness = 1.1,
  brightness = 0.6,
  opacity = 1,
  depth = 0,
  pulses = 0,
  mirror = true,
  shimmer = false,
  fade = 0,
  grain = 0.05,
  intro = true,
  mouseInteraction = true,
  mouseStrength = 0.5,
  pulseOnClick = true,
  paused = false,
  dpr = 2,
  className,
  style,
}: StrandWebProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cfg = {
    colors, coreColor, lightMode, threadCount, speed, frequency, spread, taper, position, pinch, nodes, angle, glow, falloff,
    thickness, brightness, opacity, depth, pulses, mirror, shimmer, fade, grain, intro, mouseInteraction, mouseStrength, pulseOnClick, paused,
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
    let weave = 0;
    let focus = 0;
    let click = 0;
    let mx = 0.5;
    let my = 0.5;
    const pointer = trackPointer(el, () => {
      if (live.current.pulseOnClick) click = 0.0001;
    });
    const stop = mountShader(cv, {
      fragment: FRAGMENT,
      maxDpr: Math.min(Math.max(dpr || 2, 0.5), 2),
      uniforms: () => {
        const c = live.current;
        const [t, dt] = clock(c.paused);
        weave += dt * c.speed * 3;
        if (click > 0) click += dt;
        if (click > 1.7) click = 0;
        const on = c.mouseInteraction && pointer.inside;
        focus += ((on ? c.mouseStrength : 0) - focus) * Math.min(1, dt * 6);
        if (on) {
          mx += (pointer.x - mx) * Math.min(1, dt * 12);
          my += (pointer.y - my) * Math.min(1, dt * 12);
        }
        const values: Record<string, ShaderValue> = {
          uInk: c.lightMode ? 1 : 0,
          uCount: Math.min(24, Math.max(1, Math.round(c.threadCount))),
          uT: weave,
          uFreq: c.frequency * 0.7,
          uSpread: c.spread,
          uTaper: c.taper,
          uPos: c.position,
          uPinch: c.pinch,
          uNodes: Math.max(1, c.nodes),
          uAngle: (c.angle * Math.PI) / 180,
          uGlow: c.glow * 0.1,
          uFalloff: c.falloff,
          uThick: c.thickness,
          uBright: c.brightness,
          uAlpha: clamp01(c.opacity),
          uDepth: clamp01(c.depth),
          uPulses: c.pulses,
          uMirror: c.mirror ? 1 : 0,
          uShimmer: c.shimmer ? 1 : 0,
          uFade: clamp01(c.fade),
          uGrain: c.grain,
          uIntro: c.intro ? clamp01(t / 2.2) : 1,
          uMouse: [mx, my],
          uFocus: focus,
          uClick: click,
          uCore: cssColor(c.coreColor, el),
          uColors: Math.min(6, Math.max(1, c.colors.length)),
        };
        for (let i = 0; i < 6; i++) values[`uC${i}`] = cssColor(c.colors[Math.min(i, c.colors.length - 1)] ?? '#ffffff', el);
        return values;
      },
    });
    return () => {
      stop();
      pointer.stop();
    };
  }, [dpr]);

  return (
    <div
      ref={box}
      aria-hidden
      data-slot="strand-web"
      className={cn('pointer-events-none relative block h-80 w-full', className)}
      style={{ background: backgroundColor === 'transparent' ? undefined : backgroundColor, ...style }}
    >
      <canvas ref={canvas} className="absolute inset-0 block size-full" />
    </div>
  );
}
