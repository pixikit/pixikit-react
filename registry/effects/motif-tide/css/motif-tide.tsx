'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './motif-tide.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type MotifTideProps = {
  /** A complete starting look; every pattern, wave and light prop below overrides the preset value when you pass it. */
  preset?: 'silk' | 'ocean' | 'pond' | 'lines' | 'terminal' | 'mesh';
  /** The mark that draws the surface: line traces it as flowing contour lines, glyph uses characters picked by brightness. Comes from the preset when not set. */
  pattern?: 'dot' | 'square' | 'plus' | 'line' | 'glyph';
  /** The shape of the moving surface: silk is draped fabric folds, swell is rolling parallel waves, ripple is rings travelling in from off screen. Comes from the preset when not set. */
  wave?: 'silk' | 'swell' | 'ripple';
  /** The one colour of the pattern; shadows, midtones and highlights all derive from it. A colour darker than the background prints like ink. */
  color?: string;
  /** Colour behind the pattern; pass transparent to show the page through. */
  backgroundColor?: string;
  /** Distance between marks in CSS pixels; smaller values give a finer print. Comes from the preset when not set. */
  spacing?: number;
  /** Largest mark as a fraction of the spacing. Comes from the preset when not set. */
  markSize?: number;
  /** How tall the surface is; deeper surfaces cast stronger shading and lift the marks along the crests. Comes from the preset when not set. */
  depth?: number;
  /** Angle of the light across the waves in degrees, from -90 to 90; 0 lights the folds head on, larger values graze them. Comes from the preset when not set. */
  light?: number;
  /** Strength of the glints where the surface catches the light. Comes from the preset when not set. */
  shine?: number;
  /** Spread between the quiet shadows and the lit areas. Comes from the preset when not set. */
  contrast?: number;
  /** How fast the surface moves; 0 freezes it while the cursor keeps working. Comes from the preset when not set. */
  speed?: number;
  /** Size of the waves; larger values give broader, calmer forms. Comes from the preset when not set. */
  scale?: number;
  /** Direction the waves travel in degrees; the light turns with it. Comes from the preset when not set. */
  direction?: number;
  /** Overall opacity of the pattern, from 0 to 1. */
  opacity?: number;
  /** Where the pattern fades into the background: center keeps the middle calm for a headline, bottom and top fade towards that edge. */
  fade?: 'edges' | 'center' | 'bottom' | 'top' | 'none';
  /** How far the fade reaches, from 0.05 to 1. */
  fadeSize?: number;
  /** Characters for the glyph pattern, ordered from the lightest to the densest. */
  characters?: string;
  /** Lets the cursor disturb the surface: moving it leaves a wake of ripples that catch the light, a click drops a splash. */
  interactive?: boolean;
  /** Radius of the patch of surface the cursor pushes, in CSS pixels. */
  cursorSize?: number;
  /** How hard the cursor pushes the surface, from 0 to 1. */
  cursorStrength?: number;
  /** On mount the marks fade in from the centre, then the surface rises and the light sweeps across it. */
  intro?: boolean;
  /** Freezes the surface; the cursor ripples keep working. */
  paused?: boolean;
  /** Extra class names for the canvas. */
  className?: string;
  /** Inline styles for the canvas. */
  style?: CSSProperties;
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const cls = {
  root: 'pk-motif-tide',
};

const OPTIONS = {
  preset: ['silk', 'ocean', 'pond', 'lines', 'terminal', 'mesh'],
  pattern: ['dot', 'square', 'plus', 'line', 'glyph'],
  wave: ['silk', 'swell', 'ripple'],
  fade: ['edges', 'center', 'bottom', 'top', 'none'],
} as const;


const PRESETS: Record<string, Record<string, unknown>> = {
  silk: { pattern: 'dot', wave: 'silk', spacing: 9, markSize: 0.95, depth: 0.95, light: 0, shine: 0.8, contrast: 1.2, speed: 0.35, scale: 1, direction: 20 },
  ocean: { pattern: 'dot', wave: 'swell', spacing: 10, markSize: 0.9, depth: 0.42, light: 0, shine: 1, contrast: 1.2, speed: 0.5, scale: 1, direction: 100 },
  pond: { pattern: 'dot', wave: 'ripple', spacing: 10, markSize: 0.9, depth: 0.55, light: 0, shine: 1.2, contrast: 1.2, speed: 0.5, scale: 1, direction: 35 },
  lines: { pattern: 'line', wave: 'silk', spacing: 12, markSize: 0.42, depth: 0.9, light: 0, shine: 0.6, contrast: 1.2, speed: 0.3, scale: 1, direction: 20 },
  terminal: { pattern: 'glyph', wave: 'ripple', spacing: 13, markSize: 0.95, depth: 0.75, light: 0, shine: 0.9, contrast: 1.4, speed: 0.3, scale: 1.1, direction: 200 },
  mesh: { pattern: 'plus', wave: 'silk', spacing: 14, markSize: 0.8, depth: 0.95, light: 0, shine: 1, contrast: 1.45, speed: 0.4, scale: 1.1, direction: 325 },
};

// a value left at its default follows the chosen preset
function withPreset<T extends { preset: string }>(raw: T): T {
  const next = PRESETS[raw.preset];
  if (!next || raw.preset === 'silk') return raw;
  const base = PRESETS['silk'];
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
uniform float uPattern;
uniform float uWave;
uniform vec3 uColor;
uniform vec3 uBackgroundColor;
uniform float uSpacing;
uniform float uMarkSize;
uniform float uDepth;
uniform float uLight;
uniform float uShine;
uniform float uContrast;
uniform float uSpeed;
uniform float uScale;
uniform float uDirection;
uniform float uOpacity;
uniform float uFade;
uniform float uFadeSize;
uniform float uInteractive;
uniform float uCursorSize;
uniform float uCursorStrength;
uniform float uIntro;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
uniform sampler2D uAtlas;uniform float uChars;
float rise;
float wake(vec2 px){
  float s=0.0;float r=uCursorSize*uDpr;
  for(int i=0;i<8;i++){
    vec3 q=i==0?uTrail0:i==1?uTrail1:i==2?uTrail2:i==3?uTrail3:i==4?uTrail4:i==5?uTrail5:i==6?uTrail6:uTrail7;
    if(q.z<3.0){float d=length(px-q.xy*uResolution);float x=(d-q.z*r*2.6)/(r*0.55);s+=sin(x*2.2)*exp(-x*x*0.6)*exp(-q.z*1.8);}
  }
  for(int i=0;i<4;i++){
    vec3 c=i==0?uClick0:i==1?uClick1:i==2?uClick2:uClick3;
    if(c.z<5.0){float d=length(px-c.xy*uResolution);float x=(d-c.z*r*5.0)/(r*0.7);s+=1.6*sin(x*2.2)*exp(-x*x*0.5)*exp(-c.z*1.0);}
  }
  return s*uCursorStrength*uInteractive;
}
float H(vec2 px){
  vec2 p=(px-0.5*uResolution)/(uDpr*260.0*uScale);
  float a=radians(uDirection);
  vec2 d=vec2(cos(a),sin(a));
  vec2 n=vec2(-d.y,d.x);
  float t=uT;
  float h;
  if(uWave<0.5){
    float along=dot(p,d);float across=dot(p,n);
    float w=sin(across*1.1+0.8*sin(along*0.7+t*0.3)+t*0.2)+0.5*sin(across*2.3-along*0.6-t*0.35);
    h=sin(along*3.4+w*1.9-t*1.1)*0.65+0.35*sin(along*1.6-across*0.9+w*1.1+t*0.6);
  }else if(uWave<1.5){
    float along=dot(p,d);
    h=sin(along*6.0-t*2.4+0.6*sin(dot(p,n)*1.7+t*0.4))*0.6+0.4*sin(along*10.5-t*3.4+1.3);
  }else{
    vec2 o=-d*2.6;
    float r=length(p-o);
    vec2 o2=n*2.4-d*1.2;
    h=sin(r*9.0-t*3.0)*0.6+0.4*sin(length(p-o2)*7.0-t*2.4);
  }
  return h*rise+wake(px)*0.4;
}
float fadeAt(vec2 uv){
  float s=max(uFadeSize,0.05);
  if(uFade<0.5){float e=min(min(uv.x,1.0-uv.x),min(uv.y,1.0-uv.y));return smoothstep(0.0,0.5*s,e);}
  if(uFade<1.5)return smoothstep(0.1*s,0.75*s,length((uv-0.5)*vec2(1.0,uResolution.y/uResolution.x)*2.0));
  if(uFade<2.5)return smoothstep(0.0,s,uv.y);
  if(uFade<3.5)return smoothstep(0.0,s,1.0-uv.y);
  return 1.0;
}
void main(){
  vec2 fc=gl_FragCoord.xy;
  float sp=uSpacing*uDpr;
  vec2 ctr=0.5*uResolution;
  float it=uIntro>0.5?uIntroT:99.0;
  rise=smoothstep(0.5,2.2,it);
  vec2 id=floor((fc-ctr)/sp+0.5);
  vec2 c=ctr+id*sp;
  bool lines=uPattern>2.5&&uPattern<3.5;
  vec2 sp_=lines?fc:c;
  float e=sp*0.75;
  float h=H(sp_);
  vec2 g=vec2(H(sp_+vec2(e,0.0))-h,H(sp_+vec2(0.0,e))-h)/e*uDpr*95.0*uDepth;
  float la=radians(uDirection+uLight);
  vec3 L=normalize(vec3(cos(la),sin(la),0.75-0.5*abs(uLight)/90.0));
  vec3 n=normalize(vec3(-g,1.0));
  float dif=max(dot(n,L),0.0);
  float sweep=smoothstep(1.2,3.0,it);
  float b=0.02+0.42*pow(dif,1.7)*mix(0.35,1.0,sweep);
  b=clamp((b-0.2)*uContrast+0.2,0.0,1.0);
  float spec=pow(max(dot(n,normalize(L+vec3(0.0,0.0,1.0))),0.0),90.0)*uShine*sweep;
  float lift=0.5+0.5*h;
  b=clamp(b*(0.55+0.6*lift*min(uDepth,1.0))+spec*1.1,0.0,1.0);
  float appear=smoothstep(0.0,0.6,it*1.6-length((sp_-ctr)/uResolution.y)*1.6);
  float fd=fadeAt(sp_/uResolution)*appear;
  float size=uMarkSize*sp*0.5*sqrt(b)*fd;
  vec2 f=fc-c;
  float m=0.0;
  float aa=0.75*uDpr;
  if(uPattern<0.5)m=smoothstep(size+aa,size-aa,length(f));
  else if(uPattern<1.5){vec2 q=abs(f);m=smoothstep(size*0.9+aa,size*0.9-aa,max(q.x,q.y));}
  else if(uPattern<2.5){vec2 q=abs(f);float th=max(size*0.28,0.5*uDpr);m=max(smoothstep(th+aa,th-aa,q.y)*step(q.x,size),smoothstep(th+aa,th-aa,q.x)*step(q.y,size));}
  else if(uPattern<3.5){
    float k=h*0.5*uDepth*3.0+dot(fc-ctr,vec2(-sin(radians(uDirection)),cos(radians(uDirection))))/sp;
    float w=1.2*uDpr/sp;
    float s=abs(fract(k)-0.5);
    float th=uMarkSize*0.5*sqrt(b)*fd;
    m=smoothstep(th*0.5+w,th*0.5-w,s);
  }else{
    float n_=max(uChars,1.0);
    float idx=min(floor(b*fd*(n_+0.999)),n_)-1.0;
    if(idx>=0.0){vec2 q=f/(sp*uMarkSize)+0.5;if(q.x>0.0&&q.x<1.0&&q.y>0.0&&q.y<1.0)m=texture2D(uAtlas,vec2((idx+q.x)/n_,q.y)).r;}
  }
  float tone=uPattern>3.5?mix(0.4,1.0,b):mix(0.3,0.8,b)+spec*0.9;
  float a=clamp(m*tone,0.0,1.0)*uOpacity;
  vec3 bg=uBackgroundColor;
  float ba=uBackgroundColorA;
  gl_FragColor=vec4(uColor*a+bg*ba*(1.0-a),a+ba*(1.0-a));
}`;

/** A moving surface drawn in one colour by a grid of marks (dots, squares, plus signs, contour lines or characters) whose size follows the light on its folds. */
export function MotifTide({
  preset = 'silk',
  pattern = 'dot',
  wave = 'silk',
  color = '#ffffff',
  backgroundColor = '#000000',
  spacing = 9,
  markSize = 0.95,
  depth = 0.95,
  light = 0,
  shine = 0.8,
  contrast = 1.2,
  speed = 0.35,
  scale = 1,
  direction = 20,
  opacity = 1,
  fade = 'edges',
  fadeSize = 0.5,
  characters = '.:-=+*#%@',
  interactive = true,
  cursorSize = 50,
  cursorStrength = 0.6,
  intro = true,
  paused = false,
  className,
  style,
}: MotifTideProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ preset, pattern, wave, color, backgroundColor, spacing, markSize, depth, light, shine, contrast, speed, scale, direction, opacity, fade, fadeSize, characters, interactive, cursorSize, cursorStrength, intro, paused });

  useEffect(() => {
    latest.current = { preset, pattern, wave, color, backgroundColor, spacing, markSize, depth, light, shine, contrast, speed, scale, direction, opacity, fade, fadeSize, characters, interactive, cursorSize, cursorStrength, intro, paused };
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

    const gl = el.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true });
    const atlas = document.createElement('canvas');
    const pen = atlas.getContext('2d');
    const texture = gl ? gl.createTexture() : null;
    const extra = { uChars: 1 };
    let key = '';
    // the glyph pattern samples its characters from one strip, lightest first
    const tick = () => {
      const chars = Array.from(read().characters || '.');
      const next = chars.join('');
      if (!gl || !pen || !texture || next === key) return;
      key = next;
      atlas.width = 64 * chars.length;
      atlas.height = 64;
      pen.clearRect(0, 0, atlas.width, 64);
      pen.font = '600 52px ui-monospace, SFMono-Regular, Menlo, monospace';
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
    const dispose = () => {
      if (gl && texture) gl.deleteTexture(texture);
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
        const follow = 1 - Math.exp(-dt * 9);
        mx += (px - mx) * follow;
        my += (py - my) * follow;
        hover += ((inside ? 1 : 0) - hover) * (1 - Math.exp(-dt * 5));
        tick();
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
          uPattern: OPTIONS.pattern.indexOf(v.pattern),
          uWave: OPTIONS.wave.indexOf(v.wave),
          uColor: color(v.color),
          uBackgroundColor: color(v.backgroundColor),
          uBackgroundColorA: v.backgroundColor === 'transparent' ? 0 : 1,
          uSpacing: v.spacing,
          uMarkSize: v.markSize,
          uDepth: v.depth,
          uLight: v.light,
          uShine: v.shine,
          uContrast: v.contrast,
          uSpeed: v.speed,
          uScale: v.scale,
          uDirection: v.direction,
          uOpacity: v.opacity,
          uFade: OPTIONS.fade.indexOf(v.fade),
          uFadeSize: v.fadeSize,
          uInteractive: v.interactive ? 1 : 0,
          uCursorSize: v.cursorSize,
          uCursorStrength: v.cursorStrength,
          uIntro: v.intro ? 1 : 0,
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
  }, []);

  return <canvas ref={canvas} aria-hidden data-slot="motif-tide" className={cn(cls.root, className)} style={style} />;
}
