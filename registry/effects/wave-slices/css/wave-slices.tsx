'use client';

import { useEffect, useRef } from 'react';
import './wave-slices.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type WaveSlicesProps = {
  /** A ready-made look; every prop you set yourself still wins over it. */
  preset?: 'prism' | 'neon' | 'ember' | 'aurora' | 'ion' | 'signal';
  /** First colour of the light. */
  color1?: string;
  /** Second colour of the light. */
  color2?: string;
  /** Third colour of the light. */
  color3?: string;
  /** Number of waves of light, from 1 to 6. */
  ribbons?: number;
  /** Distance between the bars in the middle of the view, in px. */
  spacing?: number;
  /** Width of each bar, as a share of the spacing. */
  barWidth?: number;
  /** Height of each wave, as a fraction of the view height. */
  ribbonHeight?: number;
  /** Vertical distance between the waves, as a fraction of the view height. */
  spread?: number;
  /** How far the waves rise and fall, as a fraction of the view height. */
  amplitude?: number;
  /** How many waves fit across the view. */
  frequency?: number;
  /** Animation speed; negative values reverse the waves. */
  speed?: number;
  /** How much the strip of bars turns away from you, from 0 to 1. */
  perspective?: number;
  /** How much the strip bends in depth, from 0 to 1. */
  curve?: number;
  /** Depth of field: bars away from the focus soften, and the focus follows the cursor. */
  blur?: number;
  /** Strength of the soft light around each bar. */
  glow?: number;
  /** Overall brightness; where waves overlap, the light burns to white. */
  brightness?: number;
  /** Vertical position of the waves, from 0 at the top to 1 at the bottom. */
  position?: number;
  /** Rotation of the whole effect in degrees. */
  rotation?: number;
  /** Cuts the bars into segments like an LED display; 0 keeps them solid. */
  slices?: number;
  /** Strength of the film grain. */
  grain?: number;
  /** Pulls the focus to the bars under the cursor and lights them up. */
  mouseInteraction?: boolean;
  /** Grows the bars in across the view on mount. */
  intro?: boolean;
  /** Fades the edges into the page, from 0 to 1. */
  fade?: number;
  /** Opacity of the whole effect. */
  opacity?: number;
  /** Draws the bars as coloured ink for light backgrounds. */
  lightMode?: boolean;
  /** Freezes the animation. */
  paused?: boolean;
  /** Highest device pixel ratio drawn. */
  dpr?: number;
  /** Extra class names for the canvas. */
  className?: string;
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const cls = {
  root: 'pk-wave-slices',
};

const OPTIONS = {
  preset: ['prism', 'neon', 'ember', 'aurora', 'ion', 'signal'],
} as const;


const PRESETS: Record<string, Record<string, unknown>> = {
  prism: { color1: '#ffd9a8', color2: '#ff5fa2', color3: '#5b8cff', ribbons: 3, spread: 0.1, blur: 0.6, spacing: 28, barWidth: 0.5, slices: 0 },
  neon: { color1: '#8fe9ff', color2: '#ff6fae', color3: '#6a5cff' },
  ember: { color1: '#ffc46b', color2: '#ff6a3d', color3: '#ff2d55' },
  aurora: { color1: '#6dffc7', color2: '#4dc3ff', color3: '#5468ff', ribbons: 4, spread: 0.08 },
  ion: { color1: '#ffffff', color2: '#7fa7ff', color3: '#3d5afe', blur: 0.9 },
  signal: { blur: 0.3, spacing: 30, barWidth: 0.6, slices: 6 },
};

// a value left at its default follows the chosen preset
function withPreset<T extends { preset: string }>(raw: T): T {
  const next = PRESETS[raw.preset];
  if (!next || raw.preset === 'prism') return raw;
  const base = PRESETS['prism'];
  const out: Record<string, unknown> = { ...raw };
  for (const key in next) {
    if (String(out[key]).toLowerCase() === String(base[key]).toLowerCase()) out[key] = next[key];
  }
  return out as unknown as T;
}

const FRAGMENT = `uniform float uT;uniform float uDpr;uniform vec2 uMouse;uniform float uHover;uniform float uIntroT;
uniform vec3 uClick0;uniform vec3 uClick1;uniform vec3 uClick2;uniform vec3 uClick3;
uniform float uPreset;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform vec3 uColor3;
uniform float uRibbons;
uniform float uSpacing;
uniform float uBarWidth;
uniform float uRibbonHeight;
uniform float uSpread;
uniform float uAmplitude;
uniform float uFrequency;
uniform float uSpeed;
uniform float uPerspective;
uniform float uCurve;
uniform float uBlur;
uniform float uGlow;
uniform float uBrightness;
uniform float uPosition;
uniform float uRotation;
uniform float uSlices;
uniform float uGrain;
uniform float uMouseInteraction;
uniform float uIntro;
uniform float uFade;
uniform float uOpacity;
uniform float uLightMode;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
float edgeFade(float f){vec2 s=gl_FragCoord.xy/uResolution;float e=min(min(s.x,1.0-s.x),min(s.y,1.0-s.y));return mix(1.0,smoothstep(0.0,0.42,e),f);}
float depthAt(float xn){return uPerspective*1.5*xn+uCurve*2.4*(xn*xn-0.08);}
vec3 tint(float k){return k<0.5?mix(uColor1,uColor2,k*2.0):mix(uColor2,uColor3,k*2.0-1.0);}
void main(){
  vec2 res=uResolution;
  vec2 p=rot(radians(uRotation))*(gl_FragCoord.xy-0.5*res);
  float W=res.x;
  float xn=p.x/W;
  float sp=uSpacing*uDpr;
  float u=(W/sp)*(xn+uPerspective*0.75*xn*xn+uCurve*0.8*(xn*xn*xn-0.08*xn));
  float id=floor(u+0.5);
  float f=u-id;
  // screen x of this bar's centre, for the wave phase and depth
  float xb=clamp(xn+(-f)*sp/W,-0.7,0.7);
  float z=depthAt(xb);
  float mxn=mix(0.0,uMouse.x-0.5,uHover);
  float zf=depthAt(mxn);
  float dz=abs(z-zf);
  float sc=1.0/(1.0+0.45*z);
  float bl=uBlur*dz*0.75;
  float aa=uDpr/sp;
  float hw=uBarWidth*0.5;
  float bar=smoothstep(hw+aa+bl,hw-aa-bl*0.6,abs(f));
  float halo=uGlow*0.22*exp(-abs(f)*(5.0+2.0/(0.2+bl)))*(1.0+bl*3.0);
  float yn=p.y/res.y;
  float t=uT;
  float grow=uIntro>0.5?smoothstep(0.0,1.0,uIntroT*1.6-abs(xb)*1.4-hash(vec2(id,3.0))*0.25):1.0;
  vec3 col=vec3(0.0);
  float cov=0.0;
  float n=clamp(floor(uRibbons+0.5),1.0,6.0);
  float base=0.5-uPosition;
  float lift=uHover*0.25*exp(-pow((xb-mxn)*7.0,2.0));
  for(int i=0;i<6;i++){
    float fi=float(i);
    if(fi>=n)break;
    float k=n>1.5?fi/(n-1.0):0.5;
    float cy=base+(k-0.5)*uSpread*(n-1.0)+uAmplitude*1.25*sin(6.2832*uFrequency*xb*(0.85+0.3*fi)+fi*2.4+t*(0.9+0.27*fi));
    float hh=0.36*uRibbonHeight*sc*grow;
    float soft=0.004+bl*0.06+0.004*uGlow;
    float dy=abs(yn-cy);
    float body=smoothstep(hh+soft,hh-soft,dy);
    float seg=1.0;
    if(uSlices>0.5){float s=fract((yn-cy+hh)/(2.0*hh)*uSlices);seg=smoothstep(0.0,0.08+bl*0.3,s)*smoothstep(1.0,0.86-bl*0.3,s);}
    float glowv=exp(-max(dy-hh,0.0)*(70.0-22.0*min(uGlow,2.0)))*0.5*uGlow;
    float m=(bar*body*seg+halo*body+bar*glowv*0.45)*(1.0+lift);
    col+=tint(k)*m;
    cov=max(cov,m);
  }
  col*=uBrightness*0.6;
  col=mix(col,vec3(dot(col,vec3(0.33))),-0.15);
  float g=(hash(gl_FragCoord.xy+fract(uTime)*53.0)-0.5)*uGrain;
  float fd=uOpacity*edgeFade(uFade);
  if(uLightMode>0.5){
    float a=clamp(cov,0.0,1.0);
    vec3 ink=clamp(col/max(max(col.r,max(col.g,col.b)),0.35),0.0,1.0)*0.92;
    gl_FragColor=vec4((ink+g)*a*fd,a*fd);
  }else{
    col+=g*(0.4+col);
    col=clamp(col,0.0,1.0);
    float a=clamp(max(col.r,max(col.g,col.b)),0.0,1.0);
    gl_FragColor=vec4(col*fd,a*fd);
  }
}`;

/** Waves of coloured light cut into upright bars that turn away in depth, soften out of focus and burn to white where they overlap. */
export function WaveSlices({
  preset = 'prism',
  color1 = '#ffd9a8',
  color2 = '#ff5fa2',
  color3 = '#5b8cff',
  ribbons = 3,
  spacing = 28,
  barWidth = 0.5,
  ribbonHeight = 0.26,
  spread = 0.1,
  amplitude = 0.1,
  frequency = 1,
  speed = 1,
  perspective = 0.45,
  curve = 0.5,
  blur = 0.6,
  glow = 1,
  brightness = 1.25,
  position = 0.78,
  rotation = 0,
  slices = 0,
  grain = 0.08,
  mouseInteraction = true,
  intro = true,
  fade = 0,
  opacity = 1,
  lightMode = false,
  paused = false,
  dpr = 2,
  className,
}: WaveSlicesProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ preset, color1, color2, color3, ribbons, spacing, barWidth, ribbonHeight, spread, amplitude, frequency, speed, perspective, curve, blur, glow, brightness, position, rotation, slices, grain, mouseInteraction, intro, fade, opacity, lightMode, paused, dpr });

  useEffect(() => {
    latest.current = { preset, color1, color2, color3, ribbons, spacing, barWidth, ribbonHeight, spread, amplitude, frequency, speed, perspective, curve, blur, glow, brightness, position, rotation, slices, grain, mouseInteraction, intro, fade, opacity, lightMode, paused, dpr };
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
        const follow = 1 - Math.exp(-dt * 5);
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
          uColor1: color(v.color1),
          uColor2: color(v.color2),
          uColor3: color(v.color3),
          uRibbons: v.ribbons,
          uSpacing: v.spacing,
          uBarWidth: v.barWidth,
          uRibbonHeight: v.ribbonHeight,
          uSpread: v.spread,
          uAmplitude: v.amplitude,
          uFrequency: v.frequency,
          uSpeed: v.speed,
          uPerspective: v.perspective,
          uCurve: v.curve,
          uBlur: v.blur,
          uGlow: v.glow,
          uBrightness: v.brightness,
          uPosition: v.position,
          uRotation: v.rotation,
          uSlices: v.slices,
          uGrain: v.grain,
          uMouseInteraction: v.mouseInteraction ? 1 : 0,
          uIntro: v.intro ? 1 : 0,
          uFade: v.fade,
          uOpacity: v.opacity,
          uLightMode: v.lightMode ? 1 : 0,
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

  return <canvas ref={canvas} aria-hidden data-slot="wave-slices" className={cn(cls.root, className)} />;
}
