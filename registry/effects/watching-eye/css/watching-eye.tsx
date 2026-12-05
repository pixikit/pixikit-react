'use client';

import { useEffect, useRef } from 'react';
import './watching-eye.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type WatchingEyeProps = {
  /** Main colour of the eye. */
  eyeColor?: string;
  /** Brightness of the eye colour; higher values burn toward white. */
  intensity?: number;
  /** Size and darkness of the pupil slit. */
  pupilSize?: number;
  /** Width of the bright iris ring. */
  irisWidth?: number;
  /** Strength of the glow around the eye. */
  glowIntensity?: number;
  /** Zoom of the eye; above 1 zooms in, below 1 zooms out. */
  scale?: number;
  /** Scale of the flame texture. */
  noiseScale?: number;
  /** How far the pupil tracks the cursor; 0 turns it off. */
  pupilFollow?: number;
  /** Speed of the flame flicker. */
  flameSpeed?: number;
  /** Background colour. */
  backgroundColor?: string;
  /** Highest device pixel ratio drawn. */
  dpr?: number;
  /** Extra class names for the canvas. */
  className?: string;
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const cls = {
  root: 'pk-watching-eye',
};


const FRAGMENT = `uniform float uT;uniform float uDpr;uniform vec2 uMouse;uniform float uHover;uniform float uIntroT;
uniform vec3 uClick0;uniform vec3 uClick1;uniform vec3 uClick2;uniform vec3 uClick3;
uniform vec3 uEyeColor;
uniform float uIntensity;
uniform float uPupilSize;
uniform float uIrisWidth;
uniform float uGlowIntensity;
uniform float uScale;
uniform float uNoiseScale;
uniform float uPupilFollow;
uniform float uFlameSpeed;
uniform vec3 uBackgroundColor;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
void main(){
  vec2 p=(gl_FragCoord.xy-0.5*uResolution)/uResolution.y;
  vec2 q=p/uScale;
  float t=uT;
  float r=length(q);
  vec2 dir=q/max(r,1e-4);
  float ns=uNoiseScale;
  // streaks run outward from the centre and slide with time
  float n1=noise(dir*22.0*ns+vec2(r*7.0-t*0.6));
  float n2=noise(dir*48.0*ns+vec2(r*14.0-t*1.1)+3.1);
  float n3=noise(dir*90.0*ns+vec2(r*22.0-t*1.6)+9.7);
  float n4=fbm(q*9.0*ns-dir*t*0.5);
  float n=n1*0.24+n2*0.2+n3*0.14+n4*0.42;
  float re=length(q*vec2(0.5,1.0));
  float flame=smoothstep(0.0,0.12,0.88-re-(1.0-n)*0.85)*(0.5+0.5*n2);
  float inner=0.24;
  float outer=inner+uIrisWidth*0.64;
  float wob=(n-0.5)*0.22;
  float ring=smoothstep(inner-0.03,inner+0.02,r+wob*0.5)*smoothstep(outer+0.06,outer-0.03,r+wob);
  float disc=smoothstep(inner+0.02,inner-0.04,r+wob*0.5);
  float heat=flame*(0.35+0.65*n)*clamp(1.6-re*1.7,0.35,1.3)*(1.0-disc*0.55)+ring*(0.3+0.4*n)-disc*n2*0.15;
  heat=clamp(heat,0.0,1.0);
  vec2 off=(uMouse-0.5)*vec2(0.11,0.07)*uPupilFollow*uHover;
  vec2 pq=q-off;
  float ps=uPupilSize/0.6;
  float slit=length(pq/(vec2(0.034,0.225)*ps))+(n2-0.5)*0.5;
  float pupil=smoothstep(1.15,0.7,slit)*clamp(uPupilSize*1.8,0.0,1.0);
  vec3 col=uEyeColor*uIntensity*heat;
  col+=vec3(1.0,0.85,0.45)*pow(heat,3.0)*0.3*uIntensity/1.5;
  float halo=uGlowIntensity*exp(-re*re*5.0)*0.5;
  col+=uEyeColor*halo;
  col*=1.0-pupil;
  float cover=clamp(max(col.r,max(col.g,col.b)),0.0,1.0);
  vec3 outc=uBackgroundColor*(1.0-cover)+min(col,vec3(1.0));
  outc=mix(outc,uBackgroundColor*0.5,pupil*0.9);
  gl_FragColor=vec4(outc,1.0);
}`;

/** A burning eye of flame with a slit pupil that follows the cursor. */
export function WatchingEye({
  eyeColor = '#ff6f37',
  intensity = 1.5,
  pupilSize = 0.6,
  irisWidth = 0.25,
  glowIntensity = 0.35,
  scale = 0.8,
  noiseScale = 1,
  pupilFollow = 1,
  flameSpeed = 1,
  backgroundColor = '#000000',
  dpr = 2,
  className,
}: WatchingEyeProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ eyeColor, intensity, pupilSize, irisWidth, glowIntensity, scale, noiseScale, pupilFollow, flameSpeed, backgroundColor, dpr });

  useEffect(() => {
    latest.current = { eyeColor, intensity, pupilSize, irisWidth, glowIntensity, scale, noiseScale, pupilFollow, flameSpeed, backgroundColor, dpr };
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
      if (inside) {
        clicks.unshift([px, py, age]);
        clicks.length = Math.min(clicks.length, 4);
      }
    };
    const onLeave = () => {
      inside = false;
    };

    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: dpr,
      uniforms: (): Record<string, ShaderValue> => {
        const v = latest.current;
        const now = performance.now();
        const dt = still ? 0 : Math.min((now - last) / 1000, 0.1);
        last = now;
        if (!false) {
          time += dt * (v.flameSpeed);
          age += dt;
        }
        const follow = 1 - Math.exp(-dt * 4);
        mx += (px - mx) * follow;
        my += (py - my) * follow;
        hover += ((inside ? 1 : 0) - hover) * (1 - Math.exp(-dt * 4));
        const click = (i: number): [number, number, number] =>
          clicks[i] ? [clicks[i][0], clicks[i][1], age - clicks[i][2]] : [0, 0, 99];
        return {
          uT: time,
          uDpr: Math.min(window.devicePixelRatio || 1, dpr),
          uMouse: [mx, my],
          uHover: hover,
          uIntroT: age,
          uClick0: click(0),
          uClick1: click(1),
          uClick2: click(2),
          uClick3: click(3),
          uEyeColor: color(v.eyeColor),
          uIntensity: v.intensity,
          uPupilSize: v.pupilSize,
          uIrisWidth: v.irisWidth,
          uGlowIntensity: v.glowIntensity,
          uScale: v.scale,
          uNoiseScale: v.noiseScale,
          uPupilFollow: v.pupilFollow,
          uFlameSpeed: v.flameSpeed,
          uBackgroundColor: color(v.backgroundColor),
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
  }, [dpr]);

  return <canvas ref={canvas} aria-hidden data-slot="watching-eye" className={cn(cls.root, className)} />;
}
