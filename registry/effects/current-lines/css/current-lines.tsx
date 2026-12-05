'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './current-lines.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type CurrentLinesProps = {
  /** A ready-made look; every prop you set yourself still wins over it. */
  preset?: 'classic' | 'ember' | 'glacier' | 'calm' | 'storm' | 'filament' | 'dense';
  /** Up to six colours blended along the lines; a single colour makes every line the same. */
  colors?: string[];
  /** How fast the fluid churns and flows. */
  speed?: number;
  /** Zoom of the pattern; higher values show bigger, fewer shapes. */
  scale?: number;
  /** How much the flow swirls and distorts. */
  turbulence?: number;
  /** How smoothly the two layers of the fluid merge; higher values give softer, rounder lines. */
  fluidity?: number;
  /** Thickness of the glow around each line. */
  rimWidth?: number;
  /** Falloff of the glow; higher values are tighter. */
  sharpness?: number;
  /** How much the lines break up into separate strokes; 0 shows every line. */
  shimmer?: number;
  /** Brightness of the lines. */
  glow?: number;
  /** Width of the crisp core inside each line in pixels; 0 keeps only the glow. */
  lineWidth?: number;
  /** Main direction the fluid drifts. */
  flowDirection?: 'up' | 'down' | 'left' | 'right';
  /** Turns the cursor into a magnet that reveals and curls the lines around it. */
  mouseInteraction?: boolean;
  /** Strength of the cursor magnet. */
  mouseStrength?: number;
  /** Reach of the cursor magnet, as a fraction of the height. */
  mouseRadius?: number;
  /** Time in seconds the magnet takes to catch up with the cursor; 0 follows instantly. */
  mouseDampening?: number;
  /** Clicking stirs the fluid into a swirl. */
  clickSwirl?: boolean;
  /** Fades the lines in on mount. */
  intro?: boolean;
  /** Draws the lines as ink for light backgrounds. */
  lightMode?: boolean;
  /** Lets the page show through; when off, the lines sit on the background colour. */
  transparent?: boolean;
  /** Background colour when transparent is off. */
  backgroundColor?: string;
  /** Opacity of the whole effect. */
  opacity?: number;
  /** Freezes the flow. */
  paused?: boolean;
  /** CSS mix-blend-mode applied to the canvas. */
  mixBlendMode?: CSSProperties['mixBlendMode'];
  /** Highest device pixel ratio drawn. */
  dpr?: number;
  /** Extra class names for the canvas. */
  className?: string;
  /** Inline styles for the canvas. */
  style?: CSSProperties;
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const cls = {
  root: 'pk-current-lines',
};

const OPTIONS = {
  preset: ['classic', 'ember', 'glacier', 'calm', 'storm', 'filament', 'dense'],
  flowDirection: ['up', 'down', 'left', 'right'],
} as const;


const PRESETS: Record<string, Record<string, unknown>> = {
  classic: { colors: ['#ffffff', '#ffffff', '#ffffff'], glow: 2, shimmer: 1.5, speed: 0.5, turbulence: 1, sharpness: 2.5, rimWidth: 0.2, lineWidth: 1, scale: 1.6 },
  ember: { colors: ['#ffd29a', '#ff8a4c', '#ffb36b'] },
  glacier: { colors: ['#e3f3ff', '#7cc4ff', '#ffffff'] },
  calm: { glow: 1.6, shimmer: 1, speed: 0.25, turbulence: 0.6 },
  storm: { glow: 2.4, sharpness: 2, speed: 1.1, turbulence: 1.8 },
  filament: { glow: 2.4, rimWidth: 0.12, sharpness: 1.6, lineWidth: 1.2, shimmer: 0.6 },
  dense: { glow: 2.4, shimmer: 1.3, scale: 1 },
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
uniform float uSpeed;
uniform float uScale;
uniform float uTurbulence;
uniform float uFluidity;
uniform float uRimWidth;
uniform float uSharpness;
uniform float uShimmer;
uniform float uGlow;
uniform float uLineWidth;
uniform float uFlowDirection;
uniform float uMouseInteraction;
uniform float uMouseStrength;
uniform float uMouseRadius;
uniform float uMouseDampening;
uniform float uClickSwirl;
uniform float uIntro;
uniform float uLightMode;
uniform float uTransparent;
uniform vec3 uBackgroundColor;
uniform float uOpacity;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
vec3 pal(float t){float x=clamp(t,0.0,1.0)*(uColorsN-1.0);vec3 c=uColors0;c=mix(c,uColors1,smoothstep(0.0,1.0,x));c=mix(c,uColors2,smoothstep(1.0,2.0,x));c=mix(c,uColors3,smoothstep(2.0,3.0,x));c=mix(c,uColors4,smoothstep(3.0,4.0,x));c=mix(c,uColors5,smoothstep(4.0,5.0,x));return c;}
vec2 swirl(vec2 p,vec2 c,float ang,float r){vec2 d=p-c;float k=exp(-dot(d,d)/(r*r));return c+rot(ang*k)*d;}
vec2 flow(){return uFlowDirection<0.5?vec2(0.0,-1.0):uFlowDirection<1.5?vec2(0.0,1.0):uFlowDirection<2.5?vec2(1.0,0.0):vec2(-1.0,0.0);}
float field(vec2 q){
  float t=uT;
  float a=(noise(q*1.6+vec2(t*0.2,0.0))+0.5*noise(q*3.1-vec2(0.0,t*0.3)))/1.5;
  float b=(noise(q*1.9+vec2(11.3,t*0.25))+0.5*noise(q*2.7+vec2(t*0.2,7.7)))/1.5;
  float k=uFluidity;
  float h=clamp(0.5+0.5*(b-a)/k,0.0,1.0);
  return mix(b,a,h)-k*h*(1.0-h);
}
vec2 stir(vec2 p,vec3 c,float asp){return swirl(p,c.xy*vec2(asp,1.0),5.0*exp(-c.z*0.55)*sin(min(c.z*2.2,1.5708)),0.2+min(c.z,8.0)*0.06);}
void main(){
  vec2 fc=gl_FragCoord.xy;
  float asp=uResolution.x/uResolution.y;
  vec2 uv=fc/uResolution.y;
  vec2 m=uMouse*vec2(asp,1.0);
  vec2 p=uv;
  float pull=uHover*uMouseStrength;
  p=swirl(p,m,1.6*pull,uMouseRadius*0.7);
  p=stir(p,uClick0,asp);
  p=stir(p,uClick1,asp);
  p=p*5.5/uScale;
  float t=uT;
  // the slow warp is shared by the three samples below
  vec2 q=p+flow()*t*0.35;
  q+=(vec2(noise(q*1.3+vec2(0.0,t*0.3)),noise(q*1.3+vec2(5.2,-t*0.25)))-0.5)*1.1*uTurbulence;
  float e=1.5/uResolution.y*5.5/uScale;
  float f0=field(q);
  vec2 g=vec2(field(q+vec2(e,0.0))-f0,field(q+vec2(0.0,e))-f0)/e;
  float gm=max(length(g),1e-3);
  float lv=3.2;
  float s=abs(fract(f0*lv+0.5)-0.5)/lv;
  float dpx=s/gm*uScale/5.5*uResolution.y;
  float brk=noise(p*0.9+vec2(t*0.25,3.3))*0.6+noise(p*2.3-vec2(1.7,t*0.35))*0.4;
  float th=mix(-0.3,0.5,clamp(uShimmer/1.5,0.0,1.3));
  float vis=smoothstep(th,th+0.25,brk);
  float md=length(uv-m);
  float reveal=pull*exp(-md*md/(uMouseRadius*uMouseRadius*0.6));
  vis=clamp(vis+reveal*1.3,0.0,1.0);
  // strokes swell where they show most and taper to nothing
  float wpx=uLineWidth*uDpr*0.5+uRimWidth*4.0*uDpr*vis*vis;
  float core=smoothstep(wpx+1.2*uDpr,wpx-0.3*uDpr,dpx);
  float halo=pow(exp(-max(dpx-wpx,0.0)/(uRimWidth*14.0*uDpr*vis+0.001)),uSharpness*0.4)*0.6;
  float stroke=max(core,halo)*vis;
  float inn=uIntro>0.5?smoothstep(0.0,1.6,uIntroT):1.0;
  float a=clamp(stroke*uGlow*0.5*inn,0.0,1.0)*uOpacity;
  vec3 lc=pal(fract(f0*1.7+brk*0.5));
  if(uLightMode>0.5)lc=mix(lc*0.35,vec3(0.07),step(0.92,min(lc.r,min(lc.g,lc.b))));
  vec3 bg=uBackgroundColor;
  float ba=1.0-uTransparent;
  gl_FragColor=vec4(lc*a+bg*ba*(1.0-a)*uOpacity,a+ba*(1.0-a)*uOpacity);
}`;

/** Thin glowing lines traced where two layers of a churning fluid meet; most stay hidden until the cursor reveals and curls them. */
export function CurrentLines({
  preset = 'classic',
  colors = ['#ffffff', '#ffffff', '#ffffff'],
  speed = 0.5,
  scale = 1.6,
  turbulence = 1,
  fluidity = 0.1,
  rimWidth = 0.2,
  sharpness = 2.5,
  shimmer = 1.5,
  glow = 2,
  lineWidth = 1,
  flowDirection = 'down',
  mouseInteraction = true,
  mouseStrength = 1,
  mouseRadius = 0.35,
  mouseDampening = 0.15,
  clickSwirl = true,
  intro = true,
  lightMode = false,
  transparent = true,
  backgroundColor = '#120f17',
  opacity = 1,
  paused = false,
  mixBlendMode,
  dpr = 2,
  className,
  style,
}: CurrentLinesProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ preset, colors, speed, scale, turbulence, fluidity, rimWidth, sharpness, shimmer, glow, lineWidth, flowDirection, mouseInteraction, mouseStrength, mouseRadius, mouseDampening, clickSwirl, intro, lightMode, transparent, backgroundColor, opacity, paused, dpr });

  useEffect(() => {
    latest.current = { preset, colors, speed, scale, turbulence, fluidity, rimWidth, sharpness, shimmer, glow, lineWidth, flowDirection, mouseInteraction, mouseStrength, mouseRadius, mouseDampening, clickSwirl, intro, lightMode, transparent, backgroundColor, opacity, paused, dpr };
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
      if (latest.current.clickSwirl && inside) {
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
        const follow = 1 - Math.exp(-dt * (v.mouseDampening > 0 ? 1 / v.mouseDampening : 1000));
        mx += (px - mx) * follow;
        my += (py - my) * follow;
        hover += ((v.mouseInteraction && inside ? 1 : 0) - hover) * (1 - Math.exp(-dt * 3));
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
          ...palette('uColors', v.colors),
          uSpeed: v.speed,
          uScale: v.scale,
          uTurbulence: v.turbulence,
          uFluidity: v.fluidity,
          uRimWidth: v.rimWidth,
          uSharpness: v.sharpness,
          uShimmer: v.shimmer,
          uGlow: v.glow,
          uLineWidth: v.lineWidth,
          uFlowDirection: OPTIONS.flowDirection.indexOf(v.flowDirection),
          uMouseInteraction: v.mouseInteraction ? 1 : 0,
          uMouseStrength: v.mouseStrength,
          uMouseRadius: v.mouseRadius,
          uMouseDampening: v.mouseDampening,
          uClickSwirl: v.clickSwirl ? 1 : 0,
          uIntro: v.intro ? 1 : 0,
          uLightMode: v.lightMode ? 1 : 0,
          uTransparent: v.transparent ? 1 : 0,
          uBackgroundColor: color(v.backgroundColor),
          uOpacity: v.opacity,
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

  return <canvas ref={canvas} aria-hidden data-slot="current-lines" className={cn(cls.root, className)} style={{ mixBlendMode, ...style }} />;
}
