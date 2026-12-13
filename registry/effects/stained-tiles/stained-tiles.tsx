'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type StainedTilesProps = {
  /** Speed of the drifting bands. */
  speed?: number;
  /** Opacity of the glass. */
  opacity?: number;
  /** Splits the bands into colour fringes. */
  chromaticSpread?: number;
  /** How many tiles stack from top to bottom. */
  tileDensity?: number;
  /** How many layers of bands each tile bends. */
  rippleLayers?: number;
  /** How much the bands wobble. */
  warpStrength?: number;
  /** How crisp the bright bands are. */
  bandSharpness?: number;
  /** Soft body colour of the glass. */
  colorA?: string;
  /** Colour of the sharp bands and tile edges. */
  colorB?: string;
  /** Colour behind the glass. */
  backgroundColor?: string;
  /** Classes for the root element; give it a height. */
  className?: string;
  /** Inline styles for the root element. */
  style?: CSSProperties;
};

const FRAGMENT = `uniform float uT;uniform float uOpacity;uniform float uSpread;uniform float uDensity;uniform float uLayers;uniform float uWarp;uniform float uSharp;uniform vec3 uA;uniform vec3 uB;
float field(vec2 s){
  float v=0.0;
  for(int i=0;i<8;i++){
    if(float(i)>=uLayers)break;
    float fi=float(i);
    vec2 c=vec2(sin(fi*2.399+0.7),cos(fi*1.713+0.3))*1.5;
    vec2 w=s+uWarp*3.0*vec2(sin(s.y*1.3+uT*0.35+fi),cos(s.x*1.1-uT*0.3+fi*1.7));
    float d=length(w-c);
    float b=0.5+0.5*sin(d*(2.3+0.4*fi)-uT*(0.45+0.12*fi)+fi*1.9);
    v+=pow(b,uSharp*2.5)*(1.0-0.06*fi);
  }
  return v/max(uLayers,1.0)*2.8;
}
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  float asp=uResolution.x/uResolution.y;
  vec2 P=(uv-0.5)*vec2(asp,1.0)*uDensity;
  vec2 id=floor(P);
  vec2 l=fract(P)*2.0-1.0;
  float m=max(abs(l.x),abs(l.y));
  vec2 refr=l*(0.1+1.6*pow(m,5.0));
  vec2 g=(id+0.5+refr*0.9)/uDensity*2.0;
  vec2 off=vec2(1.0,0.6)*uSpread*0.35;
  vec3 v=vec3(field(g+off),field(g),field(g-off));
  vec3 h=smoothstep(0.35,0.95,v);
  vec3 c=smoothstep(0.7,1.2,v);
  vec3 col=vec3(mix(uA.r,uB.r,c.r),mix(uA.g,uB.g,c.g),mix(uA.b,uB.b,c.b));
  float a=(h.r+h.g+h.b)/3.0*0.5+(c.r+c.g+c.b)/3.0*0.4;
  float e=1.0-m;
  float rim=smoothstep(0.055,0.0,e);
  float gap=smoothstep(0.03,0.0,e);
  col=mix(col,uB,rim*0.7);
  a=mix(a,0.75,rim*0.55);
  a*=1.0-gap*0.55;
  a=clamp(a*uOpacity,0.0,1.0);
  gl_FragColor=vec4(col*a,a);
}`;

export function StainedTiles({
  speed = 1,
  opacity = 1,
  chromaticSpread = 0,
  tileDensity = 4,
  rippleLayers = 6,
  warpStrength = 0.33,
  bandSharpness = 3,
  colorA = '#1E00FF',
  colorB = '#D765E6',
  backgroundColor = 'transparent',
  className,
  style,
}: StainedTilesProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ speed, opacity, chromaticSpread, tileDensity, rippleLayers, warpStrength, bandSharpness, colorA, colorB, backgroundColor });

  useEffect(() => {
    latest.current = { speed, opacity, chromaticSpread, tileDensity, rippleLayers, warpStrength, bandSharpness, colorA, colorB, backgroundColor };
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
    let time = 0;
    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: Math.min(window.devicePixelRatio || 1, 2),
      uniforms: (): Record<string, ShaderValue> => {
        const v = read();
        time += tick() * v.speed;
        return {
          uT: time,
          uOpacity: v.opacity,
          uSpread: v.chromaticSpread,
          uDensity: v.tileDensity,
          uLayers: v.rippleLayers,
          uWarp: v.warpStrength,
          uSharp: v.bandSharpness,
          uA: color(v.colorA),
          uB: color(v.colorB),
        };
      },
    });
    return stop;
  }, []);

  return (
    <div data-slot="stained-tiles" className={cn('relative block h-full min-h-60 w-full overflow-hidden', className)} style={{ background: backgroundColor, ...style }}>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 block size-full" />
    </div>
  );
}
