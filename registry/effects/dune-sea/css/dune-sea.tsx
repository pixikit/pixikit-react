'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './dune-sea.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type DuneSeaProps = {
  /** A ready-made look; every prop you set yourself still wins over it. */
  preset?: 'dusk' | 'ocean' | 'dune' | 'silk' | 'aurora';
  /** Haze the waves fade into toward the horizon, and the tint of their shadows. */
  horizonColor?: string;
  /** Main colour of the wave bodies. */
  waveColor?: string;
  /** Colour of the crests and the light they catch. */
  crestColor?: string;
  /** Fills the canvas behind the waves; transparent lets the page show through. */
  backgroundColor?: string;
  /** Draws the waves as soft coloured ink for light pages. */
  lightMode?: boolean;
  /** How fast the waves roll in. */
  speed?: number;
  /** Height of the waves. */
  amplitude?: number;
  /** How many waves fit in view; higher is choppier. */
  waveScale?: number;
  /** Balance between the long rolling waves and the shorter cross waves. */
  waveRatio?: number;
  /** How much the long waves bend and meander. */
  swell?: number;
  /** How much the cross waves wander. */
  turbulence?: number;
  /** Camera angle in degrees, from looking down to facing the horizon. */
  tilt?: number;
  /** Field of view; higher zooms in. */
  zoom?: number;
  /** Water level; higher brings the waves closer. */
  height?: number;
  /** How far you can see before the waves fade out. */
  fogDepth?: number;
  /** Depth of the light and shadow on the waves; 0 gives flat gradient waves. */
  relief?: number;
  /** Direction the light comes from in degrees; 0 lights the waves from behind you, 180 from the horizon. */
  lightAngle?: number;
  /** Strength of a soft highlight on the crests. */
  sheen?: number;
  /** Overall brightness. */
  brightness?: number;
  /** Opacity of the whole effect. */
  opacity?: number;
  /** Film grain on the waves, up to 0.5; 0 turns it off. */
  grain?: number;
  /** Rendering precision; lower is faster on weak devices. */
  quality?: 'low' | 'medium' | 'high';
  /** Starts from calm water and lets the waves rise from the horizon toward you. */
  intro?: boolean;
  /** The light follows the cursor across the waves and the view turns gently toward it. */
  mouseInteraction?: boolean;
  /** How far the view turns toward the cursor. */
  parallaxStrength?: number;
  /** How far the light turns to follow the cursor. */
  mouseStrength?: number;
  /** Clicking sends a swell rolling in from that point. */
  swellOnClick?: boolean;
  /** Freezes the waves. */
  paused?: boolean;
  /** Highest device pixel ratio drawn. */
  dpr?: number;
  /** Extra class names for the canvas. */
  className?: string;
  /** Inline styles for the canvas. */
  style?: CSSProperties;
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const cls = {
  root: 'pk-dune-sea',
};

const OPTIONS = {
  preset: ['dusk', 'ocean', 'dune', 'silk', 'aurora'],
  quality: ['low', 'medium', 'high'],
} as const;


const PRESETS: Record<string, Record<string, unknown>> = {
  dusk: { horizonColor: '#5227FF', waveColor: '#FF9FFC', crestColor: '#FFFFFF', speed: 0.4, amplitude: 2.5, waveScale: 0.6, swell: 35, turbulence: 20, lightAngle: 120, waveRatio: 0.9, fogDepth: 15 },
  ocean: { horizonColor: '#1e3a8a', waveColor: '#38bdf8', crestColor: '#e0f2fe', speed: 0.5, amplitude: 1.8, waveScale: 0.9, swell: 25, turbulence: 28, lightAngle: 150 },
  dune: { horizonColor: '#7c2d12', waveColor: '#fb923c', crestColor: '#fef3c7', speed: 0.2, amplitude: 3.2, waveScale: 0.45, swell: 40, turbulence: 12, lightAngle: 60, waveRatio: 0.6 },
  silk: { horizonColor: '#27272a', waveColor: '#a1a1aa', crestColor: '#ffffff', speed: 0.25, amplitude: 2.2, waveScale: 0.5, swell: 30, turbulence: 16, lightAngle: 130 },
  aurora: { horizonColor: '#064e3b', waveColor: '#34d399', crestColor: '#d1fae5', speed: 0.35, amplitude: 2.6, waveScale: 0.7, swell: 38, turbulence: 24, lightAngle: 170, fogDepth: 12 },
};

// a value left at its default follows the chosen preset
function withPreset<T extends { preset: string }>(raw: T): T {
  const next = PRESETS[raw.preset];
  if (!next || raw.preset === 'dusk') return raw;
  const base = PRESETS['dusk'];
  const out: Record<string, unknown> = { ...raw };
  for (const key in next) {
    if (String(out[key]).toLowerCase() === String(base[key]).toLowerCase()) out[key] = next[key];
  }
  return out as unknown as T;
}

const FRAGMENT = `uniform float uT;uniform float uDpr;uniform vec2 uMouse;uniform float uHover;uniform float uIntroT;
uniform vec3 uClick0;uniform vec3 uClick1;uniform vec3 uClick2;uniform vec3 uClick3;
uniform float uBackgroundColorA;
uniform float uPreset;
uniform vec3 uHorizonColor;
uniform vec3 uWaveColor;
uniform vec3 uCrestColor;
uniform vec3 uBackgroundColor;
uniform float uLightMode;
uniform float uSpeed;
uniform float uAmplitude;
uniform float uWaveScale;
uniform float uWaveRatio;
uniform float uSwell;
uniform float uTurbulence;
uniform float uTilt;
uniform float uZoom;
uniform float uHeight;
uniform float uFogDepth;
uniform float uRelief;
uniform float uLightAngle;
uniform float uSheen;
uniform float uBrightness;
uniform float uOpacity;
uniform float uGrain;
uniform float uQuality;
uniform float uIntro;
uniform float uMouseInteraction;
uniform float uParallaxStrength;
uniform float uMouseStrength;
uniform float uSwellOnClick;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
float edgeFade(float f){vec2 s=gl_FragCoord.xy/uResolution;float e=min(min(s.x,1.0-s.x),min(s.y,1.0-s.y));return mix(1.0,smoothstep(0.0,0.42,e),f);}
vec3 gRo;vec3 gF;vec3 gR;vec3 gU;float gFov;vec2 gC0;vec2 gC1;
vec2 ground(vec2 uv){vec3 rd=normalize(gF+uv.x*gFov*gR+uv.y*gFov*gU);float t=-gRo.y/min(rd.y,-0.001);return gRo.xz+rd.xz*t;}
float H(vec2 p){
  float t=uT*2.2;
  float k=uWaveScale*0.62;
  float bend=uSwell*0.03;
  float wan=uTurbulence*0.08;
  float lw=sin(p.y*k*1.0+t+wan*0.3*sin(p.x*k*1.3+p.y*k*0.4-t*0.23)+bend*sin(p.x*k*0.55+t*0.31)+0.6*bend*sin(p.x*k*0.21-t*0.17))
          +0.35*sin(p.y*k*2.3+t*1.4+bend*0.8*sin(p.x*k*0.8-t*0.2)+1.7);
  float cw=sin(p.x*k*1.6+wan*sin(p.y*k*0.9+t*0.4)+t*0.35)*0.6+0.4*sin((p.x*0.8+p.y*0.6)*k*2.3+wan*0.7*sin(p.x*k*0.5-t*0.3)-t*0.6);
  float r=uWaveRatio;
  float h=(lw*(2.0-r)*0.5+cw*r*0.5)*uAmplitude*0.62;
  float calm=uIntro>0.5?smoothstep(0.0,1.0,uIntroT*0.9-max(26.0-p.y,0.0)*0.03):1.0;
  h*=calm;
  if(uClick0.z<12.0){float x=(length(p-gC0)-uClick0.z*5.0)/2.2;h+=uAmplitude*0.36*exp(-x*x)*exp(-uClick0.z*0.35);}
  if(uClick1.z<12.0){float x=(length(p-gC1)-uClick1.z*5.0)/2.2;h+=uAmplitude*0.36*exp(-x*x)*exp(-uClick1.z*0.35);}
  return h;
}
void main(){
  vec2 uv=(gl_FragCoord.xy-0.5*uResolution)/uResolution.y;
  vec2 mo=(uMouse-0.5)*uHover;
  float a=radians(uTilt)-mo.y*0.08*uParallaxStrength;
  float camH=10.5-uHeight*0.75;
  gRo=vec3(0.0,camH,0.0);
  gF=normalize(vec3(sin(mo.x*0.22*uParallaxStrength),-cos(a),sin(a)));
  gR=normalize(cross(vec3(0.0,1.0,0.0),gF));
  gU=cross(gF,gR);
  gFov=0.95/uZoom;
  gC0=ground((uClick0.xy-0.5)*vec2(uResolution.x/uResolution.y,1.0));
  gC1=ground((uClick1.xy-0.5)*vec2(uResolution.x/uResolution.y,1.0));
  vec3 rd=normalize(gF+uv.x*gFov*gR+uv.y*gFov*gU);
  float steps=uQuality<0.5?24.0:uQuality<1.5?40.0:64.0;
  float far=uFogDepth*2.6+6.0;
  float t=0.5;
  bool hit=false;
  for(int i=0;i<64;i++){
    if(float(i)>=steps)break;
    vec3 p=gRo+rd*t;
    float d=p.y-H(p.xz);
    if(d<0.006*t){hit=true;break;}
    t+=d*0.5+0.01*t;
    if(t>far)break;
  }
  vec3 bg=uBackgroundColor;
  float ba=uBackgroundColorA;
  vec3 col=vec3(0.0);
  float al=0.0;
  if(hit){
    vec3 p=gRo+rd*t;
    float e=0.05+0.004*t;
    float h0=H(p.xz);
    vec3 n=normalize(vec3(h0-H(p.xz+vec2(e,0.0)),e,h0-H(p.xz+vec2(0.0,e))));
    float la=radians(uLightAngle)+mo.x*2.2*uMouseStrength;
    vec3 L=normalize(vec3(sin(la),0.75+mo.y*0.5*uMouseStrength,-cos(la)));
    float dif=smoothstep(-0.25,0.85,dot(n,L));
    float hn=clamp(h0/(uAmplitude*0.62+0.001)*0.5+0.5,0.0,1.0);
    float shade=mix(0.6+0.4*hn,dif,uRelief);
    vec3 body=mix(mix(uHorizonColor*0.75,uWaveColor,0.18),mix(uWaveColor,uHorizonColor,0.3),smoothstep(0.1,0.8,shade));
    body=mix(body,uCrestColor,smoothstep(0.8,1.0,shade)*0.28*(0.4+0.6*uRelief));
    body+=uCrestColor*uSheen*pow(max(dot(n,normalize(L-rd)),0.0),18.0)*0.6;
    float dist=length(p.xz);
    float fog=smoothstep(uFogDepth*0.25,uFogDepth*1.55,dist);
    col=mix(body,uHorizonColor*0.42,fog*0.9)*uBrightness;
    al=1.0-smoothstep(uFogDepth*0.9,uFogDepth*1.9,dist);
    if(uLightMode>0.5){col=mix(vec3(1.0),col,0.55)+0.08;}
    col+=(hash(gl_FragCoord.xy+fract(uTime)*37.0)-0.5)*uGrain*0.3;
  }
  al*=uOpacity;
  vec3 outc=clamp(col,0.0,1.0)*al+bg*ba*(1.0-al);
  gl_FragColor=vec4(outc,al+ba*(1.0-al));
}`;

/** A sea of soft gradient waves rolling in from a hazy horizon, lit from one side, that turns gently toward the cursor. */
export function DuneSea({
  preset = 'dusk',
  horizonColor = '#5227FF',
  waveColor = '#FF9FFC',
  crestColor = '#FFFFFF',
  backgroundColor = 'transparent',
  lightMode = false,
  speed = 0.4,
  amplitude = 2.5,
  waveScale = 0.6,
  waveRatio = 0.9,
  swell = 35,
  turbulence = 20,
  tilt = 64,
  zoom = 1,
  height = 5.5,
  fogDepth = 15,
  relief = 1,
  lightAngle = 120,
  sheen = 0,
  brightness = 1,
  opacity = 1,
  grain = 0.2,
  quality = 'medium',
  intro = true,
  mouseInteraction = true,
  parallaxStrength = 0.5,
  mouseStrength = 0.6,
  swellOnClick = true,
  paused = false,
  dpr = 2,
  className,
  style,
}: DuneSeaProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ preset, horizonColor, waveColor, crestColor, backgroundColor, lightMode, speed, amplitude, waveScale, waveRatio, swell, turbulence, tilt, zoom, height, fogDepth, relief, lightAngle, sheen, brightness, opacity, grain, quality, intro, mouseInteraction, parallaxStrength, mouseStrength, swellOnClick, paused, dpr });

  useEffect(() => {
    latest.current = { preset, horizonColor, waveColor, crestColor, backgroundColor, lightMode, speed, amplitude, waveScale, waveRatio, swell, turbulence, tilt, zoom, height, fogDepth, relief, lightAngle, sheen, brightness, opacity, grain, quality, intro, mouseInteraction, parallaxStrength, mouseStrength, swellOnClick, paused, dpr };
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
      if (latest.current.swellOnClick && inside) {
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
      maxDpr: dpr,
      uniforms: (): Record<string, ShaderValue> => {
        const v = read();
        const now = performance.now();
        const dt = still ? 0 : Math.min((now - last) / 1000, 0.1);
        last = now;
        if (!v.paused) {
          time += dt * (v.speed);
          age += dt;
        }
        const follow = 1 - Math.exp(-dt * 4);
        mx += (px - mx) * follow;
        my += (py - my) * follow;
        hover += ((v.mouseInteraction && inside ? 1 : 0) - hover) * (1 - Math.exp(-dt * 5));
        const click = (i: number): [number, number, number] =>
          clicks[i] ? [clicks[i][0], clicks[i][1], age - clicks[i][2]] : [0, 0, 99];
        return {
          uT: time,
          uDpr: Math.min(window.devicePixelRatio || 1, dpr),
          uMouse: [mx, my],
          uHover: hover,
          uIntroT: v.intro ? age : 99,
          uClick0: click(0),
          uClick1: click(1),
          uClick2: click(2),
          uClick3: click(3),
          uPreset: OPTIONS.preset.indexOf(v.preset),
          uHorizonColor: color(v.horizonColor),
          uWaveColor: color(v.waveColor),
          uCrestColor: color(v.crestColor),
          uBackgroundColor: color(v.backgroundColor),
          uBackgroundColorA: v.backgroundColor === 'transparent' ? 0 : 1,
          uLightMode: v.lightMode ? 1 : 0,
          uSpeed: v.speed,
          uAmplitude: v.amplitude,
          uWaveScale: v.waveScale,
          uWaveRatio: v.waveRatio,
          uSwell: v.swell,
          uTurbulence: v.turbulence,
          uTilt: v.tilt,
          uZoom: v.zoom,
          uHeight: v.height,
          uFogDepth: v.fogDepth,
          uRelief: v.relief,
          uLightAngle: v.lightAngle,
          uSheen: v.sheen,
          uBrightness: v.brightness,
          uOpacity: v.opacity,
          uGrain: v.grain,
          uQuality: OPTIONS.quality.indexOf(v.quality),
          uIntro: v.intro ? 1 : 0,
          uMouseInteraction: v.mouseInteraction ? 1 : 0,
          uParallaxStrength: v.parallaxStrength,
          uMouseStrength: v.mouseStrength,
          uSwellOnClick: v.swellOnClick ? 1 : 0,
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

  return <canvas ref={canvas} aria-hidden data-slot="dune-sea" className={cn(cls.root, className)} style={style} />;
}
