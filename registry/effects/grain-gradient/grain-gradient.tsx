'use client';

import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type GrainGradientProps = {
  /** A starting look; any prop you pass yourself overrides the preset value. */
  preset?: 'ember' | 'lagoon' | 'dusk' | 'satin' | 'dunes' | 'tide' | 'aurora' | 'rings';
  /** Two to eight colors from base to highlight. Start with the page background so the edges disappear. */
  colors?: string[];
  /** Linear crosses the area; radial puts the last color at the center. */
  type?: 'linear' | 'radial';
  /** Linear direction in degrees, as in CSS: 0 points up, 90 points right. */
  angle?: number;
  /** Repeats of the palette, 1 to 8; more makes stripes or rings. */
  bands?: number;
  /** Color blending: 0 gives hard poster steps, 1 a smooth blend. */
  softness?: number;
  /** Bend of the gradient, 0 to 3; past 1 it marbles. */
  flow?: number;
  /** Wave size, 0.25 to 3. */
  scale?: number;
  /** Drift speed of the waves; 0 holds them. */
  speed?: number;
  /** Satin shading on the bends, 0 to 1. */
  silk?: number;
  /** Grain strength, 0 to 0.5. */
  grainAmount?: number;
  /** Grain size in px, 0.5 to 4. */
  grainSize?: number;
  /** Moves the grain each frame; off keeps it fixed. */
  grainAnimated?: boolean;
  /** Color contrast, 0.2 to 2. */
  contrast?: number;
  /** Color saturation, 0 to 2. */
  saturation?: number;
  /** Seed for the wave pattern. */
  variation?: number;
  /** The pointer smears the colors; they settle back. */
  interactive?: boolean;
  /** Reach of the pointer smear, 0 to 2. */
  stir?: number;
  /** A click twists the colors into a swirl that unwinds. */
  clickSwirl?: boolean;
  /** On mount the colors spread from the center. */
  intro?: boolean;
  /** Light palette: white first, the remaining colors reversed. */
  lightMode?: boolean;
  /** Upper limit for the device pixel ratio, never above 2. Left unset, the screen ratio is used. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

const PRESETS: Record<string, Record<string, unknown>> = {
  ember: {},
  lagoon: { colors: ['#071318', '#0e7490', '#2dd4bf', '#ccfbf1'], angle: 20, flow: 0.9 },
  dusk: { colors: ['#120f17', '#3f0d1a', '#be123c', '#fb923c', '#fde68a'], angle: 150, silk: 0.4 },
  satin: { colors: ['#0c0c0f', '#3f3f46', '#a1a1aa', '#fafafa'], angle: 40, silk: 1, bands: 2 },
  dunes: { colors: ['#120f17', '#451a03', '#b45309', '#fbbf24', '#fef3c7'], angle: 70, silk: 0, bands: 2, softness: 0.08, scale: 1.2, grainAmount: 0.12, grainSize: 1.8 },
  tide: { colors: ['#06101f', '#0c4a6e', '#0284c7', '#7dd3fc', '#f0f9ff'], angle: 0, silk: 0.3, bands: 3, softness: 0.25, flow: 0.7 },
  aurora: { colors: ['#05110f', '#065f46', '#34d399', '#ecfccb'], angle: 100, silk: 0.6, bands: 3, flow: 1.1 },
  rings: { colors: ['#120f17', '#4c0519', '#e11d48', '#fecdd3'], silk: 0.3, bands: 3, flow: 0.7, type: 'radial', softness: 0.2 },
};

const UNTOUCHED: Record<string, unknown[]> = { colors: [['#120f17', '#2a0f0a', '#9a3412', '#f97316', '#fed7aa']], angle: [55], flow: [0.8], silk: [0.35], bands: [1], softness: [1], scale: [1], grainAmount: [0.08], grainSize: [1.2], type: ['linear'] };

const same = (a: unknown, b: unknown) => JSON.stringify(a).toLowerCase() === JSON.stringify(b).toLowerCase();

// a value left at its starting value follows the chosen preset
function withPreset<T extends { preset: string }>(raw: T): T {
  const next = PRESETS[raw.preset];
  if (!next) return raw;
  const out: Record<string, unknown> = { ...raw };
  for (const key in next) {
    if (out[key] === undefined || (UNTOUCHED[key] ?? []).some((value) => same(out[key], value))) out[key] = next[key];
  }
  return out as unknown as T;
}

const FRAGMENT = `uniform float uT;
uniform vec2 uPtr;
uniform vec2 uLag;
uniform vec2 uVel;
uniform float uHover;
uniform vec3 uClick;
uniform float uIntro;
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
float edge(vec2 uv,float f){
  vec2 e=smoothstep(vec2(0.0),vec2(0.001+f*0.5),uv)*smoothstep(vec2(0.0),vec2(0.001+f*0.5),1.0-uv);
  return mix(1.0,e.x*e.y,step(0.0001,f));
}
uniform vec3 uTr0;
uniform vec3 uTr1;
uniform vec3 uTr2;
uniform vec3 uTr3;
uniform vec3 uTr4;
uniform vec3 uTr5;
uniform vec3 uTr6;
uniform vec3 uTr7;
float trSeg(vec2 p,float ratio,float sz,vec3 a,vec3 b){
  if(b.z>90.0)return 0.0;
  vec2 pa=p-(a.xy-0.5)*vec2(ratio,1.0);
  vec2 ba=(b.xy-a.xy)*vec2(ratio,1.0);
  float k=clamp(dot(pa,ba)/max(dot(ba,ba),0.0001),0.0,1.0);
  float d=length(pa-ba*k);
  return exp(-d*d/sz)*exp(-mix(a.z,b.z,k)*1.5);
}
float wake(vec2 p,float ratio,float sz){
  float w=trSeg(p,ratio,sz,vec3(uPtr,0.0),uTr0);
  w=max(w,trSeg(p,ratio,sz,uTr0,uTr1));
  w=max(w,trSeg(p,ratio,sz,uTr1,uTr2));
  w=max(w,trSeg(p,ratio,sz,uTr2,uTr3));
  w=max(w,trSeg(p,ratio,sz,uTr3,uTr4));
  w=max(w,trSeg(p,ratio,sz,uTr4,uTr5));
  w=max(w,trSeg(p,ratio,sz,uTr5,uTr6));
  w=max(w,trSeg(p,ratio,sz,uTr6,uTr7));
  return w;
}
uniform vec3 uC0;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
uniform vec3 uC4;
uniform vec3 uC5;
uniform vec3 uC6;
uniform vec3 uC7;
uniform float uCN;
vec3 pal(float t){
  t=clamp(t,0.0,1.0)*max(uCN-1.0,0.0);
  vec3 c=uC0;
  c=mix(c,uC1,clamp(t,0.0,1.0));
  c=mix(c,uC2,clamp(t-1.0,0.0,1.0));
  c=mix(c,uC3,clamp(t-2.0,0.0,1.0));
  c=mix(c,uC4,clamp(t-3.0,0.0,1.0));
  c=mix(c,uC5,clamp(t-4.0,0.0,1.0));
  c=mix(c,uC6,clamp(t-5.0,0.0,1.0));
  c=mix(c,uC7,clamp(t-6.0,0.0,1.0));
  return c;
}
uniform float uRadial;
uniform float uAngle;
uniform float uBands;
uniform float uSoft;
uniform float uFlow;
uniform float uScale;
uniform float uSilk;
uniform float uGrain;
uniform float uGsize;
uniform float uGanim;
uniform float uCon;
uniform float uSat;
uniform float uVar;
uniform float uOn;
uniform float uWk;
uniform float uStir;
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  float asp=uResolution.x/uResolution.y;
  vec2 p=(uv-0.5)*vec2(asp,1.0);
  vec2 m=(uPtr-0.5)*vec2(asp,1.0);
  vec2 l=(uLag-0.5)*vec2(asp,1.0);
  float dm=length(p-m);
  vec2 q=p-(m-l)*uStir*1.6*uOn*exp(-dm*dm*5.0);
  float wk=wake(p,asp,0.05)*uStir*uWk;
  q+=0.05*wk*vec2(sin(p.y*17.0+uT),cos(p.x*15.0-uT));
  vec2 c=(uClick.xy-0.5)*vec2(asp,1.0);
  float age=uClick.z;
  vec2 pc=q-c;
  q=c+rot(3.2*exp(-age*0.6)*exp(-dot(pc,pc)*8.0)*smoothstep(0.0,0.3,age))*pc;
  float t=uT*0.25;
  vec2 w=q/uScale;
  vec2 b=vec2(sin(w.y*2.1+t+uVar*1.3)+0.5*sin(w.x*3.3-t*0.7+uVar*2.1),cos(w.x*1.8-t*0.8+uVar*0.7)+0.5*cos(w.y*3.7+t*0.6+uVar*1.9));
  vec2 b2=vec2(sin((w.y+b.x*0.4)*4.3+t*1.3),cos((w.x+b.y*0.4)*4.1-t*1.1));
  vec2 bend=(b*0.16+b2*0.07*max(uFlow-0.6,0.0))*uFlow*uScale;
  vec2 g2=q+bend;
  vec2 gu=g2/vec2(asp,1.0);
  float lin=dot(gu,vec2(sin(uAngle),cos(uAngle)))/(abs(sin(uAngle))+abs(cos(uAngle)))+0.5;
  float rad=1.0-length(g2)*1.35;
  float g=pow(clamp(mix(lin,rad,uRadial),0.0,1.0),1.6);
  float gb=mix(g*uBands,(1.0-length(g2)*0.62)*uBands,uRadial);
  float tri=1.0-abs(fract(gb*0.5)*2.0-1.0);
  g=mix(g,tri,step(1.5,uBands));
  float n=max(uCN-1.0,1.0);
  float st=g*n;
  float fl=floor(st);
  float fr=st-fl;
  float hard=(fl+smoothstep(0.5-0.5*max(uSoft,0.02),0.5+0.5*max(uSoft,0.02),fr))/n;
  g=mix(hard,g,uSoft*uSoft);
  float bloom=uIntro*uIntro*(3.0-2.0*uIntro);
  g*=smoothstep(bloom*1.7,bloom*1.7-0.6,length(p))*step(0.001,bloom)+(1.0-step(0.001,bloom))*0.0;
  vec3 col=pal(g);
  float sat=sin(st*3.1416+(bend.x+bend.y)*9.0);
  float sk=uSilk*mix(mix(0.12,1.0,smoothstep(0.0,0.5,uSoft)),1.0,1.0-step(1.5,uBands));
  col*=1.0+sk*0.28*sat;
  col+=sk*0.10*pow(max(sat,0.0),6.0);
  float lum=dot(col,vec3(0.299,0.587,0.114));
  col=mix(vec3(lum),col,uSat);
  col=(col-0.5)*uCon+0.5;
  float gr=hash(floor(gl_FragCoord.xy/max(uGsize,0.5))+fract(uGanim)*71.0)-0.5;
  col+=gr*uGrain*1.5;
  gl_FragColor=vec4(clamp(col,0.0,1.0),1.0);
}`;

/** A grainy gradient that bends into slow waves: drag the colours around like paint with the pointer and twist them with a click. */
export function GrainGradient({
  preset = 'ember',
  colors = ['#120f17', '#2a0f0a', '#9a3412', '#f97316', '#fed7aa'],
  type = 'linear',
  angle = 55,
  bands = 1,
  softness = 1,
  flow = 0.8,
  scale = 1,
  speed = 1,
  silk = 0.35,
  grainAmount = 0.08,
  grainSize = 1.2,
  grainAnimated = true,
  contrast = 1,
  saturation = 1,
  variation = 0,
  interactive = true,
  stir = 1,
  clickSwirl = true,
  intro = true,
  lightMode = false,
  dpr,
  className,
  style,
}: GrainGradientProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(withPreset({ preset, colors, type, angle, bands, softness, flow, scale, speed, silk, grainAmount, grainSize, grainAnimated, contrast, saturation, variation, interactive, stir, clickSwirl, intro, lightMode, dpr }));

  useEffect(() => {
    latest.current = withPreset({ preset, colors, type, angle, bands, softness, flow, scale, speed, silk, grainAmount, grainSize, grainAnimated, contrast, saturation, variation, interactive, stir, clickSwirl, intro, lightMode, dpr });
  });

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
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
    const palette = (list: string[]) => {
      const out: Record<string, ShaderValue> = { uCN: Math.max(1, Math.min(list.length, 8)) };
      for (let i = 0; i < 8; i++) out['uC' + i] = rgb(list[Math.min(i, list.length - 1)] ?? '#000000');
      return out;
    };
    const s = {
      t: still ? 6 : 0,
      last: 0,
      age: still ? 99 : 0,
      x: 0.5,
      y: 0.5,
      tx: 0.5,
      ty: 0.5,
      lx: 0.5,
      ly: 0.5,
      vx: 0,
      vy: 0,
      hover: 0,
      inside: false,
      cx: 0.5,
      cy: 0.5,
      click: 99,
      a: 0,
      b: 0,
      c: 0,
      d: 0,
      trT: 0,
      tr: [] as [number, number, number][],
    };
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
    const onDown = (event: PointerEvent) => {
      const at = locate(event);
      if (!at) return;
      s.cx = at[0];
      s.cy = at[1];
      s.click = 0;
    };
    const onOut = () => {
      s.inside = false;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onOut);
    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: Math.min(window.devicePixelRatio || 1, dpr ?? 2, 2),
      uniforms: (): Record<string, ShaderValue> => {
        const v = latest.current;
        const now = performance.now();
        const dt = s.last ? Math.min((now - s.last) / 1000, 0.1) : 0;
        s.last = now;
        const step = false || still ? 0 : dt;
        s.t += step * (v.speed);
        s.age += step;
        s.click += step;
        const k = 1 - Math.exp(-dt * 7);
        const px = s.x;
        const py = s.y;
        s.x += (s.tx - s.x) * k;
        s.y += (s.ty - s.y) * k;
        const slow = 1 - Math.exp(-dt * 1.6);
        s.lx += (s.x - s.lx) * slow;
        s.ly += (s.y - s.ly) * slow;
        if (dt > 0) {
          s.vx += ((s.x - px) / dt - s.vx) * k;
          s.vy += ((s.y - py) / dt - s.vy) * k;
        }
        s.hover += ((s.inside ? 1 : 0) - s.hover) * (1 - Math.exp(-dt * 5));
        s.trT += dt;
        for (const q of s.tr) q[2] += dt;
        const head = s.tr[0];
        if (s.inside && s.trT > 0.25 && (!head || Math.hypot(head[0] - s.x, head[1] - s.y) > 0.01)) {
          s.trT = 0;
          s.tr.unshift([s.x, s.y, 0]);
          if (s.tr.length > 8) s.tr.pop();
        }
        const trail: Record<string, ShaderValue> = {};
        for (let i = 0; i < 8; i++) {
          const q = s.tr[i];
          trail['uTr' + i] = q ? [q[0], q[1], q[2]] : [0.5, 0.5, 99];
        }
        const intro = v.intro ? Math.min(s.age / 1.8, 1) : 1;
        const list = v.lightMode ? ['#ffffff', ...v.colors.slice(v.colors.length > 3 ? 2 : 1).reverse()] : v.colors;
        const on = v.interactive ? s.hover : 0;
        const dprNow = el.width / Math.max(el.clientWidth, 1);
        return {
        ...trail, ...palette(list), uT: s.t, uPtr: [s.x, s.y], uLag: [s.lx, s.ly], uClick: [s.cx, s.cy, v.clickSwirl ? s.click : 99], uIntro: intro,
        uRadial: v.type === 'radial' ? 1 : 0, uAngle: (v.angle * Math.PI) / 180, uBands: v.bands, uSoft: v.softness, uFlow: v.flow, uScale: v.scale,
        uSilk: v.silk, uGrain: v.grainAmount, uGsize: v.grainSize * dprNow, uGanim: v.grainAnimated ? s.age : 0, uCon: v.contrast, uSat: v.saturation,
        uVar: v.variation, uOn: on, uWk: v.interactive ? 1 : 0, uStir: v.stir,
        };
      },
    });
    return () => {
      stop();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onOut);
    };
  }, [dpr]);

  return (
    <canvas
      ref={canvas}
      aria-hidden
      data-slot="grain-gradient"
      className={cn('pointer-events-none block h-full min-h-60 w-full', className)}
      style={style}
    />
  );
}
