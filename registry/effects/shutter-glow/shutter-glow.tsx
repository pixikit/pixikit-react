'use client';

import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type ShutterGlowProps = {
  /** A starting look; any prop you pass yourself overrides the preset value. */
  preset?: 'satin' | 'classic' | 'noir' | 'sunset' | 'lagoon' | 'venetian' | 'perspective' | 'drift';
  /** Up to 8 colors spread across the blinds. A single color fills them all. */
  gradientColors?: string[];
  /** Lean of the blinds in degrees; 0 is upright. */
  angle?: number;
  /** Number of blinds, or the maximum when a minimum width is set. */
  blindCount?: number;
  /** Minimum blind width in px; narrow areas draw fewer blinds. */
  blindMinWidth?: number;
  /** The edge of each blind that is lit. */
  shineDirection?: 'left' | 'right';
  /** Color of the light on the blinds. */
  lightColor?: string;
  /** Size of the light, relative to the area. */
  spotlightRadius?: number;
  /** Falloff of the light; higher stays bright longer before dropping. */
  spotlightSoftness?: number;
  /** Strength of the light. */
  spotlightOpacity?: number;
  /** Highlight on the lit edge, 0 to 1. */
  shine?: number;
  /** Shadow where one blind meets the next, 0 to 1. */
  relief?: number;
  /** Colored haze around the light. */
  glow?: number;
  /** Idle turning of the blinds. */
  sway?: number;
  /** Speed of the sway and of the wandering light. */
  speed?: number;
  /** How far blinds near the light turn to it, 0 to 1. */
  hoverTilt?: number;
  /** Ripple passes a wave of light from blind to blind on click. */
  clickEffect?: 'ripple' | 'none';
  /** Where the light goes without a pointer: wander, center, or stay. */
  idle?: 'drift' | 'center' | 'stay';
  /** Narrows the blinds toward one side, -1 to 1. */
  perspective?: number;
  /** Scroll speed of the colors; 0 keeps them fixed. */
  gradientSpeed?: number;
  /** Runs the colors there and back. */
  mirrorGradient?: boolean;
  /** Wave bend of the blinds. */
  distortAmount?: number;
  /** Grain amount, 0 to 1. */
  noise?: number;
  /** Seconds the light needs to reach the pointer; 0 is instant. */
  mouseDampening?: number;
  /** On mount the light fades in while the blinds turn in. */
  intro?: boolean;
  /** Stops the animation on the current frame. */
  paused?: boolean;
  /** CSS blend mode in dark mode; lighten shows the page through dark areas. */
  mixBlendMode?: string;
  /** Colored light on white, for light pages. */
  lightMode?: boolean;
  /** Upper limit for the device pixel ratio, never above 2. Left unset, the screen ratio is used. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

const PRESETS: Record<string, Record<string, unknown>> = {
  satin: {},
  classic: { shine: 0, relief: 0, glow: 0, sway: 0, hoverTilt: 0, clickEffect: 'none', idle: 'stay' },
  noir: { shine: 0.8, relief: 0.75, gradientColors: ['#f4f4f5', '#71717a'], angle: -14, noise: 0.4, blindCount: 14, spotlightRadius: 0.62, spotlightSoftness: 1.3, lightColor: '#ffe4c4' },
  sunset: { gradientColors: ['#ffb347', '#ff6b3d', '#c2185b'], angle: 32, spotlightRadius: 0.6, lightColor: '#ffd8b0' },
  lagoon: { gradientColors: ['#5eead4', '#0ea5e9', '#1e3a8a'], angle: -24, lightColor: '#e0f2fe' },
  venetian: { angle: 0, blindCount: 40, blindMinWidth: 18, spotlightRadius: 0.55, shine: 0.7, relief: 0.6 },
  perspective: { angle: 0, blindCount: 22, blindMinWidth: 20, shine: 0.6, perspective: 0.7 },
  drift: { gradientColors: ['#ff9ffc', '#5227ff', '#22d3ee'], gradientSpeed: 1.5, distortAmount: 12 },
};

const UNTOUCHED: Record<string, unknown[]> = { shine: [0.4], relief: [0.5], glow: [0.4], sway: [0.35], hoverTilt: [0.6], clickEffect: ['ripple'], idle: ['drift'], gradientColors: [['#FF9FFC', '#5227FF']], angle: [0, 20], noise: [0.3], blindCount: [16], spotlightRadius: [0.5], spotlightSoftness: [1], lightColor: ['#ffffff'], blindMinWidth: [60], perspective: [0], gradientSpeed: [0], distortAmount: [0] };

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
uniform vec2 uLightP;
uniform float uAngle;
uniform float uCount;
uniform float uDir;
uniform vec3 uLc;
uniform float uRad;
uniform float uSoftS;
uniform float uOp;
uniform float uShine;
uniform float uRelief;
uniform float uGlow;
uniform float uSway;
uniform float uTilt;
uniform float uPersp;
uniform float uGs;
uniform float uMirror;
uniform float uDist;
uniform float uNoise;
uniform float uLight;
uniform float uSeed;
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  float asp=uResolution.x/uResolution.y;
  vec2 p=(uv-0.5)*vec2(asp,1.0);
  vec2 lp=(uLightP-0.5)*vec2(asp,1.0);
  float rise=uIntro*uIntro*(3.0-2.0*uIntro);
  vec2 wp=p+uDist*0.004*vec2(sin(p.y*5.0+p.x*2.0+uT*0.8),cos(p.x*3.1-p.y*1.7-uT*0.6));
  vec2 q=rot(uAngle)*wp;
  float x=q.x/asp+0.5;
  x=mix(x,pow(clamp(x,0.0,1.0),exp(uPersp*1.1)),step(0.001,abs(uPersp)));
  float fx=x*uCount;
  float id=floor(fx);
  float f=fract(fx);
  float turnAmt=uSway*0.5*sin(uT*0.7+id*0.9)+(1.0-rise)*0.9;
  float d=length(p-lp);
  float de=length(uv-uLightP);
  float nearL=clamp(1.0-d/max(uRad*0.9,0.001),0.0,1.0);
  turnAmt-=uTilt*0.5*nearL;
  f=mix(f,1.0-f,uDir);
  float open=clamp(1.0-turnAmt*0.5,0.25,1.6);
  float prof=clamp(1.0-f/open,0.0,1.0);
  float shade=pow(prof,0.7+uRelief*1.6);
  float lit=shade*(1.0+uShine*1.5*exp(-f*9.0)*(0.3+nearL));
  float gxx=x+uGs*uT*0.05;
  float gm=1.0-abs(fract(gxx)*2.0-1.0);
  float gp=mix(fract(gxx)*step(gxx,0.9999)+step(0.9999,gxx)*step(uGs,0.0001),gm,uMirror);
  gp=mix(clamp(gxx,0.0,1.0),gp,max(step(0.0001,uGs),uMirror));
  vec3 tint=pal(gp);
  float spot=exp(-pow(de/max(uRad*0.55,0.001),2.0*max(uSoftS,0.05)))*uOp;
  float cid=floor(((rot(uAngle)*((uClick.xy-0.5)*vec2(asp,1.0))).x/asp+0.5)*uCount);
  float age=uClick.z;
  float wave=exp(-pow(abs(id-cid)-age*14.0,2.0)*0.35)*exp(-age*1.3);
  tint=clamp(mix(vec3(dot(tint,vec3(0.299,0.587,0.114))),tint,1.45),0.0,1.0);
  vec3 lightTint=mix(tint*1.15,uLc,0.8*pow(clamp(spot,0.0,1.0),2.0)*prof);
  vec3 col=lightTint*lit*(spot*1.9+wave*0.8)*rise;
  col+=tint*uGlow*0.22*exp(-d*d*3.2)*rise;
  col+=tint*0.012*shade+vec3(0.071,0.059,0.090);
  float g=hash(gl_FragCoord.xy+fract(uSeed)*19.0)-0.5;
  col+=g*uNoise*0.22*(0.25+spot);
  vec3 pale=vec3(1.0)-(1.0-tint)*clamp(lit*(0.03+spot*0.95+wave*0.4)*rise,0.0,1.0);
  col=mix(col,pale,uLight);
  gl_FragColor=vec4(clamp(col,0.0,1.0),1.0);
}`;

/** Slatted blinds of coloured light with a soft light that follows the pointer; the slats sway, turn toward it and ripple on click. */
export function ShutterGlow({
  preset = 'satin',
  gradientColors = ['#FF9FFC', '#5227FF'],
  angle = 0,
  blindCount = 16,
  blindMinWidth = 60,
  shineDirection = 'left',
  lightColor = '#ffffff',
  spotlightRadius = 0.5,
  spotlightSoftness = 1,
  spotlightOpacity = 1,
  shine = 0.4,
  relief = 0.5,
  glow = 0.4,
  sway = 0.35,
  speed = 1,
  hoverTilt = 0.6,
  clickEffect = 'ripple',
  idle = 'drift',
  perspective = 0,
  gradientSpeed = 0,
  mirrorGradient = false,
  distortAmount = 0,
  noise = 0.3,
  mouseDampening = 0.15,
  intro = true,
  paused = false,
  mixBlendMode = 'lighten',
  lightMode = false,
  dpr,
  className,
  style,
}: ShutterGlowProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(withPreset({ preset, gradientColors, angle, blindCount, blindMinWidth, shineDirection, lightColor, spotlightRadius, spotlightSoftness, spotlightOpacity, shine, relief, glow, sway, speed, hoverTilt, clickEffect, idle, perspective, gradientSpeed, mirrorGradient, distortAmount, noise, mouseDampening, intro, paused, lightMode, dpr }));

  useEffect(() => {
    latest.current = withPreset({ preset, gradientColors, angle, blindCount, blindMinWidth, shineDirection, lightColor, spotlightRadius, spotlightSoftness, spotlightOpacity, shine, relief, glow, sway, speed, hoverTilt, clickEffect, idle, perspective, gradientSpeed, mirrorGradient, distortAmount, noise, mouseDampening, intro, paused, lightMode, dpr });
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
        const intro = v.intro ? Math.min(s.age / 1.8, 1) : 1;
        let gx = 0.5 + 0.3 * Math.sin(s.t * 0.23);
        let gy = 0.5 + 0.22 * Math.sin(s.t * 0.31 + 1.3);
        if (v.idle === 'center') { gx = 0.5; gy = 0.5; }
        if (v.idle === 'stay') { gx = s.tx; gy = s.ty; }
        if (s.inside) { gx = s.tx; gy = s.ty; }
        const ease = v.mouseDampening > 0 && s.c ? 1 - Math.exp(-dt / Math.max(v.mouseDampening * (s.inside ? 1 : 6), 0.001)) : 1;
        s.a = s.c ? s.a + (gx - s.a) * ease : gx;
        s.b = s.c ? s.b + (gy - s.b) * ease : gy;
        s.c = 1;
        const width = Math.max(el.clientWidth, 1);
        const count = Math.max(1, Math.min(v.blindCount, v.blindMinWidth > 0 ? Math.floor(width / v.blindMinWidth) : v.blindCount));
        return {
        ...palette(v.gradientColors.length ? v.gradientColors : ['#ffffff']), uT: s.t, uLightP: [s.a, s.b], uHover: s.hover, uClick: [s.cx, s.cy, v.clickEffect === 'ripple' ? s.click : 99],
        uIntro: intro, uAngle: (v.angle * Math.PI) / 180, uCount: count, uDir: v.shineDirection === 'right' ? 1 : 0, uLc: rgb(v.lightColor), uRad: v.spotlightRadius,
        uSoftS: v.spotlightSoftness, uOp: v.spotlightOpacity, uShine: v.shine, uRelief: v.relief, uGlow: v.glow, uSway: v.sway, uTilt: v.hoverTilt,
        uPersp: v.perspective, uGs: v.gradientSpeed, uMirror: v.mirrorGradient ? 1 : 0, uDist: v.distortAmount, uNoise: v.noise, uLight: v.lightMode ? 1 : 0, uSeed: s.age,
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
      data-slot="shutter-glow"
      className={cn('pointer-events-none block h-full min-h-60 w-full', className)}
      style={{ mixBlendMode: (lightMode ? 'normal' : mixBlendMode) as CSSProperties['mixBlendMode'], ...style }}
    />
  );
}
