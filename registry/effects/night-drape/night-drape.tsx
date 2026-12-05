'use client';

import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type NightDrapeProps = {
  /** A starting look; any prop you pass yourself overrides the preset value. */
  preset?: 'veil' | 'ember' | 'jade' | 'silver' | 'storm';
  /** Veil color; the highlights come from it. */
  color?: string;
  /** Animation speed; 0 stops the motion. */
  speed?: number;
  /** Zoom; higher values move closer. */
  scale?: number;
  /** Rotation of the pattern in degrees. */
  rotation?: number;
  /** How much the veil drifts and reshapes. */
  flow?: number;
  /** Fine ripple across the veil. */
  warp?: number;
  /** Seed for the shape; each whole number gives another arrangement. */
  variation?: number;
  /** Overall brightness. */
  brightness?: number;
  /** Silky highlights on the folds, lit from the pointer side. */
  sheen?: number;
  /** Soft glow around the bright parts. */
  glow?: number;
  /** Amount of film grain. */
  grain?: number;
  /** Render resolution, 0.25 to 1. The veil is soft, so low values still look right. */
  quality?: number;
  /** The veil twists, shifts and brightens around the pointer. */
  mouseInteraction?: boolean;
  /** Strength of the pointer bend. */
  mouseStrength?: number;
  /** On mount the veil fades in while unfolding. */
  intro?: boolean;
  /** Blends the edges of the canvas into the page, 0 to 1. */
  fade?: number;
  /** Opacity of the whole canvas, 0 to 1. */
  opacity?: number;
  /** Tinted ink on white, for light pages. */
  lightMode?: boolean;
  /** Stops the animation on the current frame. */
  paused?: boolean;
  /** Upper limit for the device pixel ratio, never above 2. Left unset, the screen ratio is used. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

const PRESETS: Record<string, Record<string, unknown>> = {
  veil: {},
  ember: { color: '#ff4d1a', variation: 3 },
  jade: { color: '#10b981', variation: 7, rotation: 180, glow: 0.6 },
  silver: { color: '#b4b4c4', glow: 0.2 },
  storm: { color: '#3d5afe', speed: 1, flow: 2.2, warp: 0.6, variation: 5 },
};

const UNTOUCHED: Record<string, unknown[]> = { color: ['#6b12ff'], variation: [0], rotation: [0], glow: [0.4], speed: [0.5], flow: [1], warp: [0] };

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
uniform float uRot;
uniform float uFlow;
uniform float uWarp;
uniform float uVar;
uniform float uBri;
uniform float uSheen;
uniform float uGlow;
uniform float uGrain;
uniform float uOn;
uniform float uFade;
uniform float uLight;
uniform float uSeed;
float asp;
vec2 pt(float i,float t){
  float h1=hash(vec2(i,uVar+1.0));
  float h2=hash(vec2(i+7.0,uVar+3.0));
  float up=1.0-mod(i,2.0);
  return vec2(-0.66+i*0.225+(h1-0.5)*0.07+0.03*sin(t*0.5+i*2.0),mix(-0.13,0.18,up)+(h2-0.5)*0.13+0.05*sin(t*0.37+i*1.7));
}
vec2 fold(vec2 p,vec2 a,vec2 b){
  vec2 ab=b-a;
  float len=max(length(ab),0.001);
  vec2 td=ab/len;
  vec2 n=vec2(td.y,-td.x);
  n*=sign(n.x+0.0001);
  float d=dot(p-a,n);
  float u=dot(p-a,td)/len;
  float along=smoothstep(-0.02,0.14,u)*smoothstep(1.02,0.55,u);
  float body=smoothstep(0.0,0.012,d)*exp(-d*d*20.0-d*1.2)*along;
  float crease=exp(-abs(d)*70.0)*along;
  return vec2(body,crease);
}
float lobe(float c){ return c>0.0?exp(-c*3.6):exp(c*16.0); }
float crest(vec2 q,float s,float k,float wob,float t){
  float an=hash(vec2(k+3.0,s+9.0))*3.1416+0.3*sin(t*0.13+k);
  float u=dot(q,vec2(cos(an),sin(an)))*(0.45+0.5*hash(vec2(k+17.0,s+9.0)))+hash(vec2(k+29.0,s+9.0))+wob*0.09;
  return (abs(fract(u)-0.5)-0.25)*3.2;
}
vec2 sheet(vec2 q,float s,float t){
  float c0=0.0;
  float c1=0.0;
  float c2=0.0;
  float c3=0.0;
  for(int i=0;i<6;i++){
    float j=float(i);
    float an=hash(vec2(j+1.0,s+2.0))*6.2832;
    float f=1.6+2.4*hash(vec2(j+11.0,s+2.0));
    float a=sin(dot(q,vec2(cos(an),sin(an)))*f+hash(vec2(j+23.0,s+2.0))*6.2832+t*(0.2+0.3*hash(vec2(j+31.0,s+2.0))));
    c0+=(hash(vec2(j+41.0,s+2.0))-0.5)*1.5*a;
    c1+=(hash(vec2(j+53.0,s+2.0))-0.5)*1.5*a;
    c2+=(hash(vec2(j+67.0,s+2.0))-0.5)*1.5*a;
    c3+=(hash(vec2(j+79.0,s+2.0))-0.5)*1.5*a;
  }
  c0=crest(q,s,1.0,c0,t);
  c1=crest(q,s,2.0,c1,t);
  c2=crest(q,s,3.0,c2,t);
  c3=crest(q,s,4.0,c3,t);
  float v=lobe(c0)*smoothstep(-0.5,0.7,c1)*(0.6+0.6*hash(vec2(91.0,s)));
  v+=lobe(c1)*smoothstep(-0.5,0.7,-c2)*(0.6+0.6*hash(vec2(92.0,s)));
  v+=lobe(c2)*smoothstep(-0.5,0.7,c3)*(0.6+0.6*hash(vec2(93.0,s)));
  v+=lobe(c3)*smoothstep(-0.5,0.7,-c0)*(0.6+0.6*hash(vec2(94.0,s)));
  float pool=0.16+0.84*smoothstep(0.33,0.75,vnoise(q*1.6+vec2(s*7.3,s*3.1)+t*0.05));
  float ln=exp(-abs(c0)*60.0)*smoothstep(-0.5,0.7,c1)+exp(-abs(c2)*60.0)*smoothstep(-0.5,0.7,c3);
  return vec2(v*pool*1.6,ln*pool);
}
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  asp=uResolution.x/uResolution.y;
  vec2 p=(uv-0.5)*vec2(asp,1.0);
  vec2 m=(uPtr-0.5)*vec2(asp,1.0);
  vec2 l=(uLag-0.5)*vec2(asp,1.0);
  float dm=length(p-m);
  float nearM=exp(-dm*dm*5.0)*uOn;
  vec2 pm=p-m;
  p=m+rot(0.5*nearM)*pm*(1.0-0.28*nearM);
  p-=(m-l)*0.5*nearM;
  float rise=uIntro*uIntro*(3.0-2.0*uIntro);
  vec2 q=rot(uRot)*p/uScale;
  float t=uT*uFlow;
  q+=max(uFlow-1.0,0.0)*0.045*vec2(sin(q.y*6.0+uT*1.1),cos(q.x*5.0-uT*0.8));
  q+=uWarp*0.03*vec2(sin(q.y*11.0+uT*2.0),cos(q.x*9.0-uT*1.7));
  q.y+=(1.0-rise)*0.22;
  float wv=smoothstep(0.0,1.0,uVar);
  float s0=floor(uVar);
  vec2 sv=mix(sheet(q,s0,t),sheet(q,s0+1.0,t),smoothstep(0.0,1.0,fract(uVar)));
  q=rot(uVar*0.7)*q+0.15*vec2(sin(uVar*1.3),cos(uVar*2.1)-1.0);
  float v=0.0;
  float line=0.0;
  vec2 T=vec2(-0.57,-0.17)+0.03*vec2(sin(t*0.41+2.0),cos(t*0.33+1.0));
  vec2 A=vec2(-1.1,0.42)+0.03*vec2(sin(t*0.5),cos(t*0.37));
  vec2 B=vec2(-0.32,0.25)+0.03*vec2(sin(t*0.37+4.0),cos(t*0.29+3.0));
  vec2 fa=fold(q,T,A);
  vec2 fb=fold(q,T,B);
  vec2 la=q-mix(T,A,0.12)-vec2(0.03,0.02);
  vec2 lb=q-mix(T,B,0.3)-vec2(0.08,0.0);
  v+=fa.x*(0.2+1.5*exp(-dot(la,la)*45.0));
  v+=fb.x*(0.12+1.9*exp(-dot(lb,lb)*38.0));
  vec2 gq=q-B+vec2(0.012,0.03);
  v+=exp(-gq.x*gq.x*2600.0-gq.y*gq.y*500.0)*0.7;
  line=fa.y*0.8+fb.y;
  vec2 bq=rot(0.43)*(q-vec2(-0.16,0.03+0.02*sin(t*0.3)));
  float beam=smoothstep(0.13,0.035,abs(bq.y))*smoothstep(-0.07,0.1,bq.x)*mix(1.0,0.5,clamp(bq.x/1.1,0.0,1.0));
  vec2 cq=q-vec2(-0.6+0.03*sin(t*0.21),0.38);
  float haze=exp(-dot(cq,cq)*9.0);
  v=mix(min(v,1.0),min(sv.x,1.0),wv);
  line=mix(line,sv.y,wv);
  beam*=1.0-wv;
  haze*=1.0-wv;
  float lum=v*(1.0+0.8*nearM)+beam*0.4+haze*0.13;
  float sh=line*uSheen*(0.5+0.5*clamp(1.0-abs(q.x-(uPtr.x-0.5)*asp)*1.6,0.0,1.0));
  sh+=beam*uSheen*0.22*(0.5+0.5*sin(bq.y*60.0+1.0));
  vec3 hi=mix(uColor,vec3(1.0),0.3);
  vec3 col=uColor*lum*0.92+hi*sh*0.9+uColor*smoothstep(0.1,1.0,v)*uGlow*0.25+uColor*(v*0.7+beam*0.3)*(uGlow-0.4)*0.5+uColor*nearM*0.08;
  col*=(1.0+(uBri-1.0)*0.6)*rise;
  col+=vec3(0.066,0.055,0.088)*(1.0-uLight);
  vec3 pale=vec3(0.985)-(1.0-mix(vec3(1.0),uColor,0.8))*clamp(lum*0.85+sh,0.0,1.0)*uBri*rise;
  col=mix(col,pale,uLight);
  col+=(hash(gl_FragCoord.xy+fract(uSeed)*29.0)-0.5)*uGrain*1.8;
  float al=edge(uv,uFade);
  gl_FragColor=vec4(clamp(col,0.0,1.0)*al,al);
}`;

/** A dark veil of folded light that drifts and changes shape, and swirls, morphs and lights up around the pointer. */
export function NightDrape({
  preset = 'veil',
  color = '#6b12ff',
  speed = 0.5,
  scale = 1,
  rotation = 0,
  flow = 1,
  warp = 0,
  variation = 0,
  brightness = 1,
  sheen = 0,
  glow = 0.4,
  grain = 0.03,
  quality = 0.5,
  mouseInteraction = true,
  mouseStrength = 1,
  intro = true,
  fade = 0,
  opacity = 1,
  lightMode = false,
  paused = false,
  dpr,
  className,
  style,
}: NightDrapeProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(withPreset({ preset, color, speed, scale, rotation, flow, warp, variation, brightness, sheen, glow, grain, quality, mouseInteraction, mouseStrength, intro, fade, lightMode, paused, dpr }));

  useEffect(() => {
    latest.current = withPreset({ preset, color, speed, scale, rotation, flow, warp, variation, brightness, sheen, glow, grain, quality, mouseInteraction, mouseStrength, intro, fade, lightMode, paused, dpr });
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
        const on = v.mouseInteraction ? s.hover * v.mouseStrength : 0;
        return {
        uT: s.t, uPtr: [s.x, s.y], uLag: [s.lx, s.ly], uIntro: intro, uColor: rgb(v.color), uScale: v.scale, uRot: (v.rotation * Math.PI) / 180, uFlow: v.flow,
        uWarp: v.warp, uVar: v.variation, uBri: v.brightness, uSheen: v.sheen, uGlow: v.glow, uGrain: v.grain, uOn: on, uFade: v.fade,
        uLight: v.lightMode ? 1 : 0, uSeed: s.age,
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
      data-slot="night-drape"
      className={cn('pointer-events-none block h-full min-h-60 w-full', className)}
      style={{ opacity, ...style }}
    />
  );
}
