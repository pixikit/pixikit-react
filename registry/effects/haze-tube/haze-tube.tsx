'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type HazeTubeProps = {
  /** Radius of the tube at its ends. */
  radius?: number;
  /** How much the tube narrows in the middle; 1 is a straight tube. */
  narrow?: number;
  /** Length of the tube. */
  length?: number;
  /** How fast the haze streams along the tube. */
  hazeSpeed?: number;
  /** How fast the dust travels. */
  dustSpeed?: number;
  /** Opacity of the haze. */
  hazeStrength?: number;
  /** How fine the streaks are. */
  hazeFrequency?: number;
  /** How many dust grains there are. */
  dustDensity?: number;
  /** Size of the dust grains. */
  dustSize?: number;
  /** Opacity of the dust. */
  dustOpacity?: number;
  /** Length of the fade at both ends of the tube. */
  edgeFade?: number;
  /** How tightly the streaks wind around the tube. */
  spiralTight?: number;
  /** Steady rotation of the tube around its axis. */
  rotSpeed?: number;
  /** Color on a dark page: a CSS color or [r, g, b] from 0 to 1. */
  baseColor?: string | [number, number, number];
  /** Color on a light page: a CSS color or [r, g, b] from 0 to 1. */
  baseColorLight?: string | [number, number, number];
  /** Distance of the camera from the tube. */
  cameraDistance?: number;
  /** Classes for the root element; give it a height. */
  className?: string;
  /** Inline styles for the root element. */
  style?: CSSProperties;
  /** Content layered above the effect. */
  children?: ReactNode;
};

const FRAGMENT = `uniform float uT;uniform vec2 uMouse;uniform vec2 uVel;uniform float uHover;uniform float uIntro;uniform float uAge;
uniform vec3 uClick0;uniform vec3 uClick1;uniform vec3 uClick2;uniform vec3 uClick3;
uniform float uRadius;
uniform float uNarrow;
uniform float uLength;
uniform float uHazeStrength;
uniform float uHazeFrequency;
uniform float uDustDensity;
uniform float uDustSize;
uniform float uDustOpacity;
uniform float uEdgeFade;
uniform float uSpiralTight;
uniform float uCameraDistance;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
vec4 over(vec3 bg,float bgA,vec3 c,float a){a=clamp(a,0.0,1.0);return vec4(c*a+bg*bgA*(1.0-a),a+bgA*(1.0-a));}
uniform vec3 uTint;uniform float uInk;uniform float uHaze;uniform float uDust;uniform float uTurn;
float streak(vec2 q){
  float a=noise(q);
  float b=noise(q*vec2(1.0,2.7)+11.0);
  float c=noise(q*vec2(0.5,6.1)+31.0);
  return a*0.5+b*0.3+c*0.2;
}
vec2 layer(float ax,float ph,float side){
  float w=ph+uSpiralTight*ax*0.9+uTurn;
  float along=ax*0.55-uHaze*0.6*side;
  float s=streak(vec2(along*0.22,w*uHazeFrequency*0.16));
  s=smoothstep(0.25,0.8,s);
  float soft=fbm(vec2(along*0.6,w*1.3))*0.9+0.25;
  float dn=max(uDustDensity,1.0)*0.02;
  vec2 g=vec2(ax*dn*0.35-uDust*0.5*side,w*dn);
  vec2 id=floor(g);
  vec2 f=fract(g)-0.5;
  float h=hash(id);
  float rad=0.0004*uDustSize*(0.4+h);
  float d=length((f+vec2(hash(id+3.1)-0.5,hash(id+5.7)-0.5)*0.6)*vec2(0.5,1.0));
  float dot_=step(0.55,h)*(1.0-smoothstep(rad*0.4,rad*1.6+0.01,d));
  return vec2(s*soft,dot_);
}
void main(){
  vec2 p=(gl_FragCoord.xy-0.5*uResolution)/(0.5*uResolution.y);
  float f=4.59/max(uCameraDistance,0.5);
  float ax=p.x/f;
  float hl=0.5*uLength;
  float t=clamp(abs(ax)/max(hl,0.01),0.0,1.4);
  float nar=max(uNarrow,0.05);
  float rt=uRadius/nar*sqrt(1.0+4.0*nar*nar*t*t);
  float hh=rt*f;
  float v=p.y/max(hh,0.001);
  float inside=1.0-smoothstep(0.93,1.0,abs(v));
  float ph=asin(clamp(v,-1.0,1.0));
  vec2 a=layer(ax,ph,1.0);
  vec2 b=layer(ax,3.14159-ph,-1.0);
  float rim=1.0/max(sqrt(1.0-min(v*v,0.98)),0.2);
  float ends=uEdgeFade>0.001?1.0-smoothstep(hl-uEdgeFade,hl+0.001,abs(ax)):step(abs(ax),hl);
  float body=(0.35+0.65*(a.x+b.x*0.3))*rim*0.42;
  float core=exp(-ax*ax*0.6)*(1.0-0.6*abs(v));
  float al=uHazeStrength*(body*1.9+core*0.9)*inside*ends;
  float du=(a.y+b.y*0.6)*uDustOpacity*1.2*inside*ends;
  vec3 tint=uInk>0.5?mix(uTint,vec3(0.86,0.6,1.0),0.75*core+0.3):uTint;
  vec3 col=mix(tint,uInk>0.5?uTint*0.7:vec3(1.0),clamp(du,0.0,1.0)*0.8);
  al=clamp(al+du,0.0,1.0);
  al+=(hash(gl_FragCoord.xy)-0.5)/255.0;
  gl_FragColor=vec4(col*al,al);
}`;

/** A twisting tube of streaked haze, pinched in the middle, with dust drifting along it. */
export function HazeTube({
  radius = 1.5,
  narrow = 1.8,
  length = 10,
  hazeSpeed = 0.5,
  dustSpeed = 1,
  hazeStrength = 0.25,
  hazeFrequency = 100,
  dustDensity = 300,
  dustSize = 100,
  dustOpacity = 0.1,
  edgeFade = 2,
  spiralTight = 0.5,
  rotSpeed = 0,
  baseColor = '#c084fc',
  baseColorLight = '#4400aa',
  cameraDistance = 8.5,
  className,
  style,
  children,
}: HazeTubeProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ radius, narrow, length, hazeSpeed, dustSpeed, hazeStrength, hazeFrequency, dustDensity, dustSize, dustOpacity, edgeFade, spiralTight, rotSpeed, baseColor, baseColorLight, cameraDistance });
  const api = useRef({ pulse: (_x: number, _y: number) => {}, replay: () => {} });

  useEffect(() => {
    latest.current = { radius, narrow, length, hazeSpeed, dustSpeed, hazeStrength, hazeFrequency, dustDensity, dustSize, dustOpacity, edgeFade, spiralTight, rotSpeed, baseColor, baseColorLight, cameraDistance };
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
    const rgb = (c: string | number[]) => (typeof c === 'string' ? color(c) : [c[0] ?? 0, c[1] ?? 0, c[2] ?? 0]);
    let haze = 0;
    let dust = 0;
    let turn = 0;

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
        time += step * 1;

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
        haze += step * v.hazeSpeed;
        dust += step * v.dustSpeed;
        turn += step * v.rotSpeed;
        const light = lum(color('currentColor')) < 0.5;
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
          uRadius: v.radius,
          uNarrow: v.narrow,
          uLength: v.length,
          uHazeStrength: v.hazeStrength,
          uHazeFrequency: v.hazeFrequency,
          uDustDensity: v.dustDensity,
          uDustSize: v.dustSize,
          uDustOpacity: v.dustOpacity,
          uEdgeFade: v.edgeFade,
          uSpiralTight: v.spiralTight,
          uCameraDistance: v.cameraDistance,
          uTint: rgb(light ? v.baseColorLight : v.baseColor),
          uInk: light ? 1 : 0,
          uHaze: haze,
          uDust: dust,
          uTurn: turn,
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
    <div data-slot="haze-tube" className={cn('relative block h-full min-h-60 w-full overflow-hidden', className)} style={{ ...style }}>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 block size-full" />
      {children != null && <div className="relative size-full">{children}</div>}
    </div>
  );
}
