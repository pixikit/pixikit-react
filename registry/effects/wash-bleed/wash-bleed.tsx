'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type WashBleedProps = {
  /** Width of the root; it fills its container when not set. */
  width?: string | number;
  /** Height of the root; it fills its container when not set. */
  height?: string | number;
  /** Animation speed multiplier, 0.01 to 3. */
  speed?: number;
  /** Zoom of the pattern, 0.5 to 5. */
  scale?: number;
  /** Layers of detail, 1 to 8. */
  octaves?: number;
  /** How much each finer layer keeps of the strength before it. */
  persistence?: number;
  /** How much finer each layer is than the one before it. */
  lacunarity?: number;
  /** Speed of the main drift. */
  driftSpeed?: number;
  /** Speed of the warp that folds the wash. */
  warpSpeed?: number;
  /** First paint color. */
  color1?: string;
  /** Second paint color. */
  color2?: string;
  /** Strength of the color, 0.1 to 3. */
  colorGain?: number;
  /** Saturation boost, 0 to 2. */
  saturation?: number;
  /** Brightness offset, -0.5 to 0.5. */
  brightness?: number;
  /** Opacity of the whole effect. */
  opacity?: number;
  /** Strengthens the warp and the contrast near the pointer. */
  cursorInteraction?: boolean;
  /** Strength of the pointer effect, 0 to 3. */
  cursorIntensity?: number;
  /** Classes for the root element; give it a height. */
  className?: string;
  /** Inline styles for the root element. */
  style?: CSSProperties;
  /** Content layered above the effect. */
  children?: ReactNode;
};

const FRAGMENT = `uniform float uT;uniform vec2 uMouse;uniform vec2 uVel;uniform float uHover;uniform float uIntro;uniform float uAge;
uniform vec3 uClick0;uniform vec3 uClick1;uniform vec3 uClick2;uniform vec3 uClick3;
uniform float uScale;
uniform float uOctaves;
uniform float uPersistence;
uniform float uLacunarity;
uniform float uDriftSpeed;
uniform float uWarpSpeed;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform float uColorGain;
uniform float uSaturation;
uniform float uBrightness;
uniform float uOpacity;
uniform float uCursorIntensity;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
vec4 over(vec3 bg,float bgA,vec3 c,float a){a=clamp(a,0.0,1.0);return vec4(c*a+bg*bgA*(1.0-a),a+bgA*(1.0-a));}
float layers(vec2 p){
  float a=1.0;
  float s=0.0;
  float tot=0.0;
  for(int i=0;i<8;i++){
    if(float(i)>=uOctaves){break;}
    s+=a*noise(p);
    tot+=a;
    p=p*uLacunarity+vec2(17.1,9.2);
    a*=uPersistence;
  }
  return s/max(tot,0.001);
}
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  float asp=uResolution.x/uResolution.y;
  vec2 p=(uv-0.5)*vec2(asp,1.0);
  vec2 m=(uMouse-0.5)*vec2(asp,1.0);
  float near=uHover*uCursorIntensity*exp(-dot(p-m,p-m)*5.0);
  float t=uT;
  vec2 q=p*(0.8+uScale*2.2)+vec2(t*uDriftSpeed,-t*uDriftSpeed*0.6);
  float f=1.6;
  float a=1.0;
  for(int i=0;i<8;i++){
    if(float(i)>=uOctaves){break;}
    q+=a*(0.42+near*0.3)*vec2(sin(q.y*f+t*uWarpSpeed*2.6+float(i)*1.7),cos(q.x*f*0.93-t*uWarpSpeed*2.1+float(i)*2.3))/f;
    f*=uLacunarity;
    a*=mix(1.0,uPersistence,0.75);
  }
  float base=layers(q*0.85+vec2(3.1,1.7));
  float det=smoothstep(2.0,5.0,uOctaves);
  float fine=noise(q*7.5+vec2(9.0,4.0))*0.6+noise(q*17.0+vec2(2.0,8.0))*0.4;
  float v=base+det*(0.05*sin(base*80.0+fine*11.0)+0.14*(fine-0.5)+0.09*(noise(q*38.0+vec2(5.0,1.0))-0.5)+0.05*(noise(q*80.0)-0.5));
  v=(v-0.5)*(2.1+near*1.2)*uColorGain+0.66+uBrightness*1.6;
  v=clamp(v,0.0,1.0);
  v=smoothstep(0.0,1.0,v);
  vec3 col=mix(uColor1,uColor2,v);
  float g=dot(col,vec3(0.299,0.587,0.114));
  col=mix(vec3(g),col,1.0+uSaturation);
  col+=(hash(gl_FragCoord.xy)-0.5)/255.0;
  gl_FragColor=vec4(clamp(col,0.0,1.0)*uOpacity,uOpacity);
}`;

/** Two colors bleeding into each other like wet watercolor, with fine rippled edges that drift and warp. */
export function WashBleed({
  width,
  height,
  speed = 0.6,
  scale = 0.6,
  octaves = 6,
  persistence = 0.6,
  lacunarity = 2.4,
  driftSpeed = 0.04,
  warpSpeed = 0.08,
  color1 = '#0a0a0a',
  color2 = '#e0e0e0',
  colorGain = 1,
  saturation = 0,
  brightness = 0.15,
  opacity = 1,
  cursorInteraction = false,
  cursorIntensity = 1,
  className,
  style,
  children,
}: WashBleedProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ speed, scale, octaves, persistence, lacunarity, driftSpeed, warpSpeed, color1, color2, colorGain, saturation, brightness, opacity, cursorInteraction, cursorIntensity });
  const api = useRef({ pulse: (_x: number, _y: number) => {}, replay: () => {} });

  useEffect(() => {
    latest.current = { speed, scale, octaves, persistence, lacunarity, driftSpeed, warpSpeed, color1, color2, colorGain, saturation, brightness, opacity, cursorInteraction, cursorIntensity };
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
        hover += ((v.cursorInteraction && inside ? 1 : 0) - hover) * (1 - Math.exp(-dt * 5));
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
          uScale: v.scale,
          uOctaves: v.octaves,
          uPersistence: v.persistence,
          uLacunarity: v.lacunarity,
          uDriftSpeed: v.driftSpeed,
          uWarpSpeed: v.warpSpeed,
          uColor1: color(v.color1),
          uColor2: color(v.color2),
          uColorGain: v.colorGain,
          uSaturation: v.saturation,
          uBrightness: v.brightness,
          uOpacity: v.opacity,
          uCursorIntensity: v.cursorIntensity,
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
    <div data-slot="wash-bleed" className={cn('relative block h-full min-h-60 w-full overflow-hidden', className)} style={{ width, height, ...style }}>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 block size-full" />
      {children != null && <div className="relative size-full">{children}</div>}
    </div>
  );
}
