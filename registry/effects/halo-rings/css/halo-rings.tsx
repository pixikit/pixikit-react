'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './halo-rings.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type HaloRingsProps = {
  /** A ready-made look; every prop you set yourself still wins over it. */
  preset?: 'portal' | 'halo' | 'ripple' | 'prism' | 'gyro' | 'eclipse';
  /** Colour of the innermost ring. */
  color?: string;
  /** Colour of the outermost ring; the rings in between blend from one to the other. */
  colorTwo?: string;
  /** Number of rings, from 1 to 12. */
  ringCount?: number;
  /** How the rings move: a wave that lights them one by one, rings flowing outward, or all rings breathing together. */
  motion?: 'pulse' | 'ripple' | 'breathe';
  /** Animation speed; 0 freezes the rings. */
  speed?: number;
  /** Thickness of the rings in pixels; they are thickest at the sides and taper toward the top and bottom. */
  lineThickness?: number;
  /** Size and strength of the glow around the rings. */
  glow?: number;
  /** Radius of the innermost ring, as a share of the smaller side. */
  baseRadius?: number;
  /** Space between neighbouring rings. */
  radiusStep?: number;
  /** How far each ring drifts outward while it glows. */
  expansion?: number;
  /** How quickly outer rings shorten into side arcs; 1 keeps every ring the same length. */
  taper?: number;
  /** Rotates the whole pattern, in degrees. */
  rotation?: number;
  /** Spins the arcs around the centre, neighbours turning in opposite directions; negative values reverse it. */
  spin?: number;
  /** Leans the rings back in 3D, in degrees. */
  tilt?: number;
  /** Splits each ring into rainbow fringes, from 0 to 1. */
  dispersion?: number;
  /** Film grain over the glow, from 0 to 1. */
  grain?: number;
  /** Overall opacity, from 0 to 1. */
  opacity?: number;
  /** The rings drift toward the cursor. */
  followMouse?: boolean;
  /** How far the rings drift when followMouse is on. */
  mouseInfluence?: number;
  /** How much the rings swell on hover. */
  hoverScale?: number;
  /** How much the rings brighten and thicken near the cursor. */
  hoverIntensity?: number;
  /** How much the rings shift with the cursor, outer rings the most. */
  parallax?: number;
  /** Clicking sends a bright ring racing outward that lights the rings as it passes. */
  clickBurst?: boolean;
  /** The rings open from the sides one by one on mount. */
  intro?: boolean;
  /** Glowing light for dark pages, or ink with a soft halo for light ones. */
  theme?: 'dark' | 'light';
  /** Highest device pixel ratio drawn. */
  maxDevicePixelRatio?: number;
  /** Extra class names for the canvas. */
  className?: string;
  /** Inline styles for the canvas. */
  style?: CSSProperties;
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const cls = {
  root: 'pk-halo-rings',
};

const OPTIONS = {
  preset: ['portal', 'halo', 'ripple', 'prism', 'gyro', 'eclipse'],
  motion: ['pulse', 'ripple', 'breathe'],
  theme: ['dark', 'light'],
} as const;


const PRESETS: Record<string, Record<string, unknown>> = {
  portal: { color: '#a855f7', colorTwo: '#6366f1', motion: 'pulse', ringCount: 6, lineThickness: 2, glow: 1, taper: 1.5, radiusStep: 0.1, dispersion: 0, spin: 0, tilt: 0, baseRadius: 0.35 },
  halo: { color: '#ffffff', colorTwo: '#a1a1aa', motion: 'breathe', ringCount: 5, lineThickness: 1.5, glow: 0.6, taper: 1.25 },
  ripple: { color: '#22d3ee', colorTwo: '#3b82f6', motion: 'ripple', ringCount: 7, radiusStep: 0.09 },
  prism: { color: '#ffffff', colorTwo: '#e0e7ff', motion: 'breathe', lineThickness: 1.5, glow: 0.6, dispersion: 0.6 },
  gyro: { color: '#fcd34d', colorTwo: '#f97316', ringCount: 4, taper: 1.1, spin: 0.8, tilt: 60 },
  eclipse: { color: '#ffffff', colorTwo: '#fb923c', ringCount: 3, taper: 1, motion: 'breathe', lineThickness: 1.5, glow: 1.3, baseRadius: 0.3, radiusStep: 0.05 },
};

// a value left at its default follows the chosen preset
function withPreset<T extends { preset: string }>(raw: T): T {
  const next = PRESETS[raw.preset];
  if (!next || raw.preset === 'portal') return raw;
  const base = PRESETS['portal'];
  const out: Record<string, unknown> = { ...raw };
  for (const key in next) {
    if (String(out[key]).toLowerCase() === String(base[key]).toLowerCase()) out[key] = next[key];
  }
  return out as unknown as T;
}

const FRAGMENT = `uniform float uT;uniform float uDpr;uniform vec2 uMouse;uniform float uHover;uniform float uIntroT;
uniform vec3 uClick0;uniform vec3 uClick1;uniform vec3 uClick2;uniform vec3 uClick3;
uniform float uPreset;
uniform vec3 uColor;
uniform vec3 uColorTwo;
uniform float uRingCount;
uniform float uMotion;
uniform float uSpeed;
uniform float uLineThickness;
uniform float uGlow;
uniform float uBaseRadius;
uniform float uRadiusStep;
uniform float uExpansion;
uniform float uTaper;
uniform float uRotation;
uniform float uSpin;
uniform float uTilt;
uniform float uDispersion;
uniform float uGrain;
uniform float uOpacity;
uniform float uFollowMouse;
uniform float uMouseInfluence;
uniform float uHoverScale;
uniform float uHoverIntensity;
uniform float uParallax;
uniform float uClickBurst;
uniform float uIntro;
uniform float uTheme;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
float burst(vec3 c,vec2 p,float asp,float rr){
  float d=length(p-(c.xy-0.5)*vec2(asp,1.0));
  float front=c.z*0.9;
  return (exp(-pow((rr-front)/0.07,2.0))+0.35*exp(-pow((d-front)/0.02,2.0)))*exp(-c.z*1.3);
}
void main(){
  vec2 res=uResolution;
  float mn=min(res.x,res.y);
  vec2 p=(gl_FragCoord.xy-0.5*res)/mn;
  vec2 asp2=res/mn;
  vec2 m=(uMouse-0.5)*asp2;
  float t=uT;
  p-=m*uMouseInfluence*uFollowMouse*uHover;
  p=rot(radians(uRotation))*p;
  float tl=radians(uTilt);
  p.y/=max(cos(tl),0.2);
  p*=1.0+p.y*sin(tl)*0.25;
  float swell=mix(1.0,uHoverScale,uHover);
  float near=uHoverIntensity*uHover*exp(-dot(p-m,p-m)/0.09);
  float px=1.0/mn;
  vec3 acc=vec3(0.0);
  float ink=0.0;
  float count=clamp(floor(uRingCount+0.5),1.0,12.0);
  float flowing=uMotion>0.5&&uMotion<1.5?fract(t*0.25):0.0;
  for(int i=0;i<12;i++){
    float fi=float(i);
    if(fi>=count)break;
    float k=fi+flowing;
    float g=uMotion<0.5?0.5+0.5*sin(t*1.5-fi*0.9):uMotion<1.5?sin(3.1416*clamp(k/count,0.0,1.0)):0.5+0.5*sin(t*1.2);
    vec2 c=m*uParallax*uHover*(k+1.0)/count*2.0;
    vec2 d=p-c;
    float rr=length(d);
    float ang=atan(d.y,d.x)+uSpin*t*(mod(fi,2.0)<0.5?1.0:-1.0);
    float R=(uBaseRadius*1.17+uRadiusStep*(uMotion>0.5&&uMotion<1.5?1.15:0.9)*k+uExpansion*0.3*g)*swell;
    float open=uIntro>0.5?smoothstep(fi*0.12,fi*0.12+0.9,uIntroT):1.0;
    float len=open/pow(uTaper,k*0.5);
    float side=abs(sin(ang));
    float arc=smoothstep(len*1.15,len*0.5,side);
    float hit=uClick0.z<9.0?burst(uClick0,p,asp2.x,R):0.0;
    if(uClick1.z<9.0)hit+=burst(uClick1,p,asp2.x,R);
    float th=uLineThickness*uDpr*px*0.5*(0.3+0.7*abs(cos(ang)))*(1.0+0.6*near);
    vec3 dd=abs(vec3(rr-0.02*uDispersion,rr,rr+0.02*uDispersion)-R);
    vec3 core=smoothstep(vec3(th+1.2*uDpr*px),vec3(th),dd);
    vec3 halo=uGlow*0.6*exp(-dd/(0.022*(0.4+uGlow)))*(0.3+0.7*abs(cos(ang)));
    float far=count>1.5?clamp(k/(count-1.0),0.0,1.0):1.0;
    float lum=uMotion>0.5&&uMotion<1.5?(0.75-0.35*far)*smoothstep(0.0,0.3,k)*smoothstep(count,count-1.0,k):(0.35+0.65*g)*mix(0.3,1.0,far);
    lum=lum*(1.0+near)+hit*1.6;
    vec3 tint=mix(uColor,uColorTwo,count>1.5?clamp(k/(count-1.0),0.0,1.0):0.0);
    vec3 w=(core+halo)*arc*lum;
    acc+=mix(tint*w.g,vec3(w.r,w.g,w.b)*0.8,clamp(uDispersion,0.0,1.0));
    ink+=(core.g+halo.g*0.5)*arc*lum;
  }
  float gr=(hash(gl_FragCoord.xy+fract(t)*91.7)-0.5)*uGrain;
  if(uTheme>0.5){
    float a=clamp(ink*(1.0+gr),0.0,1.0)*uOpacity;
    vec3 base=mix(uColor,uColorTwo,0.5)*0.55;
    gl_FragColor=vec4(base*a,a);
  }else{
    acc*=1.0+gr*1.5;
    float a=clamp(max(acc.r,max(acc.g,acc.b)),0.0,1.0);
    gl_FragColor=vec4(min(acc,vec3(1.0)),a)*uOpacity;
  }
}`;

/** Concentric glowing rings that pulse, ripple or breathe, taper into side arcs, swell on hover and flash on click. */
export function HaloRings({
  preset = 'portal',
  color = '#a855f7',
  colorTwo = '#6366f1',
  ringCount = 6,
  motion = 'pulse',
  speed = 1,
  lineThickness = 2,
  glow = 1,
  baseRadius = 0.35,
  radiusStep = 0.1,
  expansion = 0.1,
  taper = 1.5,
  rotation = 0,
  spin = 0,
  tilt = 0,
  dispersion = 0,
  grain = 0,
  opacity = 1,
  followMouse = false,
  mouseInfluence = 0.2,
  hoverScale = 1.2,
  hoverIntensity = 1,
  parallax = 0.05,
  clickBurst = true,
  intro = true,
  theme = 'dark',
  maxDevicePixelRatio = 2,
  className,
  style,
}: HaloRingsProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ preset, color, colorTwo, ringCount, motion, speed, lineThickness, glow, baseRadius, radiusStep, expansion, taper, rotation, spin, tilt, dispersion, grain, opacity, followMouse, mouseInfluence, hoverScale, hoverIntensity, parallax, clickBurst, intro, theme, maxDevicePixelRatio });

  useEffect(() => {
    latest.current = { preset, color, colorTwo, ringCount, motion, speed, lineThickness, glow, baseRadius, radiusStep, expansion, taper, rotation, spin, tilt, dispersion, grain, opacity, followMouse, mouseInfluence, hoverScale, hoverIntensity, parallax, clickBurst, intro, theme, maxDevicePixelRatio };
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
    let inside = false;
    let hover = 0;

    const local = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      px = (event.clientX - rect.left) / Math.max(rect.width, 1);
      py = 1 - (event.clientY - rect.top) / Math.max(rect.height, 1);
      inside = px >= 0 && px <= 1 && py >= 0 && py <= 1;
    };
    const onDown = (event: PointerEvent) => {
      local(event);
      if (latest.current.clickBurst && inside) {
        clicks.unshift([px, py, age]);
        clicks.length = Math.min(clicks.length, 4);
      }
    };
    const onLeave = () => {
      inside = false;
    };

    let seenRaw: unknown = null;
    let resolved = latest.current;
    const read = () => {
      if (latest.current !== seenRaw) {
        seenRaw = latest.current;
        resolved = withPreset(latest.current);
      }
      return resolved;
    };

    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: maxDevicePixelRatio,
      uniforms: (): Record<string, ShaderValue> => {
        const v = read();
        const now = performance.now();
        const dt = still ? 0 : Math.min((now - last) / 1000, 0.1);
        last = now;
        if (!false) {
          time += dt * (v.speed);
          age += dt;
        }
        const follow = 1 - Math.exp(-dt * 5);
        mx += (px - mx) * follow;
        my += (py - my) * follow;
        hover += ((inside ? 1 : 0) - hover) * (1 - Math.exp(-dt * 5));
        const click = (i: number): [number, number, number] =>
          clicks[i] ? [clicks[i][0], clicks[i][1], age - clicks[i][2]] : [0, 0, 99];
        return {
          uT: time,
          uDpr: Math.min(window.devicePixelRatio || 1, maxDevicePixelRatio),
          uMouse: [mx, my],
          uHover: hover,
          uIntroT: v.intro ? age : 99,
          uClick0: click(0),
          uClick1: click(1),
          uClick2: click(2),
          uClick3: click(3),
          uPreset: OPTIONS.preset.indexOf(v.preset),
          uColor: color(v.color),
          uColorTwo: color(v.colorTwo),
          uRingCount: v.ringCount,
          uMotion: OPTIONS.motion.indexOf(v.motion),
          uSpeed: v.speed,
          uLineThickness: v.lineThickness,
          uGlow: v.glow,
          uBaseRadius: v.baseRadius,
          uRadiusStep: v.radiusStep,
          uExpansion: v.expansion,
          uTaper: v.taper,
          uRotation: v.rotation,
          uSpin: v.spin,
          uTilt: v.tilt,
          uDispersion: v.dispersion,
          uGrain: v.grain,
          uOpacity: v.opacity,
          uFollowMouse: v.followMouse ? 1 : 0,
          uMouseInfluence: v.mouseInfluence,
          uHoverScale: v.hoverScale,
          uHoverIntensity: v.hoverIntensity,
          uParallax: v.parallax,
          uClickBurst: v.clickBurst ? 1 : 0,
          uIntro: v.intro ? 1 : 0,
          uTheme: OPTIONS.theme.indexOf(v.theme),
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
  }, [maxDevicePixelRatio]);

  return <canvas ref={canvas} aria-hidden data-slot="halo-rings" className={cn(cls.root, className)} style={style} />;
}
