'use client';

import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type OrbGlowProps = {
  /** A starting look; any prop you pass yourself overrides the preset value. */
  preset?: 'classic' | 'ember' | 'mint' | 'mono' | 'halo' | 'comet';
  /** Two ring colors, then the deep color of the glow behind. */
  colors?: string[];
  /** Hue rotation of all colors in degrees. */
  hue?: number;
  /** Color under the orb; a light one switches to a filled, soft look. */
  backgroundColor?: string;
  /** Orb size against the container. */
  size?: number;
  /** Width of the glow around the ring. */
  glow?: number;
  /** Glow reaching inside the ring; 0 keeps it tight. */
  bleed?: number;
  /** Idle breathing and warping of the ring. */
  wobble?: number;
  /** Brightness of the orbiting light. */
  highlight?: number;
  /** Tail length of the orbiting light; 0 removes it. */
  trail?: number;
  /** Leans the ring back in degrees; positive pushes the top away. */
  tiltX?: number;
  /** Turns the ring sideways in degrees. */
  tiltY?: number;
  /** Speed of swirl, orbit and breathing. */
  speed?: number;
  /** Reach and brightening toward the pointer. */
  hoverIntensity?: number;
  /** Turns the colors slowly while hovered. */
  rotateOnHover?: boolean;
  /** Holds the hover look without a pointer. */
  forceHoverState?: boolean;
  /** While hovered, the orbiting light swings to the pointer. */
  followCursor?: boolean;
  /** A click makes the orb pulse and swirl. */
  clickPulse?: boolean;
  /** On mount the orb springs up with a swirl. */
  intro?: boolean;
  /** Opacity of the whole canvas, 0 to 1. */
  opacity?: number;
  /** Stops the animation on the current frame. */
  paused?: boolean;
  /** Upper limit for the device pixel ratio, never above 2. Left unset, the screen ratio is used. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

const PRESETS: Record<string, Record<string, unknown>> = {
  classic: {},
  ember: { colors: ['#ff6a3d', '#ffc35c', '#4a1206'], glow: 1.2 },
  mint: { colors: ['#2ee6b0', '#8be9ff', '#063b3a'], wobble: 1.5, speed: 0.8 },
  mono: { colors: ['#ffffff', '#8d8d99', '#17171c'], highlight: 1.2 },
  halo: { size: 1.35, glow: 1.4, wobble: 0.5, trail: 2, tiltX: 62, speed: 0.7 },
  comet: { trail: 2.6, speed: 1.4, highlight: 1.6 },
};

const UNTOUCHED: Record<string, unknown[]> = { colors: [['#9c43fe', '#4cc2e9', '#101499']], glow: [1], wobble: [1], speed: [1], highlight: [1], size: [1], trail: [1], tiltX: [0] };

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
uniform float uSpring;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uD;
uniform float uHue;
uniform vec3 uBg;
uniform float uSize;
uniform float uGlow;
uniform float uBleed;
uniform float uWob;
uniform float uHi;
uniform float uTrail;
uniform float uTx;
uniform float uTy;
uniform float uSpin;
uniform float uOrbit;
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
  vec2 q=p;
  q.y/=max(cos(uTx),0.2);
  q.x/=max(cos(uTy),0.2);
  q/=max(1.0-(q.y*sin(uTx)+q.x*sin(uTy))*0.5,0.25);
  float age=uClick.z;
  float pulse=exp(-age*3.5)*sin(age*13.0);
  float R=0.385*uSize*uSpring*(1.0+0.07*pulse);
  float ang=atan(q.y,q.x);
  float r=length(q);
  float t=uT;
  float wob=(1.0+uHover)*uWob*(0.012*sin(ang*2.0+t*0.9)+0.008*sin(ang*3.0-t*1.3+1.0)+0.006*sin(t*1.7));
  float ma=atan(m.y,m.x+0.00001);
  float toward=cos(ang-ma);
  float reach=uHover*(0.016*cos(2.0*(ang-ma)+1.6)-0.016*smoothstep(0.0,1.0,toward));
  float da0=mod(uOrbit-ang,6.2831853);
  float bulge=0.02*uHi*max(exp(-pow(min(da0,6.2831853-da0)*1.5,2.0))*(1.0-0.7*uHover),uHover*exp(-pow(acos(clamp(toward,-1.0,1.0))*1.2,2.0)));
  float d=r-R*(1.0+wob+reach+bulge);
  float swirl=ang+uSpin+t*0.35+pulse*1.5+(1.0-uIntro)*4.0;
  float mixv=0.5+0.5*sin(swirl+1.2*sin(swirl*2.0-t*0.5));
  vec3 A=hue(uA,-uHue);
  vec3 B=hue(uB,-uHue);
  vec3 D=hue(uD,-uHue);
  vec3 ring=mix(A,B,mix(0.5,mixv,smoothstep(0.0,0.7,r/max(R,0.001))));
  float da=mod(uOrbit-ang,6.2831853);
  float tail=exp(-da/max(0.9*uTrail,0.001))*step(0.001,uTrail);
  float head=max(exp(-pow(min(da,6.2831853-da)*1.5,2.0))*(1.0-0.7*uHover),uHover*exp(-pow(acos(clamp(toward,-1.0,1.0))*1.2,2.0)));
  float hl=clamp(head+tail*0.5,0.0,1.0)*uHi;
  float gl=0.55+0.45*uGlow;
  float w=0.0035*gl;
  float core=w/(abs(d)+w);
  core=core*core;
  float outer=exp(-max(d,0.0)/(0.012*gl))*step(0.0,d);
  float inW=(0.014+0.03*uBleed*gl)*(1.0+0.2*hl+0.35*uHover+0.8*exp(-age*3.0));
  float inner=exp(-pow(max(-d,0.0)/inW,1.6))*step(d,0.0);
  float lightUp=(1.0+uHover*0.5*smoothstep(-0.3,1.0,toward))*(0.75+0.25*uGlow);
  float band=(core*0.9+outer*0.45+inner*0.95)*lightUp;
  float wave=exp(-pow((r-R*(1.0+age*0.55))/0.012,2.0))*exp(-age*3.2)*0.45;
  vec3 col=ring*(band+wave);
  float rimIn=exp(-max(-d,0.0)/(0.04*gl*(1.0+0.6*uHover)))*step(d,0.0);
  col+=mix(ring,vec3(1.0),0.85)*hl*(core+rimIn*0.9)*1.3;
  col+=vec3(1.0)*hl*outer*0.2;
  col+=D*(exp(-abs(d)/(0.1*gl))*(d>0.0?0.16:0.08)+inner*0.12);
  float on=smoothstep(0.0,0.35,uIntro);
  col*=on;
  float bgl=dot(uBg,vec3(0.299,0.587,0.114));
  vec3 dark=uBg+col;
  float cover=clamp(band*0.85+hl*core,0.0,1.0)*on;
  float disc=smoothstep(0.012,-0.012,d)*on;
  float fm=clamp(0.5+0.5*dot(q/max(R,0.001),vec2(cos(uSpin+t*0.35),sin(uSpin+t*0.35))),0.0,1.0);
  vec3 fillc=mix(mix(A,B,fm),vec3(1.0),0.55+0.25*smoothstep(R,0.0,r));
  vec3 soft=mix(uBg,fillc,disc*0.9);
  soft=mix(soft,ring,clamp(core*0.9+outer*0.35,0.0,1.0)*on);
  soft=mix(soft,vec3(1.0),clamp(hl*core,0.0,1.0)*0.8);
  vec3 outc=mix(dark,soft,smoothstep(0.45,0.65,bgl));
  outc+=(hash(gl_FragCoord.xy)-0.5)/255.0+cover*0.0;
  gl_FragColor=vec4(clamp(outc,0.0,1.0),1.0);
}`;

/** A glowing ring of swirling colour with a light orbiting it, which reaches toward the pointer, turns while hovered and pulses on click. */
export function OrbGlow({
  preset = 'classic',
  colors = ['#9c43fe', '#4cc2e9', '#101499'],
  hue = 0,
  backgroundColor = '#000000',
  size = 1,
  glow = 1,
  bleed = 1,
  wobble = 1,
  highlight = 1,
  trail = 1,
  tiltX = 0,
  tiltY = 0,
  speed = 1,
  hoverIntensity = 1,
  rotateOnHover = true,
  forceHoverState = false,
  followCursor = true,
  clickPulse = true,
  intro = true,
  opacity = 1,
  paused = false,
  dpr,
  className,
  style,
}: OrbGlowProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(withPreset({ preset, colors, hue, backgroundColor, size, glow, bleed, wobble, highlight, trail, tiltX, tiltY, speed, hoverIntensity, rotateOnHover, forceHoverState, followCursor, clickPulse, intro, paused, dpr }));

  useEffect(() => {
    latest.current = withPreset({ preset, colors, hue, backgroundColor, size, glow, bleed, wobble, highlight, trail, tiltX, tiltY, speed, hoverIntensity, rotateOnHover, forceHoverState, followCursor, clickPulse, intro, paused, dpr });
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
        const intro = v.intro ? Math.min(s.age / 1.4, 1) : 1;
        const asp = el.clientWidth / Math.max(el.clientHeight, 1);
        const mx = (s.x - 0.5) * asp;
        const my = s.y - 0.5;
        const over = Math.hypot((s.tx - 0.5) * asp, s.ty - 0.5) < 0.42 * v.size && s.inside;
        s.b += ((v.forceHoverState || over ? 1 : 0) - s.b) * (1 - Math.exp(-dt * 5));
        if (v.rotateOnHover) s.c += step * 0.5 * s.b;
        const want = Math.atan2(my, mx);
        const free = s.t * 0.9;
        let orbit = free;
        if (v.followCursor && s.b > 0.01) {
        const diff = Math.atan2(Math.sin(want - free), Math.cos(want - free));
        orbit = free + diff * s.b;
        }
        const spring = intro < 1 ? 1 - Math.exp(-intro * 6) * Math.cos(intro * 11) : 1;
        const press = v.clickPulse ? s.click : 99;
        const hueTurn = (v.hue * Math.PI) / 180;
        return {
        uT: s.t, uPtr: [s.x, s.y], uHover: s.b * v.hoverIntensity, uClick: [s.cx, s.cy, press], uIntro: intro, uSpring: spring,
        uA: rgb(v.colors[0] ?? '#9c43fe'), uB: rgb(v.colors[1] ?? v.colors[0] ?? '#4cc2e9'), uD: rgb(v.colors[2] ?? v.colors[0] ?? '#101499'), uHue: hueTurn,
        uBg: rgb(v.backgroundColor), uSize: v.size, uGlow: v.glow, uBleed: v.bleed, uWob: v.wobble, uHi: v.highlight, uTrail: v.trail,
        uTx: (v.tiltX * Math.PI) / 180, uTy: (v.tiltY * Math.PI) / 180, uSpin: s.c, uOrbit: orbit,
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
      data-slot="orb-glow"
      className={cn('pointer-events-none block h-full min-h-60 w-full', className)}
      style={{ opacity, ...style }}
    />
  );
}
