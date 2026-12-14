'use client';

import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type MoltenChromeProps = {
  /** A starting look; any prop you pass yourself overrides the preset value. */
  preset?: 'satin' | 'polished' | 'velvet' | 'mercury' | 'molten' | 'gold';
  /** Metal tint. White reads as chrome, warm colors as gold or copper. */
  color?: string;
  /** Flow speed; 0 freezes the surface. */
  speed?: number;
  /** Strength of the swirl. */
  amplitude?: number;
  /** Fold density across. */
  frequencyX?: number;
  /** Fold density up and down. */
  frequencyY?: number;
  /** Number of swirl layers, 1 to 8. More layers give finer shapes. */
  detail?: number;
  /** Width of the metal ribbons. */
  thickness?: number;
  /** Height of the relief; taller relief catches more reflections. */
  depth?: number;
  /** Reflection blur: 0 is a mirror, 1 is frosted. */
  roughness?: number;
  /** Reflection brightness. */
  exposure?: number;
  /** Pointer wake, click ripples and reflections that follow the pointer. */
  interactive?: boolean;
  /** Visibility of the wake and the ripples. */
  rippleStrength?: number;
  /** Size of the wake and the ripples. */
  rippleSize?: number;
  /** Movement of the reflections, on their own and toward the pointer; 0 fixes the light. */
  tilt?: number;
  /** On mount the relief rises from a flat surface. */
  intro?: boolean;
  /** Bright studio with gray contours, for light pages. */
  lightMode?: boolean;
  /** Upper limit for the device pixel ratio. */
  maxDevicePixelRatio?: number;
  /** Zoom into the surface; above 1 the folds get larger. */
  zoom?: number;
  /** Overall brightness of the metal. */
  brightness?: number;
  /** Opacity of the whole effect, from 0 to 1. */
  opacity?: number;
  /** Colour shown behind the metal when opacity is below 1. Left out, the canvas is transparent. */
  backgroundColor?: string;
  /** Distance between the samples that give the surface its slope; larger is smoother. */
  sampleGap?: number;
  /** How strongly the reflections take on the colour phases, from 0 (off) to 1. */
  colorRange?: number;
  /** Shifts the colours along the reflections, from 0 to 1. */
  colorBias?: number;
  /** Red phase of the reflection colours, in radians. */
  colorPhaseR?: number;
  /** Green phase of the reflection colours, in radians. */
  colorPhaseG?: number;
  /** Blue phase of the reflection colours, in radians. */
  colorPhaseB?: number;
  /** Width as a number of pixels or any CSS length. Left out, it fills its container. */
  width?: number | string;
  /** Height as a number of pixels or any CSS length. Left out, it fills its container. */
  height?: number | string;
  className?: string;
  style?: CSSProperties;
};

const PRESETS: Record<string, Record<string, unknown>> = {
  satin: {},
  polished: { roughness: 0.17 },
  velvet: { roughness: 0.5, thickness: 1.1 },
  mercury: { roughness: 0.2, thickness: 1.15, speed: 0.14, amplitude: 0.22, frequencyX: 2.5, frequencyY: 2.5, detail: 3 },
  molten: { thickness: 0.85, speed: 0.28, amplitude: 0.38, frequencyX: 3.2, frequencyY: 3.2, detail: 5 },
  gold: { color: '#f2c46d' },
};

const UNTOUCHED: Record<string, unknown[]> = { roughness: [0.3], thickness: [1], speed: [0.2], amplitude: [0.3], frequencyX: [3], frequencyY: [3], detail: [4], color: ['#ffffff'] };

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
uniform vec3 uColor;
uniform float uAmp;
uniform float uFx;
uniform float uFy;
uniform float uDetail;
uniform float uThick;
uniform float uDepth;
uniform float uRough;
uniform float uExp;
uniform float uRs;
uniform float uRz;
uniform float uTilt;
uniform float uLight;
uniform float uWake;uniform float uZoom;uniform float uBright;uniform float uOpac;uniform vec4 uBg;uniform float uGap;uniform float uRange;uniform float uBias;uniform vec3 uPh;
float asp;
float field(vec2 p){
  vec2 m=(uPtr-0.5)*vec2(asp,1.0);
  vec2 l=(uLag-0.5)*vec2(asp,1.0);
  vec2 c=(uClick.xy-0.5)*vec2(asp,1.0);
  vec2 q=p*1.0;
  float am=min(uAmp,0.3)+max(uAmp-0.3,0.0)*0.45;
  for(int i=1;i<9;i++){
    float fi=float(i);
    if(fi>uDetail)break;
    q.x+=am/fi*cos(fi*uFx*q.y+uT+fi*1.7);
    q.y+=am/fi*cos(fi*uFy*q.x-uT*0.8+fi*0.6);
  }
  float h=sin((q.x+q.y)*1.7/uThick)+0.45*sin((q.x-q.y)*1.2/uThick+uT*0.5);
  float sz=0.05*uRz;
  h+=uRs*uWake*0.8*wake(p,asp,sz);
  float dc=length(p-c);
  float age=uClick.z;
  float rad=uRz*0.16*(1.0-exp(-age*3.5));
  float life=exp(-age*0.9)*step(age,90.0);
  h+=uRs*life*(1.1*(1.0-smoothstep(rad*0.82,rad,dc))+0.25*sin((dc-rad)*30.0/uRz)*exp(-abs(dc-rad)*12.0/uRz));
  return h;
}
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  asp=uResolution.x/uResolution.y;
  vec2 p=(uv-0.5)*vec2(asp,1.0);
  float e=uGap;
  vec2 pz=p*0.82/uZoom;
  float h=field(pz);
  float hx=(field(pz+vec2(e,0.0))-h)/e;
  float hy=(field(pz+vec2(0.0,e))-h)/e;
  float rise=uIntro*uIntro*(3.0-2.0*uIntro);
  vec3 n=normalize(vec3(-hx*0.3*uDepth*rise,-hy*0.3*uDepth*rise,1.0));
  vec3 r=reflect(vec3(0.0,0.0,-1.0),n);
  vec2 sway=uTilt*(vec2(0.25*sin(uT*0.7),0.2*cos(uT*0.5))+(uPtr-0.5)*1.3*uHover);
  float lat=r.y*2.2+r.x*0.85+sway.y+h*0.12;
  float lon=r.x*1.85-r.y*0.6+sway.x;
  float tl=length(n.xy);
  float studio=sin(lat*1.9+0.4)*0.7+sin(lon*1.5+1.0)*0.3-0.42+0.75*smoothstep(0.04,0.38,tl);
  float k=mix(0.03,0.9,uRough*uRough+uRough*0.3);
  float lit=smoothstep(-k,k,studio);
  float grad=0.86+0.14*sin(lon*2.1+lat*0.9+2.0);
  float c=mix(0.06+0.08*smoothstep(-1.0,0.0,studio),grad*mix(0.8,1.0,smoothstep(0.0,0.8,studio)),lit);
  float line=exp(-pow((studio-k*1.4-0.03)/(0.08+k*0.5),2.0))*(1.0-smoothstep(0.35,0.9,uRough));
  c*=1.0-0.85*line;
  float soft=0.42+0.22*studio+0.08*n.y*4.0;
  c=mix(c,clamp(soft,0.0,1.0),smoothstep(0.45,1.0,uRough)*0.85);
  float slope=length(vec2(hx,hy))*0.16*uDepth;
  float rim=smoothstep(1.2,3.0,slope);
  c=mix(c,c*0.35,rim*(1.0-uRough*0.6));
  c=0.02+0.98*c;
  c*=mix(0.82,1.3,clamp((uDepth-0.3)/1.7,0.0,1.0));
  c+=pow(max(r.z,0.0),40.0)*0.15*(1.0-uRough);
  vec3 tintc=mix(vec3(1.0),0.5+0.5*cos(uPh+lat*2.0+lon*1.3+uBias*6.2832+uT*0.3),uRange);
  vec3 dark=uColor*c*uExp*tintc;
  float ink=pow(clamp(1.0-c*mix(1.0,uExp,0.6),0.0,1.0),4.0)*1.5+rim*0.35*(1.0-uRough*0.6);
  vec3 pale=mix(vec3(0.985),vec3(0.07)*mix(vec3(1.0),uColor,0.5),clamp(ink*0.95,0.0,1.0));
  vec3 col=mix(dark,pale,uLight);
  col+=(hash(gl_FragCoord.xy)-0.5)/255.0;
  col=clamp(col*uBright,0.0,1.0);
  gl_FragColor=uBg.a>0.5?vec4(mix(uBg.rgb,col,uOpac),1.0):vec4(col*uOpac,uOpac);
}`;

const px = (v?: number | string) => (typeof v === 'string' && /^\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : v);

/** Molten chrome that swirls and folds like mirrored metal, leaves a wake behind the pointer and ripples on click. */
export function MoltenChrome({
  preset = 'satin',
  color = '#ffffff',
  speed = 0.2,
  amplitude = 0.3,
  frequencyX = 3,
  frequencyY = 3,
  detail = 4,
  thickness = 1,
  depth = 1,
  roughness = 0.3,
  exposure = 1,
  interactive = true,
  rippleStrength = 1,
  rippleSize = 1,
  tilt = 1,
  intro = true,
  lightMode = false,
  maxDevicePixelRatio = 2,
  zoom = 1,
  brightness = 1,
  opacity = 1,
  backgroundColor,
  sampleGap = 0.004,
  colorRange = 0,
  colorBias = 0.5,
  colorPhaseR = 3.11,
  colorPhaseG = 3.11,
  colorPhaseB = 3.11,
  width,
  height,
  className,
  style,
}: MoltenChromeProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(withPreset({ preset, color, speed, amplitude, frequencyX, frequencyY, detail, thickness, depth, roughness, exposure, interactive, rippleStrength, rippleSize, tilt, intro, lightMode, maxDevicePixelRatio, zoom, brightness, opacity, backgroundColor, sampleGap, colorRange, colorBias, colorPhaseR, colorPhaseG, colorPhaseB }));

  useEffect(() => {
    latest.current = withPreset({ preset, color, speed, amplitude, frequencyX, frequencyY, detail, thickness, depth, roughness, exposure, interactive, rippleStrength, rippleSize, tilt, intro, lightMode, maxDevicePixelRatio, zoom, brightness, opacity, backgroundColor, sampleGap, colorRange, colorBias, colorPhaseR, colorPhaseG, colorPhaseB });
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
      maxDpr: Math.min(window.devicePixelRatio || 1, maxDevicePixelRatio),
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
        const on = v.interactive ? 1 : 0;
        return {
        ...trail, uT: s.t, uPtr: [s.x, s.y], uLag: [s.lx, s.ly], uVel: [s.vx, s.vy], uHover: s.hover * on, uClick: [s.cx, s.cy, on ? s.click : 99], uIntro: intro,
        uColor: rgb(v.color), uAmp: v.amplitude, uFx: v.frequencyX, uFy: v.frequencyY, uDetail: v.detail, uThick: v.thickness,
        uDepth: v.depth, uRough: v.roughness, uExp: v.exposure, uRs: v.rippleStrength, uRz: v.rippleSize, uTilt: v.tilt, uLight: v.lightMode ? 1 : 0, uWake: on,
        uZoom: Math.max(v.zoom, 0.1), uBright: v.brightness, uOpac: v.opacity, uBg: v.backgroundColor ? [...rgb(v.backgroundColor), 1] : [0, 0, 0, 0], uGap: Math.max(v.sampleGap, 0.0005), uRange: v.colorRange, uBias: v.colorBias, uPh: [v.colorPhaseR, v.colorPhaseG, v.colorPhaseB],
        };
      },
    });
    return () => {
      stop();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onOut);
    };
  }, [maxDevicePixelRatio]);

  return (
    <canvas
      ref={canvas}
      aria-hidden
      data-slot="molten-chrome"
      className={cn('pointer-events-none block h-full min-h-60 w-full', className)}
      style={{ width: px(width), height: px(height), ...style }}
    />
  );
}
