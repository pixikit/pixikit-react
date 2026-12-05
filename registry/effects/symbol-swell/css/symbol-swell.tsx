'use client';

import { useEffect, useRef } from 'react';
import './symbol-swell.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type SymbolSwellProps = {
  /** Optional text carved out of the field: cells under the glyphs stay empty and the waves flow around them. */
  text?: string;
  /** CSS font family used to draw the text cutout. */
  fontFamily?: string;
  /** Font weight of the text cutout. */
  fontWeight?: string | number;
  /** Text height as a fraction of the container height; long text shrinks to fit the width. */
  textSize?: number;
  /** mixed draws dark bands as triangles, mid bands as circles and bright bands as squares; the others use one glyph and vary its size per band instead. */
  shapes?: 'mixed' | 'squares' | 'circles' | 'triangles';
  /** Size of one grid cell in CSS pixels. */
  cellSize?: number;
  /** Glyph size as a fraction of the cell. */
  dotSize?: number;
  /** Glyph colour; one flat colour for the whole field. */
  color?: string;
  /** Colour the glyphs step towards inside a splash. */
  hoverColor?: string;
  /** Background colour behind the glyphs. */
  backgroundColor?: string;
  /** How fast the wave bands morph over time; 0 freezes them. */
  speed?: number;
  /** Size of the wave bands; larger values give broader, calmer swells. */
  scale?: number;
  /** How sharply the field is cut into its three bands. */
  contrast?: number;
  /** Shifts the balance between dark, mid and bright bands. */
  brightness?: number;
  /** Drift speed of the field in cells per second; 0 evolves in place. */
  flow?: number;
  /** Drift direction in degrees, used when flow is above 0. */
  direction?: number;
  /** Strength of the radial fade into the background towards the edges; 0 disables it. */
  fade?: number;
  /** Lets the cursor splash into the field, lighting up the glyphs under it and along its path. */
  interactive?: boolean;
  /** Size of a cursor splash in CSS pixels. */
  splashRadius?: number;
  /** How brightly a splash lights the glyphs under the cursor; low values barely show. */
  splashStrength?: number;
  /** Bloom on lit glyphs; 0 turns the glow off. */
  glow?: number;
  /** Plays a spawn animation on mount: the shapes pop in along a wave that travels from the centre to the corners. */
  intro?: boolean;
  /** Length of the intro wave in seconds. */
  introDuration?: number;
  /** Change this value to replay the intro wave without remounting. */
  introKey?: string | number;
  /** Freezes the wave motion; splashes keep working. */
  paused?: boolean;
  /** Called when WebGL is unavailable; the canvas stays empty. */
  onError?: (error: Error) => void;
  /** Extra class names for the canvas. */
  className?: string;
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const cls = {
  root: 'pk-symbol-swell',
};

const OPTIONS = {
  shapes: ['mixed', 'squares', 'circles', 'triangles'],
} as const;


const FRAGMENT = `uniform float uT;uniform float uDpr;uniform vec2 uMouse;uniform float uHover;uniform float uIntroT;
uniform vec3 uClick0;uniform vec3 uClick1;uniform vec3 uClick2;uniform vec3 uClick3;
uniform vec3 uTrail0;uniform vec3 uTrail1;uniform vec3 uTrail2;uniform vec3 uTrail3;uniform vec3 uTrail4;uniform vec3 uTrail5;uniform vec3 uTrail6;uniform vec3 uTrail7;
uniform float uTextSize;
uniform float uShapes;
uniform float uCellSize;
uniform float uDotSize;
uniform vec3 uColor;
uniform vec3 uHoverColor;
uniform vec3 uBackgroundColor;
uniform float uSpeed;
uniform float uScale;
uniform float uContrast;
uniform float uBrightness;
uniform float uFlow;
uniform float uDirection;
uniform float uFade;
uniform float uInteractive;
uniform float uSplashRadius;
uniform float uSplashStrength;
uniform float uGlow;
uniform float uIntro;
uniform float uIntroDuration;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
uniform sampler2D uMask;
float sdTri(vec2 p){p.y+=0.12;float k=1.7320508;p.x=abs(p.x)-0.5;p.y=p.y+0.5/k;if(p.x+k*p.y>0.0)p=vec2(p.x-k*p.y,-k*p.x-p.y)/2.0;p.x-=clamp(p.x,-1.0,0.0);return -length(p)*sign(p.y);}
float glyphD(float kind,vec2 p){
  if(kind<0.5)return sdTri(p*0.82)/0.82;
  if(kind<1.5)return length(p)-0.5;
  vec2 a=abs(p)-0.44;return max(a.x,a.y);
}
void main(){
  vec2 fc=gl_FragCoord.xy;
  float cs=uCellSize*uDpr;
  vec2 grid=ceil(uResolution/cs);
  vec2 id=floor(fc/cs);
  vec2 f=fract(fc/cs)-0.5;
  vec2 c=id+0.5;
  float t=uT;
  float da=radians(uDirection);
  vec2 q=(c-uFlow*t*vec2(cos(da),sin(da))*1.0)/(34.0*uScale);
  float v=0.5+0.5*sin(q.x*2.1+1.6*sin(q.y*1.3+t*0.35)+t*0.25);
  v+=0.5+0.5*sin(length(q-vec2(1.2,0.9)+0.6*vec2(sin(t*0.21),cos(t*0.17)))*3.4-t*0.5);
  v+=0.5+0.5*sin((q.x-q.y)*1.5+1.3*sin(q.x*0.9-t*0.3));
  v/=3.0;
  // splashes: lit patches under the cursor trail and clicks, steeply brighter with strength
  float lit=0.0;
  float sr=uSplashRadius*uDpr;
  float gain=uSplashStrength/2.5;
  gain=gain*gain*1.25;
  for(int i=0;i<8;i++){
    vec3 s=i==0?uTrail0:i==1?uTrail1:i==2?uTrail2:i==3?uTrail3:i==4?uTrail4:i==5?uTrail5:i==6?uTrail6:uTrail7;
    if(s.z<4.0){float d=length(c*cs-s.xy*uResolution);lit=max(lit,smoothstep(sr,sr*0.7,d)*gain*exp(-s.z*1.1));}
  }
  for(int i=0;i<4;i++){
    vec3 s=i==0?uClick0:i==1?uClick1:i==2?uClick2:uClick3;
    if(s.z<5.0){float d=length(c*cs-s.xy*uResolution);lit=max(lit,smoothstep(sr*1.1,sr*0.75,d)*gain*exp(-s.z*0.9));}
  }
  lit*=uInteractive;
  float lv=(v-0.5)*uContrast*1.6+0.5+(uBrightness-0.4)*0.9+0.1+lit*0.5;
  float band=lv<0.38?0.0:lv<0.62?1.0:2.0;
  float kind=uShapes<0.5?band:uShapes<1.5?2.0:uShapes<2.5?1.0:0.0;
  float size=uDotSize*(uShapes<0.5?(band<0.5?0.95:band<1.5?0.95:1.0):mix(0.42,1.0,band*0.5));
  float pop=uIntro>0.5?clamp((uIntroT/uIntroDuration*1.5-length((c-0.5*grid)/grid)*1.3)*4.0,0.0,1.0):1.0;
  pop=pop*pop*(3.0-2.0*pop)*(1.0+0.35*sin(pop*3.14159));
  size*=pop;
  float d=glyphD(kind,f/max(size,1e-3))*size*cs;
  float m=smoothstep(0.7*uDpr,-0.7*uDpr,d);
  float glowm=uGlow*clamp(lit,0.0,1.0)*exp(-max(d,0.0)/(0.35*cs));
  float cut=texture2D(uMask,c/grid).r;
  float shade=1.0;
  vec3 ink=mix(uColor*shade,uHoverColor,clamp(lit*1.4,0.0,1.0));
  float a=max(m,glowm*0.6)*step(cut,0.5);
  vec2 un=(fc/uResolution-0.5)*2.0;
  float vig=1.0-uFade*2.2*smoothstep(0.35,1.35,length(un));
  vec3 col=mix(uBackgroundColor,ink,a*clamp(vig,0.0,1.0));
  gl_FragColor=vec4(col,1.0);
}`;

/** A grid of small triangles, circles and squares that maps slow wave bands, lights up under the cursor and can carve text out of the field. */
export function SymbolSwell({
  text = '',
  fontFamily = 'Geist, "Geist Sans", system-ui, sans-serif',
  fontWeight = 500,
  textSize = 0.6,
  shapes = 'mixed',
  cellSize = 10,
  dotSize = 0.75,
  color = '#929292',
  hoverColor = '#ffffff',
  backgroundColor = '#000000',
  speed = 1,
  scale = 1,
  contrast = 1,
  brightness = 0.4,
  flow = 0,
  direction = 0,
  fade = 0.25,
  interactive = true,
  splashRadius = 40,
  splashStrength = 0.4,
  glow = 0.35,
  intro = true,
  introDuration = 1.6,
  introKey = 0,
  paused = false,
  onError,
  className,
}: SymbolSwellProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ text, fontFamily, fontWeight, textSize, shapes, cellSize, dotSize, color, hoverColor, backgroundColor, speed, scale, contrast, brightness, flow, direction, fade, interactive, splashRadius, splashStrength, glow, intro, introDuration, introKey, paused, onError });

  useEffect(() => {
    latest.current = { text, fontFamily, fontWeight, textSize, shapes, cellSize, dotSize, color, hoverColor, backgroundColor, speed, scale, contrast, brightness, flow, direction, fade, interactive, splashRadius, splashStrength, glow, intro, introDuration, introKey, paused, onError };
  });

  const replay = useRef(0);

  useEffect(() => {
    replay.current += 1;
  }, [introKey]);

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
    let seen = replay.current;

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

    const gl = el.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true });
    const mask = document.createElement('canvas');
    const pen = mask.getContext('2d');
    const texture = gl ? gl.createTexture() : null;
    let key = '';
    // one texel per grid cell: white where the text covers the cell
    const tick = () => {
      const v = latest.current;
      const cols = Math.max(1, Math.ceil(el.clientWidth / v.cellSize));
      const rows = Math.max(1, Math.ceil(el.clientHeight / v.cellSize));
      const next = [v.text, v.fontFamily, v.fontWeight, v.textSize, cols, rows].join('|');
      if (!gl || !pen || !texture || next === key) return;
      key = next;
      mask.width = cols;
      mask.height = rows;
      pen.clearRect(0, 0, cols, rows);
      if (v.text) {
        let size = rows * v.textSize;
        pen.font = v.fontWeight + ' ' + size + 'px ' + v.fontFamily;
        const wide = pen.measureText(v.text).width;
        if (wide > cols * 0.9) size *= (cols * 0.9) / wide;
        pen.font = v.fontWeight + ' ' + size + 'px ' + v.fontFamily;
        pen.textAlign = 'center';
        pen.textBaseline = 'middle';
        pen.fillStyle = '#fff';
        pen.fillText(v.text, cols / 2, rows / 2 + size * 0.04);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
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
      onUnsupported: () => latest.current.onError?.(new Error('WebGL is not available')),
      maxDpr: 2,
      uniforms: (): Record<string, ShaderValue> => {
        const v = latest.current;
        if (seen !== replay.current) {
          seen = replay.current;
          age = 0;
        }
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
          uTrail0: trail[0] ? [trail[0][0], trail[0][1], real - trail[0][2]] : [0, 0, 99],
          uTrail1: trail[1] ? [trail[1][0], trail[1][1], real - trail[1][2]] : [0, 0, 99],
          uTrail2: trail[2] ? [trail[2][0], trail[2][1], real - trail[2][2]] : [0, 0, 99],
          uTrail3: trail[3] ? [trail[3][0], trail[3][1], real - trail[3][2]] : [0, 0, 99],
          uTrail4: trail[4] ? [trail[4][0], trail[4][1], real - trail[4][2]] : [0, 0, 99],
          uTrail5: trail[5] ? [trail[5][0], trail[5][1], real - trail[5][2]] : [0, 0, 99],
          uTrail6: trail[6] ? [trail[6][0], trail[6][1], real - trail[6][2]] : [0, 0, 99],
          uTrail7: trail[7] ? [trail[7][0], trail[7][1], real - trail[7][2]] : [0, 0, 99],
          uTextSize: v.textSize,
          uShapes: OPTIONS.shapes.indexOf(v.shapes),
          uCellSize: v.cellSize,
          uDotSize: v.dotSize,
          uColor: color(v.color),
          uHoverColor: color(v.hoverColor),
          uBackgroundColor: color(v.backgroundColor),
          uSpeed: v.speed,
          uScale: v.scale,
          uContrast: v.contrast,
          uBrightness: v.brightness,
          uFlow: v.flow,
          uDirection: v.direction,
          uFade: v.fade,
          uInteractive: v.interactive ? 1 : 0,
          uSplashRadius: v.splashRadius,
          uSplashStrength: v.splashStrength,
          uGlow: v.glow,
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
      dispose();
      window.removeEventListener('pointermove', local);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return <canvas ref={canvas} aria-hidden data-slot="symbol-swell" className={cn(cls.root, className)} />;
}
