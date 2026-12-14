'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type PrintSwellProps = {
  /** Width as a number of pixels or any CSS length. */
  width?: string | number;
  /** Height as a number of pixels or any CSS length. */
  height?: string | number;
  /** Extra classes for the container. */
  className?: string;
  style?: CSSProperties;
  /** Content stacked above the dots. */
  children?: ReactNode;
  /** Animation speed multiplier, from 0.01 to 3. */
  speed?: number;
  /** Noise scale: higher values make smaller, denser features, from 0.5 to 10. */
  noiseScale?: number;
  /** Layers of noise detail, from 1 to 6. More octaves means finer detail. */
  octaves?: number;
  /** Dots along the shorter side, from 5 to 100. */
  gridDensity?: number;
  /** Largest dot radius as a fraction of the cell, from 0 to 1. */
  dotSize?: number;
  /** Softness of the dot edges, from 0 to 1. */
  softness?: number;
  /** Noise value that maps to the smallest dots, from 0 to 1. */
  contrastMin?: number;
  /** Noise value that maps to the largest dots, from 0 to 1. */
  contrastMax?: number;
  /** Horizontal drift of the noise, from -1 to 1. */
  scrollX?: number;
  /** Vertical drift of the noise, from -1 to 1. */
  scrollY?: number;
  /** Rotation of the grid in degrees, from 0 to 360. */
  rotation?: number;
  /** Dot color where the noise is low. */
  colorA?: string;
  /** Dot color where the noise is high. */
  colorB?: string;
  /** Fill behind the dots. Accepts "transparent". */
  backgroundColor?: string;
  /** Master opacity, from 0 to 1. */
  opacity?: number;
  /** Dots swell near the pointer. */
  cursorInteraction?: boolean;
  /** Stops the noise moving. */
  paused?: boolean;
  /** Upper bound on device pixel ratio. */
  dpr?: number;
};

const S = {
  root: 'relative isolate block h-full w-full overflow-hidden',
  canvas: 'pointer-events-none absolute inset-0 block size-full',
  content: 'relative z-10 size-full',
};

const FRAGMENT = `uniform float uT;uniform float uNoise;uniform float uOct;uniform float uDens;uniform float uDot;uniform float uSoft;uniform float uLo;uniform float uHi;uniform vec2 uScroll;uniform float uRot;uniform vec3 uA;uniform vec3 uB;uniform vec3 uBg;uniform float uBgA;uniform float uCur;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*0.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 gr(vec2 i){float a=h(i)*6.2832;return vec2(cos(a),sin(a));}
float vn(vec2 p){vec2 i=floor(p);vec2 f=fract(p);vec2 u=f*f*f*(f*(f*6.0-15.0)+10.0);
  float a=dot(gr(i),f);float b=dot(gr(i+vec2(1.0,0.0)),f-vec2(1.0,0.0));float c=dot(gr(i+vec2(0.0,1.0)),f-vec2(0.0,1.0));float d=dot(gr(i+vec2(1.0,1.0)),f-vec2(1.0,1.0));
  return clamp(0.5+0.85*mix(mix(a,b,u.x),mix(c,d,u.x),u.y),0.0,1.0);}
float fbm(vec2 p){
  float a=0.5;float s=0.0;float n=0.0;
  mat2 m=mat2(0.8,-0.6,0.6,0.8)*2.03;
  for(int i=0;i<6;i++){
    if(float(i)<uOct){s+=a*vn(p);n+=a;p=m*p+vec2(17.3,9.1);a*=0.62;}
  }
  return s/n;
}
void main(){
  float mn=min(uResolution.x,uResolution.y);vec2 p=(gl_FragCoord.xy-0.5*uResolution)/mn;
  float c=cos(uRot);float sn=sin(uRot);
  p=mat2(c,-sn,sn,c)*p;
  vec2 g=p*uDens;
  vec2 cell=floor(g);
  vec2 f=fract(g)-0.5;
  vec2 mid=(cell+0.5)/uDens;
  float n=fbm(mat2(0.88,-0.48,0.48,0.88)*mid*uNoise*0.62+uScroll*uT+vec2(3.1,7.7));
  float v=smoothstep(uLo,max(uHi,uLo+0.001),n);
  float r=uDot*sqrt(v);
  if(uCur>0.0){
    vec2 m=(uPointer-0.5)*uResolution/mn;
    vec2 w=(gl_FragCoord.xy-0.5*uResolution)/mn;
    float near=exp(-dot(w-m,w-m)/0.04);
    r+=0.4*uDot*near*uCur;
  }
  float d=length(f);
  float edge=max(uSoft,0.02)*2.2;
  float k=1.0-smoothstep(r*(1.0-edge),r*(1.0+edge*0.4)+0.001,d);
  k*=step(0.001,r);
  vec3 dot3=mix(uA,uB,v);
  vec3 rgb=mix(uBg*uBgA,dot3,k);
  float a=mix(uBgA,1.0,k);
  gl_FragColor=vec4(rgb*(uBgA>0.5?1.0:k),a);
}`;

const px = (v?: number | string) => (typeof v === 'string' && /^\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : v);

/** A grid of halftone dots whose size follows a slowly drifting noise field, so soft swells ripple across it. */
export function PrintSwell({
  width = '100%',
  height = '100%',
  className,
  style,
  children,
  speed = 1,
  noiseScale = 3,
  octaves = 3,
  gridDensity = 40,
  dotSize = 0.75,
  softness = 0.35,
  contrastMin = 0.2,
  contrastMax = 0.8,
  scrollX = 0.1,
  scrollY = 0.1,
  rotation = 0,
  colorA = '#ffffff',
  colorB = '#ffffff',
  backgroundColor = '#0a0a0a',
  opacity = 1,
  cursorInteraction = false,
  paused = false,
  dpr = 2,
}: PrintSwellProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ speed, noiseScale, octaves, gridDensity, dotSize, softness, contrastMin, contrastMax, scrollX, scrollY, rotation, colorA, colorB, backgroundColor, cursorInteraction, paused, dpr });

  useEffect(() => {
    latest.current = { speed, noiseScale, octaves, gridDensity, dotSize, softness, contrastMin, contrastMax, scrollX, scrollY, rotation, colorA, colorB, backgroundColor, cursorInteraction, paused, dpr };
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
    const s = { t: reduced ? 4 : 0, last: 0, cur: 0 };

    return mountShader(el, {
      fragment: FRAGMENT,
      pointer: true,
      pointerEase: 0.2,
      maxDpr: () => Math.max(0.5, Math.min(latest.current.dpr, 2)),
      uniforms: (): Record<string, ShaderValue> => {
        const v = latest.current;
        const now = performance.now();
        const dt = s.last ? Math.min((now - s.last) / 1000, 0.1) : 0;
        s.last = now;
        if (!reduced && !v.paused) s.t += dt * v.speed;
        s.cur += ((v.cursorInteraction ? 1 : 0) - s.cur) * (1 - Math.exp(-dt * 8));
        return {
          uT: s.t,
          uNoise: Math.max(0.1, v.noiseScale),
          uOct: Math.max(1, Math.min(6, Math.round(v.octaves))),
          uDens: Math.max(1, v.gridDensity),
          uDot: v.dotSize,
          uSoft: v.softness,
          uLo: v.contrastMin,
          uHi: v.contrastMax,
          uScroll: [v.scrollX, v.scrollY],
          uRot: (v.rotation * Math.PI) / 180,
          uA: col(v.colorA),
          uB: col(v.colorB),
          uBg: v.backgroundColor === 'transparent' ? [0, 0, 0] : col(v.backgroundColor),
          uBgA: v.backgroundColor === 'transparent' ? 0 : 1,
          uCur: s.cur,
        };
      },
    });
  }, []);

  return (
    <div className={cn(S.root, className)} style={{ width: px(width), height: px(height), ...style }}>
      <canvas ref={canvas} aria-hidden="true" className={S.canvas} style={{ opacity }} />
      {children ? <div className={S.content}>{children}</div> : null}
    </div>
  );
}
