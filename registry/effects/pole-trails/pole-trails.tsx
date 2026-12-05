'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type PoleTrailsProps = {
  /** Moves the center sideways, -1 to 1. */
  x?: number;
  /** Moves the center up or down, -1 to 1. */
  y?: number;
  /** Scale of the field: how many rings fit between the center and the top edge. */
  radius?: number;
  /** Rotation speed multiplier; 0 holds the trails still. */
  speed?: number;
  /** Thickness of the trails, as a fraction of the gap between rings. */
  thickness?: number;
  /** How round the ends of the trails are, 0 to 1. */
  roundness?: number;
  /** Blur of the trail edges. */
  softness?: number;
  /** Base color of the trails. */
  color?: string;
  /** Classes for the root element; give it a height. */
  className?: string;
  /** Inline styles for the root element. */
  style?: CSSProperties;
  /** Content layered above the effect. */
  children?: ReactNode;
};

const FRAGMENT = `uniform float uT;uniform vec2 uMouse;uniform vec2 uVel;uniform float uHover;uniform float uIntro;uniform float uAge;
uniform vec3 uClick0;uniform vec3 uClick1;uniform vec3 uClick2;uniform vec3 uClick3;
uniform float uX;
uniform float uY;
uniform float uRadius;
uniform float uSpeed;
uniform float uThickness;
uniform float uRoundness;
uniform float uSoftness;
uniform vec3 uColor;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
vec4 over(vec3 bg,float bgA,vec3 c,float a){a=clamp(a,0.0,1.0);return vec4(c*a+bg*bgA*(1.0-a),a+bgA*(1.0-a));}
uniform float uInk;
float arc(float da,float d,float rc,float len){
  float th=uThickness;
  float rr=uRoundness*(th+uSoftness*0.3);
  vec2 q=abs(vec2(da*rc,d))-vec2(0.5*len*rc,th)+rr;
  return length(max(q,0.0))+min(max(q.x,q.y),0.0)-rr;
}
void main(){
  vec2 p=(gl_FragCoord.xy-0.5*uResolution)/(0.5*uResolution.y);
  p-=vec2(uX*uResolution.x/uResolution.y,uY);
  float n=max(uRadius,1.0);
  float r=length(p)*n;
  float ring=floor(r);
  float d=fract(r)-0.5;
  float ang=atan(p.y,p.x);
  float h1=hash(vec2(ring,1.3));
  float h2=hash(vec2(ring,7.7));
  float h3=hash(vec2(ring,3.1));
  float rc=ring+0.5;
  float len=mix(0.9,2.8,h1);
  float a0=h3*6.2832-uT*(0.08+0.22*h2);
  float da=mod(ang-a0+3.14159,6.2832)-3.14159;
  float sd=arc(da,d,rc,len);
  if(h2>0.5){
    float db=mod(ang-a0-2.6-h1+3.14159,6.2832)-3.14159;
    sd=min(sd,arc(db,d,rc,len*0.55));
  }
  float px=n/(0.5*uResolution.y);
  float a=1.0-smoothstep(0.02-px,0.02+uSoftness*0.45+px,sd);
  a*=smoothstep(0.6,3.0,r);
  float idx=mod(ring,3.0);
  vec3 dark=uInk>0.5?uColor*0.12:mix(uColor,vec3(1.0),0.9);
  vec3 col=idx<0.5?uColor*vec3(1.25,1.0,1.0):(idx<1.5?uColor*vec3(0.6,0.55,1.02):dark);
  col=clamp(col,0.0,1.0);
  gl_FragColor=vec4(col*a,a);
}`;

/** Star trails turning around a common center: one arc per ring, in three tones of one color. */
export function PoleTrails({
  x = 0,
  y = 0,
  radius = 15,
  speed = 1.5,
  thickness = 0.01,
  roundness = 1,
  softness = 0.1,
  color = '#8b5cf6',
  className,
  style,
  children,
}: PoleTrailsProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ x, y, radius, speed, thickness, roundness, softness, color });
  const api = useRef({ pulse: (_x: number, _y: number) => {}, replay: () => {} });

  useEffect(() => {
    latest.current = { x, y, radius, speed, thickness, roundness, softness, color };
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
    const clicks: [number, number, number][] = [];
    let time = still ? 4 : 0;
    let age = still ? 99 : 0;
    let last = performance.now();
    let px = 0.5;
    let py = 0.5;
    let mx = 0.5;
    let my = 0.5;
    let vx = 0;
    let vy = 0;
    let inside = false;
    let hover = 0;
    const lum = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

    const local = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      px = (event.clientX - rect.left) / Math.max(rect.width, 1);
      py = 1 - (event.clientY - rect.top) / Math.max(rect.height, 1);
      inside = px >= 0 && px <= 1 && py >= 0 && py <= 1;
    };
    const onDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (target?.closest?.('a, button, input, select, textarea, label')) return;
      local(event);
      if (inside) {
        clicks.unshift([px, py, 0]);
        clicks.length = Math.min(clicks.length, 4);
      }
    };
    const onLeave = () => {
      inside = false;
    };
    api.current = {
      pulse: (x, y) => {
        clicks.unshift([x, y, 0]);
        clicks.length = Math.min(clicks.length, 4);
      },
      replay: () => {
        age = 0;
      },
    };

    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: Math.min(window.devicePixelRatio || 1, 2),
      uniforms: (): Record<string, ShaderValue> => {
        const v = latest.current;
        const now = performance.now();
        const gap = (now - last) / 1000;
        const dt = Math.min(gap, 0.1);
        last = now;
        const step = still ? 0 : dt;
        time += step * (v.speed);

        age += step;
        for (const click of clicks) click[2] += step;
        const k = 1 - Math.exp(-dt * 6);
        const ox = mx;
        const oy = my;
        mx += (px - mx) * k;
        my += (py - my) * k;
        if (dt > 0) {
          vx += ((mx - ox) / dt - vx) * k;
          vy += ((my - oy) / dt - vy) * k;
        }
        hover += ((inside ? 1 : 0) - hover) * (1 - Math.exp(-dt * 5));
        const at = (i: number): [number, number, number] => clicks[i] ?? [0.5, 0.5, 99];
        return {
          uT: time,
          uMouse: [mx, my],
          uVel: [vx, vy],
          uHover: hover,
          uIntro: 1,
          uAge: age,
          uClick0: at(0),
          uClick1: at(1),
          uClick2: at(2),
          uClick3: at(3),
          uX: v.x,
          uY: v.y,
          uRadius: v.radius,
          uSpeed: v.speed,
          uThickness: v.thickness,
          uRoundness: v.roundness,
          uSoftness: v.softness,
          uColor: color(v.color),
          uInk: lum(color('currentColor')) < 0.5 ? 1 : 0,
        };
      },
    });

    window.addEventListener('pointermove', local, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      stop();
      window.removeEventListener('pointermove', local);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <div data-slot="pole-trails" className={cn('relative block h-full min-h-60 w-full overflow-hidden', className)} style={{ ...style }}>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 block size-full" />
      {children != null && <div className="relative size-full">{children}</div>}
    </div>
  );
}
