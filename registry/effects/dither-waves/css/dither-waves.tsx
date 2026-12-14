'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './dither-waves.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type DitherWavesProps = {
  /** Color of the waves: any CSS color, or an RGB array from 0 to 1. */
  waveColor?: string | [number, number, number];
  /** Color behind the waves. Pass 'transparent' to dither over your own background. */
  backgroundColor?: string | [number, number, number];
  /** Pattern used to dither the shades. */
  ditherMode?: 'bayer' | 'bayer4' | 'bayer2' | 'halftone' | 'lines' | 'crosshatch' | 'noise' | 'none';
  /** A named palette, or two to eight colors from dark to light. Replaces the wave and background colors. */
  palette?: string[] | 'none' | 'gameboy' | 'amber' | 'sepia' | 'ice' | 'blueprint';
  /** Number of shades. */
  colorNum?: number;
  /** Size of each dither pixel, in px. */
  pixelSize?: number;
  /** Size of the wave pattern. */
  scale?: number;
  /** Speed of the waves. */
  waveSpeed?: number;
  /** How much finer each layer of detail gets. */
  waveFrequency?: number;
  /** How strongly the finer layers of detail show. */
  waveAmplitude?: number;
  /** Contrast of the waves before dithering. */
  contrast?: number;
  /** Brightens or darkens the waves. */
  brightness?: number;
  /** Lets the cursor act on the waves. */
  enableMouseInteraction?: boolean;
  /** Erase darkens the waves under the cursor, reveal lights them and ripple bends them. */
  mouseEffect?: 'erase' | 'reveal' | 'ripple';
  /** Radius of the cursor effect. */
  mouseRadius?: number;
  /** Strength of the cursor effect. */
  mouseStrength?: number;
  /** How long the cursor leaves a fading trail, from 0 to 1. */
  trail?: number;
  /** A click sends a ring through the waves. */
  clickRipple?: boolean;
  /** Resolves from chunky pixels to full detail on mount. */
  intro?: boolean;
  /** Freezes the waves. */
  disableAnimation?: boolean;
  /** Maximum device pixel ratio, capped at 2. */
  dpr?: number;
  /** Second wave color: the waves blend from it to the wave color as they brighten. Left out, the waves use one color. */
  secondaryColor?: string | [number, number, number];
  /** Opacity of the whole effect, from 0 to 1. */
  opacity?: number;
  /** Render resolution: low is the coarsest and fastest. */
  quality?: 'low' | 'medium' | 'high';
  /** Highest frame rate in frames per second; 0 leaves it uncapped. */
  maxFPS?: number;
  /** Stops drawing while the effect is scrolled out of view. */
  pauseWhenOffscreen?: boolean;
  /** Width as a number of pixels or any CSS length. Left out, it fills its container. */
  width?: number | string;
  /** Height as a number of pixels or any CSS length. Left out, it fills its container. */
  height?: number | string;
  className?: string;
  style?: CSSProperties;
};

const ROOT = 'pk-dither-waves';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const FRAGMENT = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n*37.1+11.3));}
float vn(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=0.5;}return s/0.96875;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
vec3 sat3(vec3 c,float s){float l=dot(c,vec3(0.299,0.587,0.114));return max(mix(vec3(l),c,s),0.0);}
vec4 lit(vec3 c,float o){c=clamp(c,0.0,1.0);float a=max(c.r,max(c.g,c.b));return vec4(c,a)*o;}
vec4 ink(vec3 c,float k,float o){k=clamp(k,0.0,1.0)*o;return vec4(c*k,k);}
uniform float uT;uniform vec3 uWave;uniform vec3 uWave2;uniform vec3 uBg;uniform float uBgA;uniform float uMode;uniform float uPalN;uniform vec3 uP0;uniform vec3 uP1;uniform vec3 uP2;uniform vec3 uP3;uniform vec3 uP4;uniform vec3 uP5;uniform vec3 uP6;uniform vec3 uP7;uniform float uNum;uniform float uPixel;uniform float uScale;uniform float uFreq;uniform float uAmp;uniform float uContrast;uniform float uBright;uniform vec3 uMouse;uniform float uFx;uniform float uRad;uniform float uStr;uniform float uTrail;uniform vec3 uClick;
uniform vec3 uT0;uniform vec3 uT1;uniform vec3 uT2;uniform vec3 uT3;uniform vec3 uT4;uniform vec3 uT5;
float b2(vec2 a){a=floor(a);return fract(a.x/2.0+a.y*a.y*0.75);}
float b4(vec2 a){return b2(0.5*a)*0.25+b2(a);}
float b8(vec2 a){return b4(0.5*a)*0.25+b2(a);}
float wfbm(vec2 p){
  float a=1.0;float s=0.0;float n=0.0;
  for(int i=0;i<5;i++){s+=a*vn(p);n+=a;p=p*uFreq+vec2(13.7,7.3);a*=0.5;}
  return s/n;
}
float waves(vec2 p){
  vec2 q=p-vec2(uT*0.8,uT*0.3);
  vec2 w=vec2(wfbm(q),wfbm(q+vec2(5.2,1.3)));
  return wfbm(p+w*2.6+vec2(uT*0.5,-uT*0.4));
}
float spot(vec2 p,vec3 tp,float asp){
  vec2 d=(p-tp.xy)*vec2(asp,1.0);
  float life=0.15+uTrail*2.4;
  return exp(-dot(d,d)/(uRad*uRad*0.1))*clamp(1.0-tp.z/life,0.0,1.0)*step(0.0,tp.z)*step(0.001,uTrail);
}
vec3 pal(float i){
  vec3 c=uP0;
  c=mix(c,uP1,step(0.5,i));c=mix(c,uP2,step(1.5,i));c=mix(c,uP3,step(2.5,i));c=mix(c,uP4,step(3.5,i));
  c=mix(c,uP5,step(4.5,i));c=mix(c,uP6,step(5.5,i));c=mix(c,uP7,step(6.5,i));
  return c;
}
void main(){
  float asp=uResolution.x/uResolution.y;
  vec2 cell=floor(gl_FragCoord.xy/uPixel);
  vec2 st=(cell+0.5)*uPixel/uResolution;
  vec2 m=(st-uMouse.xy)*vec2(asp,1.0);
  float near=exp(-dot(m,m)/(uRad*uRad*0.1))*uMouse.z;
  float tl=spot(st,uT0,asp)+spot(st,uT1,asp)+spot(st,uT2,asp)+spot(st,uT3,asp)+spot(st,uT4,asp)+spot(st,uT5,asp);
  tl=min(tl,1.0)*uMouse.z;
  float touch=max(near,tl*0.8);
  vec2 p=(st-0.5)*vec2(asp,1.0)*1.5/uScale;
  if(uFx>1.5){p+=normalize(m+0.0001)*sin(length(m)*26.0-uT*40.0)*0.08*touch*uStr;}
  vec2 cd=(st-uClick.xy)*vec2(asp,1.0);
  float cl=length(cd);
  float ring=exp(-pow((cl-uClick.z*0.7)/0.06,2.0))*exp(-uClick.z*1.6)*step(0.0,uClick.z);
  p+=normalize(cd+0.0001)*ring*0.12;
  float v=waves(p);
  v=clamp((v-0.5)*2.3+0.5,0.0,1.0);
  v=0.7*v*v*v*v*pow(max(uAmp,0.0)/0.3,2.0);
  v=(v-0.5)*uContrast+0.5+uBright;
  if(uFx<0.5){v-=touch*uStr*0.9;}else if(uFx<1.5){v+=touch*uStr*0.6;}
  v+=ring*0.35;
  v=clamp(v,0.0,1.0);
  float th=0.0;
  if(uMode<0.5){th=b8(cell);}
  else if(uMode<1.5){th=b4(cell);}
  else if(uMode<2.5){th=b2(cell);}
  else if(uMode<3.5){vec2 h=rot(0.7854)*cell/7.0;th=clamp(length(fract(h)-0.5)*1.5-0.05,0.0,0.999);}
  else if(uMode<4.5){th=fract(cell.y/4.0)+0.125;}
  else if(uMode<5.5){th=min(fract((cell.x+cell.y)/6.0),fract((cell.x-cell.y)/6.0))*2.0;}
  else if(uMode<6.5){th=h21(cell+0.37);}
  float n=uPalN>1.5?uPalN:uNum;
  float q=floor(v*(n-1.0)+(uMode>6.5?0.0:th+0.25*smoothstep(0.0,0.08,v)));
  q=clamp(q,0.0,n-1.0);
  if(uPalN>1.5){gl_FragColor=vec4(pal(q),1.0);return;}
  float k=q/(n-1.0);
  vec3 c=mix(uBg*uBgA,mix(uWave2,uWave,k),k);
  float a=mix(uBgA,1.0,k);
  gl_FragColor=vec4(c,a);
  if(uBgA<0.5){gl_FragColor=vec4(mix(uWave2,uWave,k)*k,k);}
}`;

const GRAY: [number, number, number] = [0.5, 0.5, 0.5];
const BLACK: [number, number, number] = [0, 0, 0];
const PALETTES: Record<string, string[]> = {
  gameboy: ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'],
  amber: ['#0b0603', '#5c2e05', '#d97706', '#ffd08a'],
  sepia: ['#1a120b', '#5a4632', '#a8916f', '#efe3c8'],
  ice: ['#06121f', '#173d5c', '#5f9ec7', '#e4f3ff'],
  blueprint: ['#0d2a57', '#24508f', '#8fb5ea', '#e8f1ff'],
};
const QUALITY = { low: 0.5, medium: 0.75, high: 1 };
const MODE_NAMES = ['bayer', 'bayer4', 'bayer2', 'halftone', 'lines', 'crosshatch', 'noise', 'none'];

const px = (v?: number | string) => (typeof v === 'string' && /^\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : v);

/** Slow folding waves drawn in a few dithered shades, like an old one bit screen. The cursor erases, reveals or bends them and a click sends a ring through. */
export function DitherWaves({
  waveColor = GRAY,
  backgroundColor = BLACK,
  ditherMode = 'bayer',
  palette = 'none',
  colorNum = 4,
  pixelSize = 2,
  scale = 1,
  waveSpeed = 0.05,
  waveFrequency = 3,
  waveAmplitude = 0.3,
  contrast = 1,
  brightness = 0,
  enableMouseInteraction = true,
  mouseEffect = 'erase',
  mouseRadius = 1,
  mouseStrength = 1,
  trail = 0.5,
  clickRipple = true,
  intro = true,
  disableAnimation = false,
  dpr,
  secondaryColor,
  opacity = 1,
  quality = 'high',
  maxFPS = 0,
  pauseWhenOffscreen = true,
  width,
  height,
  className,
  style,
}: DitherWavesProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ waveColor, backgroundColor, ditherMode, palette, colorNum, pixelSize, scale, waveSpeed, waveFrequency, waveAmplitude, contrast, brightness, enableMouseInteraction, mouseEffect, mouseRadius, mouseStrength, trail, clickRipple, intro, disableAnimation, dpr, secondaryColor, quality, maxFPS });

  useEffect(() => {
    latest.current = { waveColor, backgroundColor, ditherMode, palette, colorNum, pixelSize, scale, waveSpeed, waveFrequency, waveAmplitude, contrast, brightness, enableMouseInteraction, mouseEffect, mouseRadius, mouseStrength, trail, clickRipple, intro, disableAnimation, dpr, secondaryColor, quality, maxFPS };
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

    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: () => Math.max(0.5, Math.min(latest.current.dpr ?? 2, 2)) * QUALITY[latest.current.quality ?? 'high'],
      maxFps: () => latest.current.maxFPS ?? 0,
      pauseOffscreen: pauseWhenOffscreen,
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
        s.t += dt * (v.disableAnimation ? 0 : v.waveSpeed * 1.5);
        s.intro = v.intro ? Math.min(1, s.intro + dt / 1.4) : 1;
        if (reduced) {
          s.t = 4;
          s.intro = 1;
        }
        const rgb = (c: string | [number, number, number]): [number, number, number] =>
          typeof c === 'string' ? (c === 'transparent' ? [0, 0, 0] : col(c)) : c;
        const pal = (typeof v.palette === 'string' ? (PALETTES[v.palette] ?? []) : (v.palette ?? [])).slice(0, 8);
        const pc = (i: number): [number, number, number] => (i < pal.length ? col(pal[i]) : [0, 0, 0]);
        const on = v.enableMouseInteraction ? 1 : 0;
        const tr = (i: number) => [s.trail[i][0], s.trail[i][1], on ? s.real - s.trail[i][2] : 99];
        const hit = s.clicks[(s.ci + 3) % 4];
        return {
          uT: s.t,
          uWave: rgb(v.waveColor),
          uWave2: rgb(v.secondaryColor ?? v.waveColor),
          uBg: rgb(v.backgroundColor),
          uBgA: v.backgroundColor === 'transparent' ? 0 : 1,
          uMode: Math.max(0, MODE_NAMES.indexOf(v.ditherMode)),
          uPalN: pal.length >= 2 ? pal.length : 0,
          uP0: pc(0),
          uP1: pc(1),
          uP2: pc(2),
          uP3: pc(3),
          uP4: pc(4),
          uP5: pc(5),
          uP6: pc(6),
          uP7: pc(7),
          uNum: Math.max(2, Math.round(v.colorNum)),
          uPixel: Math.max(1, v.pixelSize) * s.px * (1 + (1 - s.intro) * (1 - s.intro) * 14),
          uScale: Math.max(0.05, v.scale),
          uFreq: v.waveFrequency,
          uAmp: v.waveAmplitude,
          uContrast: v.contrast,
          uBright: v.brightness,
          uMouse: [s.mx, s.my, on * s.hover],
          uFx: v.mouseEffect === 'reveal' ? 1 : v.mouseEffect === 'ripple' ? 2 : 0,
          uRad: Math.max(0.01, v.mouseRadius),
          uStr: v.mouseStrength,
          uTrail: v.trail,
          uClick: [hit[0], hit[1], v.clickRipple ? s.real - hit[2] : 99],
          uT0: tr(0),
          uT1: tr(1),
          uT2: tr(2),
          uT3: tr(3),
          uT4: tr(4),
          uT5: tr(5),
        };
      },
    });
    return () => {
      stop();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [pauseWhenOffscreen]);

  return <canvas ref={canvas} aria-hidden="true" className={cn(ROOT, className)} style={{ opacity, width: px(width), height: px(height), ...style }} />;
}
