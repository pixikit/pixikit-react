'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type StreakSweepProps = {
  /** Overall speed of the sweep. */
  speed?: number;
  /** How fast the pattern sweeps across the screen. */
  scrollSpeed?: number;
  /** Direction of the streaks, in degrees. */
  rotation?: number;
  /** Width of the streaks; larger values give thinner ones. */
  scale?: number;
  /** Opacity of the streaks. */
  opacity?: number;
  /** How hard the centre twists the streaks. */
  warpStrength?: number;
  /** How sharply the twist bends. */
  warpCurvature?: number;
  /** How quickly the twist fades away from the centre. */
  warpFalloff?: number;
  /** Grain along the edges of the streaks. */
  noiseAmount?: number;
  /** Strength of the soft colour haze between streaks. */
  colorIntensity?: number;
  /** Splits the colour into fringes. */
  colorSeparation?: number;
  /** Colour of the streaks. */
  color?: string;
  /** Colour behind the streaks. */
  backgroundColor?: string;
  /** Bends the warp toward the pointer. */
  cursorInteraction?: boolean;
  /** How strongly the pointer bends the warp. */
  cursorIntensity?: number;
  /** Classes for the root element; give it a height. */
  className?: string;
  /** Inline styles for the root element. */
  style?: CSSProperties;
};

const FRAGMENT = `uniform float uScroll;uniform float uRot;uniform float uScale;uniform float uOpacity;uniform float uWStr;uniform float uWCurv;uniform float uWFall;uniform float uNoise;uniform float uCInt;uniform float uCSep;uniform float uCursor;uniform float uCurInt;uniform vec3 uColor;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float band(float u,float w0){
  float id=floor(u);float f=fract(u);
  float w=0.05+0.22*hash(vec2(id,3.1))*w0;
  float c=0.25+0.5*hash(vec2(id,9.7));
  float k=abs(f-c)/w;
  return exp(-k*k*1.6)*(0.45+0.55*hash(vec2(id,1.3)));
}
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  float asp=uResolution.x/uResolution.y;
  vec2 p=(uv-0.5)*vec2(asp,1.0);
  vec2 c=(uPointer-0.5)*vec2(asp,1.0)*uCursor*uCurInt*0.7;
  vec2 q=p-c;
  float r=length(q);
  float g=exp(-pow(r*uWFall*0.8,0.6+uWCurv*0.09));
  float rad=radians(uRot+45.0);
  vec2 d=vec2(cos(rad),sin(rad));
  float along=dot(q,d);float perp=dot(q,vec2(-d.y,d.x));
  float u=perp*(1.0+uWStr*2.4*g)*uScale*3.2+uScroll;
  float sep=uCSep*0.05;
  float bR=band(u+sep,1.0);float bG=band(u,1.0);float bB=band(u-sep,1.0);
  float haze=uCInt*(0.5+0.5*sin(u*0.9))*(0.4+0.6*g);
  vec3 b=vec3(bR,bG,bB);
  float n=hash(gl_FragCoord.xy+fract(uScroll)*91.0)-0.5;
  b=mix(b,smoothstep(0.3,0.7,b+n*uNoise*0.9),clamp(uNoise,0.0,1.0)*0.6);
  b=clamp(b+haze,0.0,1.0)*uOpacity;
  float a=max(b.r,max(b.g,b.b));
  gl_FragColor=vec4(uColor*b,a);
}`;

export function StreakSweep({
  speed = 0.2,
  scrollSpeed = 6,
  rotation = -45,
  scale = 1.5,
  opacity = 1,
  warpStrength = 1.5,
  warpCurvature = 6,
  warpFalloff = 4,
  noiseAmount = 0.5,
  colorIntensity = 0.1,
  colorSeparation = 0,
  color = '#FF9FFC',
  backgroundColor = 'transparent',
  cursorInteraction = false,
  cursorIntensity = 1,
  className,
  style,
}: StreakSweepProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ speed, scrollSpeed, rotation, scale, opacity, warpStrength, warpCurvature, warpFalloff, noiseAmount, colorIntensity, colorSeparation, color, backgroundColor, cursorInteraction, cursorIntensity });

  useEffect(() => {
    latest.current = { speed, scrollSpeed, rotation, scale, opacity, warpStrength, warpCurvature, warpFalloff, noiseAmount, colorIntensity, colorSeparation, color, backgroundColor, cursorInteraction, cursorIntensity };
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
      pointer: true,
      pointerEase: 0.08,
      maxDpr: Math.min(window.devicePixelRatio || 1, 2),
      uniforms: (): Record<string, ShaderValue> => {
        const v = read();
        const dt = tick();
        scroll += dt * v.speed * v.scrollSpeed * 0.4;
        return {
          uScroll: scroll,
          uRot: v.rotation,
          uScale: v.scale,
          uOpacity: v.opacity,
          uWStr: v.warpStrength,
          uWCurv: v.warpCurvature,
          uWFall: v.warpFalloff,
          uNoise: v.noiseAmount,
          uCInt: v.colorIntensity,
          uCSep: v.colorSeparation,
          uCursor: v.cursorInteraction ? 1 : 0,
          uCurInt: v.cursorIntensity,
          uColor: color(v.color),
        };
      },
    });
    return stop;
  }, []);

  return (
    <div data-slot="streak-sweep" className={cn('relative block h-full min-h-60 w-full overflow-hidden', className)} style={{ background: backgroundColor, ...style }}>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 block size-full" />
    </div>
  );
}
