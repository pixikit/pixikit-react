'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type FloorGridProps = {
  /** How fast the floor scrolls toward you. */
  speed?: number;
  /** Color of the grid lines. */
  color?: string;
  /** Size of the cells; larger values give more, smaller cells. */
  gridScale?: number;
  /** Thickness of the lines. */
  lineThickness?: number;
  /** Smoothness of the line edges; higher is crisper. */
  antialiasQuality?: number;
  /** Scrolls the floor; off holds it still. */
  autoPlay?: boolean;
  /** Opacity of the lines. */
  opacity?: number;
  /** How softly the grid fades into the horizon. */
  fadeSmoothness?: number;
  /** Tilts the view of the floor, in degrees. */
  perspective?: number;
  /** How many cells reach out to the horizon. */
  gridLength?: number;
  /** Bends the floor up toward the sides. */
  curve?: number;
  /** Color the bottom edge fades into; transparent leaves it clear. */
  bottomFade?: string;
  /** Classes for the root element; give it a height. */
  className?: string;
  /** Inline styles for the root element. */
  style?: CSSProperties;
};

const FRAGMENT = `uniform float uScroll;uniform vec3 uColor;uniform float uOpacity;uniform float uScale;uniform float uThick;uniform float uLen;uniform float uAA;uniform float uPersp;uniform float uCurve;uniform float uFade;
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  float asp=uResolution.x/uResolution.y;
  float h=0.43-uPersp*0.0011;
  float x=(uv.x-0.5)*asp;
  float d=h-uv.y+uCurve*0.018*x*x;
  if(h-uv.y<=0.0||d<=0.001){gl_FragColor=vec4(0.0);return;}
  float K=1.7*(1.0+uPersp*0.006);
  float z=(K/d-K/h)*uScale;
  float xw=x*K/d*uScale;
  float px=K*uScale/(d*uResolution.y);
  float pz=px/d;
  float soft=1.0+32.0/uAA;
  float w=0.5*uThick*1.7;
  float dz=abs(fract(z+uScroll+0.5)-0.5);
  float dx=abs(fract(xw+0.5)-0.5);
  float lz=1.0-smoothstep(w*pz-soft*pz*0.5,w*pz+soft*pz*0.5+1e-5,dz);
  float lx=1.0-smoothstep(w*px-soft*px*0.5,w*px+soft*px*0.5+1e-5,dx);
  float mz=1.0-smoothstep(0.25,0.7,pz);
  float mx=1.0-smoothstep(0.25,0.7,px);
  float line=max(lz*mz,lx*mx);
  float depth=clamp((h-uv.y)/h,0.0,1.0);
  float fade=pow(depth,uFade*0.85)*(1.0-smoothstep(0.1,1.0,z/(uScale*uLen*3.0)));
  float a=clamp(line*fade*uOpacity,0.0,1.0);
  gl_FragColor=vec4(uColor*a,a);
}`;

export function FloorGrid({
  speed = 0.5,
  color = '#FF9FFC',
  gridScale = 1,
  lineThickness = 1,
  antialiasQuality = 64,
  autoPlay = true,
  opacity = 1,
  fadeSmoothness = 1,
  perspective = 0,
  gridLength = 10,
  curve = 0,
  bottomFade = 'transparent',
  className,
  style,
}: FloorGridProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ speed, color, gridScale, lineThickness, antialiasQuality, autoPlay, opacity, fadeSmoothness, perspective, gridLength, curve, bottomFade });

  useEffect(() => {
    latest.current = { speed, color, gridScale, lineThickness, antialiasQuality, autoPlay, opacity, fadeSmoothness, perspective, gridLength, curve, bottomFade };
  });

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const read = () => latest.current;
    const cache = new Map<string, { rgb: [number, number, number]; at: number }>();
    const color = (value: string) => {
      const live = /var\(|currentcolor/i.test(value);
      const now = performance.now();
      let hit = cache.get(value);
      if (!hit || (live && now - hit.at > 500)) {
        hit = { rgb: cssColor(value, el), at: now };
        cache.set(value, hit);
      }
      return hit.rgb;
    };
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      return dt;
    };
    let scroll = 0;
    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: Math.min(window.devicePixelRatio || 1, 2),
      uniforms: (): Record<string, ShaderValue> => {
        const v = read();
        const dt = tick();
        if (v.autoPlay) scroll += dt * v.speed * 0.8;
        return {
          uScroll: scroll,
          uColor: color(v.color),
          uOpacity: v.opacity,
          uScale: v.gridScale * 0.5,
          uThick: v.lineThickness,
          uLen: v.gridLength,
          uAA: v.antialiasQuality,
          uPersp: v.perspective,
          uCurve: v.curve,
          uFade: v.fadeSmoothness,
        };
      },
    });
    return stop;
  }, []);

  return (
    <div data-slot="floor-grid" className={cn('relative block h-full min-h-60 w-full overflow-hidden', className)} style={style}>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 block size-full" />
      {bottomFade !== 'transparent' && <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(to top, ${bottomFade}, transparent 45%)` }} />}
    </div>
  );
}
