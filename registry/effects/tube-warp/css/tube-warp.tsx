'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './tube-warp.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type TubeWarpProps = {
  /** Phosphor color of the picture. */
  color?: string;
  /** Color of the tube behind the picture. Pass 'transparent' to show the page. */
  backgroundColor?: string;
  /** Dims the picture slightly for light pages. The tube keeps its backgroundColor. */
  lightMode?: boolean;
  /** Phosphor pattern of the tube: vertical stripes, dot triads, slots, or none. */
  mask?: 'aperture' | 'shadow' | 'slot' | 'none';
  /** How fast the plasma flows. */
  speed?: number;
  /** Picks a plasma pattern. Each whole number is a new one. */
  variation?: number;
  /** How tightly the plasma folds into bands. */
  waveAmplitude?: number;
  /** How many blobs fit on screen. */
  waveFrequency?: number;
  /** Number of brightness steps in the picture. */
  levels?: number;
  /** Width of the picture in blocks. Fewer columns give chunkier blocks. */
  columns?: number;
  /** How long the phosphor keeps glowing after the picture moves on. */
  persistence?: number;
  /** Bulge of the glass. */
  curvature?: number;
  /** Rounds the corners of the tube and shows its edge. 0 keeps the picture edge to edge. */
  corners?: number;
  /** Depth of the dark gaps between scanlines. Bright lines fill the gaps. */
  scanlineStrength?: number;
  /** Number of scanlines from top to bottom. */
  scanlineFrequency?: number;
  /** Visibility of the phosphor mask. */
  maskStrength?: number;
  /** Glow that spills from bright areas. */
  bloom?: number;
  /** How far the glow spreads. */
  bloomRadius?: number;
  /** Misalignment of the red and blue beams, which fringes edges with color. */
  rgbShift?: number;
  /** Grain in the lit picture. */
  noise?: number;
  /** Brightness flicker of the tube. */
  flicker?: number;
  /** A slow hum bar rolling down the screen and jitter along the lines. */
  interference?: number;
  /** Darkening toward the edges of the tube. */
  vignette?: number;
  /** Overall brightness. */
  brightness?: number;
  /** Warms the tube up on mount: the plasma grows out of the dark and pulls into focus. */
  intro?: boolean;
  /** The cursor acts like a magnet on the glass and twists the picture. */
  mouseReact?: boolean;
  /** Strength of the magnet. */
  mouseStrength?: number;
  /** A click changes the channel: the picture rolls through static and returns with a new pattern. */
  changeOnClick?: boolean;
  /** Canvas resolution: performance draws at 1x, balanced at 1.5x, sharp at the screen density. */
  renderQuality?: 'performance' | 'balanced' | 'sharp';
  /** Maximum device pixel ratio of the canvas. */
  dpr?: number;
  /** Maximum frame rate of the animation. */
  fps?: number;
  /** Freezes the plasma. */
  paused?: boolean;
  className?: string;
  style?: CSSProperties;
};

const ROOT = 'pk-tube-warp';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const FRAGMENT = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n*37.1+11.3));}
float vn(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=0.5;}return s/0.96875;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
vec3 sat3(vec3 c,float s){float l=dot(c,vec3(0.299,0.587,0.114));return max(mix(vec3(l),c,s),0.0);}
vec4 lit(vec3 c,float o){c=clamp(c,0.0,1.0);float a=max(c.r,max(c.g,c.b));return vec4(c,a)*o;}
vec4 ink(vec3 c,float k,float o){k=clamp(k,0.0,1.0)*o;return vec4(c*k,k);}
uniform float uT;uniform float uReal;uniform vec3 uCol;uniform vec3 uBg;uniform float uBgA;uniform float uLight;uniform float uMask;uniform float uVar;uniform float uAmp;uniform float uFreq;uniform float uLevels;uniform float uCols;uniform float uPersist;uniform float uCurv;uniform float uCorners;uniform float uScan;uniform float uScanF;uniform float uMaskS;uniform float uBloom;uniform float uBloomR;uniform float uShift;uniform float uNoise;uniform float uFlick;uniform float uInterf;uniform float uVig;uniform float uBright;uniform float uIntro;uniform vec3 uMouse;uniform float uFlip;uniform float uPx;
float plasma(vec2 p,float t){
  float asp=uResolution.x/uResolution.y;
  p=(p-0.5)*vec2(asp,1.0)*uFreq;
  float sd=floor(uVar)*1.618;
  p=rot(sd*0.7+0.5)*p+vec2(sd*3.1,sd*1.7);
  float k=1.0+uAmp*5.0;
  vec2 q=p+vec2(sin(p.y*1.1+t*0.7+sd),cos(p.x*0.9-t*0.5))*0.9;
  float v=sin(q.x*1.3+t)+sin(q.y*1.6-t*0.8)+sin((q.x+q.y)*0.9+t*0.6)+sin(length(q+vec2(sin(t*0.3),cos(t*0.4))*2.0)*1.4-t);
  return 0.5+0.5*sin(v*k*0.6);
}
vec2 magnet(vec2 uv){
  float asp=uResolution.x/uResolution.y;
  vec2 d=(uv-uMouse.xy)*vec2(asp,1.0);
  float f=exp(-dot(d,d)/0.05)*uMouse.z;
  d=rot(f*2.2)*d*(1.0-f*0.35);
  return uMouse.xy+d/vec2(asp,1.0);
}
float pic(vec2 uv,float t){
  uv=magnet(uv);
  float rows=uCols*uResolution.y/uResolution.x;
  vec2 b=(floor(uv*vec2(uCols,rows))+0.5)/vec2(uCols,rows);
  float v=plasma(b,t)*smoothstep(0.0,0.7,uIntro);
  float pk=uPersist;
  v=max(v,plasma(b,t-0.12)*pk);
  v=max(v,plasma(b,t-0.26)*pk*pk);
  v=max(v,plasma(b,t-0.44)*pk*pk*pk);
  return floor(clamp(v,0.0,0.999)*uLevels)/(uLevels-1.0);
}
void main(){
  vec2 st=gl_FragCoord.xy/uResolution;
  vec2 c=st-0.5;
  c*=(1.0+uCurv*dot(c,c)*1.4)/(1.0+uCurv*0.35);
  vec2 uv=c+0.5;
  float line=floor(uv.y*uScanF);
  uv.x+=(h21(vec2(line,floor(uReal*30.0)))-0.5)*0.004*uInterf;
  float flipping=step(uFlip,0.55);
  float roll=flipping*(1.0-uFlip/0.55);
  uv.y=mix(uv.y,fract(uv.y+roll*roll*2.5),flipping);
  float t=uT;
  float sh=uShift*(1.0+exp(-pow(length((uv-uMouse.xy)*vec2(uResolution.x/uResolution.y,1.0))/0.25,2.0))*uMouse.z*5.0);
  float g=pic(uv,t);
  float r=pic(uv+vec2(sh,0.0),t);
  float b=pic(uv-vec2(sh,0.0),t);
  float soft=plasma(magnet(uv),t)*smoothstep(0.0,0.7,uIntro);
  float glowv=smoothstep(0.75-0.3*uBloomR,1.0,soft)*0.22*uBloom+(1.0-uIntro)*soft*0.3;
  float stat=h21(gl_FragCoord.xy+fract(uReal)*91.0);
  g=mix(g,stat,roll*0.8);r=mix(r,stat,roll*0.8);b=mix(b,stat,roll*0.8);
  float sl=0.5+0.5*cos(uv.y*uScanF*6.2832);
  float scan=1.0-uScan*(1.0-sl)*(1.0-g*0.55);
  vec2 mp=gl_FragCoord.xy/uPx;
  vec3 mk=vec3(1.0);
  if(uMask<0.5){float m=mod(floor(mp.x),3.0);mk=vec3(step(m,0.5),step(abs(m-1.0),0.5),step(1.5,m));}
  else if(uMask<1.5){float m=mod(floor(mp.x)+floor(mod(floor(mp.y/2.0),2.0))*1.5,3.0);mk=vec3(step(m,0.5),step(abs(m-1.0),0.5),step(1.5,m));}
  else if(uMask<2.5){float m=mod(floor(mp.x),3.0);float gapm=step(0.5,mod(floor(mp.y)+floor(mod(floor(mp.x/3.0),2.0))*2.0,4.0));mk=vec3(step(m,0.5),step(abs(m-1.0),0.5),step(1.5,m))*gapm;}
  mk=mix(vec3(1.0),mk*1.6+0.2,uMask<2.5?uMaskS:0.0);
  float hum=1.0+uInterf*0.25*(exp(-pow((uv.y-(1.0-fract(uReal*0.13)))*6.0,2.0))-0.2);
  float fl=1.0-uFlick*0.12*(0.5+0.5*sin(uReal*53.0))-uFlick*0.08*h21(vec2(floor(uReal*24.0),3.0));
  float vig=1.0-uVig*smoothstep(0.2,0.9,length(c)*1.2);
  vec3 L=vec3(r,g,b);
  vec3 colr=uCol*g+(r-g)*vec3(0.8,0.05,0.1)+(b-g)*vec3(0.1,0.1,0.9);
  colr=max(colr,0.0)*scan*mk+uCol*glowv;
  colr*=1.0+(stat-0.5)*uNoise*2.0;
  colr*=hum*fl*vig*min(uBright,1.0+0.35*(uBright-1.0))*smoothstep(0.0,0.35,uIntro);
  float inside=1.0;
  float edge=0.0;
  if(uCorners>0.001){
    float rad=uCorners*0.22;
    vec2 d=abs(uv-0.5)-(0.5-rad-uCorners*0.02);
    float sdv=length(max(d,0.0))-rad;
    inside=1.0-smoothstep(-0.002,0.002,sdv);
    edge=smoothstep(-0.02,0.0,sdv)*inside;
  }
  float k=clamp(max(g,glowv*2.0)*scan*vig*uBright,0.0,1.0)*inside;
  colr*=1.0-0.15*uLight;
  vec3 outc=uBg*uBgA*(1.0-edge*0.5)+colr;
  float a=max(uBgA,clamp(max(colr.r,max(colr.g,colr.b)),0.0,1.0));
  gl_FragColor=vec4(clamp(outc,0.0,1.0),a)*inside;
}`;

const MASK_NAMES = ['aperture', 'shadow', 'slot', 'none'];

/** A chunky plasma shown on an old tube: posterized blocks, scanlines, a phosphor mask, bloom and curved glass. The cursor twists the picture like a magnet and a click flips the channel. */
export function TubeWarp({
  color = '#c755f7',
  backgroundColor = '#120f17',
  lightMode = false,
  mask = 'aperture',
  speed = 0.5,
  variation = 0,
  waveAmplitude = 0.3,
  waveFrequency = 2.5,
  levels = 3,
  columns = 80,
  persistence = 0.4,
  curvature = 0.25,
  corners = 0,
  scanlineStrength = 0.6,
  scanlineFrequency = 200,
  maskStrength = 0.3,
  bloom = 1.5,
  bloomRadius = 1,
  rgbShift = 0.003,
  noise = 0.1,
  flicker = 0.15,
  interference = 0.2,
  vignette = 0.3,
  brightness = 1,
  intro = true,
  mouseReact = true,
  mouseStrength = 0.5,
  changeOnClick = true,
  renderQuality = 'sharp',
  dpr = 2,
  fps = 60,
  paused = false,
  className,
  style,
}: TubeWarpProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ color, backgroundColor, lightMode, mask, speed, variation, waveAmplitude, waveFrequency, levels, columns, persistence, curvature, corners, scanlineStrength, scanlineFrequency, maskStrength, bloom, bloomRadius, rgbShift, noise, flicker, interference, vignette, brightness, intro, mouseReact, mouseStrength, changeOnClick, renderQuality, dpr, fps, paused });

  useEffect(() => {
    latest.current = { color, backgroundColor, lightMode, mask, speed, variation, waveAmplitude, waveFrequency, levels, columns, persistence, curvature, corners, scanlineStrength, scanlineFrequency, maskStrength, bloom, bloomRadius, rgbShift, noise, flicker, interference, vignette, brightness, intro, mouseReact, mouseStrength, changeOnClick, renderQuality, dpr, fps, paused };
  });

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cache = new Map<string, [number, number, number]>();
    const col = (value: string): [number, number, number] => {
      let c = cache.get(value);
      if (!c) {
        c = cssColor(value, el);
        cache.set(value, c);
      }
      return c;
    };
    const s = {
      t: 0,
      real: 0,
      dt: 0,
      last: 0,
      intro: 0,
      mx: 0.5,
      my: 0.5,
      tx: 0.5,
      ty: 0.5,
      hover: 0,
      aim: 0,
      vel: 0,
      px: 1,
      seed: Math.random() * 100,
      clicks: [
        [0.5, 0.5, -99],
        [0.5, 0.5, -99],
        [0.5, 0.5, -99],
        [0.5, 0.5, -99],
      ],
      ci: 0,
      trail: Array.from({ length: 8 }, () => [0.5, 0.5, -99]),
      ti: 0,
      mark: 0,
    };
    const x = { chan: 0, flip: -99, q: 0 };
    const locate = (event: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const px = (event.clientX - r.left) / Math.max(r.width, 1);
      const py = 1 - (event.clientY - r.top) / Math.max(r.height, 1);
      return [px, py, px >= 0 && px <= 1 && py >= 0 && py <= 1] as const;
    };
    const onMove = (event: PointerEvent) => {
      const [px, py, inside] = locate(event);
      s.aim = inside ? 1 : 0;
      if (!inside) return;
      if (s.real - s.mark > 0.04 && Math.hypot(px - s.tx, py - s.ty) > 0.004) {
        s.trail[s.ti] = [px, py, s.real];
        s.ti = (s.ti + 1) % 8;
        s.mark = s.real;
      }
      s.tx = px;
      s.ty = py;
    };
    const onDown = (event: PointerEvent) => {
      const [px, py, inside] = locate(event);
      if (!inside) return;
      s.clicks[s.ci] = [px, py, s.real];
      s.ci = (s.ci + 1) % 4;
      const v = latest.current;
      if (v.changeOnClick) {
        x.chan += 1;
        x.flip = s.real;
      }
    };
    const onLeave = () => {
      s.aim = 0;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);

    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: Math.max(0.5, Math.min(dpr ?? 2, renderQuality === 'performance' ? 1 : renderQuality === 'balanced' ? 1.5 : 2)),
      uniforms: (): Record<string, ShaderValue> => {
        const v = latest.current;
        const now = performance.now();
        const dt = s.last ? Math.min((now - s.last) / 1000, 0.1) : 0;
        s.last = now;
        s.dt = dt;
        s.real += dt;
        s.px = el.width / Math.max(el.clientWidth, 1);
        const ox = s.mx;
        const oy = s.my;
        const ease = 1 - Math.exp(-dt * 9);
        s.mx += (s.tx - s.mx) * ease;
        s.my += (s.ty - s.my) * ease;
        s.hover += (s.aim - s.hover) * (1 - Math.exp(-dt * 5));
        const sp = dt > 0 ? Math.hypot(s.mx - ox, s.my - oy) / dt : 0;
        s.vel += (sp - s.vel) * (1 - Math.exp(-dt * 8));
        s.t += dt * (v.paused ? 0 : v.speed * 1.4 * (1 + 0.15 * Math.max(0, v.speed - 0.5)));
        s.intro = v.intro ? Math.min(1, s.intro + dt / 2.2) : 1;
        if (reduced) {
          s.t = 4;
          s.intro = 1;
        }
        const step = 1 / Math.max(1, Math.min(v.fps, 240));
        if (s.t - x.q >= step || s.t < x.q) x.q = s.t;
        const bg = v.backgroundColor === 'transparent' ? [0, 0, 0] : col(v.backgroundColor);
        return {
          uT: v.fps >= 60 ? s.t : x.q,
          uReal: s.real,
          uCol: col(v.color),
          uBg: [bg[0], bg[1], bg[2]],
          uBgA: v.backgroundColor === 'transparent' ? 0 : 1,
          uLight: v.lightMode ? 1 : 0,
          uMask: Math.max(0, MASK_NAMES.indexOf(v.mask)),
          uVar: v.variation + x.chan,
          uAmp: v.waveAmplitude,
          uFreq: v.waveFrequency,
          uLevels: Math.max(2, Math.round(v.levels)),
          uCols: Math.max(4, v.columns),
          uPersist: v.persistence,
          uCurv: v.curvature,
          uCorners: v.corners,
          uScan: v.scanlineStrength,
          uScanF: v.scanlineFrequency,
          uMaskS: v.maskStrength,
          uBloom: v.bloom,
          uBloomR: v.bloomRadius,
          uShift: v.rgbShift,
          uNoise: v.noise,
          uFlick: v.flicker,
          uInterf: v.interference,
          uVig: v.vignette,
          uBright: v.brightness,
          uIntro: s.intro,
          uMouse: [s.mx, s.my, v.mouseReact ? s.hover * v.mouseStrength : 0],
          uFlip: s.real - x.flip,
          uPx: s.px,
        };
      },
    });
    return () => {
      stop();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [renderQuality, dpr]);

  return <canvas ref={canvas} aria-hidden="true" className={cn(ROOT, className)} style={style} />;
}
