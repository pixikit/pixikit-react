'use client';

import { useEffect, useRef } from 'react';
import './coil-lines.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type CoilLinesProps = {
  /** A ready-made look; every prop you set yourself still wins over it. */
  preset?: 'classic' | 'ember' | 'aurora' | 'vortex' | 'drift' | 'mono';
  /** Up to six colours blended across the lines. */
  colors?: string[];
  /** How far the colours spread across the lines. */
  colorSpread?: number;
  /** How fast the colours travel; negative values reverse it. */
  colorSpeed?: number;
  /** Number of spiral arms. */
  lines?: number;
  /** Number of stacked spirals, from 1 to 4. */
  layers?: number;
  /** How tightly the lines wind toward the centre. */
  twist?: number;
  /** Which way the lines wind. */
  direction?: 'clockwise' | 'counterclockwise';
  /** Speed of the travel through the tunnel; negative values reverse it. */
  speed?: number;
  /** How fast the whole spiral turns; negative values reverse it. */
  spin?: number;
  /** Thickness of the lines. */
  thickness?: number;
  /** How much the lines wobble off a perfect spiral. */
  warp?: number;
  /** How much the brightness varies along each line, from 0 to 1. */
  streaks?: number;
  /** How deep the tunnel reads; higher values pack more turns toward the centre. */
  depth?: number;
  /** Softness of the lines, strongest toward the edges. */
  blur?: number;
  /** Strength of the glow around the lines. */
  glow?: number;
  /** Overall brightness. */
  brightness?: number;
  /** Film grain. */
  grain?: number;
  /** Fades the edges into the page, from 0 to 1. */
  fade?: number;
  /** Picks a different arrangement of the layers. */
  variation?: number;
  /** Opacity of the whole effect. */
  opacity?: number;
  /** The lines wind out from the centre on mount. */
  intro?: boolean;
  /** The spiral leans toward the cursor and its colours shift. */
  mouseInteraction?: boolean;
  /** Strength of the cursor reaction. */
  mouseStrength?: number;
  /** Clicking sends a bright ring out through the lines. */
  clickBurst?: boolean;
  /** Draws the lines as ink for light backgrounds. */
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
  root: 'pk-coil-lines',
};

const OPTIONS = {
  preset: ['classic', 'ember', 'aurora', 'vortex', 'drift', 'mono'],
  direction: ['clockwise', 'counterclockwise'],
} as const;


const PRESETS: Record<string, Record<string, unknown>> = {
  classic: { colors: ['#f2f5ff', '#7fb2ff', '#2f6bff'], twist: 1, warp: 0.5, colorSpread: 1, lines: 5, streaks: 0.6, layers: 3, speed: 1, spin: 0.2, thickness: 1, blur: 0.35, glow: 0.6 },
  ember: { colors: ['#fff4e6', '#ffb057', '#ff5a1f'], twist: 0.8, warp: 0.7 },
  aurora: { colors: ['#eafff7', '#4ff0c0', '#2f7bff'], colorSpread: 1.6, lines: 6, streaks: 0.8 },
  vortex: { lines: 8, layers: 4, twist: 1.8, speed: 1.8, spin: 0.4, thickness: 0.7, blur: 0.2 },
  drift: { lines: 3, twist: 0.55, speed: 0.45, spin: 0.08, thickness: 1.8, blur: 0.9, warp: 1, glow: 0.9 },
  mono: { colors: ['#ffffff'], lines: 6, layers: 2, streaks: 0.85, blur: 0, glow: 0.35 },
};

// a value left at its default follows the chosen preset
function withPreset<T extends { preset: string }>(raw: T): T {
  const next = PRESETS[raw.preset];
  if (!next || raw.preset === 'classic') return raw;
  const base = PRESETS['classic'];
  const out: Record<string, unknown> = { ...raw };
  for (const key in next) {
    if (String(out[key]).toLowerCase() === String(base[key]).toLowerCase()) out[key] = next[key];
  }
  return out as unknown as T;
}

const FRAGMENT = `uniform float uT;uniform float uDpr;uniform vec2 uMouse;uniform float uHover;uniform float uIntroT;
uniform vec3 uClick0;uniform vec3 uClick1;uniform vec3 uClick2;uniform vec3 uClick3;
uniform float uPreset;
uniform vec3 uColors0;uniform vec3 uColors1;uniform vec3 uColors2;uniform vec3 uColors3;uniform vec3 uColors4;uniform vec3 uColors5;uniform float uColorsN;
uniform float uColorSpread;
uniform float uColorSpeed;
uniform float uLines;
uniform float uLayers;
uniform float uTwist;
uniform float uDirection;
uniform float uSpeed;
uniform float uSpin;
uniform float uThickness;
uniform float uWarp;
uniform float uStreaks;
uniform float uDepth;
uniform float uBlur;
uniform float uGlow;
uniform float uBrightness;
uniform float uGrain;
uniform float uFade;
uniform float uVariation;
uniform float uOpacity;
uniform float uIntro;
uniform float uMouseInteraction;
uniform float uMouseStrength;
uniform float uClickBurst;
uniform float uLightMode;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
uniform float uFlowT;uniform float uSpinT;uniform float uHueT;
float edgeFade(float f){vec2 s=gl_FragCoord.xy/uResolution;float e=min(min(s.x,1.0-s.x),min(s.y,1.0-s.y));return mix(1.0,smoothstep(0.0,0.42,e),f);}
vec3 pal(float t){float x=clamp(t,0.0,1.0)*(uColorsN-1.0);vec3 c=uColors0;c=mix(c,uColors1,smoothstep(0.0,1.0,x));c=mix(c,uColors2,smoothstep(1.0,2.0,x));c=mix(c,uColors3,smoothstep(2.0,3.0,x));c=mix(c,uColors4,smoothstep(3.0,4.0,x));c=mix(c,uColors5,smoothstep(4.0,5.0,x));return c;}
float ringHit(vec3 c,vec2 p,float asp){
  float d=length(p-(c.xy-0.5)*vec2(asp,1.0));
  return exp(-pow((d-c.z*0.7)/0.06,2.0))*exp(-c.z*1.3);
}
// one spiral: xy = light and ink, z = colour position
vec3 spiral(vec2 p,float fi,float hit){
  float seed=fi*1.37+uVariation*2.11;
  float r=max(length(p),1e-4);
  float th=atan(p.y,p.x);
  float lr=log(r)*uDepth;
  float sgn=uDirection<0.5?1.0:-1.0;
  float kk=uTwist*1.9;
  float nl=max(floor(uLines+0.5),1.0);
  float wob=uWarp*0.12*sin(th*2.0+lr*1.6+uVariation*2.0+uSpinT*1.7)+uWarp*0.07*sin(th*3.0-lr*2.3+uVariation);
  float ph=nl*(th+uSpinT*1.2*(1.0+0.3*fi))/6.2832+sgn*kk*lr-uFlowT*0.25*(1.0+0.35*fi)+wob+hash(vec2(seed,3.0));
  float idx=floor(ph+0.5);
  float arm=mod(idx,nl);
  float grad=sqrt(nl*nl/39.48+kk*kk*uDepth*uDepth)/r;
  float dpx=abs(ph-idx)/grad*uResolution.y;
  float thin=fi<0.5?1.0:0.35;
  float w=uThickness*uDpr*(0.4+r*3.6)*thin;
  float soft=uDpr*(0.8+uBlur*r*9.0*(1.0+fi*0.6));
  float core=smoothstep(w*0.5+soft,w*0.5-0.2*uDpr,dpx);
  float halo=uGlow*0.22*exp(-dpx/(w*2.5+6.0*uDpr*(0.5+r*2.0)));
  float run=0.5+0.5*sin(th+lr*3.0-uFlowT*1.3+arm*2.4+seed);
  float vary=1.0-uStreaks*(1.0-smoothstep(0.15,0.85,run))*0.85;
  float dim=fi<0.5?1.0:0.22/(1.0+fi*0.4);
  float grow=uIntro>0.5?smoothstep(0.0,0.25,uIntroT*0.9-r*0.9-fi*0.12):1.0;
  float edge=smoothstep(0.0,0.22,r);
  float amount=(core+halo)*vary*dim*grow*edge*(1.0+hit*1.5);
  float tone=0.5+0.5*sin(arm*1.7+lr*0.8+uHueT*6.2832+seed);
  return vec3(amount,core*vary*dim*grow*edge,tone);
}
void main(){
  vec2 fc=gl_FragCoord.xy;
  float asp=uResolution.x/uResolution.y;
  vec2 p=(fc-0.5*uResolution)/uResolution.y;
  vec2 m=(uMouse-0.5)*vec2(asp,1.0);
  float pull=uHover*uMouseStrength;
  p-=m*0.14*pull;
  float hit=ringHit(uClick0,p,asp)+ringHit(uClick1,p,asp);
  vec3 a=spiral(p,0.0,hit);
  float light=a.x;
  float inkv=a.y;
  float tone=a.z*a.x;
  if(uLayers>1.5){vec3 b=spiral(p*1.13,1.0,hit);light+=b.x;inkv+=b.y;tone+=b.z*b.x;}
  if(uLayers>2.5){vec3 b=spiral(p*0.87,2.0,hit);light+=b.x;inkv+=b.y;tone+=b.z*b.x;}
  if(uLayers>3.5){vec3 b=spiral(p*1.31,3.0,hit);light+=b.x;inkv+=b.y;tone+=b.z*b.x;}
  tone=tone/max(light,1e-3);
  float shift=clamp(uColorSpread*(0.22*tone+0.5*pull*(0.6+0.4*tone)),0.0,1.0);
  vec3 tint=pal(shift);
  float ef=edgeFade(uFade);
  float gr=1.0+(hash(fc+fract(uFlowT)*31.7)-0.5)*uGrain*6.0;
  float lum=light*uBrightness*gr*ef;
  if(uLightMode>0.5){
    float al=clamp(lum,0.0,1.0)*uOpacity;
    gl_FragColor=vec4(tint*0.45*al,al);
  }else{
    vec3 col=tint*lum+vec3(1.0)*max(inkv-0.6,0.0)*0.5*ef;
    float al=clamp(max(col.r,max(col.g,col.b)),0.0,1.0);
    gl_FragColor=vec4(min(col,vec3(1.0)),al)*uOpacity;
  }
}`;

/** A tunnel of thin glowing lines winding into the centre, in layers, that leans toward the cursor and flashes on click. */
export function CoilLines({
  preset = 'classic',
  colors = ['#f2f5ff', '#7fb2ff', '#2f6bff'],
  colorSpread = 1,
  colorSpeed = 0.15,
  lines = 5,
  layers = 3,
  twist = 1,
  direction = 'clockwise',
  speed = 1,
  spin = 0.2,
  thickness = 1,
  warp = 0.5,
  streaks = 0.6,
  depth = 1,
  blur = 0.35,
  glow = 0.6,
  brightness = 1,
  grain = 0,
  fade = 0,
  variation = 0,
  opacity = 1,
  intro = true,
  mouseInteraction = true,
  mouseStrength = 1,
  clickBurst = true,
  lightMode = false,
  paused = false,
  dpr = 2,
  className,
}: CoilLinesProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ preset, colors, colorSpread, colorSpeed, lines, layers, twist, direction, speed, spin, thickness, warp, streaks, depth, blur, glow, brightness, grain, fade, variation, opacity, intro, mouseInteraction, mouseStrength, clickBurst, lightMode, paused, dpr });

  useEffect(() => {
    latest.current = { preset, colors, colorSpread, colorSpeed, lines, layers, twist, direction, speed, spin, thickness, warp, streaks, depth, blur, glow, brightness, grain, fade, variation, opacity, intro, mouseInteraction, mouseStrength, clickBurst, lightMode, paused, dpr };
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
      const rgb = values.slice(0, 6).map(color);
      if (rgb.length === 0) rgb.push([1, 1, 1]);
      const count = rgb.length;
      while (rgb.length < 6) rgb.push(rgb[count - 1]);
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

    const extra = { uFlowT: 0, uSpinT: 0, uHueT: 0 };
    let prev = performance.now();

    const tick = () => {
      const v = read();
      const now = performance.now();
      const dt = still ? 0 : Math.min((now - prev) / 1000, 0.1);
      prev = now;
      if (v.paused) return;
      extra.uFlowT += dt * (v.speed);
      extra.uSpinT += dt * (v.spin);
      extra.uHueT += dt * (v.colorSpeed);
      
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
        if (!v.paused) {
          time += dt;
          age += dt;
        }
        const follow = 1 - Math.exp(-dt * 4);
        mx += (px - mx) * follow;
        my += (py - my) * follow;
        hover += ((v.mouseInteraction && inside ? 1 : 0) - hover) * (1 - Math.exp(-dt * 4));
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
          ...palette('uColors', v.colors),
          uColorSpread: v.colorSpread,
          uColorSpeed: v.colorSpeed,
          uLines: v.lines,
          uLayers: v.layers,
          uTwist: v.twist,
          uDirection: OPTIONS.direction.indexOf(v.direction),
          uSpeed: v.speed,
          uSpin: v.spin,
          uThickness: v.thickness,
          uWarp: v.warp,
          uStreaks: v.streaks,
          uDepth: v.depth,
          uBlur: v.blur,
          uGlow: v.glow,
          uBrightness: v.brightness,
          uGrain: v.grain,
          uFade: v.fade,
          uVariation: v.variation,
          uOpacity: v.opacity,
          uIntro: v.intro ? 1 : 0,
          uMouseInteraction: v.mouseInteraction ? 1 : 0,
          uMouseStrength: v.mouseStrength,
          uClickBurst: v.clickBurst ? 1 : 0,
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

  return <canvas ref={canvas} aria-hidden data-slot="coil-lines" className={cn(cls.root, className)} />;
}
