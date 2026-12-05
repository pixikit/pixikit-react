'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './pulse-mesh.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type PulseMeshProps = {
  /** Color of the grid. Light mode derives its ink from it. */
  color?: string;
  /** Draws the grid as lines, dots at each crossing, or small crosses. */
  variant?: 'lines' | 'dots' | 'cross';
  /** Size of each grid cell, in px. */
  cellSize?: number;
  /** Width of the lines, in px. */
  lineWidth?: number;
  /** Soft glow around the lines. */
  glow?: number;
  /** How far ripples bend the grid and how brightly their crests light it. */
  rippleStrength?: number;
  /** How fast ripples travel outward. */
  rippleSpeed?: number;
  /** Wavelength of the ripples. */
  rippleSize?: number;
  /** Where idle ripples start: from the center, at random spots, or not at all. */
  autoRipple?: 'center' | 'random' | 'none';
  /** Seconds between idle ripples. */
  rippleInterval?: number;
  /** Lays the grid back in perspective, like a floor, in degrees. */
  tilt?: number;
  /** Turns the grid, in degrees. */
  rotation?: number;
  /** The cursor leaves a wake of small ripples and lights up the lines nearby. */
  mouseInteraction?: boolean;
  /** Clicking sends a strong ripple. */
  clickRipple?: boolean;
  /** Reveals the grid with a ripple from the center. */
  intro?: boolean;
  /** Fades the edges into the page, from 0 to 1. */
  fade?: number;
  /** Opacity of the whole effect. */
  opacity?: number;
  /** Draws the grid as ink for light backgrounds. */
  lightMode?: boolean;
  /** Freezes the animation. */
  paused?: boolean;
  /** Maximum device pixel ratio, capped at 2. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

const ROOT = 'pk-pulse-mesh';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const FRAGMENT = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n*37.1+11.3));}
float vn(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=0.5;}return s/0.96875;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
vec3 sat3(vec3 c,float s){float l=dot(c,vec3(0.299,0.587,0.114));return max(mix(vec3(l),c,s),0.0);}
vec4 lit(vec3 c,float o){c=clamp(c,0.0,1.0);float a=max(c.r,max(c.g,c.b));return vec4(c,a)*o;}
vec4 ink(vec3 c,float k,float o){k=clamp(k,0.0,1.0)*o;return vec4(c*k,k);}
uniform vec3 uColor;uniform float uVariant;uniform float uCell;uniform float uLw;uniform float uGlow;uniform float uStr;uniform float uSpd;uniform float uSize;uniform float uTilt;uniform float uRotA;uniform vec3 uMouse;uniform float uIntro;uniform float uFade;uniform float uOpacity;uniform float uLight;uniform float uPx;
uniform vec3 uA0;uniform vec3 uA1;uniform vec3 uA2;uniform vec3 uK0;uniform vec3 uK1;uniform vec3 uK2;uniform vec3 uK3;uniform vec3 uT0;uniform vec3 uT1;uniform vec3 uT2;uniform vec3 uT3;uniform vec3 uT4;uniform vec3 uT5;uniform vec3 uT6;uniform vec3 uT7;
vec3 wave(vec2 p,vec3 r,float amp,float life,float width){
  vec2 c=(r.xy-0.5)*uResolution;
  vec2 d=p-c;
  float dist=length(d)+0.001;
  float front=r.z*uSpd*470.0*uPx;
  float wl=44.0*uSize*uPx*width;
  float x=(dist-front)/wl;
  float env=exp(-x*x*0.9)*exp(-r.z/life)*step(0.0,r.z);
  float w=sin(x*3.14159)*env*amp;
  return vec3(d/dist*w,abs(env*amp)*max(cos(x*1.57),0.0)*pow(max(uSize,0.1),-0.3));
}
void main(){
  vec2 p=gl_FragCoord.xy-0.5*uResolution;
  vec3 acc=vec3(0.0);
  acc+=wave(p,uA0,0.7,1.6,1.0)+wave(p,uA1,0.7,1.6,1.0)+wave(p,uA2,0.7,1.6,1.0);
  acc+=wave(p,uK0,2.2,2.6,1.0)+wave(p,uK1,2.2,2.6,1.0)+wave(p,uK2,2.2,2.6,1.0)+wave(p,uK3,2.2,2.6,1.0);
  acc+=wave(p,uT0,0.5,0.7,0.5)+wave(p,uT1,0.5,0.7,0.5)+wave(p,uT2,0.5,0.7,0.5)+wave(p,uT3,0.5,0.7,0.5)+wave(p,uT4,0.5,0.7,0.5)+wave(p,uT5,0.5,0.7,0.5)+wave(p,uT6,0.5,0.7,0.5)+wave(p,uT7,0.5,0.7,0.5);
  float introR=uIntro*length(uResolution)*0.75;
  float il=length(p);
  float ix=(il-introR)/(60.0*uPx);
  float iw=exp(-ix*ix)*(1.0-uIntro);
  acc.xy+=p/(il+0.001)*sin(ix*2.0)*iw*1.5;
  acc.z+=iw*1.5;
  vec2 q=p+acc.xy*uStr*9.0*uPx;
  q=rot(uRotA)*q;
  float persp=1.0;
  if(uTilt>0.001){float h=0.5*uResolution.y;float z=1.0+(q.y/h)*sin(uTilt)*0.9;z=max(z,0.08);q=vec2(q.x/z,q.y*cos(uTilt)/z+h*(1.0/z-1.0)*0.0);persp=1.0/z;}
  vec2 g=q/uCell;
  vec2 f=abs(fract(g-0.5)-0.5)*uCell;
  float lw=uLw*0.5*persp;
  float aa=1.0*persp+0.35;
  float line;
  float soft;
  if(uVariant<0.5){
    float d=min(f.x,f.y);
    line=1.0-smoothstep(lw,lw+aa,d);
    soft=exp(-d/(5.0*uPx*persp+0.5));
  }else if(uVariant<1.5){
    float d=length(f);
    float rr=(lw*2.0+1.2*uPx)*persp;
    line=1.0-smoothstep(rr,rr+aa,d);
    soft=exp(-d/(6.0*uPx*persp+0.5));
  }else{
    float arm=uCell*0.16;
    float d=min(max(f.x,f.y-arm),max(f.y,f.x-arm));
    d=max(min(f.x,f.y),max(f.x,f.y)-arm);
    line=1.0-smoothstep(lw,lw+aa,d);
    soft=exp(-d/(5.0*uPx*persp+0.5));
  }
  vec2 mp=(uMouse.xy-0.5)*uResolution;
  float near=exp(-dot(p-mp,p-mp)/pow(150.0*uPx,2.0))*uMouse.z;
  float crest=clamp(acc.z*uStr,0.0,2.5);
  float bright=0.17+crest*0.5+near*0.45;
  float reveal=uIntro>=1.0?1.0:smoothstep(introR+40.0*uPx,introR-80.0*uPx,il);
  vec2 e=abs(gl_FragCoord.xy/uResolution-0.5)*2.0;
  float edge=1.0-smoothstep(1.0-uFade*0.9,1.0+0.001,max(e.x,e.y))*step(0.001,uFade);
  edge*=mix(1.0,clamp(1.2-length(e)*0.75,0.0,1.0),uFade);
  float v=(line*bright+soft*uGlow*(0.05+crest*0.28+near*0.2))*reveal*edge*clamp(persp,0.0,1.3);
  if(uLight>0.5){gl_FragColor=ink(uColor*0.0+mix(vec3(0.1,0.11,0.16),uColor*0.35,0.5),clamp(v*1.6,0.0,1.0),uOpacity);return;}
  gl_FragColor=lit(uColor*v,uOpacity);
}`;

/** A fine grid that ripples: waves bend the lines and light their crests, on their own, behind the cursor and from every click. */
export function PulseMesh({
  color = '#ffffff',
  variant = 'lines',
  cellSize = 48,
  lineWidth = 1,
  glow = 0.6,
  rippleStrength = 1,
  rippleSpeed = 1,
  rippleSize = 1,
  autoRipple = 'center',
  rippleInterval = 2.6,
  tilt = 0,
  rotation = 0,
  mouseInteraction = true,
  clickRipple = true,
  intro = true,
  fade = 0.5,
  opacity = 1,
  lightMode = false,
  paused = false,
  dpr,
  className,
  style,
}: PulseMeshProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ color, variant, cellSize, lineWidth, glow, rippleStrength, rippleSpeed, rippleSize, autoRipple, rippleInterval, tilt, rotation, mouseInteraction, clickRipple, intro, fade, opacity, lightMode, paused, dpr });

  useEffect(() => {
    latest.current = { color, variant, cellSize, lineWidth, glow, rippleStrength, rippleSpeed, rippleSize, autoRipple, rippleInterval, tilt, rotation, mouseInteraction, clickRipple, intro, fade, opacity, lightMode, paused, dpr };
  });

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cache = new Map<string, [number, number, number]>();
    const col = (value: string): [number, number, number] => {
      let c = cache.get(value);
      if (!c) {
        c = cssColor(value, el);
        cache.set(value, c);
      }
      return c;
    };
    const s = {
      t: 0,
      real: 0,
      dt: 0,
      last: 0,
      intro: 0,
      mx: 0.5,
      my: 0.5,
      tx: 0.5,
      ty: 0.5,
      hover: 0,
      aim: 0,
      vel: 0,
      px: 1,
      seed: Math.random() * 100,
      clicks: [
        [0.5, 0.5, -99],
        [0.5, 0.5, -99],
        [0.5, 0.5, -99],
        [0.5, 0.5, -99],
      ],
      ci: 0,
      trail: Array.from({ length: 8 }, () => [0.5, 0.5, -99]),
      ti: 0,
      mark: 0,
    };
    const x = { auto: [[0.5, 0.5, -99], [0.5, 0.5, -99], [0.5, 0.5, -99]], ai: 0, next: 0.4 };
    const locate = (event: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const px = (event.clientX - r.left) / Math.max(r.width, 1);
      const py = 1 - (event.clientY - r.top) / Math.max(r.height, 1);
      return [px, py, px >= 0 && px <= 1 && py >= 0 && py <= 1] as const;
    };
    const onMove = (event: PointerEvent) => {
      const [px, py, inside] = locate(event);
      s.aim = inside ? 1 : 0;
      if (!inside) return;
      if (s.real - s.mark > 0.04 && Math.hypot(px - s.tx, py - s.ty) > 0.004) {
        s.trail[s.ti] = [px, py, s.real];
        s.ti = (s.ti + 1) % 8;
        s.mark = s.real;
      }
      s.tx = px;
      s.ty = py;
    };
    const onDown = (event: PointerEvent) => {
      const [px, py, inside] = locate(event);
      if (!inside) return;
      s.clicks[s.ci] = [px, py, s.real];
      s.ci = (s.ci + 1) % 4;
    };
    const onLeave = () => {
      s.aim = 0;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    const age = (i: number) => s.real - s.clicks[i][2];
    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: Math.max(0.5, Math.min(dpr ?? 2, 2)),
      uniforms: (): Record<string, ShaderValue> => {
        const v = latest.current;
        const now = performance.now();
        const dt = s.last ? Math.min((now - s.last) / 1000, 0.1) : 0;
        s.last = now;
        s.dt = dt;
        s.real += dt;
        s.px = el.width / Math.max(el.clientWidth, 1);
        const ox = s.mx;
        const oy = s.my;
        const ease = 1 - Math.exp(-dt * 9);
        s.mx += (s.tx - s.mx) * ease;
        s.my += (s.ty - s.my) * ease;
        s.hover += (s.aim - s.hover) * (1 - Math.exp(-dt * 5));
        const sp = dt > 0 ? Math.hypot(s.mx - ox, s.my - oy) / dt : 0;
        s.vel += (sp - s.vel) * (1 - Math.exp(-dt * 8));
        s.t += dt * (v.paused ? 0 : 1);
        s.intro = v.intro ? Math.min(1, s.intro + dt / 1.6) : 1;
        if (reduced) {
          s.t = 4;
          s.intro = 1;
        }
        if (v.autoRipple !== 'none' && !v.paused && !reduced && s.t >= x.next) {
          x.auto[x.ai] = v.autoRipple === 'random' ? [0.15 + Math.random() * 0.7, 0.15 + Math.random() * 0.7, s.t] : [0.5, 0.5, s.t];
          x.ai = (x.ai + 1) % 3;
          x.next = s.t + Math.max(0.3, v.rippleInterval);
        }
        const au = (i: number) => [x.auto[i][0], x.auto[i][1], s.t - x.auto[i][2]];
        const ck = (i: number) => [s.clicks[i][0], s.clicks[i][1], v.clickRipple ? age(i) : 99];
        const tr = (i: number) => [s.trail[i][0], s.trail[i][1], v.mouseInteraction ? s.real - s.trail[i][2] : 99];
        return {
          uColor: col(v.color),
          uVariant: v.variant === 'dots' ? 1 : v.variant === 'cross' ? 2 : 0,
          uCell: Math.max(4, v.cellSize) * s.px,
          uLw: v.lineWidth * s.px,
          uGlow: v.glow,
          uStr: v.rippleStrength,
          uSpd: v.rippleSpeed,
          uSize: v.rippleSize,
          uTilt: (v.tilt * Math.PI) / 180,
          uRotA: (v.rotation * Math.PI) / 180,
          uMouse: [s.mx, s.my, v.mouseInteraction ? s.hover : 0],
          uIntro: s.intro,
          uFade: v.fade,
          uOpacity: v.opacity,
          uLight: v.lightMode ? 1 : 0,
          uPx: s.px,
          uA0: au(0),
          uA1: au(1),
          uA2: au(2),
          uK0: ck(0),
          uK1: ck(1),
          uK2: ck(2),
          uK3: ck(3),
          uT0: tr(0),
          uT1: tr(1),
          uT2: tr(2),
          uT3: tr(3),
          uT4: tr(4),
          uT5: tr(5),
          uT6: tr(6),
          uT7: tr(7),
        };
      },
    });
    return () => {
      stop();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [dpr]);

  return <canvas ref={canvas} aria-hidden="true" className={cn(ROOT, className)} style={style} />;
}
