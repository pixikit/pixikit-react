'use client';

import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type ShadeColumnsProps = {
  /** Number of columns. */
  columns?: number;
  /** Swaps the lit and shadowed parts of each column. */
  invertColumns?: boolean;
  /** Stipples the edges with fine noise. */
  fuzzNoise?: boolean;
  /** Tints the edges of each column with the proximity colour. */
  gridProximityColor?: boolean;
  /** Column colour on a dark page. */
  baseColor?: string;
  /** Column colour on a light page. */
  baseColorLight?: string;
  /** Edge colour on a dark page. */
  proximityColor?: string;
  /** Edge colour on a light page. */
  proximityColorLight?: string;
  /** Speed of the motion. */
  speed?: number;
  /** Scale of the noise that shapes each column. */
  noiseScale?: number;
  /** Strength of the stipple. */
  fuzzIntensity?: number;
  /** How crisp the column edges are. */
  edgeSharpness?: number;
  /** Contrast of the noise. Higher leaves fewer, brighter patches. */
  noisePower?: number;
  /** How far the colour spreads beyond each column. */
  colorBleed?: number;
  className?: string;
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
uniform float uCols;uniform float uInvert;uniform float uFuzz;uniform float uProx;uniform float uNS;uniform float uFI;uniform float uES;uniform float uNP;uniform float uBleed;uniform vec3 uBase;uniform vec3 uPc;
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  float xc=uv.x*uCols;
  float ci=floor(xc);
  float d=abs(fract(xc)-0.5);
  float h=hash(vec2(ci,3.1));
  float yy=1.0-uv.y;
  float n=pow(smoothstep(0.12,0.45,vnoise(vec2(ci*2.7+h*10.0,yy*uNS*2.2+uT*0.5))),uNP*0.6);
  float width=0.012+0.06*vnoise(vec2(ci*1.9,uT*0.5+h*5.0));
  float bar=clamp((width-d)*uES*0.3+0.5,0.0,1.0);
  bar=max(bar,uBleed*0.35*exp(-d*14.0));
  float vf=1.0;
  float v=mix(bar,1.0-bar,uInvert)*n*vf;
  float g=hash(gl_FragCoord.xy+floor(uReal*20.0));
  float fz=clamp(v*(1.0+(g-0.5)*uFI*1.6)+(g-0.5)*uFI*0.12*step(0.02,v),0.0,1.0);
  v=mix(v,fz,uFuzz);
  vec3 c=mix(uBase,uPc,uProx*smoothstep(0.08,0.5,d));
  gl_FragColor=finish(c,v);
}`;

/** Vertical columns of shifting light and shadow with a fine stippled edge. Each column swells and fades on its own noise. */
export function ShadeColumns({
  columns = 3,
  invertColumns = false,
  fuzzNoise = true,
  gridProximityColor = false,
  baseColor = '#c933ff',
  baseColorLight = '#ae00ff',
  proximityColor = '#ff0000',
  proximityColorLight = '#cc4d4d',
  speed = 0.5,
  noiseScale = 0.4,
  fuzzIntensity = 0.5,
  edgeSharpness = 50,
  noisePower = 1.5,
  colorBleed = 1,
  className,
}: ShadeColumnsProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef<State>(freshState());
  const latest = useRef(({ columns, invertColumns, fuzzNoise, gridProximityColor, baseColor, baseColorLight, proximityColor, proximityColorLight, speed, noiseScale, fuzzIntensity, edgeSharpness, noisePower, colorBleed }));

  useEffect(() => {
    latest.current = ({ columns, invertColumns, fuzzNoise, gridProximityColor, baseColor, baseColorLight, proximityColor, proximityColorLight, speed, noiseScale, fuzzIntensity, edgeSharpness, noisePower, colorBleed });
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
        s.t += step * (v.speed);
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
          uCols: v.columns, uInvert: v.invertColumns ? 1 : 0, uFuzz: v.fuzzNoise ? 1 : 0, uProx: v.gridProximityColor ? 1 : 0,
          uNS: v.noiseScale, uFI: v.fuzzIntensity, uES: v.edgeSharpness, uNP: v.noisePower, uBleed: v.colorBleed,
          uBase: rgb(ink ? v.baseColorLight : v.baseColor), uPc: rgb(ink ? v.proximityColorLight : v.proximityColor),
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
        uInk: 0,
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
      data-slot="shade-columns"
      className={cn(S.root, className)}
    />
  );
}
