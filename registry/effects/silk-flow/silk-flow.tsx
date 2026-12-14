'use client';

import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type SilkFlowProps = {
  /** A starting look; any prop you pass yourself overrides the preset value. */
  preset?: 'satin' | 'classic' | 'champagne' | 'midnight' | 'emerald' | 'graphite' | 'velvet';
  /** Fabric color. */
  color?: string;
  /** Color mixed into the highlights. */
  sheenColor?: string;
  /** Flow speed of the folds; 0 holds them still. */
  speed?: number;
  /** Fold density; higher values fit more folds in. */
  scale?: number;
  /** Direction of the folds, in radians. */
  rotation?: number;
  /** Amount of fine grain on the fabric. */
  noiseIntensity?: number;
  /** Strength of the highlights on the fold ridges. */
  sheen?: number;
  /** Shading of the creases: 0 is flat, 1 is deep. */
  depth?: number;
  /** Soft glow around the bright parts. */
  glow?: number;
  /** Small ripples inside the folds; 0 removes them. */
  ripple?: number;
  /** Sideways sway of the folds. */
  wave?: number;
  /** Seed for the shape; each whole number gives another arrangement. */
  variation?: number;
  /** Lets the pointer pull the fabric and steer its light. */
  mouseInteraction?: boolean;
  /** Strength of the pointer pull and light shift. */
  interactionStrength?: number;
  /** A click starts a ripple that travels through the fabric. */
  clickRipple?: boolean;
  /** On mount the folds lift out of the dark. */
  intro?: boolean;
  /** Blends the edges of the canvas into the page, 0 to 1. */
  fade?: number;
  /** Pale fabric with white highlights, for light pages. */
  lightMode?: boolean;
  /** Stops the animation on the current frame. */
  paused?: boolean;
  /** Upper limit for the device pixel ratio, never above 2. Left unset, the screen ratio is used. */
  dpr?: number;
  /** Two to four colours the silk blends between; replaces color. */
  colors?: string[];
  /** How strongly the folds are warped; 1 is normal. */
  distortion?: number;
  /** How much the folds bend; 1 is normal. */
  curve?: number;
  /** Contrast of the light and dark folds. */
  contrast?: number;
  /** Brightness of the silk. */
  brightness?: number;
  /** Opacity of the whole effect, from 0 to 1. */
  opacity?: number;
  /** Moves the pattern sideways. */
  offsetX?: number;
  /** Moves the pattern up and down. */
  offsetY?: number;
  /** How closely the folds are packed; higher gives more, thinner folds. */
  frequency?: number;
  /** How much fine detail the folds carry. */
  complexity?: number;
  /** Width as a number of pixels or any CSS length. Left out, it fills its container. */
  width?: number | string;
  /** Height as a number of pixels or any CSS length. Left out, it fills its container. */
  height?: number | string;
  className?: string;
  style?: CSSProperties;
};

const PRESETS: Record<string, Record<string, unknown>> = {
  satin: {},
  classic: { sheen: 0, depth: 0, glow: 0 },
  champagne: { sheen: 0.6, depth: 0.55, glow: 0.35, color: '#b08d57', sheenColor: '#fff3dc' },
  midnight: { sheen: 0.55, glow: 0.4, color: '#2a4bd7', speed: 3.5, variation: 3 },
  emerald: { color: '#12805f', variation: 7, sheenColor: '#e3fff4', rotation: 0.35 },
  graphite: { color: '#8d8a96', sheen: 0.7, depth: 0.7, glow: 0.2, noiseIntensity: 1 },
  velvet: { color: '#8f2747', depth: 0.65, sheenColor: '#ffd9e2', speed: 4, scale: 1.25, ripple: 1.8, wave: 1.6 },
};

const UNTOUCHED: Record<string, unknown[]> = { sheen: [0.5], depth: [0.5], glow: [0.3], color: ['#7B7481', '#5227ff'], sheenColor: ['#ffffff'], speed: [5], variation: [0], rotation: [0], noiseIntensity: [1.5], scale: [1], ripple: [1], wave: [1] };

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
uniform vec3 uSheenC;
uniform float uScale;
uniform float uRot;
uniform float uGrain;
uniform float uSheen;
uniform float uDepth;
uniform float uGlow;
uniform float uRipple;
uniform float uWave;
uniform float uVar;
uniform float uOn;
uniform float uFade;
uniform float uLight;uniform float uDist;uniform float uCurve;uniform float uContrast;uniform float uBright;uniform float uOpac;uniform vec2 uOff;uniform float uFreq;uniform float uCpx;uniform vec3 uPal0;uniform vec3 uPal1;uniform vec3 uPal2;uniform vec3 uPal3;uniform float uPalN;
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  float asp=uResolution.x/uResolution.y;
  vec2 p=(uv-0.5)*vec2(asp,1.0);
  vec2 m=(uPtr-0.5)*vec2(asp,1.0);
  vec2 lag=(uLag-0.5)*vec2(asp,1.0);
  float dm=length(p-m);
  vec2 q=p-(m-lag)*0.55*uOn*exp(-dm*dm*3.0);
  vec2 c=(uClick.xy-0.5)*vec2(asp,1.0);
  float dc=length(p-c);
  float age=uClick.z;
  float ring=sin(dc*20.0-age*8.0)*exp(-age*1.4)*(1.0-smoothstep(age*1.1-0.25,age*1.1+0.15,dc))*smoothstep(0.0,0.2,age)*exp(-dc*4.0);
  q=rot(uRot)*(q+uOff)*uScale;
  float t=uT;
  float sway=uWave*(0.1*sin(q.x*2.1+t*0.9+uVar*1.7)+0.035*sin(q.x*3.9-t*0.6+uVar*2.9));
  float band=(q.x*0.5*uCurve+q.y+sway)*12.5*uFreq+uVar*3.0;
  float fine=sin((q.x*0.62+q.y+sway*0.8)*27.0*uCpx+t*1.3+uVar*2.0+1.4*sin(q.x*1.7-t*0.4));
  band+=uRipple*0.55*fine*(0.35+0.65*smoothstep(1.0,3.0,uRipple)+0.3*sin(q.x*2.6-q.y*1.9+t*1.1+uVar));
  float lo=vnoise(q*vec2(1.5,2.3)+vec2(t*0.07,-t*0.05)+uVar*5.0);
  float lo2=vnoise(rot(0.5)*q*vec2(0.8,3.4)-vec2(t*0.05,t*0.06)+uVar*9.0+7.0);
  band=band*0.95+(lo-0.5)*1.5*uDist*min(uWave+uRipple*0.5,1.0);
  band+=ring*0.7;
  float rise=uIntro*uIntro*(3.0-2.0*uIntro);
  float h=sin(band+0.75*sin(band))*0.5+0.5;
  float lit=pow(h,mix(0.55,mix(1.6,5.0,smoothstep(0.3,0.75,lo2)),uDepth))*(0.6+0.7*lo2);
  lit=mix(0.3*(1.0-uDepth)*(1.0-uDepth),1.0,lit);
  float turn=(uPtr.x-0.5)*1.6*uOn;
  float spec=pow(max(sin(band+0.75*sin(band)+0.55+turn),0.0),9.0)*(0.35+0.65*lo2);
  float near=exp(-dm*dm*5.0)*uOn*0.35;
  vec3 base=uColor;
  if(uPalN>1.5){float pf=clamp(lo2*0.7+0.3*h,0.0,1.0)*(uPalN-1.0);base=mix(mix(mix(uPal0,uPal1,clamp(pf,0.0,1.0)),uPal2,clamp(pf-1.0,0.0,1.0)),uPal3,clamp(pf-2.0,0.0,1.0));}
  vec3 col=mix(base,vec3(1.0),0.16*lit)*lit*(0.95+0.5*near)+base*0.035;
  col+=mix(base,uSheenC,0.6)*spec*uSheen*(0.55+0.7*near);
  col+=base*pow(h,2.0)*uGlow*0.7;
  vec3 pale=mix(base*(0.82+0.18*lit),vec3(1.0),smoothstep(0.42,0.95,lit+spec*uSheen*0.5+uGlow*0.1));
  col=mix(col,pale,uLight);
  col=mix(mix(vec3(0.0),vec3(1.0),uLight),col,rise);
  float g=hash(gl_FragCoord.xy+fract(uT)*61.0)-0.5;
  col+=g*0.09*uGrain*(0.4+lit);
  col=(col-0.18)*uContrast+0.18;
  col*=uBright;
  float a=edge(uv,uFade)*uOpac;
  gl_FragColor=vec4(clamp(col,0.0,1.0)*a,a);
}`;

const px = (v?: number | string) => (typeof v === 'string' && /^\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : v);

/** Flowing silk with glossy folds that sway across the area, follow the pointer with their light and ripple on click. */
export function SilkFlow({
  preset = 'satin',
  color = '#7B7481',
  sheenColor = '#ffffff',
  speed = 5,
  scale = 1,
  rotation = 0,
  noiseIntensity = 1.5,
  sheen = 0.5,
  depth = 0.5,
  glow = 0.3,
  ripple = 1,
  wave = 1,
  variation = 0,
  mouseInteraction = true,
  interactionStrength = 1,
  clickRipple = true,
  intro = true,
  fade = 0,
  lightMode = false,
  paused = false,
  dpr,
  colors,
  distortion = 1,
  curve = 1,
  contrast = 1,
  brightness = 1,
  opacity = 1,
  offsetX = 0,
  offsetY = 0,
  frequency = 1,
  complexity = 1,
  width,
  height,
  className,
  style,
}: SilkFlowProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(withPreset({ preset, color, sheenColor, speed, scale, rotation, noiseIntensity, sheen, depth, glow, ripple, wave, variation, mouseInteraction, interactionStrength, clickRipple, intro, fade, lightMode, paused, dpr, colors, distortion, curve, contrast, brightness, opacity, offsetX, offsetY, frequency, complexity }));

  useEffect(() => {
    latest.current = withPreset({ preset, color, sheenColor, speed, scale, rotation, noiseIntensity, sheen, depth, glow, ripple, wave, variation, mouseInteraction, interactionStrength, clickRipple, intro, fade, lightMode, paused, dpr, colors, distortion, curve, contrast, brightness, opacity, offsetX, offsetY, frequency, complexity });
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
    const palette = (list?: string[]): Record<string, ShaderValue> => {
      const rgbs = (list ?? []).slice(0, 4).map(rgb);
      const n = rgbs.length;
      while (rgbs.length < 4) rgbs.push(rgbs[n - 1] ?? [0, 0, 0]);
      return { uPalN: n, uPal0: rgbs[0], uPal1: rgbs[1], uPal2: rgbs[2], uPal3: rgbs[3] };
    };
    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: Math.min(window.devicePixelRatio || 1, dpr ?? 2, 2),
      uniforms: (): Record<string, ShaderValue> => {
        const v = latest.current;
        const now = performance.now();
        const dt = s.last ? Math.min((now - s.last) / 1000, 0.1) : 0;
        s.last = now;
        const step = v.paused || still ? 0 : dt;
        s.t += step * (v.speed * 0.2);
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
        const on = v.mouseInteraction ? s.hover * v.interactionStrength : 0;
        return {
        uT: s.t, uPtr: [s.x, s.y], uLag: [s.lx, s.ly], uClick: [s.cx, s.cy, v.clickRipple ? s.click : 99], uIntro: intro,
        uColor: rgb(v.color), uSheenC: rgb(v.sheenColor), uScale: v.scale, uRot: v.rotation, uGrain: v.noiseIntensity,
        uSheen: v.sheen, uDepth: v.depth, uGlow: v.glow, uRipple: v.ripple, uWave: v.wave, uVar: v.variation,
        uOn: on, uFade: v.fade, uLight: v.lightMode ? 1 : 0,
        uDist: v.distortion, uCurve: v.curve, uContrast: v.contrast, uBright: v.brightness, uOpac: v.opacity, uOff: [v.offsetX, v.offsetY], uFreq: v.frequency, uCpx: v.complexity,
        ...palette(v.colors),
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
      data-slot="silk-flow"
      className={cn('pointer-events-none block h-full min-h-60 w-full', className)}
      style={{ width: px(width), height: px(height), ...style }}
    />
  );
}
