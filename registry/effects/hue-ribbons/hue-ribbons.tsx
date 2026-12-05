'use client';

import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type HueRibbonsProps = {
  /** Base rotation in degrees. */
  rotation?: number;
  /** Continuous rotation in degrees per second. */
  autoRotate?: number;
  /** Time scale of the motion. */
  speed?: number;
  /** Up to 8 ribbon colors; empty falls back to a built-in set. */
  colors?: string[];
  /** Leaves the area between ribbons transparent. */
  transparent?: boolean;
  /** Zoom of the pattern. */
  scale?: number;
  /** Wave frequency of the ribbons. */
  frequency?: number;
  /** Amount of warp applied per pass. */
  warpStrength?: number;
  /** How far the ribbons bend around the pointer. */
  mouseInfluence?: number;
  /** Shift of the whole pattern with the pointer. */
  parallax?: number;
  /** Grain amount; 0 turns it off. */
  noise?: number;
  /** Warp passes, 1 to 5. More passes make busier shapes. */
  iterations?: number;
  /** Output brightness. */
  intensity?: number;
  /** Falloff of each ribbon; higher is thinner. */
  bandWidth?: number;
  className?: string;
  style?: CSSProperties;
};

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
uniform float uSeed;
uniform float uRot;
uniform float uAlpha;
uniform float uScale;
uniform float uFreq;
uniform float uWarp;
uniform float uMouse;
uniform float uPar;
uniform float uNoise;
uniform float uIter;
uniform float uInt;
uniform float uBw;
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  float asp=uResolution.x/uResolution.y;
  vec2 p=(uv-0.5)*vec2(asp,1.0);
  vec2 m=(uPtr-0.5)*vec2(asp,1.0);
  p-=m*uPar*0.12*uHover;
  float dm=length(p-m);
  vec2 q=rot(uRot-1.5708)*p/uScale;
  q+=(q-rot(uRot-1.5708)*m/uScale)*uMouse*0.35*exp(-dm*dm*5.0)*uHover;
  float t=uT;
  for(int i=1;i<6;i++){
    float fi=float(i);
    if(fi>uIter)break;
    q+=uWarp*0.46/fi*vec2(sin(q.y*uFreq*1.9*fi+t*1.3+fi),cos(q.x*uFreq*1.6*fi-t*1.1+fi*2.0));
  }
  vec3 col=vec3(0.0);
  float cover=0.0;
  for(int i=0;i<8;i++){
    float fi=float(i);
    if(fi>=uCN)break;
    float ph=fi*2.3999;
    float v=q.y*1.0+0.5*sin(q.x*uFreq*0.62+t*1.6+ph)+0.06*sin(q.x*uFreq*2.1-t*1.2+ph*1.7);
    float thin=0.5+0.5*sin(q.x*uFreq*0.8-t*1.1+ph*1.3);
    float sp=fract(v*0.95+ph*0.16+0.35);
    float squeeze=1.0-0.55*exp(-dm*dm*4.0)*uHover*min(uMouse,1.5)/1.5;
    float wd=mix(0.05,0.34,thin*thin)*8.5/(uBw*squeeze);
    float d=sp-0.3;
    float core=exp(-d*d/(wd*wd)*(d<0.0?1.8:0.6));
    float haze=exp(-max(d,0.0)/(wd*3.0+0.04))*smoothstep(-0.06,0.02,d)*0.18;
    float band=(core+haze)*smoothstep(1.0,0.75,sp)*smoothstep(0.0,0.2,sp);
    band*=smoothstep(0.0,0.15,uFreq)*pow(max(uIter,1.0),-1.6);
    vec3 ci=uC0;
    if(i==1)ci=uC1;
    if(i==2)ci=uC2;
    if(i==3)ci=uC3;
    if(i==4)ci=uC4;
    if(i==5)ci=uC5;
    if(i==6)ci=uC6;
    if(i==7)ci=uC7;
    col+=ci*band*1.2+mix(ci,vec3(1.0,0.8,1.0),0.3)*core*core*0.3*smoothstep(0.0,0.15,uFreq)*pow(max(uIter,1.0),-1.6);
    cover=max(cover,band);
  }
  col*=uInt*0.5;
  col+=(hash(gl_FragCoord.xy+fract(uSeed)*43.0)-0.5)*uNoise*0.5*(0.25+cover);
  float a=mix(1.0,clamp(cover*uInt,0.0,1.0),uAlpha);
  vec3 bg=vec3(0.071,0.059,0.090);
  col=mix(bg+col,col,uAlpha);
  gl_FragColor=vec4(clamp(col,0.0,1.0)*mix(1.0,a,uAlpha),a);
}`;

/** Soft ribbons of colour that bend and warp across the area and lean toward the pointer. */
export function HueRibbons({
  rotation = 90,
  autoRotate = 0,
  speed = 0.2,
  colors = [],
  transparent = true,
  scale = 1,
  frequency = 1,
  warpStrength = 1,
  mouseInfluence = 1,
  parallax = 0.5,
  noise = 0.15,
  iterations = 1,
  intensity = 1.5,
  bandWidth = 6,
  className,
  style,
}: HueRibbonsProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ rotation, autoRotate, speed, colors, transparent, scale, frequency, warpStrength, mouseInfluence, parallax, noise, iterations, intensity, bandWidth });

  useEffect(() => {
    latest.current = { rotation, autoRotate, speed, colors, transparent, scale, frequency, warpStrength, mouseInfluence, parallax, noise, iterations, intensity, bandWidth };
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
      maxDpr: Math.min(window.devicePixelRatio || 1, 2),
      uniforms: (): Record<string, ShaderValue> => {
        const v = latest.current;
        const now = performance.now();
        const dt = s.last ? Math.min((now - s.last) / 1000, 0.1) : 0;
        s.last = now;
        const step = false || still ? 0 : dt;
        s.t += step * (1);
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
        s.a += step * v.speed;
        const list = v.colors.length ? v.colors : ['#ff5c7a', '#8a5cff', '#00ffd1'];
        return {
        ...palette(list), uT: s.a, uPtr: [s.x, s.y], uHover: s.hover, uSeed: s.t,
        uRot: ((v.rotation + v.autoRotate * s.t) * Math.PI) / 180, uAlpha: v.transparent ? 1 : 0, uScale: v.scale, uFreq: v.frequency, uWarp: v.warpStrength,
        uMouse: v.mouseInfluence, uPar: v.parallax, uNoise: v.noise, uIter: v.iterations, uInt: v.intensity, uBw: v.bandWidth,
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
      aria-hidden
      data-slot="hue-ribbons"
      className={cn('pointer-events-none block h-full min-h-60 w-full', className)}
      style={style}
    />
  );
}
