'use client';

import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type PearlSheenProps = {
  /** A starting look; any prop you pass yourself overrides the preset value. */
  preset?: 'classic' | 'pearl' | 'chrome' | 'graphite' | 'oil';
  /** Tint over the whole surface: a CSS color or an RGB array of 0 to 1 values. */
  color?: string | number[];
  /** Hue rotation in degrees. */
  hueShift?: number;
  /** Color strength; 0 is monochrome. */
  saturation?: number;
  /** Overall brightness. */
  brightness?: number;
  /** Contrast between folds. */
  contrast?: number;
  /** Animation speed; 0 holds the pattern. */
  speed?: number;
  /** Fold size; higher values give wider folds. */
  scale?: number;
  /** Number of fold layers. Fewer is softer, more is finer. */
  detail?: number;
  /** How far the folds bend into one another. */
  warp?: number;
  /** Rotation of the pattern in degrees. */
  rotation?: number;
  /** Master switch for the pointer: drift, stir and sheen. */
  mouseReact?: boolean;
  /** Distance the pattern shifts toward the pointer. */
  amplitude?: number;
  /** How far the pointer drags the folds; 0 disables it. */
  stir?: number;
  /** Soft brightening around the pointer. */
  sheen?: number;
  /** A click twists the surface into a swirl that unwinds. */
  clickSwirl?: boolean;
  /** Film grain, 0 to 1. */
  grain?: number;
  /** Blends the edges into the page, 0 to 1; faded areas are transparent. */
  fade?: number;
  /** Opacity of the whole canvas, 0 to 1. */
  opacity?: number;
  /** Render scale; lower values are faster and softer. */
  resolution?: number;
  /** Stops the animation on the current frame. */
  paused?: boolean;
  className?: string;
  style?: CSSProperties;
};

const PRESETS: Record<string, Record<string, unknown>> = {
  classic: {},
  pearl: { color: '#ffffff', saturation: 0.55, brightness: 1, contrast: 0.85, scale: 1.4 },
  chrome: { color: '#ffffff', saturation: 0, brightness: 0.55, contrast: 2.2, detail: 12 },
  graphite: { color: '#ffffff', saturation: 0, brightness: 0.35, contrast: 3, detail: 9, scale: 0.9 },
  oil: { color: '#ffffff', saturation: 1.4, brightness: 0.35, contrast: 2.2, detail: 12, scale: 1.3 },
};

const UNTOUCHED: Record<string, unknown[]> = { color: ['#ffffff', '#8099cc'], saturation: [1], brightness: [1.5], contrast: [1], scale: [1], detail: [8] };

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
uniform vec3 uColor;
uniform float uHue;
uniform float uSat;
uniform float uBri;
uniform float uCon;
uniform float uScale;
uniform float uDetail;
uniform float uWarp;
uniform float uRot;
uniform float uOn;
uniform float uAmp;
uniform float uStir;
uniform float uSheen;
uniform float uGrain;
uniform float uFade;
vec3 hue(vec3 c,float a){
  vec3 k=vec3(0.57735);
  float ca=cos(a);
  return c*ca+cross(k,c)*sin(a)+k*dot(k,c)*(1.0-ca);
}
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  float asp=uResolution.x/uResolution.y;
  vec2 p=(uv-0.5)*vec2(asp,1.0);
  vec2 m=(uPtr-0.5)*vec2(asp,1.0);
  vec2 l=(uLag-0.5)*vec2(asp,1.0);
  float dm=length(p-m);
  p-=(m-l)*uStir*1.4*uOn*exp(-dm*dm*4.0);
  p-=m*uAmp*uOn;
  vec2 c=(uClick.xy-0.5)*vec2(asp,1.0);
  float age=uClick.z;
  vec2 pc=p-c;
  float sw=2.6*exp(-age*0.7)*exp(-dot(pc,pc)*9.0)*smoothstep(0.0,0.25,age);
  p=c+rot(sw)*pc;
  vec2 q=rot(uRot)*p*3.6/uScale;
  float fa=0.0;
  float fd=0.0;
  for(int i=1;i<16;i++){
    float fi=float(i);
    if(fi>uDetail-0.5)break;
    float w=1.0/(1.0+0.3*fi);
    fa+=w*1.5*cos(fi*0.83-fd*0.55-fa*q.x*uWarp*0.2+q.y*0.35+uT*0.21);
    fd+=w*1.5*sin((q.y*cos(fi*1.1)+q.x*0.75*sin(fi*1.1))*(0.6+fi*0.24)+fa*uWarp*0.9+uT*0.13);
  }
  float n=max(uDetail-1.0,1.0);
  float u1=fd*6.0/sqrt(n);
  float u2=fa*4.4/sqrt(n);
  float on=step(1.5,uDetail);
  float pw=pow(0.5+0.5*cos(u1*0.9+u2*0.4+2.2),1.7);
  float pl=pow(0.5+0.5*cos(u2*0.8-u1*0.4+0.4),1.3)*(1.0-pw);
  float pb=pow(0.5+0.5*cos(u1*0.6-u2*0.9+4.0),2.4)*(1.0-pw)*(1.0-pl);
  vec3 pat=vec3(mix(mix(0.5,0.9,pl),0.97,pw),mix(mix(0.95,0.9,pl),0.55,pw),0.93+0.07*cos(u1*0.7));
  pat=mix(pat,vec3(0.5,0.62,1.0),pb*0.7);
  pat=mix(vec3(0.45,0.53,1.0),pat,on);
  float crease=pow(abs(sin(u1*0.9+u2*1.3)),40.0)*on;
  pat+=crease*0.03;
  pat*=mix(1.0,0.98+0.13*cos(u1*1.1-u2*0.7+1.0),on);
  pat=max((pat*1.07-0.5)*uCon+0.5,0.0);
  vec3 col=pat*uColor*uBri;
  float lum=dot(col,vec3(0.299,0.587,0.114));
  col=mix(vec3(lum),col,uSat);
  col=hue(col,uHue);
  col+=uSheen*0.5*exp(-dm*dm*5.0)*uOn;
  col+=(hash(gl_FragCoord.xy+fract(uT)*37.0)-0.5)*uGrain*0.55;
  col+=(hash(gl_FragCoord.xy)-0.5)/255.0;
  float a=edge(uv,uFade);
  gl_FragColor=vec4(clamp(col,0.0,1.0)*a,a);
}`;

/** An iridescent surface of silky, colour-shifting folds that drift toward the pointer, stir like liquid and swirl on click. */
export function PearlSheen({
  preset = 'classic',
  color = '#ffffff',
  hueShift = 0,
  saturation = 1,
  brightness = 1.5,
  contrast = 1,
  speed = 1,
  scale = 1,
  detail = 8,
  warp = 1,
  rotation = 0,
  mouseReact = true,
  amplitude = 0.1,
  stir = 0.5,
  sheen = 0.3,
  clickSwirl = true,
  grain = 0,
  fade = 0,
  opacity = 1,
  resolution = 1,
  paused = false,
  className,
  style,
}: PearlSheenProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(withPreset({ preset, color, hueShift, saturation, brightness, contrast, speed, scale, detail, warp, rotation, mouseReact, amplitude, stir, sheen, clickSwirl, grain, fade, resolution, paused }));

  useEffect(() => {
    latest.current = withPreset({ preset, color, hueShift, saturation, brightness, contrast, speed, scale, detail, warp, rotation, mouseReact, amplitude, stir, sheen, clickSwirl, grain, fade, resolution, paused });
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
      maxDpr: Math.min(window.devicePixelRatio || 1, 2) * Math.min(Math.max(resolution, 0.1), 1),
      uniforms: (): Record<string, ShaderValue> => {
        const v = latest.current;
        const now = performance.now();
        const dt = s.last ? Math.min((now - s.last) / 1000, 0.1) : 0;
        s.last = now;
        const step = v.paused || still ? 0 : dt;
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
        const on = v.mouseReact ? s.hover : 0;
        const tint = typeof v.color === 'string' ? rgb(v.color) : [v.color[0] ?? 1, v.color[1] ?? 1, v.color[2] ?? 1];
        return {
        uT: s.t, uPtr: [s.x, s.y], uLag: [s.lx, s.ly], uClick: [s.cx, s.cy, v.clickSwirl ? s.click : 99],
        uColor: tint, uHue: (v.hueShift * Math.PI) / 180, uSat: v.saturation, uBri: v.brightness, uCon: v.contrast, uScale: v.scale,
        uDetail: v.detail, uWarp: v.warp, uRot: (v.rotation * Math.PI) / 180, uOn: on, uAmp: v.amplitude, uStir: v.stir, uSheen: v.sheen,
        uGrain: v.grain, uFade: v.fade,
        };
      },
    });
    return () => {
      stop();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onOut);
    };
  }, [resolution]);

  return (
    <canvas
      ref={canvas}
      aria-hidden
      data-slot="pearl-sheen"
      className={cn('pointer-events-none block h-full min-h-60 w-full', className)}
      style={{ opacity, ...style }}
    />
  );
}
