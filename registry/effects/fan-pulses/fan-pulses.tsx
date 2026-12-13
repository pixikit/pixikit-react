'use client';

import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type FanPulsesProps = {
  /** Colour of the rays. */
  color1?: string;
  /** Colour of the pulses. */
  color2?: string;
  /** Number of rays in the fan. */
  rayCount?: number;
  /** Width of each ray. */
  rayWidth?: number;
  /** How fast the pulses fall. */
  pulseSpeed?: number;
  /** Length of a pulse head. */
  pulseWidth?: number;
  /** Length of the fading trail behind each pulse. */
  trailLength?: number;
  /** Softens and stretches the pulses. */
  motionBlur?: number;
  /** How brightly the rays glow between pulses. */
  bgGlow?: number;
  className?: string;
  style?: CSSProperties;
};


const S = {
  root: 'pointer-events-none block h-full min-h-60 w-full',
};

type State = {
  t: number;
  real: number;
  last: number;
  age: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  hover: number;
  inside: boolean;
  waves: number[][];
  wi: number;
  q: number;
  ema: number;
  lx: number;
  ly: number;
  ca: number;
  light: number;
  lightAt: number;
};

const freshState = (): State => ({ t: 0, real: 0, last: 0, age: 0, x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, hover: 0, inside: false, waves: [[0.5, 0.5, 99], [0.5, 0.5, 99], [0.5, 0.5, 99], [0.5, 0.5, 99]], wi: 0, q: 1, ema: 0, lx: 0.5, ly: 0.5, ca: 0, light: 1, lightAt: -9 });

// luminance of the nearest painted backdrop, so a transparent canvas knows if the page is light
function pageLight(el: Element): number {
  for (let node: Element | null = el; node; node = node.parentElement) {
    const c = getComputedStyle(node).backgroundColor;
    if (c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') {
      const [r, g, b] = cssColor(c);
      return 0.299 * r + 0.587 * g + 0.114 * b;
    }
  }
  return 1;
}

const FRAGMENT = `uniform float uT;uniform float uReal;uniform vec2 uPtr;uniform float uHov;uniform vec4 uBg;uniform float uOpacity;uniform float uGrain;uniform float uGrainSize;uniform float uGrainRate;uniform float uSeed;uniform float uInk;uniform float uInkK;uniform float uIntro;
uniform vec3 uW0;uniform vec3 uW1;uniform vec3 uW2;uniform vec3 uW3;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vnoise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
vec3 hot(vec3 c,float k){return mix(c,vec3(1.0),clamp(k,0.0,1.0)*(1.0-uInk));}
vec4 finish(vec3 tint,float a){
  a=clamp(a,0.0,1.0);
  float g=hash(floor(gl_FragCoord.xy/max(uGrainSize,1.0))+floor(uReal*uGrainRate)*17.3+uSeed);
  a=clamp(a*(1.0+(g-0.5)*uGrain*2.0),0.0,1.0);
  tint=mix(tint,tint*tint*0.55,uInk*uInkK);
  vec4 bg=vec4(uBg.rgb*uBg.a,uBg.a);
  return (vec4(tint*a,a)+bg*(1.0-a))*uOpacity;
}
uniform float uN;uniform float uRW;uniform float uPS;uniform float uPW;uniform float uTrail;uniform float uMB;uniform float uGlow;uniform vec3 uC0;uniform vec3 uC1;
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  float asp=uResolution.x/uResolution.y;
  float s=1.0-uv.y;
  float x=(uv.x-0.5)*asp;
  vec3 col=vec3(0.0);
  for(int i=0;i<30;i++){
    if(float(i)>=uN)break;
    float f=uN>1.0?(float(i)/(uN-1.0)-0.5)*2.0:0.0;
    float h=hash(vec2(float(i),7.0));
    float cx=f*(0.15+0.62*pow(s,2.1));
    float dx=abs(x-cx);
    float line=exp(-pow(dx/uRW,2.0))+exp(-pow(dx/(uRW*5.0),2.0))*0.12;
    float p=fract(uT*uPS*2.2+h)*1.5-0.25;
    float k=s-p;
    float head=exp(-pow(k/(uPW*(1.0+uMB*2.0)),2.0));
    float trail=k<0.0?exp(k/(uTrail*0.35)):exp(-k*60.0);
    float pulse=head*1.2+trail*0.7*(1.0+uMB*0.8);
    float lum=line*(0.02+uGlow*0.45+pulse*3.4)*smoothstep(0.0,0.08,s);
    vec3 c=mix(uC0,uC1,clamp(pulse*0.9+s*0.4,0.0,1.0));
    col+=c*lum;
  }
  col=1.0-exp(-col*1.3);
  float a=max(col.r,max(col.g,col.b));
  gl_FragColor=finish(hot(col/max(a,0.001),a*a*0.4),a);
}`;

/** Pulses of light fall down a fan of thin rays that bend outward as they drop, each with a fading trail. */
export function FanPulses({
  color1 = '#5227FF',
  color2 = '#FF9FFC',
  rayCount = 15,
  rayWidth = 0.004,
  pulseSpeed = 0.1,
  pulseWidth = 0.01,
  trailLength = 0.3,
  motionBlur = 0.5,
  bgGlow = 0.1,
  className,
  style,
}: FanPulsesProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef<State>(freshState());
  const latest = useRef(({ color1, color2, rayCount, rayWidth, pulseSpeed, pulseWidth, trailLength, motionBlur, bgGlow }));

  useEffect(() => {
    latest.current = ({ color1, color2, rayCount, rayWidth, pulseSpeed, pulseWidth, trailLength, motionBlur, bgGlow });
  });

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const s = state.current;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cache = new Map<string, [number, number, number]>();
    const rgb = (value: string) => {
      let c = cache.get(value);
      if (!c) {
        c = cssColor(value, el);
        cache.set(value, c);
      }
      return c;
    };
    if (still) s.t = 6;
    const locate = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const x = (event.clientX - rect.left) / rect.width;
      const y = 1 - (event.clientY - rect.top) / rect.height;
      return x >= 0 && x <= 1 && y >= 0 && y <= 1 ? [x, y] : null;
    };
    const onMove = (event: PointerEvent) => {
      const at = locate(event);
      s.inside = at !== null;
      if (at) {
        s.tx = at[0];
        s.ty = at[1];
      }
    };
    const push = (x: number, y: number) => {
      s.waves[s.wi] = [x, y, 0];
      s.wi = (s.wi + 1) % 4;
    };
    const onDown = (event: PointerEvent) => {
      const at = locate(event);
      if (!at) return;
      s.tx = at[0];
      s.ty = at[1];
      void push;
    };
    const onOut = () => {
      s.inside = false;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onOut);
    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: () => Math.min(2, 3) * s.q,
      uniforms: (): Record<string, ShaderValue> => {
        const v = latest.current;
        const now = performance.now();
        const dt = s.last ? Math.min((now - s.last) / 1000, 0.1) : 0;
        s.last = now;
        const step = still ? 0 : dt;
        s.t += step * (1);
        s.real += step;
        s.age += step;
        for (const w of s.waves) w[2] += step;
        const k = 1 - Math.exp(-dt * 7);
        s.x += (s.tx - s.x) * k;
        s.y += (s.ty - s.y) * k;
        s.hover += ((s.inside ? 1 : 0) - s.hover) * (1 - Math.exp(-dt * 5));
        const hov = (0) ? s.hover : 0;
        if (s.real - s.lightAt > 1 || s.lightAt < 0) {
          s.lightAt = s.real;
          s.light = pageLight(el);
          cache.clear();
        }
        const bgRaw = 'transparent';
        const clear = /^(transparent|none)$/i.test(bgRaw.trim());
        const bg = clear ? ([1, 1, 1] as [number, number, number]) : rgb(bgRaw);
        const lum = clear ? s.light : 0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2];
        const ink = lum > 0.55;
        const intro = 1;
        const wave = (i: number): number[] => [s.waves[i][0], s.waves[i][1], s.waves[i][2]];
        const more = {
          uN: v.rayCount, uRW: v.rayWidth, uPS: v.pulseSpeed, uPW: v.pulseWidth, uTrail: v.trailLength, uMB: v.motionBlur, uGlow: v.bgGlow,
          uC0: rgb(v.color1), uC1: rgb(v.color2),
        };
        return {
        uT: s.t,
        uReal: s.real,
        uPtr: [s.x, s.y],
        uHov: hov,
        uBg: [bg[0], bg[1], bg[2], clear ? 0 : 1],
        uOpacity: 1,
        uGrain: 0,
        uGrainSize: 1,
        uGrainRate: 24,
        uSeed: 0,
        uInkK: 0.3,
        uInk: ink ? 1 : 0,
        uIntro: intro,
        uW0: wave(0),
        uW1: wave(1),
        uW2: wave(2),
        uW3: wave(3),
          ...more,
        };
      },
    });
    return () => {
      stop();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onOut);
    };
  }, []);

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      data-slot="fan-pulses"
      className={cn(S.root, className)}
      style={style}
    />
  );
}
