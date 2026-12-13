'use client';

import { useEffect, useRef } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type QuietRingsProps = {
  /** How fast the rings spread. */
  speed?: number;
  /** How many rings fit across the area. */
  frequency?: number;
  /** Thickness of each ring. */
  thickness?: number;
  /** Edge softness of each ring. */
  softness?: number;
  /** How far the rings reach. */
  radius?: number;
  /** Fade of the rings at their outer edge. */
  fade?: number;
  /** How quickly the rings dim as they spread. */
  decay?: number;
  /** Brightness of the rings. */
  gain?: number;
  /** Contrast of the ring curve. */
  contrast?: number;
  /** How much the rings breathe. */
  pulse?: number;
  /** Breaths per second. */
  pulseRate?: number;
  /** Film grain amount. */
  grain?: number;
  /** Size of each grain in pixels. */
  grainSize?: number;
  /** Grain refreshes per second. */
  grainRate?: number;
  /** Colour of the rings. */
  color?: string;
  /** Colour of the rings far from the origin. */
  hotColor?: string;
  /** Colour behind the effect; transparent shows the page. */
  backgroundColor?: string;
  /** Opacity of the whole effect. */
  opacity?: number;
  /** Let the rings radiate from the pointer. */
  cursorInteraction?: boolean;
  /** How far the origin follows the pointer, 0 to 1. */
  cursorFollow?: number;
  /** Freezes the animation. */
  paused?: boolean;
  /** Lower the resolution when frames run slow. */
  adaptiveQuality?: boolean;
  /** Frame rate the adaptive quality aims for. */
  targetFps?: number;
  /** Highest device pixel ratio drawn. */
  dpr?: number;
  /** Width of the area. */
  width?: number | string;
  /** Height of the area. */
  height?: number | string;
  /** Content laid over the effect. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

const FRAGMENT = `uniform float uT;
uniform float uTr;
uniform vec4 uBg;
uniform float uOpacity;
uniform vec2 uPtr;
uniform float uHover;
uniform float uGrainT;
uniform float uFrequency;
uniform float uThickness;
uniform float uSoftness;
uniform float uRadius;
uniform float uFade;
uniform float uDecay;
uniform float uGain;
uniform float uContrast;
uniform float uPulse;
uniform float uPulseRate;
uniform float uGrain;
uniform float uGrainSize;
uniform float uGrainRate;
uniform vec3 uColor;
uniform vec3 uHotColor;
uniform float uCursorFollow;
float hash(vec2 p){
  p=fract(p*vec2(123.34,456.21));
  p+=dot(p,p+45.32);
  return fract(p.x*p.y);
}
float vnoise(vec2 p){
  vec2 i=floor(p);
  vec2 f=fract(p);
  f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);
}
mat2 rot(float a){
  float c=cos(a);
  float s=sin(a);
  return mat2(c,-s,s,c);
}
vec3 hueRot(vec3 c,float a){
  float k=cos(a);
  float s=sin(a);
  mat3 m=mat3(0.299+0.701*k+0.168*s,0.587-0.587*k+0.330*s,0.114-0.114*k-0.497*s,0.299-0.299*k-0.328*s,0.587+0.413*k+0.035*s,0.114-0.114*k+0.292*s,0.299-0.300*k+1.250*s,0.587-0.588*k-1.050*s,0.114+0.886*k-0.203*s);
  return clamp(m*c,0.0,1.0);
}
vec4 finish(vec3 col,float a){
  a=clamp(a,0.0,1.0);
  vec4 fg=vec4(col*a,a)*uOpacity;
  vec4 bg=vec4(uBg.rgb*uBg.a,uBg.a);
  return fg+bg*(1.0-fg.a);
}
void main(){
  vec2 p=(gl_FragCoord.xy-0.5*uResolution)/uResolution.y;
  float asp=uResolution.x/uResolution.y;
  vec2 o=mix(vec2(0.0),(uPtr-0.5)*vec2(asp,1.0),uCursorFollow);
  float d=length(p-o);
  float breathe=1.0+uPulse*sin(uTr*uPulseRate*6.2832/4.0);
  float phase=d*uFrequency*0.25/breathe-uT*0.12;
  float dist=abs(fract(phase)-0.5);
  float ring=1.0-smoothstep(uThickness-uSoftness*0.5,uThickness+uSoftness*0.5+0.0001,dist);
  float att=exp(-d*uDecay*1.2);
  float edge=1.0-smoothstep(uRadius*(1.0-uFade)*asp*0.55,uRadius*asp*0.55,d);
  float a=pow(clamp(ring*att*uGain*edge,0.0,1.0),uContrast);
  vec3 col=mix(uHotColor,uColor,exp(-d*1.8));
  float g=hash(floor(gl_FragCoord.xy/uGrainSize)+floor(uGrainT)*13.0)-0.5;
  col+=g*uGrain;
  gl_FragColor=finish(clamp(col,0.0,1.0),a);
}`;

type State = {
  t: number; last: number; x: number; y: number; tx: number; ty: number; hover: number; inside: boolean; intro: number; fps: number; q: number; g: number; tr: number;
  clk: { x: number; y: number; age: number }[]; ci: number;
};

const fresh = (still: boolean): State => ({
  t: still ? 6 : 0, last: 0, x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, hover: 0, inside: false, intro: still ? 9 : 0, fps: 60, q: 1, g: 0, tr: 0,
  clk: [0, 1, 2, 3].map(() => ({ x: 0.5, y: 0.5, age: 99 })), ci: 0,
});

const S = {
  root: 'relative isolate block min-h-60 w-full overflow-hidden',
  canvas: 'pointer-events-none absolute inset-0 block size-full',
  content: 'relative z-[1] size-full',
};

/** Thin concentric rings that spread out from a centre point, fading as they travel and following the pointer when you let them. */
export function QuietRings({
  speed = 4,
  frequency = 26,
  thickness = 0.07,
  softness = 0.02,
  radius = 0.95,
  fade = 0.05,
  decay = 0.8,
  gain = 1.3,
  contrast = 1,
  pulse = 0.15,
  pulseRate = 0.6,
  grain = 0.05,
  grainSize = 1,
  grainRate = 24,
  color = '#0e7490',
  hotColor = '#a5f3fc',
  backgroundColor = 'transparent',
  opacity = 1,
  cursorInteraction = true,
  cursorFollow = 0.9,
  paused = false,
  adaptiveQuality = true,
  targetFps = 60,
  dpr = 2,
  width = '100%',
  height = '100%',
  children,
  className,
  style,
}: QuietRingsProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const st = useRef<State>(fresh(false));
  const latest = useRef<QuietRingsProps>({ speed, frequency, thickness, softness, radius, fade, decay, gain, contrast, pulse, pulseRate, grain, grainSize, grainRate, color, hotColor, backgroundColor, opacity, cursorInteraction, cursorFollow, paused, adaptiveQuality, targetFps, dpr });

  useEffect(() => {
    latest.current = { speed, frequency, thickness, softness, radius, fade, decay, gain, contrast, pulse, pulseRate, grain, grainSize, grainRate, color, hotColor, backgroundColor, opacity, cursorInteraction, cursorFollow, paused, adaptiveQuality, targetFps, dpr };
  });

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const s = st.current;
    Object.assign(s, fresh(still));
    const cache = new Map<string, [number, number, number]>();
    const rgb = (value: string) => {
      let c = cache.get(value);
      if (!c) {
        c = cssColor(value, el);
        cache.set(value, c);
      }
      return c;
    };
    const stage = (value: string | null): [number, number, number, number] => {
      if (!value || value === 'transparent') return [0, 0, 0, 0];
      const c = rgb(value);
      return [c[0], c[1], c[2], 1];
    };
    const locate = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const x = (event.clientX - rect.left) / rect.width;
      const y = 1 - (event.clientY - rect.top) / rect.height;
      return x >= 0 && x <= 1 && y >= 0 && y <= 1 ? [x, y] : null;
    };
    const onUi = (event: PointerEvent) => event.target instanceof Element && event.target.closest('a, button, input, textarea, select') !== null;
    const live = () => {
      const v = latest.current;
      const e = { ...v, ...({}) } as Required<QuietRingsProps>;
      return e;
    };
    const onMove = (event: PointerEvent) => {
      const e = live();
      const at = locate(event);
      s.inside = at !== null && (e.cursorInteraction);
      if (at && s.inside) {
        s.tx = at[0];
        s.ty = at[1];
      }

    };
    const onDown = (event: PointerEvent) => {
      const e = live();
      if (!(e.cursorInteraction) || onUi(event)) return;
      const at = locate(event);
      if (!at) return;
      s.tx = at[0];
      s.ty = at[1];


    };
    const onUp = () => {

    };
    const onOut = () => {
      s.inside = false;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.documentElement.addEventListener('pointerleave', onOut);

    const stop = mountShader(el, {
      fragment: FRAGMENT,
      pointer: false,
      maxDpr: () => Math.max(0.5, Math.min(window.devicePixelRatio || 1, live().dpr) * s.q),
      uniforms: (): Record<string, ShaderValue> => {
        const e = live();
        const now = performance.now();
        const dt = s.last ? Math.min((now - s.last) / 1000, 0.1) : 0;
        s.last = now;
        const run = !(e.paused) && !still;
        const step = run ? dt : 0;
        if (dt > 0 && run) {
          s.fps += (1 / dt - s.fps) * 0.05;
          const goal = e.targetFps;
          if (e.adaptiveQuality) s.q = Math.max(0.5, Math.min(1, s.q + (s.fps < goal * 0.8 ? -0.01 : s.fps > goal * 0.95 ? 0.002 : 0)));
          else s.q = 1;
        }
        const k = 1 - Math.exp(-dt * 6);
        s.x += (s.tx - s.x) * k;
        s.y += (s.ty - s.y) * k;
        s.hover += ((s.inside ? 1 : 0) - s.hover) * (1 - Math.exp(-dt * 5));
        if (!s.inside && !(e.cursorInteraction)) {
          s.tx = 0.5;
          s.ty = 0.5;
        }
        for (const c of s.clk) c.age = Math.min(c.age + step, 99);
        s.g += step * e.grainRate;

        s.tr += step;
        s.t += step * (e.speed) * (1);
        return {
          uT: s.t, uTr: s.tr, uBg: stage(e.backgroundColor), uOpacity: e.opacity,
          uPtr: [s.x, s.y], uHover: s.hover,
          
          
          
          uFrequency: e.frequency,
          uThickness: e.thickness,
          uSoftness: e.softness,
          uRadius: e.radius,
          uFade: e.fade,
          uDecay: e.decay,
          uGain: e.gain,
          uContrast: e.contrast,
          uPulse: e.pulse,
          uPulseRate: e.pulseRate,
          uGrain: e.grain,
          uGrainSize: e.grainSize,
          uGrainRate: e.grainRate,
          uColor: rgb(e.color),
          uHotColor: rgb(e.hotColor),
          uCursorFollow: e.cursorFollow,
          uGrainT: s.g,
        };
      },
    });
    return () => {
      stop();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.documentElement.removeEventListener('pointerleave', onOut);

    };
  }, []);

  return (
    <div
      data-slot="quiet-rings"
      data-paused={paused || undefined}
      className={[S.root, className].filter(Boolean).join(' ')}
      style={{ width, height, ...style }}
    >
      <canvas ref={canvas} aria-hidden className={S.canvas} />
      {children != null && <div className={S.content}>{children}</div>}
    </div>
  );
}
