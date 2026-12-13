'use client';

import { useEffect, useRef } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type ColorSwellsProps = {
  /** Width of the area. */
  width?: number | string;
  /** Height of the area. */
  height?: number | string;
  /** Time scale of the motion. */
  speed?: number;
  /** Colour of the bands. */
  color1?: string;
  /** Colour of the highlights between the bands. */
  color2?: string;
  /** How many swells fit across the area. */
  frequency?: number;
  /** How sharply the bands stand out. */
  intensity?: number;
  /** How many times the swells fold over themselves. */
  complexity?: number;
  /** Opacity of the whole effect. */
  opacity?: number;
  /** Leaves the area between the bands transparent. */
  transparent?: boolean;
  /** Colour behind the bands when transparent is off. */
  backgroundColor?: string;
  /** Content laid over the effect. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

const FRAGMENT = `uniform float uT;
uniform float uTr;
uniform vec4 uBg;
uniform float uOpacity;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform float uFrequency;
uniform float uIntensity;
uniform float uComplexity;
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
vec3 hueRot(vec3 c,float a){
  float k=cos(a);
  float s=sin(a);
  mat3 m=mat3(0.299+0.701*k+0.168*s,0.587-0.587*k+0.330*s,0.114-0.114*k-0.497*s,0.299-0.299*k-0.328*s,0.587+0.413*k+0.035*s,0.114-0.114*k+0.292*s,0.299-0.300*k+1.250*s,0.587-0.588*k-1.050*s,0.114+0.886*k-0.203*s);
  return clamp(m*c,0.0,1.0);
}
vec4 finish(vec3 col,float a){
  a=clamp(a,0.0,1.0);
  vec4 fg=vec4(col*a,a)*uOpacity;
  vec4 bg=vec4(uBg.rgb*uBg.a,uBg.a);
  return fg+bg*(1.0-fg.a);
}
void main(){
  vec2 p=(gl_FragCoord.xy-0.5*uResolution)/uResolution.y;
  float t=uT*0.3;
  vec2 q=p*(1.2+uFrequency*1.4);
  for(int i=0;i<6;i++){
    float fi=float(i);
    if(fi>=1.0+uComplexity*2.0)break;
    q+=0.55/(1.0+fi*0.6)*vec2(sin(q.y*1.6+t+fi*1.9),cos(q.x*1.4-t*0.8+fi*2.6));
  }
  float m=sin(q.x*1.7+q.y*1.1+t*0.5);
  float k=0.35+uIntensity*0.9;
  float cover=smoothstep(-0.18/k,0.18/k,m);
  float line=exp(-pow((m-0.0)*(5.0+uIntensity*3.0),2.0));
  float inner=smoothstep(0.55,1.0,m);
  vec3 col=mix(uColor1,uColor2,clamp(line*0.9+inner*0.35,0.0,1.0));
  gl_FragColor=finish(col,max(cover*0.92,line));
}`;

type State = {
  t: number; last: number; x: number; y: number; tx: number; ty: number; hover: number; inside: boolean; intro: number; fps: number; q: number; g: number; tr: number;
  clk: { x: number; y: number; age: number }[]; ci: number;
};

const fresh = (still: boolean): State => ({
  t: still ? 6 : 0, last: 0, x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, hover: 0, inside: false, intro: still ? 9 : 0, fps: 60, q: 1, g: 0, tr: 0,
  clk: [0, 1, 2, 3].map(() => ({ x: 0.5, y: 0.5, age: 99 })), ci: 0,
});

const S = {
  root: 'relative isolate block min-h-60 w-full overflow-hidden',
  canvas: 'pointer-events-none absolute inset-0 block size-full',
  content: 'relative z-[1] size-full',
};

/** Smooth, flowing swells of colour: two hues folded into liquid bands that drift and curl. */
export function ColorSwells({
  width = '100%',
  height = '100%',
  speed = 1,
  color1 = '#00ff88',
  color2 = '#0088ff',
  frequency = 1,
  intensity = 1,
  complexity = 1,
  opacity = 1,
  transparent = true,
  backgroundColor = '#0A0A12',
  children,
  className,
  style,
}: ColorSwellsProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const st = useRef<State>(fresh(false));
  const latest = useRef<ColorSwellsProps>({ speed, color1, color2, frequency, intensity, complexity, opacity, transparent, backgroundColor });

  useEffect(() => {
    latest.current = { speed, color1, color2, frequency, intensity, complexity, opacity, transparent, backgroundColor };
  });

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const s = st.current;
    Object.assign(s, fresh(still));
    const cache = new Map<string, [number, number, number]>();
    const rgb = (value: string) => {
      let c = cache.get(value);
      if (!c) {
        c = cssColor(value, el);
        cache.set(value, c);
      }
      return c;
    };
    const stage = (value: string | null): [number, number, number, number] => {
      if (!value || value === 'transparent') return [0, 0, 0, 0];
      const c = rgb(value);
      return [c[0], c[1], c[2], 1];
    };
    const locate = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const x = (event.clientX - rect.left) / rect.width;
      const y = 1 - (event.clientY - rect.top) / rect.height;
      return x >= 0 && x <= 1 && y >= 0 && y <= 1 ? [x, y] : null;
    };
    const onUi = (event: PointerEvent) => event.target instanceof Element && event.target.closest('a, button, input, textarea, select') !== null;
    const live = () => {
      const v = latest.current;
      const e = { ...v, ...({}) } as Required<ColorSwellsProps>;
      return e;
    };
    const onMove = (event: PointerEvent) => {
      const e = live();
      const at = locate(event);
      s.inside = at !== null && (true);
      if (at && s.inside) {
        s.tx = at[0];
        s.ty = at[1];
      }

    };
    const onDown = (event: PointerEvent) => {
      const e = live();
      if (!(true) || onUi(event)) return;
      const at = locate(event);
      if (!at) return;
      s.tx = at[0];
      s.ty = at[1];


    };
    const onUp = () => {

    };
    const onOut = () => {
      s.inside = false;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.documentElement.addEventListener('pointerleave', onOut);

    const stop = mountShader(el, {
      fragment: FRAGMENT,
      pointer: false,
      maxDpr: () => Math.max(0.5, Math.min(window.devicePixelRatio || 1, 2) * s.q),
      uniforms: (): Record<string, ShaderValue> => {
        const e = live();
        const now = performance.now();
        const dt = s.last ? Math.min((now - s.last) / 1000, 0.1) : 0;
        s.last = now;
        const run = !(false) && !still;
        const step = run ? dt : 0;
        const k = 1 - Math.exp(-dt * 6);
        s.x += (s.tx - s.x) * k;
        s.y += (s.ty - s.y) * k;
        s.hover += ((s.inside ? 1 : 0) - s.hover) * (1 - Math.exp(-dt * 5));
        if (!s.inside && !(true)) {
          s.tx = 0.5;
          s.ty = 0.5;
        }
        for (const c of s.clk) c.age = Math.min(c.age + step, 99);

        s.tr += step;
        s.t += step * (e.speed) * (1);
        return {
          uT: s.t, uTr: s.tr, uBg: stage(e.transparent ? null : e.backgroundColor), uOpacity: e.opacity,
          
          
          
          
          uColor1: rgb(e.color1),
          uColor2: rgb(e.color2),
          uFrequency: e.frequency,
          uIntensity: e.intensity,
          uComplexity: e.complexity,
          
        };
      },
    });
    return () => {
      stop();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.documentElement.removeEventListener('pointerleave', onOut);

    };
  }, []);

  return (
    <div
      data-slot="color-swells"
      data-paused={undefined}
      className={[S.root, className].filter(Boolean).join(' ')}
      style={{ width, height, ...style }}
    >
      <canvas ref={canvas} aria-hidden className={S.canvas} />
      {children != null && <div className={S.content}>{children}</div>}
    </div>
  );
}
