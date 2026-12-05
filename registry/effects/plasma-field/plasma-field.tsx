'use client';

import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type PlasmaFieldProps = {
  /** A starting look; any prop you pass yourself overrides the preset value. */
  preset?: 'silver' | 'copper' | 'ocean' | 'jade' | 'vortex';
  /** Plasma color; the highlights come from it. */
  color?: string;
  /** Animation speed; 0 stops the motion. */
  speed?: number;
  /** Flow direction: forward, reverse, or back and forth. */
  direction?: 'forward' | 'reverse' | 'pingpong';
  /** Zoom; higher values move closer. */
  scale?: number;
  /** How tightly the veils spiral. */
  twist?: number;
  /** Ripple along the veils. */
  wave?: number;
  /** Edge softness of the veils: 0 crisp, 1 mist. */
  softness?: number;
  /** Strength of the bright fold lines. */
  shine?: number;
  /** Overall brightness. */
  brightness?: number;
  /** Amount of film grain. */
  grain?: number;
  /** Render resolution, 0.25 to 1. Lower is faster. */
  quality?: number;
  /** The veils turn toward the pointer and brighten near it. */
  mouseInteractive?: boolean;
  /** On mount the plasma fades in while untwisting. */
  intro?: boolean;
  /** Blends the edges of the canvas into the page, 0 to 1. */
  fade?: number;
  /** Opacity of the whole canvas, 0 to 1. */
  opacity?: number;
  /** Tinted satin on white, for light pages. */
  lightMode?: boolean;
  /** Stops the animation on the current frame. */
  paused?: boolean;
  /** Upper limit for the device pixel ratio, never above 2. Left unset, the screen ratio is used. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

const PRESETS: Record<string, Record<string, unknown>> = {
  silver: {},
  copper: { color: '#ff8a5c' },
  ocean: { color: '#4f7cff' },
  jade: { color: '#2fbf8f' },
  vortex: { speed: 1.3, twist: 1.8, softness: 0.3, shine: 1.4 },
};

const UNTOUCHED: Record<string, unknown[]> = { color: ['#a6a3b8'], speed: [1], twist: [1], softness: [0.5], shine: [1] };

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
uniform float uScale;
uniform float uTwist;
uniform float uWave;
uniform float uSoft;
uniform float uShine;
uniform float uBri;
uniform float uGrain;
uniform float uOn;
uniform float uFade;
uniform float uLight;
uniform float uSeed;
float fbm(vec2 p){
  float a=0.5;
  float s=0.0;
  for(int i=0;i<2;i++){
    s+=a*vnoise(p);
    p=rot(0.6)*p*2.03+vec2(3.1,1.7);
    a*=0.5;
  }
  return s;
}
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  float asp=uResolution.x/uResolution.y;
  vec2 p=(uv-0.5)*vec2(asp,1.0)/uScale;
  vec2 m=(uPtr-0.5)*vec2(asp,1.0);
  float rise=uIntro*uIntro*(3.0-2.0*uIntro);
  float t=uT*0.16;
  vec2 c=vec2(0.06,0.10);
  vec2 q=p-c;
  q.x+=(uPtr.x-0.5)*0.22*uOn*(q.y+0.5);
  q.y*=1.0+(uPtr.y-0.5)*0.25*uOn;
  float r=length(q);
  float tw=(uTwist+max(uTwist-1.0,0.0)*1.6)*(1.0+(1.0-rise)*2.0);
  q=rot(tw*(0.55*r-0.25)+0.25*sin(t*0.7))*q;
  vec2 w=q+uWave*0.11*vec2(sin(q.y*4.2+t*2.3),cos(q.x*3.6-t*1.9));
  vec2 k=w*2.5+vec2(0.4,-0.2);
  for(int i=1;i<5;i++){
    float fi=float(i);
    k+=(0.62/fi)*sin(k.yx*(0.95*fi)+vec2(t*0.9,-t*0.7)*(0.6+0.3*fi)+fi*vec2(1.7,2.9));
  }
  float h=0.5+0.5*sin(k.x*1.15+k.y*0.75+0.6);
  float h2=0.5+0.5*sin(k.y*1.5-k.x*0.55+1.9);
  float cs=clamp(1.0-uSoft*2.0,0.0,1.0);
  h=mix(h,smoothstep(0.18,0.82,h),cs);
  h2=mix(h2,smoothstep(0.18,0.82,h2),cs);
  float env=0.7-length(rot(-0.3)*(p-vec2(0.06,0.1))*vec2(0.92,0.3))+0.55*(fbm(w*1.1+t*0.3)-0.4);
  env+=min(uSoft-0.5,0.0)*0.12+max(uSoft-0.5,0.0)*1.5;
  float mass=smoothstep(-0.05,mix(0.08,0.4,uSoft),env);
  float body=0.56+0.34*smoothstep(0.1,0.95,h)+0.26*(h2-0.5);
  float dark=pow(1.0-h,mix(4.0,3.0,uSoft))*mix(0.6,0.95,cs)+pow(1.0-h2,5.0)*mix(0.35,0.5,cs);
  float rim=max(0.3*pow(h,mix(260.0,36.0,uSoft))*(0.2+0.8*h2),0.22*pow(h2,mix(320.0,48.0,uSoft))*h);
  float n3=fbm(rot(0.7)*w*vec2(2.6,1.1)+vec2(t*0.5,-t*0.3)+4.0)/0.75;
  float band=smoothstep(0.3,0.5,n3)*smoothstep(0.66,0.5,n3);
  body*=1.0-0.42*band;
  rim=max(rim,1.0*exp(-abs(env-0.04)*mix(110.0,30.0,uSoft))*smoothstep(0.3,0.62,n3));
  rim=max(rim,0.07*mass*exp(-abs(n3-0.66)*mix(160.0,60.0,uSoft)));
  body+=min(uSoft-0.5,0.0)*0.2+max(uSoft-0.5,0.0)*1.1;
  rim*=clamp(1.5-uSoft,0.0,1.0)*smoothstep(-0.6,0.4,uSoft);
  float shade=clamp(body-dark*clamp(1.5-uSoft,0.3,1.1),0.0,1.0)*mass;
  rim*=smoothstep(-0.12,0.05,env);
  float f=0.0;
  float near=exp(-dot(p-m,p-m)*5.0)*uOn;
  float v=(shade+rim*(0.2+0.1*uShine))*(1.0+0.4*near);
  vec3 hi=mix(uColor,vec3(1.0),0.6);
  vec3 col=uColor*v*1.02+hi*rim*(0.07+0.04*uShine)+vec3(f*0.0);
  col*=(1.0+(uBri-1.0)*0.55)*rise;
  vec3 base=vec3(0.068,0.058,0.088);
  col=base*(1.0-0.6*mass*rise)+col;
  vec3 pale=vec3(0.985)-(1.0-mix(vec3(1.0),uColor,0.8))*clamp(mass*(1.3-shade)*1.0+rim*0.1,0.0,1.0)*rise+vec3(0.03)*rim*uShine*mass;
  col=mix(col,pale,uLight);
  col+=(hash(gl_FragCoord.xy+fract(uSeed)*53.0)-0.5)*uGrain*0.8;
  float al=edge(uv,uFade);
  gl_FragColor=vec4(clamp(col,0.0,1.0)*al,al);
}`;

/** Veils of plasma light that twist and fold like satin, turn toward the pointer and brighten near it. */
export function PlasmaField({
  preset = 'silver',
  color = '#a6a3b8',
  speed = 1,
  direction = 'forward',
  scale = 1,
  twist = 1,
  wave = 1,
  softness = 0.5,
  shine = 1,
  brightness = 1,
  grain = 0.04,
  quality = 0.75,
  mouseInteractive = true,
  intro = true,
  fade = 0,
  opacity = 1,
  lightMode = false,
  paused = false,
  dpr,
  className,
  style,
}: PlasmaFieldProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(withPreset({ preset, color, speed, direction, scale, twist, wave, softness, shine, brightness, grain, quality, mouseInteractive, intro, fade, lightMode, paused, dpr }));

  useEffect(() => {
    latest.current = withPreset({ preset, color, speed, direction, scale, twist, wave, softness, shine, brightness, grain, quality, mouseInteractive, intro, fade, lightMode, paused, dpr });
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
      maxDpr: Math.min(window.devicePixelRatio || 1, dpr ?? 2, 2) * Math.min(Math.max(quality, 0.25), 1),
      uniforms: (): Record<string, ShaderValue> => {
        const v = latest.current;
        const now = performance.now();
        const dt = s.last ? Math.min((now - s.last) / 1000, 0.1) : 0;
        s.last = now;
        const step = v.paused || still ? 0 : dt;
        s.t += step * (v.direction === 'reverse' ? -v.speed : v.speed);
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
        const on = v.mouseInteractive ? s.hover : 0;
        const time = v.direction === 'pingpong' ? Math.sin(s.t * 0.35) * 4 : s.t;
        return {
        uT: time, uPtr: [s.x, s.y], uIntro: intro, uColor: rgb(v.color), uScale: v.scale, uTwist: v.twist, uWave: v.wave, uSoft: v.softness,
        uShine: v.shine, uBri: v.brightness, uGrain: v.grain, uOn: on, uFade: v.fade, uLight: v.lightMode ? 1 : 0, uSeed: s.age,
        };
      },
    });
    return () => {
      stop();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onOut);
    };
  }, [dpr, quality]);

  return (
    <canvas
      ref={canvas}
      aria-hidden
      data-slot="plasma-field"
      className={cn('pointer-events-none block h-full min-h-60 w-full', className)}
      style={{ opacity, ...style }}
    />
  );
}
