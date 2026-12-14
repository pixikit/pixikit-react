'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './streak-rain.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type StreakRainProps = {
  /** A ready-made look; every prop you set yourself still wins over it. */
  preset?: 'snow' | 'starfall' | 'classic' | 'aurora' | 'ember' | 'hyperspace';
  /** Colours of the falling streaks, up to eight; each streak picks one. */
  colors?: string[];
  /** Colour of the soft light at the top, where the streaks come from. */
  backgroundColor?: string;
  /** How fast the streaks fall. */
  speed?: number;
  /** Layers of streaks, from 1 to 16; more layers fill the tunnel. */
  streakCount?: number;
  /** Thickness of the streaks. */
  streakWidth?: number;
  /** Length of the glowing tails. */
  streakLength?: number;
  /** How closely the streaks follow each other down the tunnel. */
  density?: number;
  /** How much the streaks flicker, from 0 to 1. */
  twinkle?: number;
  /** Overall brightness. */
  glow?: number;
  /** Brightness of the soft light at the top; 0 turns it off. */
  backgroundGlow?: number;
  /** How white-hot the leading tips burn, from 0 to 1. */
  headGlow?: number;
  /** Dims streaks deep in the tunnel so the near ones stand out. */
  depth?: number;
  /** Soft glow around the brightest tips. */
  bloom?: number;
  /** Field of view into the tunnel; higher values zoom further in. */
  zoom?: number;
  /** Opacity of the whole effect. */
  opacity?: number;
  /** The cursor bends the falling light like a lens and brightens the streaks near it. */
  mouseInteraction?: boolean;
  /** How much the cursor brightens nearby streaks. */
  mouseStrength?: number;
  /** Reach of the cursor light. */
  mouseRadius?: number;
  /** Time in seconds the cursor light takes to catch up; 0 follows instantly. */
  mouseDampening?: number;
  /** How strongly the cursor bends the streaks. */
  lens?: number;
  /** Holding the pointer down speeds the streaks into warp trails. */
  holdToWarp?: boolean;
  /** The light arrives at warp speed and slows to a steady fall. */
  intro?: boolean;
  /** Fades the edges into the page, from 0 to 1. */
  fade?: number;
  /** Draws the streaks as coloured light on a white background. */
  lightMode?: boolean;
  /** CSS mix-blend-mode applied to the canvas. */
  mixBlendMode?: CSSProperties['mixBlendMode'];
  /** Freezes the animation. */
  paused?: boolean;
  /** Highest device pixel ratio drawn. */
  dpr?: number;
  /** Lanes the streaks fall in on the first layer; more lanes mean thinner, closer columns. */
  columnCount?: number;
  /** Angle the whole tunnel is turned by, in degrees. */
  rotation?: number;
  /** Turns the tunnel round continuously. */
  enableRotation?: boolean;
  /** How fast the tunnel turns when rotation is on. */
  rotationSpeed?: number;
  /** Draws the dark look over a transparent canvas; off fills the gaps with black. */
  transparent?: boolean;
  /** Render resolution: low is the coarsest and fastest. */
  quality?: 'low' | 'medium' | 'high';
  /** Highest frame rate in frames per second; 0 leaves it uncapped. */
  maxFPS?: number;
  /** Stops drawing while the effect is scrolled out of view. */
  pauseWhenOffscreen?: boolean;
  /** Width as a number of pixels or any CSS length. Left out, it fills its container. */
  width?: number | string;
  /** Height as a number of pixels or any CSS length. Left out, it fills its container. */
  height?: number | string;
  /** Extra class names for the canvas. */
  className?: string;
  /** Inline styles for the canvas. */
  style?: CSSProperties;
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const cls = {
  root: 'pk-streak-rain',
};

const QUALITY = { low: 0.5, medium: 0.75, high: 1 };

const OPTIONS = {
  preset: ['snow', 'starfall', 'classic', 'aurora', 'ember', 'hyperspace'],
} as const;


const PRESETS: Record<string, Record<string, unknown>> = {
  snow: { colors: ['#ffffff'], backgroundColor: '#94a3b8', speed: 0.3, streakWidth: 0.8, twinkle: 0.3, backgroundGlow: 0.1, bloom: 0.35, headGlow: 0.6, depth: 0.5, streakLength: 1, zoom: 3 },
  starfall: { colors: ['#ffffff', '#c4d0ff', '#8b7bff'], backgroundColor: '#4630ff', speed: 0.5, streakWidth: 1, twinkle: 1, backgroundGlow: 0.18, bloom: 0.5 },
  classic: { colors: ['#a6c8ff', '#5227ff', '#ff9ffc'], backgroundColor: '#0a29ff', speed: 0.5, streakWidth: 1, twinkle: 1, backgroundGlow: 0.35, bloom: 0, headGlow: 0, depth: 0 },
  aurora: { colors: ['#ecfdf5', '#6ee7b7', '#22d3ee'], backgroundColor: '#0f9f8a', speed: 0.4, streakWidth: 1, twinkle: 1, backgroundGlow: 0.2, bloom: 0.5 },
  ember: { colors: ['#fff4e6', '#ffb067', '#ff5a36'], backgroundColor: '#ff4d1a', speed: 0.35, streakWidth: 1, twinkle: 0.6, bloom: 0.5 },
  hyperspace: { colors: ['#ffffff', '#bfdbfe', '#60a5fa'], backgroundColor: '#1d4ed8', speed: 1.2, twinkle: 1, bloom: 0.5, streakLength: 2.2, backgroundGlow: 0.22, zoom: 2.4 },
};

// a value left at its default follows the chosen preset
function withPreset<T extends { preset: string }>(raw: T): T {
  const next = PRESETS[raw.preset];
  if (!next || raw.preset === 'snow') return raw;
  const base = PRESETS['snow'];
  const out: Record<string, unknown> = { ...raw };
  for (const key in next) {
    if (String(out[key]).toLowerCase() === String(base[key]).toLowerCase()) out[key] = next[key];
  }
  return out as unknown as T;
}

const FRAGMENT = `uniform float uT;uniform float uDpr;uniform vec2 uMouse;uniform float uHover;uniform float uIntroT;
uniform vec3 uClick0;uniform vec3 uClick1;uniform vec3 uClick2;uniform vec3 uClick3;
uniform float uPreset;
uniform vec3 uColors0;uniform vec3 uColors1;uniform vec3 uColors2;uniform vec3 uColors3;uniform vec3 uColors4;uniform vec3 uColors5;uniform vec3 uColors6;uniform vec3 uColors7;uniform float uColorsN;
uniform vec3 uBackgroundColor;
uniform float uSpeed;
uniform float uStreakCount;
uniform float uStreakWidth;
uniform float uStreakLength;
uniform float uDensity;
uniform float uTwinkle;
uniform float uGlow;
uniform float uBackgroundGlow;
uniform float uHeadGlow;
uniform float uDepth;
uniform float uBloom;
uniform float uZoom;
uniform float uOpacity;
uniform float uMouseInteraction;
uniform float uMouseStrength;
uniform float uMouseRadius;
uniform float uMouseDampening;
uniform float uLens;
uniform float uHoldToWarp;
uniform float uIntro;
uniform float uFade;
uniform float uLightMode;uniform float uLanes;uniform float uRot;uniform float uSolid;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
uniform float uWarp;uniform float uRush;
float edgeFade(float f){vec2 s=gl_FragCoord.xy/uResolution;float e=min(min(s.x,1.0-s.x),min(s.y,1.0-s.y));return mix(1.0,smoothstep(0.0,0.42,e),f);}
vec3 pick(float h){
  float i=floor(h*uColorsN);
  return i<0.5?uColors0:i<1.5?uColors1:i<2.5?uColors2:i<3.5?uColors3:i<4.5?uColors4:i<5.5?uColors5:i<6.5?uColors6:uColors7;
}
void main(){
  vec2 fc=gl_FragCoord.xy;
  float asp=uResolution.x/uResolution.y;
  vec2 p=(fc-0.5*uResolution)/uResolution.y;
  vec2 m=(uMouse-0.5)*vec2(asp,1.0);
  vec2 dm=p-m;
  float md2=dot(dm,dm);
  float rad=max(uMouseRadius*0.6,0.02);
  float near=uHover*exp(-md2/(rad*rad));
  p+=dm*uLens*0.45*near;
  p=rot(uRot)*p;
  float z=3.0/uZoom;
  // d runs from the top of the tunnel down; the lanes fan out as they fall
  float d=clamp(0.5-p.y,-0.2,1.4);
  float fan=1.0+0.7*d*d;
  float u=p.x/fan*z;
  float pxu=uResolution.y*fan/z;
  float pxd=uResolution.y;
  float s=(d+0.6*d*d)*z;
  float tt=uT+uRush;
  float stretch=1.0+uWarp*2.5;
  vec3 acc=vec3(0.0);
  float count=clamp(floor(uStreakCount+0.5),1.0,16.0);
  for(int i=0;i<16;i++){
    float fi=float(i);
    if(fi>=count)break;
    float lanes=uLanes+fi*2.3;
    float lu=u*lanes+fi*0.37+17.0;
    float lane=floor(lu);
    float h1=hash(vec2(lane,fi*7.3+1.0));
    float h2=hash(vec2(lane+3.7,fi*3.1+2.0));
    float rate=0.55+0.9*h1;
    float w=s*uDensity*1.1-tt*rate-h2*9.0;
    float cell=floor(w);
    float f=w-cell;
    float h3=hash(vec2(cell+lane*1.3,fi+5.0));
    float alive=step(0.2,h3);
    float jit=(h2-0.5)*0.6;
    float dx=(lu-lane-0.5-jit)/lanes*pxu;
    float along=min(1.0-f,f)/(uDensity*1.1)/(1.0+1.2*d)/z*pxd;
    float wid=uStreakWidth*uDpr*(0.55+0.9*d);
    float len=clamp(uStreakLength*0.7*stretch,0.02,1.0);
    float tail=pow(smoothstep(1.0-len,1.0,f),2.2)*smoothstep(wid+0.8*uDpr,wid*0.3,abs(dx));
    float hr=wid*1.4;
    float headd=(dx*dx+along*along)/(hr*hr);
    float tip=exp(-headd);
    float halo=uBloom*0.35*exp(-headd/14.0);
    float tw=1.0-uTwinkle*(0.5+0.5*sin(uT*9.0*(0.5+h3)+h1*40.0))*0.8;
    float deep=mix(1.0,smoothstep(-0.1,1.0,d),clamp(uDepth*0.6,0.0,1.0));
    vec3 tint=pick(h3);
    acc+=(tint*(tail*0.75+halo)+mix(tint,vec3(1.0),uHeadGlow)*tip*1.3)*alive*tw*deep;
  }
  acc*=uGlow*(1.0+uMouseStrength*2.0*near);
  vec2 tp=vec2(p.x*0.7,0.5-p.y);
  float top=exp(-dot(tp,tp)*5.0);
  float ef=edgeFade(uFade);
  if(uLightMode>0.5){
    float a=clamp(max(acc.r,max(acc.g,acc.b)),0.0,1.0);
    vec3 inkc=mix(vec3(0.15),acc/max(max(acc.r,max(acc.g,acc.b)),0.001)*0.75,0.8);
    vec3 col=mix(vec3(1.0)-uBackgroundColor*uBackgroundGlow*top*0.6,inkc,a);
    gl_FragColor=vec4(col,1.0)*uOpacity*ef;
  }else{
    vec3 col=acc+uBackgroundColor*uBackgroundGlow*2.6*top;
    float a=clamp(max(col.r,max(col.g,col.b)),0.0,1.0);
    gl_FragColor=vec4(min(col,vec3(1.0)),mix(a,1.0,uSolid))*uOpacity*ef;
  }
}`;

const px = (v?: number | string) => (typeof v === 'string' && /^\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : v);

/** Streaks of light falling down a tunnel with bright tips and fading tails; the cursor bends and brightens them and holding the pointer warps them. */
export function StreakRain({
  preset = 'snow',
  colors = ['#ffffff'],
  backgroundColor = '#94a3b8',
  speed = 0.3,
  streakCount = 2,
  streakWidth = 0.8,
  streakLength = 1,
  density = 0.6,
  twinkle = 0.3,
  glow = 1,
  backgroundGlow = 0.1,
  headGlow = 0.6,
  depth = 0.5,
  bloom = 0.35,
  zoom = 3,
  opacity = 1,
  mouseInteraction = true,
  mouseStrength = 0.4,
  mouseRadius = 0.45,
  mouseDampening = 0.15,
  lens = 0.5,
  holdToWarp = true,
  intro = true,
  fade = 0,
  lightMode = false,
  mixBlendMode,
  paused = false,
  dpr = 2,
  columnCount = 22,
  rotation = 0,
  enableRotation = false,
  rotationSpeed = 1,
  transparent = true,
  quality = 'high',
  maxFPS = 0,
  pauseWhenOffscreen = true,
  width,
  height,
  className,
  style,
}: StreakRainProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ preset, colors, backgroundColor, speed, streakCount, streakWidth, streakLength, density, twinkle, glow, backgroundGlow, headGlow, depth, bloom, zoom, opacity, mouseInteraction, mouseStrength, mouseRadius, mouseDampening, lens, holdToWarp, intro, fade, lightMode, paused, dpr, columnCount, rotation, enableRotation, rotationSpeed, transparent, quality, maxFPS });

  useEffect(() => {
    latest.current = { preset, colors, backgroundColor, speed, streakCount, streakWidth, streakLength, density, twinkle, glow, backgroundGlow, headGlow, depth, bloom, zoom, opacity, mouseInteraction, mouseStrength, mouseRadius, mouseDampening, lens, holdToWarp, intro, fade, lightMode, paused, dpr, columnCount, rotation, enableRotation, rotationSpeed, transparent, quality, maxFPS };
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
    const palette = (key: string, values: string[]) => {
      const rgb = values.slice(0, 8).map(color);
      if (rgb.length === 0) rgb.push([1, 1, 1]);
      const count = rgb.length;
      while (rgb.length < 8) rgb.push(rgb[count - 1]);
      const out: Record<string, ShaderValue> = { [`${key}N`]: count };
      rgb.forEach((c, i) => {
        out[`${key}${i}`] = c;
      });
      return out;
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
    let spin = 0;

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

    let seenRaw: unknown = null;
    let resolved = latest.current;
    const read = () => {
      if (latest.current !== seenRaw) {
        seenRaw = latest.current;
        resolved = withPreset(latest.current);
      }
      return resolved;
    };

    const extra = { uWarp: 0, uRush: 0 };
    let prev = performance.now();
    let held = false;
    let born = 0;
    const press = () => {
      held = inside;
    };
    const release = () => {
      held = false;
    };
    window.addEventListener('pointerdown', press, { passive: true });
    window.addEventListener('pointerup', release, { passive: true });
    window.addEventListener('pointercancel', release, { passive: true });
    // holding the pointer and the first second both push the fall ahead
    const tick = () => {
      const v = read();
      const now = performance.now();
      const dt = still ? 0 : Math.min((now - prev) / 1000, 0.1);
      prev = now;
      if (v.paused) return;
      born += dt;
      const target = v.holdToWarp && held ? 1 : 0;
      extra.uWarp += (target - extra.uWarp) * (1 - Math.exp(-dt * 4));
      const arrive = v.intro && !still ? Math.exp(-born * 1.8) : 0;
      extra.uRush += dt * v.speed * (extra.uWarp * 5 + arrive * 9);
      extra.uWarp = Math.max(extra.uWarp, 0);
    };
    const dispose = () => {
      window.removeEventListener('pointerdown', press);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
    };

    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: () => dpr * QUALITY[latest.current.quality ?? 'high'],
      maxFps: () => latest.current.maxFPS ?? 0,
      pauseOffscreen: pauseWhenOffscreen,
      uniforms: (): Record<string, ShaderValue> => {
        const v = read();
        const now = performance.now();
        const dt = still ? 0 : Math.min((now - last) / 1000, 0.1);
        last = now;
        if (!v.paused) {
          time += dt * (v.speed);
          age += dt;
          if (v.enableRotation) spin += dt * v.rotationSpeed * 0.35;
        }
        const follow = 1 - Math.exp(-dt * (v.mouseDampening > 0 ? 1 / v.mouseDampening : 1000));
        mx += (px - mx) * follow;
        my += (py - my) * follow;
        hover += ((v.mouseInteraction && inside ? 1 : 0) - hover) * (1 - Math.exp(-dt * 4));
        tick();
        const click = (i: number): [number, number, number] =>
          clicks[i] ? [clicks[i][0], clicks[i][1], age - clicks[i][2]] : [0, 0, 99];
        return {
          uT: time,
          uDpr: Math.min(window.devicePixelRatio || 1, dpr * QUALITY[v.quality ?? 'high']),
          uLanes: v.columnCount,
          uRot: (v.rotation * Math.PI) / 180 + spin,
          uSolid: v.transparent ? 0 : 1,
          uMouse: [mx, my],
          uHover: hover,
          uIntroT: v.intro ? age : 99,
          uClick0: click(0),
          uClick1: click(1),
          uClick2: click(2),
          uClick3: click(3),
          ...extra,
          uPreset: OPTIONS.preset.indexOf(v.preset),
          ...palette('uColors', v.colors),
          uBackgroundColor: color(v.backgroundColor),
          uSpeed: v.speed,
          uStreakCount: v.streakCount,
          uStreakWidth: v.streakWidth,
          uStreakLength: v.streakLength,
          uDensity: v.density,
          uTwinkle: v.twinkle,
          uGlow: v.glow,
          uBackgroundGlow: v.backgroundGlow,
          uHeadGlow: v.headGlow,
          uDepth: v.depth,
          uBloom: v.bloom,
          uZoom: v.zoom,
          uOpacity: v.opacity,
          uMouseInteraction: v.mouseInteraction ? 1 : 0,
          uMouseStrength: v.mouseStrength,
          uMouseRadius: v.mouseRadius,
          uMouseDampening: v.mouseDampening,
          uLens: v.lens,
          uHoldToWarp: v.holdToWarp ? 1 : 0,
          uIntro: v.intro ? 1 : 0,
          uFade: v.fade,
          uLightMode: v.lightMode ? 1 : 0,
        };
      },
    });
    window.addEventListener('pointermove', local, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      stop();
      dispose();
      window.removeEventListener('pointermove', local);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [dpr, pauseWhenOffscreen]);

  return <canvas ref={canvas} aria-hidden data-slot="streak-rain" className={cn(cls.root, className)} style={{ mixBlendMode, width: px(width), height: px(height), ...style }} />;
}
