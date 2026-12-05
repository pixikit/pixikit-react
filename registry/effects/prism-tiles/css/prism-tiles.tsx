'use client';

import { useEffect, useRef } from 'react';
import './prism-tiles.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type PrismTilesProps = {
  /** A ready-made look; every prop you set yourself still wins over it. */
  preset?: 'chrome' | 'prism' | 'gold' | 'opal' | 'glacier' | 'shatter';
  /** Base colour of the tiles; set it to the page background, the seams show it through. */
  color?: string;
  /** Tint of the metal where no colour diffracts, and of the glints and sheen. */
  metalColor?: string;
  /** Range of colours the tiles split light into: the full rainbow, golds and reds, blues and greens, or soft pearl. */
  spectrum?: 'full' | 'warm' | 'cool' | 'pearl';
  /** Size of the tiles. */
  tileSize?: number;
  /** Width of the seams between tiles. */
  gap?: number;
  /** Corner radius of the tiles. */
  roundness?: number;
  /** How much the tile edges round off and catch the light. */
  bevel?: number;
  /** Rotation of the tile grid in degrees. */
  rotation?: number;
  /** How differently each tile is etched; 0 keeps the colour flowing across tiles, 1 gives every tile its own. */
  scatter?: number;
  /** How much the tiles lean in random directions, so they catch the light one by one. */
  tilt?: number;
  /** Size of the swirling colour pattern; higher makes it finer. */
  swirl?: number;
  /** Strength of the slow rings that roll through the colour. */
  ripple?: number;
  /** How many colour bands fit across the tiles. */
  bands?: number;
  /** Size of the light; higher blends the colour bands more softly. */
  softness?: number;
  /** Strength of the colours. */
  intensity?: number;
  /** Colour saturation; 0 gives plain silver. */
  saturation?: number;
  /** Amount of tiny glints that sparkle as the light moves. */
  glitter?: number;
  /** Soft reflection of the light on the tiles. */
  sheen?: number;
  /** Strength of the film grain. */
  grain?: number;
  /** Speed of the drifting light and the moving colour. */
  speed?: number;
  /** Picks a different pattern of tiles and colour. */
  variation?: number;
  /** Redraws the effect as coloured ASCII characters or as an ordered dither. */
  filter?: 'none' | 'ascii' | 'dither';
  /** Size of the characters or dither dots. */
  filterSize?: number;
  /** Fades the edges into the page, from 0 to 1. */
  fade?: number;
  /** Opacity of the whole effect. */
  opacity?: number;
  /** Flips the tiles in from the centre when the effect first appears. */
  intro?: boolean;
  /** Lets the light follow the cursor and the tiles around it tilt toward it. */
  mouseInteraction?: boolean;
  /** How far the tiles around the cursor tilt. */
  mouseStrength?: number;
  /** Size of the area around the cursor that tilts. */
  mouseRadius?: number;
  /** Sends a wave of flipping tiles out from wherever you click. */
  flipOnClick?: boolean;
  /** Prints the colours like ink on pale tiles, for light backgrounds. */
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
  root: 'pk-prism-tiles',
};

const OPTIONS = {
  preset: ['chrome', 'prism', 'gold', 'opal', 'glacier', 'shatter'],
  spectrum: ['full', 'warm', 'cool', 'pearl'],
  filter: ['none', 'ascii', 'dither'],
} as const;


const PRESETS: Record<string, Record<string, unknown>> = {
  chrome: { metalColor: '#e8ebf1', scatter: 0.3, tilt: 0.35, bands: 1.3, intensity: 1.25, saturation: 0.1, glitter: 0.85, sheen: 0.8, spectrum: 'full', tileSize: 1, roundness: 0.15, swirl: 1, ripple: 0.6, gap: 0.08, bevel: 0.35, speed: 0.5, rotation: 0 },
  prism: { metalColor: '#c8cdd8', scatter: 0.12, tilt: 0.12, bands: 1, intensity: 1, saturation: 1, glitter: 0.4, sheen: 0.5 },
  gold: { metalColor: '#f0c674', scatter: 0.12, tilt: 0.12, bands: 1, intensity: 1, saturation: 1, glitter: 0.55, sheen: 0.9, spectrum: 'warm', tileSize: 1.25, roundness: 0.22, swirl: 0.8, ripple: 0.45 },
  opal: { metalColor: '#e8e4f2', scatter: 0.12, tilt: 0.12, bands: 0.8, intensity: 1, saturation: 0.85, glitter: 0.25, sheen: 0.5, spectrum: 'pearl', tileSize: 1.7, roundness: 0.35, swirl: 0.65, ripple: 0.35, gap: 0.05, bevel: 0.6, speed: 0.35 },
  glacier: { metalColor: '#cfe3ff', scatter: 0.12, tilt: 0.2, bands: 1.2, intensity: 1, saturation: 1, glitter: 0.5, sheen: 0.5, spectrum: 'cool', tileSize: 0.75, ripple: 0.9, rotation: 45 },
  shatter: { metalColor: '#c8cdd8', scatter: 1, tilt: 0.3, bands: 1, intensity: 1, saturation: 1, glitter: 0.6, sheen: 0.5, tileSize: 0.6, ripple: 0, gap: 0.12, roundness: 0.25, speed: 0.7 },
};

// a value left at its default follows the chosen preset
function withPreset<T extends { preset: string }>(raw: T): T {
  const next = PRESETS[raw.preset];
  if (!next || raw.preset === 'chrome') return raw;
  const base = PRESETS['chrome'];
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
uniform vec3 uMetalColor;
uniform float uSpectrum;
uniform float uTileSize;
uniform float uGap;
uniform float uRoundness;
uniform float uBevel;
uniform float uRotation;
uniform float uScatter;
uniform float uTilt;
uniform float uSwirl;
uniform float uRipple;
uniform float uBands;
uniform float uSoftness;
uniform float uIntensity;
uniform float uSaturation;
uniform float uGlitter;
uniform float uSheen;
uniform float uGrain;
uniform float uSpeed;
uniform float uVariation;
uniform float uFilter;
uniform float uFilterSize;
uniform float uFade;
uniform float uOpacity;
uniform float uIntro;
uniform float uMouseInteraction;
uniform float uMouseStrength;
uniform float uMouseRadius;
uniform float uFlipOnClick;
uniform float uLightMode;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
float glyphBit(float n,vec2 p){vec2 q=floor(p*vec2(4.0,6.0));if(q.x<0.0||q.x>3.0||q.y<0.0||q.y>5.0)return 0.0;float i=q.y*4.0+q.x;return mod(floor(n/exp2(i)),2.0);}
float glyph(float l,vec2 p){float k=floor(clamp(l,0.0,0.999)*11.0);if(k<1.0)return 0.0;float n=k<2.0?131072.0:k<3.0?131104.0:k<4.0?1792.0:k<5.0?10016.0:k<6.0?28784.0:k<7.0?21072.0:k<8.0?432480.0:k<9.0?719610.0:k<10.0?9512073.0:14802326.0;return glyphBit(n,p*1.15-0.075);}
float bayer2(vec2 a){a=mod(floor(a),2.0);return (abs(a.x-a.y)*2.0+a.y)/4.0;}
float bayer4(vec2 a){return bayer2(a*0.5)+bayer2(a)*0.25+0.03125;}
vec2 filterCell(float mode,float size){return mode<0.5?vec2(1.0):mode<1.5?vec2(8.0,12.0)*size*uDpr:vec2(3.0)*size*uDpr;}
vec2 filterAt(vec2 px,float mode,float size){if(mode<0.5)return px;vec2 c=filterCell(mode,size);return (floor(px/c)+0.5)*c;}
vec3 filterOut(vec3 col,vec2 px,float mode,float size,vec3 bg){
  if(mode<0.5)return col;
  vec2 c=filterCell(mode,size);
  float l=dot(col,vec3(0.299,0.587,0.114));
  if(mode<1.5){vec2 p=fract(px/c);p.y=1.0-p.y;float g=glyph(l*1.15,p);vec3 ink=col/max(max(col.r,max(col.g,col.b)),0.001);return mix(bg,ink*(0.55+0.45*l),g);}
  float th=bayer4(px/c);
  vec3 ink=col/max(max(col.r,max(col.g,col.b)),0.001);
  return mix(bg,ink*(0.6+0.4*l),step(th,l*1.1));
}
vec3 spectral(float h,float mode){
  vec3 full=0.5+0.5*cos(6.2832*(h+vec3(0.0,0.33,0.67)));
  if(mode<0.5)return full;
  if(mode<1.5)return mix(vec3(1.0,0.78,0.3),vec3(0.95,0.25,0.2),0.5+0.5*sin(6.2832*h));
  if(mode<2.5)return mix(vec3(0.2,0.55,1.0),vec3(0.25,0.95,0.7),0.5+0.5*sin(6.2832*h));
  return mix(vec3(1.0,0.86,0.92),vec3(0.82,0.93,1.0),0.5+0.5*sin(6.2832*h));
}
float edgeFade(float f){vec2 s=gl_FragCoord.xy/uResolution;float e=min(min(s.x,1.0-s.x),min(s.y,1.0-s.y));return mix(1.0,smoothstep(0.0,0.42,e),f);}
vec3 scene(vec2 fc){
  float cell=52.0*uTileSize*uDpr;
  fc=floor(fc)+0.5;
  vec2 ctr=0.5*uResolution;
  mat2 R=rot(radians(uRotation));
  vec2 g=R*(fc-ctr)/cell;
  vec2 id=floor(g);
  vec2 f=fract(g)-0.5;
  vec2 sid=id+uVariation*31.7;
  float t=uT;
  vec2 mg=R*(uMouse*uResolution-ctr)/cell;
  vec2 drift=vec2(sin(t*0.6)*4.5,cos(t*0.45)*3.0);
  vec2 lp=mix(drift,mg,uHover);
  // flips: intro from the centre, then click waves
  float fl=1.0-smoothstep(0.0,1.0,uIntroT*5.0-length(id)*0.55);
  for(int i=0;i<4;i++){
    vec3 c=i==0?uClick0:i==1?uClick1:i==2?uClick2:uClick3;
    if(c.z<20.0){vec2 cg=R*(c.xy*uResolution-ctr)/cell;float x=(length(id+0.5-cg)-c.z*11.0)/1.6;fl+=exp(-x*x)*exp(-c.z*0.6);}
  }
  float turn=cos(clamp(fl,0.0,1.0)*3.14159);
  f.x/=max(abs(turn),0.05);
  float half_=0.5-uGap*0.5;
  float r=uRoundness*half_;
  vec2 a=abs(f)-half_+r;
  float d=length(max(a,0.0))+min(max(a.x,a.y),0.0)-r;
  float mask=smoothstep(0.02,-0.02,d);
  vec2 tn=(vec2(hash(sid+1.3),hash(sid+7.9))-0.5)*uTilt*2.0;
  vec2 tm=id+0.5-mg;
  float mr=uMouseRadius*uResolution.y/cell;
  tn-=normalize(tm+1e-4)*uMouseStrength*0.9*uHover*exp(-dot(tm,tm)/(mr*mr));
  float bw=0.04+uBevel*0.16;
  float edge=smoothstep(-bw,0.0,d);
  vec2 en=normalize(max(a,0.0)*sign(f)+1e-4*sign(f));
  vec2 nrm=tn+en*edge*uBevel*0.9;
  vec2 u=(mix(g,id+0.5,uScatter*0.6)+(vec2(hash(sid+3.1),hash(sid+5.7))-0.5)*uScatter*16.0+f*1.2+nrm*1.6)*0.07*uSwirl;
  float w=fbm(u*1.6+vec2(fbm(u*1.1+t*0.12),fbm(u*1.3-t*0.1))*1.7+uVariation*3.3);
  float rg=uRipple*sin(length(g-lp)*0.85-t*1.6)*0.5;
  float ph=w*uBands*5.0+length(g+vec2(3.0,-2.0))*0.16*uBands+rg+dot(nrm,normalize(lp-g+1e-4))*0.5;
  float b=0.5+0.5*sin(ph*3.14159);
  float sw=mix(0.12,0.75,uSoftness);
  b=smoothstep(0.5-sw,0.5+sw,b);
  b=(0.07+0.8*b*b*b)*mix(1.0,0.35+0.9*hash(sid+11.3),min(uScatter*2.0,1.0));
  vec3 hue=spectral(fract(ph*0.5+w),uSpectrum);
  vec3 metal=uMetalColor*b;
  hue=clamp(mix(vec3(dot(hue,vec3(0.333))),hue,1.4),0.0,1.0);
  vec3 col=mix(metal,hue*(0.3+1.1*b),clamp(uSaturation,0.0,1.3))*uIntensity*0.85;
  float ld=length(g-lp);
  col+=uMetalColor*uSheen*0.22*exp(-ld*ld/24.0)*(0.5+b);
  col+=uMetalColor*edge*uBevel*0.35*max(dot(en,normalize(vec2(-0.6,0.8))),0.0);
  col*=1.0-edge*uBevel*0.45*max(dot(en,normalize(vec2(0.6,-0.8))),0.0);
  vec2 gp=floor(fc/(2.0*uDpr));
  float gh=hash(gp+uVariation);
  float tw=0.5+0.5*sin(t*4.0+gh*90.0+dot(nrm,vec2(9.0)));
  col+=uMetalColor*uGlitter*step(1.0-0.0035,gh)*tw*1.4;
  col*=abs(turn);
  col=mix(uColor*0.6,mix(uColor,col,0.94),mask);
  if(uLightMode>0.5){vec3 paper=vec3(0.95);vec3 ink=mix(vec3(0.5),hue,clamp(uSaturation*2.0+0.25,0.0,1.0));col=mix(mix(paper,uColor,0.08)*0.88,paper-(1.0-ink)*b*0.55*uIntensity,mask);}
  return col;
}
void main(){
  vec2 fc=gl_FragCoord.xy;
  vec3 col=scene(filterAt(fc,uFilter,uFilterSize));
  col=filterOut(clamp(col,0.0,1.0),fc,uFilter,uFilterSize,uLightMode>0.5?vec3(0.95):uColor);
  col+=(hash(fc+fract(uTime)*71.0)-0.5)*uGrain*0.5*(0.3+col);
  float al=uOpacity*edgeFade(uFade);
  gl_FragColor=vec4(clamp(col,0.0,1.0)*al,al);
}`;

/** A wall of small metal tiles, each etched differently, that split a drifting light into swirling bands and tilt toward the cursor. */
export function PrismTiles({
  preset = 'chrome',
  color = '#120f17',
  metalColor = '#e8ebf1',
  spectrum = 'full',
  tileSize = 1,
  gap = 0.08,
  roundness = 0.15,
  bevel = 0.35,
  rotation = 0,
  scatter = 0.3,
  tilt = 0.35,
  swirl = 1,
  ripple = 0.6,
  bands = 1.3,
  softness = 0.5,
  intensity = 1.25,
  saturation = 0.1,
  glitter = 0.85,
  sheen = 0.8,
  grain = 0.08,
  speed = 0.5,
  variation = 0,
  filter = 'none',
  filterSize = 1,
  fade = 0,
  opacity = 1,
  intro = true,
  mouseInteraction = true,
  mouseStrength = 1,
  mouseRadius = 0.25,
  flipOnClick = true,
  lightMode = false,
  paused = false,
  dpr = 2,
  className,
}: PrismTilesProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ preset, color, metalColor, spectrum, tileSize, gap, roundness, bevel, rotation, scatter, tilt, swirl, ripple, bands, softness, intensity, saturation, glitter, sheen, grain, speed, variation, filter, filterSize, fade, opacity, intro, mouseInteraction, mouseStrength, mouseRadius, flipOnClick, lightMode, paused, dpr });

  useEffect(() => {
    latest.current = { preset, color, metalColor, spectrum, tileSize, gap, roundness, bevel, rotation, scatter, tilt, swirl, ripple, bands, softness, intensity, saturation, glitter, sheen, grain, speed, variation, filter, filterSize, fade, opacity, intro, mouseInteraction, mouseStrength, mouseRadius, flipOnClick, lightMode, paused, dpr };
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
      if (latest.current.flipOnClick && inside) {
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
          uColor: color(v.color),
          uMetalColor: color(v.metalColor),
          uSpectrum: OPTIONS.spectrum.indexOf(v.spectrum),
          uTileSize: v.tileSize,
          uGap: v.gap,
          uRoundness: v.roundness,
          uBevel: v.bevel,
          uRotation: v.rotation,
          uScatter: v.scatter,
          uTilt: v.tilt,
          uSwirl: v.swirl,
          uRipple: v.ripple,
          uBands: v.bands,
          uSoftness: v.softness,
          uIntensity: v.intensity,
          uSaturation: v.saturation,
          uGlitter: v.glitter,
          uSheen: v.sheen,
          uGrain: v.grain,
          uSpeed: v.speed,
          uVariation: v.variation,
          uFilter: OPTIONS.filter.indexOf(v.filter),
          uFilterSize: v.filterSize,
          uFade: v.fade,
          uOpacity: v.opacity,
          uIntro: v.intro ? 1 : 0,
          uMouseInteraction: v.mouseInteraction ? 1 : 0,
          uMouseStrength: v.mouseStrength,
          uMouseRadius: v.mouseRadius,
          uFlipOnClick: v.flipOnClick ? 1 : 0,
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

  return <canvas ref={canvas} aria-hidden data-slot="prism-tiles" className={cn(cls.root, className)} />;
}
