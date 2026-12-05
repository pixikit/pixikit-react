'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './scan-beam.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type ScanBeamProps = {
  /** A ready-made look; every prop you set yourself still wins over it. */
  preset?: 'scanner' | 'phosphor' | 'ember' | 'ice' | 'mono' | 'dense' | 'storm' | 'calm';
  /** Colour of the resting lines. */
  color1?: string;
  /** Colour the lines take as the scan lights them. */
  color2?: string;
  /** Colour of the hot scan head. */
  color3?: string;
  /** How fast the wave moves through the lines. */
  speed?: number;
  /** How fast the scan travels across. */
  sweepSpeed?: number;
  /** Distance between one scan and the next; larger values leave longer dark gaps. */
  sweepWidth?: number;
  /** Length of the afterglow the scan leaves behind, from 0 to 1. */
  trail?: number;
  /** Runs the scan in the opposite direction. */
  reverse?: boolean;
  /** Zooms the whole pattern in or out. */
  scale?: number;
  /** How many waves fit across the field. */
  frequency?: number;
  /** How tall the waves are; 0 keeps the lines straight. */
  ripple?: number;
  /** How many lines fill the field. */
  bandDensity?: number;
  /** Width of the resting lines in pixels; lit lines get thicker. */
  lineWidth?: number;
  /** Soft glow around the lit lines. */
  glow?: number;
  /** Direction the scan travels in; the lines run across it. */
  scanDirection?: 'vertical' | 'horizontal' | 'diagonal';
  /** Fine colour fringes on the edges of lit lines, from 0 to 1. */
  colorSpread?: number;
  /** Overall brightness of the lines. */
  brightness?: number;
  /** Fades the lines out toward the edges, from 0 to 1. */
  vignette?: number;
  /** Turns on fine horizontal scanlines across the field. */
  scanline?: boolean;
  /** How dark the scanlines are, from 0 to 1. */
  scanlineIntensity?: number;
  /** Adds a little film grain. */
  grain?: boolean;
  /** Strength of the grain. */
  grainIntensity?: number;
  /** Overall opacity of the effect. */
  opacity?: number;
  /** The lines bend around the cursor and light up near it. */
  mouseInteraction?: boolean;
  /** Lines part around the cursor, or pinch in toward it. */
  mouseMode?: 'repel' | 'attract';
  /** Size of the area around the cursor. */
  mouseRadius?: number;
  /** How strongly the cursor bends the lines. */
  mouseStrength?: number;
  /** Clicking sends a ring of light rippling out through the lines. */
  clickEffect?: 'ping' | 'none';
  /** The lines power on with a first scan on mount. */
  intro?: boolean;
  /** Draws the lines as ink for light backgrounds. */
  lightMode?: boolean;
  /** Highest device pixel ratio drawn. */
  dpr?: number;
  /** Extra class names for the canvas. */
  className?: string;
  /** Inline styles for the canvas. */
  style?: CSSProperties;
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const cls = {
  root: 'pk-scan-beam',
};

const OPTIONS = {
  preset: ['scanner', 'phosphor', 'ember', 'ice', 'mono', 'dense', 'storm', 'calm'],
  scanDirection: ['vertical', 'horizontal', 'diagonal'],
  mouseMode: ['repel', 'attract'],
  clickEffect: ['ping', 'none'],
} as const;


const PRESETS: Record<string, Record<string, unknown>> = {
  scanner: { trail: 0.5, ripple: 0.22, colorSpread: 0.7, color1: '#5227ff', color2: '#ff9ffc', color3: '#ffffff', speed: 0.5, sweepSpeed: 0.25, scanDirection: 'vertical', frequency: 2, bandDensity: 11, lineWidth: 1.2, glow: 0.6, sweepWidth: 1.6 },
  phosphor: { trail: 0.9, ripple: 0.14, colorSpread: 0.2, color1: '#14532d', color2: '#4ade80', color3: '#ecfccb' },
  ember: { speed: 0.7, ripple: 0.32, color1: '#7c2d12', color2: '#fb923c', color3: '#fff7ed' },
  ice: { sweepSpeed: 0.3, scanDirection: 'diagonal', color1: '#1e3a8a', color2: '#60a5fa', color3: '#ffffff' },
  mono: { colorSpread: 0, color1: '#3f3f46', color2: '#d4d4d8', color3: '#ffffff' },
  dense: { frequency: 1.6, ripple: 0.14, bandDensity: 26, lineWidth: 0.8, glow: 0.4 },
  storm: { speed: 1.2, sweepSpeed: 0.6, sweepWidth: 1, frequency: 3, ripple: 0.6, colorSpread: 0.9 },
  calm: { speed: 0.22, sweepSpeed: 0.12, trail: 0.95, ripple: 0.12, glow: 0.8 },
};

// a value left at its default follows the chosen preset
function withPreset<T extends { preset: string }>(raw: T): T {
  const next = PRESETS[raw.preset];
  if (!next || raw.preset === 'scanner') return raw;
  const base = PRESETS['scanner'];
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
uniform float uSpeed;
uniform float uSweepSpeed;
uniform float uSweepWidth;
uniform float uTrail;
uniform float uReverse;
uniform float uScale;
uniform float uFrequency;
uniform float uRipple;
uniform float uBandDensity;
uniform float uLineWidth;
uniform float uGlow;
uniform float uScanDirection;
uniform float uColorSpread;
uniform float uBrightness;
uniform float uVignette;
uniform float uScanline;
uniform float uScanlineIntensity;
uniform float uGrain;
uniform float uGrainIntensity;
uniform float uOpacity;
uniform float uMouseInteraction;
uniform float uMouseMode;
uniform float uMouseRadius;
uniform float uMouseStrength;
uniform float uClickEffect;
uniform float uIntro;
uniform float uLightMode;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
uniform float uSweep;
float ping(vec3 c,vec2 p,float asp){
  float d=length(p-(c.xy-0.5)*vec2(asp,1.0));
  return exp(-pow((d-c.z*0.55)/0.05,2.0))*exp(-c.z*1.4);
}
void main(){
  vec2 fc=gl_FragCoord.xy;
  float asp=uResolution.x/uResolution.y;
  vec2 p=(fc-0.5*uResolution)/uResolution.y;
  vec2 m=(uMouse-0.5)*vec2(asp,1.0);
  float ang=uScanDirection<0.5?0.0:uScanDirection<1.5?1.5708:0.7854;
  vec2 q=rot(ang)*p/uScale;
  vec2 mq=rot(ang)*m/uScale;
  float t=uT;
  float k=uFrequency*3.1416/asp;
  float wave=uRipple*0.38*(sin(q.x*k+t*1.6)+0.35*sin(q.x*k*0.47-t*1.1+1.7));
  vec2 dm=q-mq;
  float rad=uMouseRadius*0.5/uScale;
  float near=uHover*exp(-dot(dm,dm)/(rad*rad));
  float bend=uMouseStrength*0.09*near*clamp(dm.y/rad,-1.0,1.0)*(uMouseMode<0.5?-1.0:1.0);
  float y=q.y-wave+bend;
  float dens=uBandDensity*1.63;
  float li=floor(y*dens+0.5);
  float yl=li/dens;
  float dpx=(y*dens-li)/dens*uScale*uResolution.y;
  float dirn=uReverse>0.5?-1.0:1.0;
  float span=uSweepWidth*0.6;
  float head=uSweep*dirn;
  float f=fract((head-yl*dirn)/span+0.5);
  float behind=f*span;
  float ahead=(1.0-f)*span;
  float lit=max(exp(-behind/(0.02+uTrail*0.34)),exp(-ahead/0.05));
  float hit=0.0;
  if(uClickEffect<0.5){
    hit=ping(uClick0,p,asp)+ping(uClick1,p,asp)+ping(uClick2,p,asp);
  }
  lit=clamp(lit+near*0.45+hit,0.0,1.4);
  float on=uIntro>0.5?smoothstep(0.0,0.9,uIntroT-(0.5-p.y)*0.5):1.0;
  float w=uLineWidth*uDpr*0.5*(1.0+lit*1.3);
  float o=uColorSpread*1.6*uDpr*lit;
  vec3 d3=abs(vec3(dpx-o,dpx,dpx+o));
  vec3 core=smoothstep(vec3(w+1.0*uDpr),vec3(w-0.2*uDpr),d3);
  float halo=uGlow*lit*exp(-abs(dpx)/(9.0*uDpr))*0.55;
  vec3 tint=mix(uColor1,uColor2,smoothstep(0.05,0.6,lit));
  tint=mix(tint,uColor3,smoothstep(0.6,1.0,lit));
  float level=(0.16+0.84*min(lit,1.0))*uBrightness*on;
  vec3 col=mix(tint*core.g,vec3(core.r,core.g,core.b)*mix(tint,vec3(1.0),0.5),uColorSpread*smoothstep(0.3,1.0,lit))*level;
  col+=mix(uColor2,uColor1,0.4)*halo*uBrightness*on;
  vec2 s=fc/uResolution;
  float vg=mix(1.0,smoothstep(0.0,0.5,min(min(s.x,1.0-s.x),min(s.y,1.0-s.y))*1.6),uVignette);
  col*=vg;
  if(uScanline>0.5)col*=1.0-uScanlineIntensity*0.55*(0.5+0.5*sin(fc.y/uDpr*2.0944));
  if(uGrain>0.5)col*=1.0+(hash(fc+fract(t)*57.3)-0.5)*uGrainIntensity*8.0;
  float a=clamp(max(col.r,max(col.g,col.b)),0.0,1.0);
  if(uLightMode>0.5){
    vec3 inkc=mix(uColor1,uColor2,smoothstep(0.1,0.8,lit))*0.6;
    gl_FragColor=vec4(inkc*a,a)*uOpacity;
  }else{
    gl_FragColor=vec4(min(col,vec3(1.0)),a)*uOpacity;
  }
}`;

/** Stacked wavy lines that a travelling scan lights up one after another, with colour fringes, scanlines and a cursor that bends them. */
export function ScanBeam({
  preset = 'scanner',
  color1 = '#5227ff',
  color2 = '#ff9ffc',
  color3 = '#ffffff',
  speed = 0.5,
  sweepSpeed = 0.25,
  sweepWidth = 1.6,
  trail = 0.5,
  reverse = false,
  scale = 1.5,
  frequency = 2,
  ripple = 0.22,
  bandDensity = 11,
  lineWidth = 1.2,
  glow = 0.6,
  scanDirection = 'vertical',
  colorSpread = 0.7,
  brightness = 1,
  vignette = 0.3,
  scanline = true,
  scanlineIntensity = 0.5,
  grain = true,
  grainIntensity = 0.04,
  opacity = 1,
  mouseInteraction = true,
  mouseMode = 'repel',
  mouseRadius = 0.5,
  mouseStrength = 0.7,
  clickEffect = 'ping',
  intro = true,
  lightMode = false,
  dpr = 2,
  className,
  style,
}: ScanBeamProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ preset, color1, color2, color3, speed, sweepSpeed, sweepWidth, trail, reverse, scale, frequency, ripple, bandDensity, lineWidth, glow, scanDirection, colorSpread, brightness, vignette, scanline, scanlineIntensity, grain, grainIntensity, opacity, mouseInteraction, mouseMode, mouseRadius, mouseStrength, clickEffect, intro, lightMode, dpr });

  useEffect(() => {
    latest.current = { preset, color1, color2, color3, speed, sweepSpeed, sweepWidth, trail, reverse, scale, frequency, ripple, bandDensity, lineWidth, glow, scanDirection, colorSpread, brightness, vignette, scanline, scanlineIntensity, grain, grainIntensity, opacity, mouseInteraction, mouseMode, mouseRadius, mouseStrength, clickEffect, intro, lightMode, dpr };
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

    const extra = { uSweep: 0 };
    let prev = performance.now();

    const tick = () => {
      const v = read();
      const now = performance.now();
      const dt = still ? 0 : Math.min((now - prev) / 1000, 0.1);
      prev = now;
      
      extra.uSweep += dt * (v.sweepSpeed);
      
    };
    const dispose = () => {};

    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: dpr,
      uniforms: (): Record<string, ShaderValue> => {
        const v = read();
        const now = performance.now();
        const dt = still ? 0 : Math.min((now - last) / 1000, 0.1);
        last = now;
        if (!false) {
          time += dt * (v.speed);
          age += dt;
        }
        const follow = 1 - Math.exp(-dt * 6);
        mx += (px - mx) * follow;
        my += (py - my) * follow;
        hover += ((v.mouseInteraction && inside ? 1 : 0) - hover) * (1 - Math.exp(-dt * 5));
        tick();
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
          ...extra,
          uPreset: OPTIONS.preset.indexOf(v.preset),
          uColor1: color(v.color1),
          uColor2: color(v.color2),
          uColor3: color(v.color3),
          uSpeed: v.speed,
          uSweepSpeed: v.sweepSpeed,
          uSweepWidth: v.sweepWidth,
          uTrail: v.trail,
          uReverse: v.reverse ? 1 : 0,
          uScale: v.scale,
          uFrequency: v.frequency,
          uRipple: v.ripple,
          uBandDensity: v.bandDensity,
          uLineWidth: v.lineWidth,
          uGlow: v.glow,
          uScanDirection: OPTIONS.scanDirection.indexOf(v.scanDirection),
          uColorSpread: v.colorSpread,
          uBrightness: v.brightness,
          uVignette: v.vignette,
          uScanline: v.scanline ? 1 : 0,
          uScanlineIntensity: v.scanlineIntensity,
          uGrain: v.grain ? 1 : 0,
          uGrainIntensity: v.grainIntensity,
          uOpacity: v.opacity,
          uMouseInteraction: v.mouseInteraction ? 1 : 0,
          uMouseMode: OPTIONS.mouseMode.indexOf(v.mouseMode),
          uMouseRadius: v.mouseRadius,
          uMouseStrength: v.mouseStrength,
          uClickEffect: OPTIONS.clickEffect.indexOf(v.clickEffect),
          uIntro: v.intro ? 1 : 0,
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
  }, [dpr]);

  return <canvas ref={canvas} aria-hidden data-slot="scan-beam" className={cn(cls.root, className)} style={style} />;
}
