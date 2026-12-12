'use client';

import { useEffect, useImperativeHandle, useRef, type CSSProperties, type ReactNode, type Ref } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type GlossSphereProps = {
  /** Width of the root. */
  width?: string | number;
  /** Height of the root. */
  height?: string | number;
  /** How fast the swirl turns. */
  speed?: number;
  /** Number of folds in the swirl. */
  complexity?: number;
  /** Strength of the swirl toward the edge. */
  swirl?: number;
  /** Size of the ball; higher is smaller. */
  zoom?: number;
  /** Tint multiplied into the ball. */
  color?: string;
  /** Turns the palette, in radians. */
  hueRotation?: number;
  /** How much color the palette shows; 0 is silver. */
  saturation?: number;
  /** Overall brightness. */
  brightness?: number;
  /** Color behind the ball; "transparent" shows the page. */
  backgroundColor?: string;
  /** Opacity of the whole effect. */
  opacity?: number;
  /** Classes for the root element; give it a height. */
  className?: string;
  /** Inline styles for the root element. */
  style?: CSSProperties;
  /** Content layered above the effect. */
  children?: ReactNode;
};

const alpha = (value: string) => (value === 'transparent' ? 0 : 1);

const S = {
  root: 'relative block min-h-60 overflow-hidden',
  canvas: 'pointer-events-none absolute inset-0 block size-full',
  content: 'relative size-full',
};

const FRAGMENT = `uniform float uSpeed;
uniform float uComplexity;
uniform float uSwirl;
uniform float uZoom;
uniform vec3 uColor;uniform float uColorA;
uniform float uHueRotation;
uniform float uSaturation;
uniform float uBrightness;
uniform vec3 uBackgroundColor;uniform float uBackgroundColorA;
uniform float uOpacity;
uniform float uT;
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
vec3 hue(vec3 c,float a){vec3 k=vec3(0.57735);float ca=cos(a);return c*ca+cross(k,c)*sin(a)+k*dot(k,c)*(1.0-ca);}
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  float asp=uResolution.x/uResolution.y;
  vec2 p=(uv-0.5)*vec2(asp,1.0);
  float R=0.5/max(uZoom,0.1);
  float r=length(p)/R;
  float px=1.5/(R*uResolution.y);
  float cover=1.0-smoothstep(1.0-px*2.0,1.0+px*2.0,r);
  vec4 bg=vec4(uBackgroundColor*uBackgroundColorA,uBackgroundColorA);
  if(cover<=0.0){gl_FragColor=bg*uOpacity;return;}
  vec2 q0=p/R;
  float z=sqrt(max(1.0-dot(q0,q0),0.0));
  vec3 n=vec3(q0,z);
  float t=uT*0.6;
  vec2 q=n.xy*1.15;
  float depth=1.0-n.z;
  q=rot(uSwirl*depth*1.4+t*0.35)*q;
  for(int i=0;i<8;i++){
    if(float(i)>=uComplexity)break;
    float fi=float(i);
    q+=0.34*vec2(sin(q.y*1.9+t*(0.7+fi*0.11)+fi*1.7),cos(q.x*1.6-t*0.8+fi*2.3));
    q=rot(uSwirl*0.09)*q;
  }
  float ang=atan(q.y,q.x);
  float band=0.5+0.5*sin(ang*1.0+length(q)*(1.2+uSwirl*0.55)-t*0.9);
  float ribbon=smoothstep(0.62,0.9,band)*(0.55+0.45*z);
  vec3 cool=vec3(0.32,0.46,0.95);
  vec3 warm=vec3(1.0,0.55,0.8);
  vec3 base=mix(cool,warm,band);
  base=hue(base,uHueRotation);
  vec3 light=normalize(vec3(-0.45,0.55,0.75));
  float diff=0.5+0.5*dot(n,light);
  float shade=mix(0.28,0.95,diff)*mix(0.7,1.0,z);
  vec3 col=base*shade;
  col=mix(col,vec3(1.0),ribbon*0.9);
  col*=uColor;
  float luma=dot(col,vec3(0.299,0.587,0.114));
  col=mix(vec3(luma),col,uSaturation);
  col*=uBrightness*0.55;
  vec3 h=normalize(light+vec3(0.0,0.0,1.0));
  float spec=pow(max(dot(n,h),0.0),70.0)*0.85+pow(max(dot(n,h),0.0),12.0)*0.12;
  float fres=pow(1.0-z,3.0);
  col=col*(1.0-fres*0.45)+vec3(1.0)*fres*0.18+vec3(1.0)*spec;
  col=clamp(col,0.0,1.0);
  float a=cover;
  vec4 outc=vec4(col*a+bg.rgb*(1.0-a),a+bg.a*(1.0-a));
  gl_FragColor=outc*uOpacity;
}`;

export function GlossSphere({
  width = '100%',
  height = '100%',
  speed = 0.5,
  complexity = 3,
  swirl = 2,
  zoom = 1.75,
  color = '#FFFFFF',
  hueRotation = 4.3,
  saturation = 0,
  brightness = 2,
  backgroundColor = 'transparent',
  opacity = 1,
  className,
  style,
  children,
}: GlossSphereProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const props = { speed, complexity, swirl, zoom, color, hueRotation, saturation, brightness, backgroundColor, opacity };
  const latest = useRef(props);

  useEffect(() => {
    latest.current = props;
  });

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cache = new Map<string, [number, number, number]>();
    const color = (value: string) => {
      let rgb = cache.get(value);
      if (!rgb) {
        rgb = cssColor(value, el);
        cache.set(value, rgb);
      }
      return rgb;
    };
    const cleanups: (() => void)[] = [];
    const listen = <K extends keyof WindowEventMap>(type: K, fn: (event: WindowEventMap[K]) => void) => {
      window.addEventListener(type, fn);
      cleanups.push(() => window.removeEventListener(type, fn));
    };
    let time = still ? 4 : 0;
    let age = still ? 99 : 0;
    let last = performance.now();
    let px = 0.5;
    let py = 0.5;
    let mx = 0.5;
    let my = 0.5;
    let inside = false;
    let hover = 0;
    const local = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      px = (event.clientX - rect.left) / Math.max(rect.width, 1);
      py = 1 - (event.clientY - rect.top) / Math.max(rect.height, 1);
      inside = px >= 0 && px <= 1 && py >= 0 && py <= 1;
    };
    listen('pointermove', local);
    const onLeave = () => {
      inside = false;
    };
    document.documentElement.addEventListener('pointerleave', onLeave);
    cleanups.push(() => document.documentElement.removeEventListener('pointerleave', onLeave));
    const onUi = (event: Event) => !(event.target as Element | null)?.closest?.('a, button, input, select, textarea, label');

    const read = () => latest.current;
    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: () => Math.min(window.devicePixelRatio || 1, 2),
      uniforms: (): Record<string, ShaderValue> => {
        const v = read();
        const now = performance.now();
        const dt = Math.min((now - last) / 1000, 0.1);
        last = now;
        const step = still ? 0 : dt;
        time += step * v.speed;
        age += step;
        const k = 1 - Math.exp(-dt * 6);
        mx += (px - mx) * k;
        my += (py - my) * k;
        hover += (((true) && inside ? 1 : 0) - hover) * (1 - Math.exp(-dt * 5));

        return {
          uSpeed: v.speed,
          uComplexity: v.complexity,
          uSwirl: v.swirl,
          uZoom: v.zoom,
          uColor: color(v.color), uColorA: alpha(v.color),
          uHueRotation: v.hueRotation,
          uSaturation: v.saturation,
          uBrightness: v.brightness,
          uBackgroundColor: color(v.backgroundColor), uBackgroundColorA: alpha(v.backgroundColor),
          uOpacity: v.opacity,
          uT: time,
        };
      },
    });

    return () => {
      stop();
      for (const fn of cleanups) fn();
    };
  }, []);

  return (
    <div data-slot="gloss-sphere" className={cn(S.root, className)} style={{ width, height, ...style }}>
      <canvas ref={canvas} aria-hidden className={S.canvas} />
      {children != null && <div className={S.content}>{children}</div>}
    </div>
  );
}
