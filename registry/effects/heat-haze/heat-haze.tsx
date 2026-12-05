'use client';

import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type HeatHazeProps = {
  /** A starting look; any prop you pass yourself overrides the preset value. */
  preset?: 'classic' | 'infrared' | 'glacier' | 'rings' | 'mirage';
  /** 1 to 8 colors, from the cool rim to the hot crown. */
  colors?: string[];
  /** Solid fill behind the arcs; transparent shows the page. */
  backgroundColor?: string;
  /** Edge or point the arcs leave from. */
  source?: 'bottom' | 'top' | 'left' | 'right' | 'center';
  /** Rotation of the arcs in degrees. */
  tilt?: number;
  /** Distance between arcs. */
  spacing?: number;
  /** Sideways reach of the arcs; high values close them into rings. */
  spread?: number;
  /** Width of the arcs against their height. */
  stretch?: number;
  /** Thinness of each arc. */
  sharpness?: number;
  /** Moves more of each arc toward the hot color. */
  heat?: number;
  /** Light kept in the gaps of the outer arcs. */
  fill?: number;
  /** Faint glow behind the arcs. */
  haze?: number;
  /** Wobble from rising hot air. */
  shimmer?: number;
  /** Outward travel speed; negative runs inward. */
  speed?: number;
  /** Animated grain; 0 removes it. */
  grain?: number;
  /** Blends the edges of the canvas into the page, 0 to 1. */
  fade?: number;
  /** Opacity of the whole canvas, 0 to 1. */
  opacity?: number;
  /** On mount the arcs grow from the source. */
  intro?: boolean;
  /** Arcs heat up and bend near the pointer. */
  mouseInteraction?: boolean;
  /** Strength of the pointer and click reaction. */
  mouseStrength?: number;
  /** A click sends a hot wave out and speeds the arcs for a moment. */
  clickWave?: boolean;
  /** Stops the animation on the current frame. */
  paused?: boolean;
  /** Upper limit for the device pixel ratio, never above 2. Left unset, the screen ratio is used. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

const PRESETS: Record<string, Record<string, unknown>> = {
  classic: {},
  infrared: { colors: ['#4a1424', '#b3302c', '#ef7a35', '#ffcf75', '#fff4dc'], sharpness: 1.15, shimmer: 0.5, speed: 0.8 },
  glacier: { colors: ['#1d2b6b', '#2f62c9', '#5fb0f0', '#c9ecff', '#ffffff'], speed: 0.6, source: 'top', spacing: 0.85, spread: 1.5 },
  rings: { colors: ['#3f3f46', '#a1a1aa', '#fafafa'], source: 'center', spacing: 1.1, spread: 4, stretch: 0.68, fill: 0, haze: 0 },
  mirage: { colors: ['#5a3b1f', '#b07a3c', '#e7c07a', '#fff1d0'], spacing: 0.6, stretch: 1.4, sharpness: 1.6, shimmer: 1, speed: 0.5 },
};

const UNTOUCHED: Record<string, unknown[]> = { colors: [['#4a3a9c', '#8eb2ea', '#6e8c3c', '#d6f2ef', '#f2d48c']], sharpness: [1], shimmer: [0], speed: [1], source: ['bottom'], spacing: [1], spread: [1], stretch: [1], fill: [0.3], haze: [0.25] };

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
uniform vec3 uBg;
uniform float uBgA;
uniform vec2 uSrc;
uniform float uSrcRot;
uniform float uCenter;
uniform float uSpacing;
uniform float uSpread;
uniform float uStretch;
uniform float uSharp;
uniform float uHeat;
uniform float uFill;
uniform float uHaze;
uniform float uShim;
uniform float uGrain;
uniform float uFade;
uniform float uOn;
uniform float uMs;
uniform float uSeed;
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  float asp=uResolution.x/uResolution.y;
  vec2 p=(uv-0.5)*vec2(asp,1.0);
  vec2 m=(uPtr-0.5)*vec2(asp,1.0);
  vec2 l=(uLag-0.5)*vec2(asp,1.0);
  float dm=length(p-m);
  float nearM=exp(-dm*dm*12.0)*uOn;
  vec2 pp=p-(m-l)*0.5*nearM;
  vec2 src=uSrc*vec2(asp*0.5,0.5)*1.02;
  vec2 dv=rot(-uSrcRot)*(pp-src);
  dv.x+=uShim*0.012*sin(dv.y*34.0-uT*5.0)+uShim*0.007*sin(dv.y*71.0+uT*7.0+dv.x*9.0);
  float wide=mix(1.6*uStretch,1.0,uCenter);
  vec2 e=vec2(dv.x/wide,dv.y);
  float r=length(e);
  float ang=atan(e.x*wide*0.5,e.y);
  float rise=uIntro*uIntro*(3.0-2.0*uIntro);
  float u=log2(r*7.0+1.0)*2.45/uSpacing-uT*0.16;
  float f=fract(u);
  float idx=floor(u);
  float span=mix(clamp(uSpread*1.05,0.0,3.2),4.0,uCenter);
  float side=smoothstep(span,span*0.35,abs(ang));
  float thick=0.3/pow(max(uSharp,0.05),0.6)*(0.5+0.5*side);
  float body=exp(-pow((f-0.5)/thick,2.0));
  float far=smoothstep(0.05,0.9,r);
  float heatv=body*side*sqrt(side);
  heatv=max(heatv,uFill*side*far*0.55);
  heatv*=1.0+nearM*0.6;
  float age=uClick.z;
  heatv*=1.0+1.6*exp(-pow((r-age*1.1)*5.0,2.0))*exp(-age*1.2)*uMs;
  heatv*=smoothstep(rise*4.0,rise*4.0-0.35,r)*step(0.001,rise)*smoothstep(0.1,0.24,r);
  float hot=clamp(pow(clamp(heatv*uHeat,0.0,1.0),1.7/max(uHeat*uHeat,0.05))*mix(mix(0.5,1.0,smoothstep(0.1,1.0,r)),1.0,clamp(uHeat-1.0,0.0,1.0)),0.0,1.0);
  vec3 col=pal(hot)*smoothstep(0.0,0.45,heatv)*mix(0.6,1.0,clamp(uHeat,0.0,1.0));
  float a=smoothstep(0.0,0.6,heatv);
  float hz=uHaze*0.5*exp(-r*1.4)*side*rise;
  col+=pal(0.15)*hz;
  a=max(a,hz);
  float g=hash(gl_FragCoord.xy+fract(uSeed)*31.0)-0.5;
  col+=g*uGrain*0.9*a;
  a=clamp(a,0.0,1.0);
  vec3 outc=mix(col,uBg*(1.0-a)+col,uBgA);
  float oa=mix(a,1.0,uBgA)*edge(uv,uFade);
  gl_FragColor=vec4(clamp(outc,0.0,1.0)*mix(1.0,edge(uv,uFade),uBgA),oa);
}`;

/** Glowing arcs of heat that travel out from a source, heat up near the pointer and pulse when clicked. */
export function HeatHaze({
  preset = 'classic',
  colors = ['#4a3a9c', '#8eb2ea', '#6e8c3c', '#d6f2ef', '#f2d48c'],
  backgroundColor = 'transparent',
  source = 'bottom',
  tilt = 0,
  spacing = 1,
  spread = 1,
  stretch = 1,
  sharpness = 1,
  heat = 1,
  fill = 0.3,
  haze = 0.25,
  shimmer = 0,
  speed = 1,
  grain = 0.25,
  fade = 0,
  opacity = 1,
  intro = true,
  mouseInteraction = true,
  mouseStrength = 1,
  clickWave = true,
  paused = false,
  dpr,
  className,
  style,
}: HeatHazeProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(withPreset({ preset, colors, backgroundColor, source, tilt, spacing, spread, stretch, sharpness, heat, fill, haze, shimmer, speed, grain, fade, intro, mouseInteraction, mouseStrength, clickWave, paused, dpr }));

  useEffect(() => {
    latest.current = withPreset({ preset, colors, backgroundColor, source, tilt, spacing, spread, stretch, sharpness, heat, fill, haze, shimmer, speed, grain, fade, intro, mouseInteraction, mouseStrength, clickWave, paused, dpr });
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
        const step = v.paused || still ? 0 : dt;
        s.t += step * (v.speed * (1 + (v.clickWave ? 2.5 * Math.exp(-s.click * 2) * v.mouseStrength : 0)));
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
        const intro = v.intro ? Math.min(s.age / 1.8, 1) : 1;
        const on = v.mouseInteraction ? s.hover * v.mouseStrength : 0;
        const clear = v.backgroundColor === 'transparent' || v.backgroundColor === '';
        const src = { bottom: [0, -1, 0], top: [0, 1, 3.14159], left: [-1, 0, 1.5708], right: [1, 0, -1.5708], center: [0, 0, 0] }[v.source] ?? [0, -1, 0];
        return {
        ...palette(v.colors.length ? v.colors : ['#ffffff']), uT: s.t, uPtr: [s.x, s.y], uLag: [s.lx, s.ly], uClick: [s.cx, s.cy, v.clickWave ? s.click : 99], uIntro: intro,
        uBg: clear ? [0, 0, 0] : rgb(v.backgroundColor), uBgA: clear ? 0 : 1, uSrc: [src[0], src[1]], uSrcRot: src[2] + (v.tilt * Math.PI) / 180, uCenter: v.source === 'center' ? 1 : 0,
        uSpacing: v.spacing, uSpread: v.spread, uStretch: v.stretch, uSharp: v.sharpness, uHeat: v.heat, uFill: v.fill, uHaze: v.haze, uShim: v.shimmer,
        uGrain: v.grain, uFade: v.fade, uOn: on, uMs: v.mouseStrength, uSeed: s.age,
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
      data-slot="heat-haze"
      className={cn('pointer-events-none block h-full min-h-60 w-full', className)}
      style={{ opacity, ...style }}
    />
  );
}
