'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './ascii-horizon.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type AsciiHorizonProps = {
  /** A ready-made look; every prop you set yourself still wins over it. */
  preset?: 'atmosphere' | 'lagoon' | 'rose' | 'corona';
  /** Two to six colours for the light, from the edge of the shadow to the brightest point; horizon spreads the last colour across the sky and runs the others toward the glow at the top. Dark areas stay transparent. */
  colors?: string[];
  /** Horizon glows over a dark curve, pinch is a band of light squeezed in the middle, rise glows up from the bottom and eclipse rings a dark disc. */
  shape?: 'horizon' | 'pinch' | 'rise' | 'eclipse';
  /** Character set from dimmest to brightest: letters, classic, binary, blocks or dots, or your own string of characters. */
  characters?: 'letters' | 'classic' | 'binary' | 'blocks' | 'dots' | (string & {});
  /** Height of each character cell in px. */
  cellSize?: number;
  /** Share of cells that show a character, from 0 to 1; brighter areas fill in first. */
  density?: number;
  /** How strongly the characters stand out from the gradient. */
  glyphOpacity?: number;
  /** Opacity of the gradient behind the characters; at 0 only the characters are left. */
  gradientOpacity?: number;
  /** Soft glow around the characters, from 0 to 1.5. */
  glow?: number;
  /** Share of characters drawn out of focus, from 0 to 1. */
  depthOfField?: number;
  /** How often characters swap with their neighbours in brightness, from 0 to 1. */
  flicker?: number;
  /** How soft the edges of the shape are, from 0 to 1. */
  softness?: number;
  /** Size of the shape, from 0.4 to 2.5. */
  scale?: number;
  /** How much the light wavers as it drifts, from 0 to 2. */
  flow?: number;
  /** Speed of the drift; 0 holds the shape still. */
  speed?: number;
  /** Strength of the film grain, from 0 to 0.4. */
  grain?: number;
  /** Picks a different drift and a different pattern of characters. */
  variation?: number;
  /** Scrambles the characters under the cursor as it moves; they settle back a moment later. */
  mouseInteraction?: boolean;
  /** Size of the scrambled area around the cursor, relative to the container height. */
  scrambleRadius?: number;
  /** Wave sends a ring of scrambled characters out from the click, burst scrambles a patch under it. */
  clickEffect?: 'wave' | 'burst' | 'none';
  /** Fades the light in from its source while the characters decode. */
  intro?: boolean;
  /** Draws the gradient as a wash on light backgrounds, with characters a shade darker. */
  lightMode?: boolean;
  /** Font used for the characters; monospaced fonts keep the grid even. */
  fontFamily?: string;
  /** Highest device pixel ratio drawn. */
  dpr?: number;
  /** Extra class names for the canvas. */
  className?: string;
  /** Inline styles for the canvas. */
  style?: CSSProperties;
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const cls = {
  root: 'pk-ascii-horizon',
};

const OPTIONS = {
  preset: ['atmosphere', 'lagoon', 'rose', 'corona'],
  shape: ['horizon', 'pinch', 'rise', 'eclipse'],
  clickEffect: ['wave', 'burst', 'none'],
} as const;


const PRESETS: Record<string, Record<string, unknown>> = {
  atmosphere: { colors: ['#1e3fd8', '#f6f8ff', '#a5d8ff', '#38bdf8'], shape: 'horizon', characters: 'letters', cellSize: 18 },
  lagoon: { colors: ['#0d9488', '#5eead4', '#f0fdfa'], shape: 'pinch', characters: 'classic', cellSize: 16 },
  rose: { colors: ['#9f1239', '#f43f5e', '#fda4af', '#fff1f2'], shape: 'rise', cellSize: 22 },
  corona: { colors: ['#78350f', '#f59e0b', '#fffbeb'], shape: 'eclipse', cellSize: 15, characters: 'binary' },
};

// a value left at its default follows the chosen preset
function withPreset<T extends { preset: string }>(raw: T): T {
  const next = PRESETS[raw.preset];
  if (!next || raw.preset === 'atmosphere') return raw;
  const base = PRESETS['atmosphere'];
  const out: Record<string, unknown> = { ...raw };
  for (const key in next) {
    if (String(out[key]).toLowerCase() === String(base[key]).toLowerCase()) out[key] = next[key];
  }
  return out as unknown as T;
}

const FRAGMENT = `uniform float uT;uniform float uDpr;uniform vec2 uMouse;uniform float uHover;uniform float uIntroT;
uniform vec3 uClick0;uniform vec3 uClick1;uniform vec3 uClick2;uniform vec3 uClick3;
uniform vec3 uTrail0;uniform vec3 uTrail1;uniform vec3 uTrail2;uniform vec3 uTrail3;uniform vec3 uTrail4;uniform vec3 uTrail5;uniform vec3 uTrail6;uniform vec3 uTrail7;
uniform float uPreset;
uniform vec3 uColors0;uniform vec3 uColors1;uniform vec3 uColors2;uniform vec3 uColors3;uniform vec3 uColors4;uniform vec3 uColors5;uniform float uColorsN;
uniform float uShape;
uniform float uCellSize;
uniform float uDensity;
uniform float uGlyphOpacity;
uniform float uGradientOpacity;
uniform float uGlow;
uniform float uDepthOfField;
uniform float uFlicker;
uniform float uSoftness;
uniform float uScale;
uniform float uFlow;
uniform float uSpeed;
uniform float uGrain;
uniform float uVariation;
uniform float uMouseInteraction;
uniform float uScrambleRadius;
uniform float uClickEffect;
uniform float uIntro;
uniform float uLightMode;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
uniform sampler2D uAtlas;uniform float uChars;
vec3 pal(float t){float x=clamp(t,0.0,1.0)*(uColorsN-1.0);vec3 c=uColors0;c=mix(c,uColors1,smoothstep(0.0,1.0,x));c=mix(c,uColors2,smoothstep(1.0,2.0,x));c=mix(c,uColors3,smoothstep(2.0,3.0,x));c=mix(c,uColors4,smoothstep(3.0,4.0,x));c=mix(c,uColors5,smoothstep(4.0,5.0,x));return c;}
// x: palette position, y: coverage, z: brightness, w: share of the palette over the first colour
vec4 light(vec2 uv){
  float asp=uResolution.x/uResolution.y;
  vec2 p=(uv-0.5)*vec2(asp,1.0);
  float t=uT*0.25+uVariation*7.3;
  float wv=uFlow*(0.06*sin(p.x*2.3+t*1.7)+0.04*sin(p.x*5.1-t*2.3+p.y*2.0)+0.05*(noise(p*2.2+t)-0.5));
  float soft=mix(0.03,0.3,uSoftness);
  float n1=max(uColorsN-1.0,1.0);
  if(uShape<0.5){
    float R=3.5;
    float d=length(p-vec2(0.08*sin(t),-0.5+0.38*uScale-R+0.03*cos(t*1.3)))-R+wv;
    float fld=smoothstep(0.1,0.34,d);
    float u=clamp((0.75*uScale-length(p-vec2(0.0,0.89)))/0.4,0.0,1.0);
    return vec4((n1-u*(n1-1.0))/n1,smoothstep(-soft*0.6,soft*0.6,d),mix(0.2,0.6,fld)+0.4*u,fld);
  }
  if(uShape<1.5){
    float w=(0.2+0.25*p.x*p.x)*uScale;
    float bnd=1.0-abs(p.y+wv+0.04*sin(t))/w;
    float el=length(p/(vec2(0.53,0.1)*uScale));
    float I=clamp(0.4*clamp(bnd,0.0,1.0)*clamp(bnd,0.0,1.0)+0.5*smoothstep(1.7,0.6,el)*smoothstep(0.0,0.3,bnd),0.0,1.0);
    return vec4(I,smoothstep(0.0,soft*1.2,bnd),I,1.0);
  }
  if(uShape<2.5){
    vec2 q=p-vec2(0.05*sin(t),-0.75);
    float e=length(vec2(q.x/2.2,q.y))/uScale-wv;
    float I=clamp((0.72-e)/0.55,0.0,1.0);
    return vec4(I,smoothstep(0.0,soft,0.78-e),I,1.0);
  }
  float d=length(p+vec2(0.03*sin(t),0.03*cos(t*1.2)))-0.24*uScale;
  float I=0.85*exp(-max(d,0.0)/(0.07*(1.0+wv*8.0)))*smoothstep(0.0,0.015,d);
  float X=0.9*exp(-max(d,0.0)/(0.03*(1.0+wv*8.0)))*smoothstep(0.0,0.015,d);
  return vec4(X,smoothstep(0.0,0.012,d)*smoothstep(0.02,0.02+soft*0.6,I),I,1.0);
}
vec3 tone(vec4 l){return mix(pal(0.0),pal(l.x),l.w);}
float scramble(vec2 c){
  float s=0.0;
  float r=uScrambleRadius*uResolution.y;
  for(int i=0;i<8;i++){
    vec3 q=i==0?uTrail0:i==1?uTrail1:i==2?uTrail2:i==3?uTrail3:i==4?uTrail4:i==5?uTrail5:i==6?uTrail6:uTrail7;
    if(q.z<1.2){float d=length(c-q.xy*uResolution);s=max(s,smoothstep(r,r*0.3,d)*(1.0-q.z/1.2));}
  }
  s*=uMouseInteraction;
  if(uClickEffect<1.5){
    for(int i=0;i<4;i++){
      vec3 k=i==0?uClick0:i==1?uClick1:i==2?uClick2:uClick3;
      if(k.z<4.0){float d=length(c-k.xy*uResolution);
        if(uClickEffect<0.5){float x=(d-k.z*uResolution.y*0.55)/(r*0.8+12.0);s=max(s,exp(-x*x)*(1.0-k.z/4.0));}
        else s=max(s,smoothstep(r*2.4,r*0.6,d)*(1.0-smoothstep(0.0,1.4,k.z)));}
    }
  }
  return s;
}
void main(){
  vec2 fc=gl_FragCoord.xy;
  vec2 cell=vec2(0.6,1.0)*uCellSize*uDpr;
  vec2 id=floor(fc/cell);
  vec2 c=(id+0.5)*cell;
  vec4 lg=light(fc/uResolution);
  vec4 lc=light(c/uResolution);
  float it=uIntro>0.5?uIntroT:99.0;
  float fadeIn=smoothstep(0.0,1.6,it*1.2-lc.z*0.9);
  vec3 gcol=tone(lg);
  float ga=lg.y*uGradientOpacity*fadeIn;
  float seed=hash(id+uVariation*13.1);
  float tk=floor(uT*6.0);
  float fl=step(1.0-uFlicker*0.35,hash(id+tk*0.37+uVariation));
  float sc=scramble(c);
  float decode=1.0-smoothstep(0.4,2.2,it*1.1-lc.z);
  float jitter=(hash(id+floor(uTime*14.0)*1.7)-0.5);
  float b=clamp(lc.y*(0.12+0.88*lc.z)+(seed-0.5)*0.45+fl*(hash(id+tk)-0.5)*0.3+max(sc,decode*uIntro)*jitter*1.2,0.0,1.0);
  float show=step(1.0-uDensity,0.999-seed*(1.0-b*0.85))*step(0.02,lc.y);
  float n=max(uChars,1.0);
  float idx=clamp(floor(b*n),0.0,n-1.0);
  vec2 q=(fc-id*cell)/cell;
  float blur=step(1.0-uDepthOfField,hash(id+5.1+uVariation));
  float g=texture2D(uAtlas,vec2((idx+0.5+(q.x-0.5)*0.62)/n,q.y)).r;
  float halo=exp(-dot(q-0.5,q-0.5)*7.0)*step(0.5,idx);
  g=mix(g,halo*0.6,blur);
  float ga2=show*fadeIn*(g*uGlyphOpacity+halo*uGlow*0.35);
  vec3 ink=uLightMode>0.5?tone(lc)*0.55:mix(tone(lc),vec3(1.0),0.3+0.4*sc);
  vec3 wash=uLightMode>0.5?mix(vec3(1.0),gcol,0.75):gcol;
  float a=clamp(ga+ga2*(1.0-ga*0.4),0.0,1.0);
  vec3 col=mix(wash,ink,clamp(ga2,0.0,1.0));
  col+=(hash(fc+fract(uTime)*19.0)-0.5)*uGrain*0.6;
  gl_FragColor=vec4(clamp(col,0.0,1.0)*a,a);
}`;

/** A drifting shape of gradient light printed in characters: brighter light picks denser characters, and the cursor scrambles them. */
export function AsciiHorizon({
  preset = 'atmosphere',
  colors = ['#1e3fd8', '#f6f8ff', '#a5d8ff', '#38bdf8'],
  shape = 'horizon',
  characters = 'letters',
  cellSize = 18,
  density = 0.8,
  glyphOpacity = 0.85,
  gradientOpacity = 0.9,
  glow = 0.2,
  depthOfField = 0,
  flicker = 0.2,
  softness = 0.5,
  scale = 1,
  flow = 0.5,
  speed = 1,
  grain = 0.08,
  variation = 0,
  mouseInteraction = true,
  scrambleRadius = 0.1,
  clickEffect = 'wave',
  intro = true,
  lightMode = false,
  fontFamily = '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  dpr = 2,
  className,
  style,
}: AsciiHorizonProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ preset, colors, shape, characters, cellSize, density, glyphOpacity, gradientOpacity, glow, depthOfField, flicker, softness, scale, flow, speed, grain, variation, mouseInteraction, scrambleRadius, clickEffect, intro, lightMode, fontFamily, dpr });

  useEffect(() => {
    latest.current = { preset, colors, shape, characters, cellSize, density, glyphOpacity, gradientOpacity, glow, depthOfField, flicker, softness, scale, flow, speed, grain, variation, mouseInteraction, scrambleRadius, clickEffect, intro, lightMode, fontFamily, dpr };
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

    const gl = el.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true });
    const atlas = document.createElement('canvas');
    const pen = atlas.getContext('2d');
    const texture = gl ? gl.createTexture() : null;
    const extra = { uChars: 1 };
    let key = '';
    // the characters are sampled from one strip, dimmest first
    const tick = () => {
      const v = read();
      const chars = Array.from((({ letters: ' =+xX0S8#@', classic: ' .:-=+*#%@', binary: ' 01', blocks: ' ░▒▓█', dots: ' .·•●' } as Record<string, string>)[v.characters] ?? v.characters) || '.');
      const font = v.fontFamily;
      const next = chars.join('') + font;
      if (!gl || !pen || !texture || next === key) return;
      key = next;
      atlas.width = 64 * chars.length;
      atlas.height = 64;
      pen.clearRect(0, 0, atlas.width, 64);
      pen.font = '600 52px ' + font;
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      pen.fillStyle = '#fff';
      chars.forEach((ch, i) => pen.fillText(ch, i * 64 + 32, 34));
      extra.uChars = chars.length;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };
    document.fonts?.ready.then(() => {
      key = '';
    });
    const dispose = () => {
      if (gl && texture) gl.deleteTexture(texture);
    };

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
        real += dt;
        const follow = 1 - Math.exp(-dt * 9);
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
          uTrail0: trail[0] ? [trail[0][0], trail[0][1], real - trail[0][2]] : [0, 0, 99],
          uTrail1: trail[1] ? [trail[1][0], trail[1][1], real - trail[1][2]] : [0, 0, 99],
          uTrail2: trail[2] ? [trail[2][0], trail[2][1], real - trail[2][2]] : [0, 0, 99],
          uTrail3: trail[3] ? [trail[3][0], trail[3][1], real - trail[3][2]] : [0, 0, 99],
          uTrail4: trail[4] ? [trail[4][0], trail[4][1], real - trail[4][2]] : [0, 0, 99],
          uTrail5: trail[5] ? [trail[5][0], trail[5][1], real - trail[5][2]] : [0, 0, 99],
          uTrail6: trail[6] ? [trail[6][0], trail[6][1], real - trail[6][2]] : [0, 0, 99],
          uTrail7: trail[7] ? [trail[7][0], trail[7][1], real - trail[7][2]] : [0, 0, 99],
          uPreset: OPTIONS.preset.indexOf(v.preset),
          ...palette('uColors', v.colors),
          uShape: OPTIONS.shape.indexOf(v.shape),
          uCellSize: v.cellSize,
          uDensity: v.density,
          uGlyphOpacity: v.glyphOpacity,
          uGradientOpacity: v.gradientOpacity,
          uGlow: v.glow,
          uDepthOfField: v.depthOfField,
          uFlicker: v.flicker,
          uSoftness: v.softness,
          uScale: v.scale,
          uFlow: v.flow,
          uSpeed: v.speed,
          uGrain: v.grain,
          uVariation: v.variation,
          uMouseInteraction: v.mouseInteraction ? 1 : 0,
          uScrambleRadius: v.scrambleRadius,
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

  return <canvas ref={canvas} aria-hidden data-slot="ascii-horizon" className={cn(cls.root, className)} style={style} />;
}
