'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './fine-louvers.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type FineLouversProps = {
  /** A starting look for the sea; every wave prop below overrides the preset value when you pass it. Signal turns the field into a flat, equaliser style wall. */
  preset?: 'swell' | 'tide' | 'storm' | 'signal';
  /** Colour of the slats. */
  color?: string;
  /** Colour the slats shift towards on wave crests. */
  glintColor?: string;
  /** Colour behind the slats; pass transparent to show the page through. */
  backgroundColor?: string;
  /** Width of one slat in CSS pixels. */
  slatWidth?: number;
  /** Full height of one slat in CSS pixels. */
  slatHeight?: number;
  /** Space between slats in CSS pixels. */
  gap?: number;
  /** Corner rounding of each slat, from square at 0 to a full pill at 1. */
  roundness?: number;
  /** Size of the swell; larger values give longer, calmer waves. Comes from the preset when not set. */
  scale?: number;
  /** How fast the waves roll; 0 freezes the sea while the cursor can still stir it. Comes from the preset when not set. */
  speed?: number;
  /** Heading of the swell in degrees; 270 rolls straight towards the viewer. Comes from the preset when not set. */
  direction?: number;
  /** Sharpens the crests and flattens the troughs, like wind on the water. Comes from the preset when not set. */
  chop?: number;
  /** How much each slat grows and shrinks with the wave under it; 0 keeps every slat full length. Comes from the preset when not set. */
  stretch?: number;
  /** Strength of the light caught on the crests. Comes from the preset when not set. */
  glint?: number;
  /** Spread between dark troughs and bright crests. Comes from the preset when not set. */
  contrast?: number;
  /** How far the sea recedes towards a horizon above the top edge; 0 is a flat wall. Comes from the preset when not set. */
  perspective?: number;
  /** Haze that fades the far rows into the background. Comes from the preset when not set. */
  fog?: number;
  /** Lets the cursor stir the water: moving it lifts the swell and leaves a swirling trail, and a click spins out a splash. */
  interactive?: boolean;
  /** How strongly the cursor lifts the water. */
  cursorStrength?: number;
  /** Radius of the patch of water the cursor pushes, in CSS pixels. */
  cursorSize?: number;
  /** How strongly the stirred water curls into eddies. */
  swirl?: number;
  /** How long the stirred water lingers, in seconds. */
  trail?: number;
  /** How far the slats near the moving cursor tilt with its motion; 0 keeps them upright. */
  lean?: number;
  /** Rolls the sea in from the horizon on mount, unfolding the slats row by row. */
  intro?: boolean;
  /** Length of the intro in seconds. */
  introDuration?: number;
  /** Freezes the waves; the cursor can still stir the water. */
  paused?: boolean;
  /** Extra class names for the canvas. */
  className?: string;
  /** Inline styles for the canvas. */
  style?: CSSProperties;
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const cls = {
  root: 'pk-fine-louvers',
};

const OPTIONS = {
  preset: ['swell', 'tide', 'storm', 'signal'],
} as const;


const PRESETS: Record<string, Record<string, unknown>> = {
  swell: { scale: 1.5, speed: 0.6, direction: 250, chop: 0.55, stretch: 0, glint: 0.7, contrast: 1.25, perspective: 0.55, fog: 0.55 },
  tide: { scale: 1.3, speed: 0.5, direction: 262, chop: 0.2, stretch: 0.12, glint: 0.45, contrast: 1.1, perspective: 0.5, fog: 0.4 },
  storm: { scale: 0.55, speed: 1.6, direction: 236, chop: 1, stretch: 0.3, glint: 1.3, contrast: 1.8, perspective: 0.8, fog: 0.35 },
  signal: { scale: 0.85, speed: 1.2, direction: 180, chop: 0.6, stretch: 0.85, glint: 0.25, contrast: 1.2, perspective: 0, fog: 0 },
};

// a value left at its default follows the chosen preset
function withPreset<T extends { preset: string }>(raw: T): T {
  const next = PRESETS[raw.preset];
  if (!next || raw.preset === 'swell') return raw;
  const base = PRESETS['swell'];
  const out: Record<string, unknown> = { ...raw };
  for (const key in next) {
    if (String(out[key]).toLowerCase() === String(base[key]).toLowerCase()) out[key] = next[key];
  }
  return out as unknown as T;
}

const FRAGMENT = `uniform float uT;uniform float uDpr;uniform vec2 uMouse;uniform float uHover;uniform float uIntroT;
uniform vec3 uClick0;uniform vec3 uClick1;uniform vec3 uClick2;uniform vec3 uClick3;
uniform vec3 uTrail0;uniform vec3 uTrail1;uniform vec3 uTrail2;uniform vec3 uTrail3;uniform vec3 uTrail4;uniform vec3 uTrail5;uniform vec3 uTrail6;uniform vec3 uTrail7;
uniform float uBackgroundColorA;
uniform float uPreset;
uniform vec3 uColor;
uniform vec3 uGlintColor;
uniform vec3 uBackgroundColor;
uniform float uSlatWidth;
uniform float uSlatHeight;
uniform float uGap;
uniform float uRoundness;
uniform float uScale;
uniform float uSpeed;
uniform float uDirection;
uniform float uChop;
uniform float uStretch;
uniform float uGlint;
uniform float uContrast;
uniform float uPerspective;
uniform float uFog;
uniform float uInteractive;
uniform float uCursorStrength;
uniform float uCursorSize;
uniform float uSwirl;
uniform float uTrail;
uniform float uLean;
uniform float uIntro;
uniform float uIntroDuration;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
float edgeFade(float f){vec2 s=gl_FragCoord.xy/uResolution;float e=min(min(s.x,1.0-s.x),min(s.y,1.0-s.y));return mix(1.0,smoothstep(0.0,0.42,e),f);}
vec2 gFlow;
float stir(vec2 px){
  // water stirred by the cursor: recent pointer samples, each fading over the trail time
  float s=0.0;gFlow=vec2(0.0);
  float r=uCursorSize*uDpr;
  vec3 prev=vec3(uMouse,0.0);
  for(int i=0;i<8;i++){
    vec3 q=i==0?uTrail0:i==1?uTrail1:i==2?uTrail2:i==3?uTrail3:i==4?uTrail4:i==5?uTrail5:i==6?uTrail6:uTrail7;
    if(q.z<20.0){
      vec2 c=q.xy*uResolution;
      vec2 d=px-c;
      float life=max(1.0-q.z/uTrail,0.0);
      float ang=uSwirl*2.4*q.z*exp(-length(d)/(r*2.5));
      d=rot(ang)*d;
      float rr=r*(1.0+q.z*1.3);
      float w=exp(-dot(d,d)/(rr*rr))*life*life;
      s+=w;
      gFlow+=(prev.xy-q.xy)*w;
    }
    prev=q;
  }
  for(int i=0;i<4;i++){
    vec3 c=i==0?uClick0:i==1?uClick1:i==2?uClick2:uClick3;
    if(c.z<6.0){vec2 d=px-c.xy*uResolution;float a=atan(d.y,d.x);float x=(length(d)-c.z*340.0*uDpr*(1.0+0.12*sin(a*5.0+c.z*6.0*(0.5+uSwirl))))/(r*0.9);s+=1.3*exp(-x*x)*max(1.0-c.z/(uTrail*0.9),0.0);}
  }
  return s*uInteractive;
}
void main(){
  vec2 fc=gl_FragCoord.xy;
  vec2 res=uResolution;
  float yn=fc.y/res.y;
  float k=uPerspective*0.3;
  float sc=1.0-k*yn;
  float x=(fc.x-0.5*res.x)/sc;
  float y=-res.y/max(k,1e-3)*log(max(1.0-k*yn,1e-3));
  if(k<1e-3)y=fc.y;
  vec2 cell=vec2(uSlatWidth+uGap,uSlatHeight+uGap)*uDpr;
  float light=stir(fc);
  vec2 g=vec2(x,y)/cell;
  vec2 id=floor(g);
  vec2 f=fract(g)-0.5;
  vec2 wp=(id+0.5)*cell/(uDpr*420.0*uScale);
  float da=radians(uDirection);
  vec2 dir=vec2(cos(da),sin(da));
  float t=uT;
  float ph=dot(wp,dir)*3.1+t*1.9;
  float h=sin(ph)+0.3*sin(dot(wp,rot(0.6)*dir)*4.3+t*2.6+1.7)+0.15*sin(dot(wp,rot(-0.9)*dir)*6.1+t*3.3);
  h=h/1.45;
  float h01=0.5+0.5*h;
  h01=mix(h01,pow(h01,1.0+uChop*2.2),min(uChop,1.0));
  h01+=uChop*0.12*(fbm(wp*5.0+t*0.6)-0.5);
  h01=clamp(h01+light*0.3*uCursorStrength,0.0,1.6);
  float intro=uIntro>0.5?clamp(uIntroT/uIntroDuration*1.35-(1.0-yn)*0.0-yn*0.0-(1.0-yn),0.0,1.0):1.0;
  intro=intro*intro*(3.0-2.0*intro);
  float len=(1.0-uStretch*(1.0-clamp(h01,0.0,1.0)))*intro;
  vec2 hs=0.5*vec2(uSlatWidth,uSlatHeight*len)/vec2(uSlatWidth+uGap,uSlatHeight+uGap);
  f.x-=uLean*f.y*0.6*clamp(gFlow.x*40.0,-1.0,1.0);
  float r=uRoundness*min(hs.x*cell.x,hs.y*cell.y);
  vec2 a=abs(f)*cell-hs*cell+r;
  float d=length(max(a,0.0))+min(max(a.x,a.y),0.0)-r;
  float mask=smoothstep(0.75*uDpr/sc,-0.75*uDpr/sc,d);
  float lum=clamp(0.5+(h01-0.5)*uContrast*0.7,0.02,1.4);
  vec3 col=uColor*(0.22+0.8*lum);
  float crest=smoothstep(0.7,1.05,h01)*uGlint*0.8;
  col=mix(col,uGlintColor,clamp(crest*0.85,0.0,1.0));
  float haze=uFog*smoothstep(0.1,1.05,yn)*(0.55+0.45*uPerspective);
  float al=mask*(1.0-haze*0.92)*intro;
  vec3 bg=uBackgroundColor;
  float ba=uBackgroundColorA;
  vec3 outc=col*al+bg*ba*(1.0-al);
  float oa=al+ba*(1.0-al);
  gl_FragColor=vec4(clamp(outc,0.0,1.0),oa);
}`;

/** A sea of small upright slats that rolls like water towards the viewer, with light on the crests and a swell where the cursor stirs it. */
export function FineLouvers({
  preset = 'swell',
  color = '#A855F7',
  glintColor = '#ffffff',
  backgroundColor = '#000000',
  slatWidth = 10,
  slatHeight = 25,
  gap = 3,
  roundness = 0.75,
  scale = 1.5,
  speed = 0.6,
  direction = 250,
  chop = 0.55,
  stretch = 0,
  glint = 0.7,
  contrast = 1.25,
  perspective = 0.55,
  fog = 0.55,
  interactive = true,
  cursorStrength = 1,
  cursorSize = 40,
  swirl = 0,
  trail = 1.4,
  lean = 0,
  intro = true,
  introDuration = 1.5,
  paused = false,
  className,
  style,
}: FineLouversProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ preset, color, glintColor, backgroundColor, slatWidth, slatHeight, gap, roundness, scale, speed, direction, chop, stretch, glint, contrast, perspective, fog, interactive, cursorStrength, cursorSize, swirl, trail, lean, intro, introDuration, paused });

  useEffect(() => {
    latest.current = { preset, color, glintColor, backgroundColor, slatWidth, slatHeight, gap, roundness, scale, speed, direction, chop, stretch, glint, contrast, perspective, fog, interactive, cursorStrength, cursorSize, swirl, trail, lean, intro, introDuration, paused };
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
    const trail: [number, number, number][] = [];
    let real = 0;
    let stamp = -1;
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
      if (inside && real - stamp > 0.045) {
        stamp = real;
        trail.unshift([px, py, real]);
        trail.length = Math.min(trail.length, 8);
      }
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
      maxDpr: 2,
      uniforms: (): Record<string, ShaderValue> => {
        const v = read();
        const now = performance.now();
        const dt = still ? 0 : Math.min((now - last) / 1000, 0.1);
        last = now;
        if (!v.paused) {
          time += dt * (v.speed);
          age += dt;
        }
        real += dt;
        const follow = 1 - Math.exp(-dt * 8);
        mx += (px - mx) * follow;
        my += (py - my) * follow;
        hover += ((inside ? 1 : 0) - hover) * (1 - Math.exp(-dt * 5));
        const click = (i: number): [number, number, number] =>
          clicks[i] ? [clicks[i][0], clicks[i][1], age - clicks[i][2]] : [0, 0, 99];
        return {
          uT: time,
          uDpr: Math.min(window.devicePixelRatio || 1, 2),
          uMouse: [mx, my],
          uHover: hover,
          uIntroT: v.intro ? age : 99,
          uClick0: click(0),
          uClick1: click(1),
          uClick2: click(2),
          uClick3: click(3),
          uTrail0: trail[0] ? [trail[0][0], trail[0][1], real - trail[0][2]] : [0, 0, 99],
          uTrail1: trail[1] ? [trail[1][0], trail[1][1], real - trail[1][2]] : [0, 0, 99],
          uTrail2: trail[2] ? [trail[2][0], trail[2][1], real - trail[2][2]] : [0, 0, 99],
          uTrail3: trail[3] ? [trail[3][0], trail[3][1], real - trail[3][2]] : [0, 0, 99],
          uTrail4: trail[4] ? [trail[4][0], trail[4][1], real - trail[4][2]] : [0, 0, 99],
          uTrail5: trail[5] ? [trail[5][0], trail[5][1], real - trail[5][2]] : [0, 0, 99],
          uTrail6: trail[6] ? [trail[6][0], trail[6][1], real - trail[6][2]] : [0, 0, 99],
          uTrail7: trail[7] ? [trail[7][0], trail[7][1], real - trail[7][2]] : [0, 0, 99],
          uPreset: OPTIONS.preset.indexOf(v.preset),
          uColor: color(v.color),
          uGlintColor: color(v.glintColor),
          uBackgroundColor: color(v.backgroundColor),
          uBackgroundColorA: v.backgroundColor === 'transparent' ? 0 : 1,
          uSlatWidth: v.slatWidth,
          uSlatHeight: v.slatHeight,
          uGap: v.gap,
          uRoundness: v.roundness,
          uScale: v.scale,
          uSpeed: v.speed,
          uDirection: v.direction,
          uChop: v.chop,
          uStretch: v.stretch,
          uGlint: v.glint,
          uContrast: v.contrast,
          uPerspective: v.perspective,
          uFog: v.fog,
          uInteractive: v.interactive ? 1 : 0,
          uCursorStrength: v.cursorStrength,
          uCursorSize: v.cursorSize,
          uSwirl: v.swirl,
          uTrail: v.trail,
          uLean: v.lean,
          uIntro: v.intro ? 1 : 0,
          uIntroDuration: v.introDuration,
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

  return <canvas ref={canvas} aria-hidden data-slot="fine-louvers" className={cn(cls.root, className)} style={style} />;
}
