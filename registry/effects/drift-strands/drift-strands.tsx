'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type DriftStrandsProps = {
  /** Up to 8 colours blended across the lines of each wave. */
  linesGradient?: string[];
  /** Which waves to show. */
  enabledWaves?: ('top' | 'middle' | 'bottom')[];
  /** The lines per wave, 1 to 24. Pass an array to set each enabled wave separately. */
  lineCount?: number | number[];
  /** The spacing between the lines of a wave. Pass an array to set each enabled wave separately. */
  lineDistance?: number | number[];
  /** Draws the lines as solid strands, rows of dots or dashes. */
  lineStyle?: 'solid' | 'dotted' | 'dashed';
  /** The width of each line, in pixels. */
  lineWidth?: number;
  /** The strength of the glow around the lines. */
  glow?: number;
  /** The overall brightness of the lines. */
  brightness?: number;
  /** The speed of the wave motion. */
  animationSpeed?: number;
  /** The height of the waves. */
  amplitude?: number;
  /** How much the waves in the back soften out of focus, 0 to 1. */
  depthOfField?: number;
  /** Fades the lines out toward the left and right edges, 0 to 1. */
  edgeFade?: number;
  /** The offset of the top wave. */
  topWaveX?: number;
  /** The height of the top wave. */
  topWaveY?: number;
  /** The curl of the top wave, in radians. */
  topWaveRotate?: number;
  /** The offset of the middle wave. */
  middleWaveX?: number;
  /** The height of the middle wave. */
  middleWaveY?: number;
  /** The curl of the middle wave, in radians. */
  middleWaveRotate?: number;
  /** The offset of the bottom wave. */
  bottomWaveX?: number;
  /** The height of the bottom wave. */
  bottomWaveY?: number;
  /** The curl of the bottom wave, in radians. */
  bottomWaveRotate?: number;
  /** Bends the lines around the pointer. */
  interactive?: boolean;
  /** The size of the area around the pointer that bends the lines. */
  bendRadius?: number;
  /** How strongly the lines bend. Negative values part them around the pointer, positive values pull them in. */
  bendStrength?: number;
  /** How smoothly the bend follows the pointer, from 0 (frozen) to 1 (instant). */
  mouseDamping?: number;
  /** Shifts the waves in depth as the pointer moves. */
  parallax?: boolean;
  /** The strength of the parallax shift. */
  parallaxStrength?: number;
  /** A click stirs the lines into a curl that slowly unwinds, turning the way the pointer was moving. */
  clickSwirl?: boolean;
  /** Swells the waves in from flat lines on mount. */
  intro?: boolean;
  /** The CSS mix-blend-mode of the container in dark mode. */
  mixBlendMode?: CSSProperties['mixBlendMode'];
  /** An opaque background behind the lines. Empty leaves the canvas transparent. */
  backgroundColor?: string;
  /** Draws the lines as ink for light backgrounds. */
  lightMode?: boolean;
  /** The opacity of the whole effect. */
  opacity?: number;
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
uniform vec3 uG0; uniform vec3 uG1; uniform vec3 uG2; uniform vec3 uG3; uniform vec3 uG4; uniform vec3 uG5; uniform vec3 uG6; uniform vec3 uG7;
uniform float uGN;
uniform vec3 uCounts;
uniform vec3 uDists;
uniform vec3 uWaveX;
uniform vec3 uWaveY;
uniform vec3 uWaveR;
uniform float uStyle;
uniform float uWidth;
uniform float uGlow;
uniform float uBright;
uniform float uT;
uniform float uAmp;
uniform float uDof;
uniform float uEdge;
uniform vec2 uMouse;
uniform float uBendR;
uniform float uBendS;
uniform float uPar;
uniform vec3 uSwirl;
uniform float uInk;
uniform float uAlpha;
vec3 ramp(float k) {
  float at = clamp(k, 0.0, 1.0) * (uGN - 1.0);
  vec3 c = uG0;
  c = mix(c, uG1, clamp(at, 0.0, 1.0));
  c = mix(c, uG2, clamp(at - 1.0, 0.0, 1.0));
  c = mix(c, uG3, clamp(at - 2.0, 0.0, 1.0));
  c = mix(c, uG4, clamp(at - 3.0, 0.0, 1.0));
  c = mix(c, uG5, clamp(at - 4.0, 0.0, 1.0));
  c = mix(c, uG6, clamp(at - 5.0, 0.0, 1.0));
  c = mix(c, uG7, clamp(at - 6.0, 0.0, 1.0));
  return c;
}
void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - uResolution) / uResolution.y;
  float aspect = uResolution.x / uResolution.y;
  float px = 2.0 / uResolution.y;
  // A click curls the plane around the click point.
  vec2 ds = p - uSwirl.xy;
  float turn = uSwirl.z * exp(-dot(ds, ds) * 2.2);
  p = uSwirl.xy + vec2(cos(turn) * ds.x - sin(turn) * ds.y, sin(turn) * ds.x + cos(turn) * ds.y);
  // The pointer bends the plane around itself.
  vec2 dm = p - uMouse;
  float r = max(uBendR, 0.01) * 0.085;
  p += dm * uBendS * 1.2 * exp(-dot(dm, dm) / (r * r));
  vec3 light = vec3(0.0);
  vec3 inkC = vec3(0.0);
  float inkA = 0.0;
  for (int w = 0; w < 3; w++) {
    float count = w == 0 ? uCounts.x : w == 1 ? uCounts.y : uCounts.z;
    if (count < 0.5) continue;
    float gap = w == 0 ? uDists.x : w == 1 ? uDists.y : uDists.z;
    float ox = w == 0 ? uWaveX.x : w == 1 ? uWaveX.y : uWaveX.z;
    float oy = w == 0 ? uWaveY.x : w == 1 ? uWaveY.y : uWaveY.z;
    float rot = w == 0 ? uWaveR.x : w == 1 ? uWaveR.y : uWaveR.z;
    float back = w == 0 ? 1.0 : w == 1 ? 0.0 : 0.6;
    vec2 q = vec2(cos(rot) * p.x - sin(rot) * p.y, sin(rot) * p.x + cos(rot) * p.y);
    q += uMouse * uPar * (0.4 + back);
    float soft = 1.0 + uDof * back * 2.6;
    float dimmer = 1.0 - uDof * back * 0.5;
    for (int n = 0; n < 24; n++) {
      float k = float(n);
      if (k >= count) break;
      float o = (k - (count - 1.0) * 0.5) * gap * 0.008;
      float at = oy + o
        + uAmp * (0.16 * sin(q.x * 1.4 + ox + uT * 0.6 + k * 0.07) + 0.07 * sin(q.x * 2.9 - uT * 0.45 + ox * 1.7 + k * 0.11));
      float d = abs(q.y - at);
      float wd = max(uWidth, 0.3) * px * soft;
      float line = (1.0 - smoothstep(wd * 0.35, wd * 1.25, d)) / pow(soft, 0.6);
      float dash = uStyle < 0.5 ? 1.0 : uStyle < 1.5 ? step(0.5, fract(q.x * 46.0 + k * 0.17)) : step(0.36, fract(q.x * 8.0 + k * 0.13 - uT * 0.25));
      vec3 c = ramp(count > 1.5 ? k / (count - 1.0) : 0.0);
      float halo = uGlow * 0.0009 / (d + 0.01);
      light += c * (line * dash + halo) * dimmer;
      inkC = mix(inkC, c, line * dash * dimmer);
      inkA = max(inkA, line * dash * dimmer);
    }
  }
  float sides = mix(1.0, smoothstep(0.0, 0.5, 1.0 - abs(p.x) / aspect), uEdge);
  if (uInk > 0.5) {
    gl_FragColor = vec4(inkC * inkA, inkA) * sides * uAlpha;
    return;
  }
  vec3 col = light * uBright;
  float a = clamp(max(max(col.r, col.g), col.b), 0.0, 1.0);
  gl_FragColor = vec4(min(col, vec3(1.0)), a) * sides * uAlpha;
}`;

const ORDER = ['top', 'middle', 'bottom'] as const;

/** Three bundles of glowing lines that sweep across the section on slow waves, bend around the pointer and curl when clicked. */
export function DriftStrands({
  linesGradient = ['#e945f5', '#ffffff'],
  enabledWaves = ['top', 'middle', 'bottom'],
  lineCount = 10,
  lineDistance = 6,
  lineStyle = 'solid',
  lineWidth = 1,
  glow = 1,
  brightness = 1,
  animationSpeed = 1,
  amplitude = 1,
  depthOfField = 0.5,
  edgeFade = 0,
  topWaveX = 10,
  topWaveY = 0.5,
  topWaveRotate = -0.4,
  middleWaveX = 5,
  middleWaveY = 0,
  middleWaveRotate = 0.2,
  bottomWaveX = 2,
  bottomWaveY = -0.7,
  bottomWaveRotate = -1,
  interactive = true,
  bendRadius = 5,
  bendStrength = -0.5,
  mouseDamping = 0.05,
  parallax = true,
  parallaxStrength = 0.2,
  clickSwirl = true,
  intro = true,
  mixBlendMode = 'screen',
  backgroundColor = '',
  lightMode = false,
  opacity = 1,
  dpr,
  className,
  style,
}: DriftStrandsProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cfg = {
    linesGradient, enabledWaves, lineCount, lineDistance, lineStyle, lineWidth, glow, brightness, animationSpeed, amplitude, depthOfField,
    edgeFade, topWaveX, topWaveY, topWaveRotate, middleWaveX, middleWaveY, middleWaveRotate, bottomWaveX, bottomWaveY, bottomWaveRotate,
    interactive, bendRadius, bendStrength, mouseDamping, parallax, parallaxStrength, clickSwirl, intro, lightMode, opacity,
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
    let flow = 0;
    let mx = 0;
    let my = 0;
    let bend = 0;
    const swirl: [number, number, number] = [0, 0, 0];
    const aspect = () => el.clientWidth / Math.max(el.clientHeight, 1);
    const pointer = trackPointer(el, (x, y) => {
      if (!live.current.clickSwirl) return;
      swirl[0] = (x * 2 - 1) * aspect();
      swirl[1] = y * 2 - 1;
      swirl[2] = (pointer.vx < 0 ? -1 : 1) * 0.8;
    });
    const stop = mountShader(cv, {
      fragment: FRAGMENT,
      maxDpr: Math.min(Math.max(dpr || 2, 0.5), 2),
      uniforms: () => {
        const c = live.current;
        const [t, dt] = clock(false);
        flow += dt * c.animationSpeed;
        const follow = 1 - Math.pow(1 - clamp01(c.mouseDamping), dt * 60);
        if (pointer.inside) {
          mx += ((pointer.x * 2 - 1) * aspect() - mx) * follow;
          my += (pointer.y * 2 - 1 - my) * follow;
        }
        bend += ((c.interactive && pointer.inside ? 1 : 0) - bend) * Math.min(1, dt * 4);
        swirl[2] *= Math.exp(-dt * 1.8);
        const per = (value: number | number[], slot: number, fallback: number) =>
          Array.isArray(value) ? (value[Math.min(slot, value.length - 1)] ?? fallback) : value;
        const counts = [0, 0, 0];
        const dists = [0, 0, 0];
        let slot = 0;
        ORDER.forEach((name, index) => {
          if (!c.enabledWaves.includes(name)) return;
          counts[index] = Math.min(24, Math.max(1, Math.round(per(c.lineCount, slot, 10))));
          dists[index] = per(c.lineDistance, slot, 6);
          slot++;
        });
        const swell = c.intro ? 1 - Math.pow(1 - clamp01(t / 2), 3) : 1;
        const values: Record<string, ShaderValue> = {
          uGN: Math.min(8, Math.max(1, c.linesGradient.length)),
          uCounts: counts,
          uDists: dists,
          uWaveX: [c.topWaveX, c.middleWaveX, c.bottomWaveX],
          uWaveY: [c.topWaveY, c.middleWaveY, c.bottomWaveY],
          uWaveR: [c.topWaveRotate, c.middleWaveRotate, c.bottomWaveRotate],
          uStyle: c.lineStyle === 'solid' ? 0 : c.lineStyle === 'dotted' ? 1 : 2,
          uWidth: c.lineWidth,
          uGlow: c.lightMode ? 0 : c.glow,
          uBright: c.brightness,
          uT: flow,
          uAmp: c.amplitude * swell,
          uDof: clamp01(c.depthOfField),
          uEdge: clamp01(c.edgeFade),
          uMouse: [mx, my],
          uBendR: c.bendRadius,
          uBendS: c.bendStrength * bend,
          uPar: c.parallax ? c.parallaxStrength * 0.25 : 0,
          uSwirl: swirl,
          uInk: c.lightMode ? 1 : 0,
          uAlpha: clamp01(c.opacity),
        };
        for (let i = 0; i < 8; i++) {
          values[`uG${i}`] = cssColor(c.linesGradient[Math.min(i, c.linesGradient.length - 1)] ?? '#ffffff', el);
        }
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
      data-slot="drift-strands"
      className={cn('pointer-events-none relative block h-80 w-full', className)}
      style={{ background: backgroundColor || undefined, ...style }}
    >
      <canvas ref={canvas} className="absolute inset-0 block size-full" style={{ mixBlendMode: lightMode ? undefined : mixBlendMode }} />
    </div>
  );
}
