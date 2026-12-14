'use client';

import { useEffect, useImperativeHandle, useRef, type CSSProperties, type Ref } from 'react';
import './paint-swirl.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

/** What the ref gives. */
export type PaintSwirlHandle = {
  /** Starts a whirlpool at a point, x and y from 0 to 1 across the canvas; the centre by default. */
  drop: (x?: number, y?: number) => void;
  /** Plays the intro again. */
  replay: () => void;
};

export type PaintSwirlProps = {
  /** Main paint color. */
  color1?: string;
  /** Second paint color, swirled into the first. */
  color2?: string;
  /** Color of the gaps between the two paints. */
  color3?: string;
  /** How sharply the paints separate. Lower values blend them into soft washes. */
  contrast?: number;
  /** Strength of the glossy highlights on the paint. */
  lighting?: number;
  /** How tightly the paint spirals around the center, from 0 to 1. */
  swirl?: number;
  /** How fast the paint flows. 0 freezes it. */
  speed?: number;
  /** Turns the whole swirl continuously. Negative values turn it the other way. */
  rotationSpeed?: number;
  /** Size of the paint shapes. Higher values zoom in. */
  scale?: number;
  /** How many times the paint folds over itself, from 1 to 8. Higher values add finer streaks. */
  detail?: number;
  /** Moves the center of the swirl, as a fraction of the container diagonal. */
  offset?: [number, number];
  /** Size of the pixels in CSS pixels. 0 renders it smooth. */
  pixelSize?: number;
  /** Adds the scanlines and soft edge falloff of an old CRT screen, from 0 to 1. */
  crt?: number;
  /** The cursor stirs the paint and steers the swirl. */
  mouseInteraction?: boolean;
  /** How strongly the cursor drags the paint along. */
  mouseStrength?: number;
  /** Clicking spins the paint into a whirlpool that slowly unwinds. */
  clickSwirl?: boolean;
  /** The swirl spins into place on mount. */
  intro?: boolean;
  /** Lightens the gaps between the paints so it sits on light pages. */
  lightMode?: boolean;
  /** Overall opacity, from 0 to 1. */
  opacity?: number;
  /** Highest pixel ratio the canvas renders at. */
  maxDevicePixelRatio?: number;
  /** Colour saturation; 1 is as is, 0 is grey. */
  saturation?: number;
  /** Film grain over the paint, from 0 to 1. */
  grain?: number;
  /** How big the whirlpool a click or drop() starts is. */
  dropSize?: number;
  /** Colour filled behind the paint; shows when opacity is below 1. Left out, the canvas is transparent. */
  backgroundColor?: string;
  /** Freezes the animation. */
  paused?: boolean;
  /** Width as a number of pixels or any CSS length. Left out, it fills its container. */
  width?: number | string;
  /** Height as a number of pixels or any CSS length. Left out, it fills its container. */
  height?: number | string;
  /** Gives drop() and replay(). */
  ref?: Ref<PaintSwirlHandle>;
  className?: string;
  style?: CSSProperties;
};

const ROOT = 'pk-paint-swirl';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const FRAGMENT = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n*37.1+11.3));}
float vn(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=0.5;}return s/0.96875;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
vec3 sat3(vec3 c,float s){float l=dot(c,vec3(0.299,0.587,0.114));return max(mix(vec3(l),c,s),0.0);}
vec4 lit(vec3 c,float o){c=clamp(c,0.0,1.0);float a=max(c.r,max(c.g,c.b));return vec4(c,a)*o;}
vec4 ink(vec3 c,float k,float o){k=clamp(k,0.0,1.0)*o;return vec4(c*k,k);}
uniform float uT;uniform vec3 uC1;uniform vec3 uC2;uniform vec3 uC3;uniform float uContrast;uniform float uGloss;uniform float uSwirl;uniform float uSpin;uniform float uScale;uniform float uDetail;uniform vec2 uOff;uniform float uPix;uniform float uCrt;uniform vec3 uMouse;uniform float uStir;uniform float uLm;uniform float uOpacity;uniform float uSat;uniform float uGrain;uniform vec4 uBgc;
vec2 fold(vec2 uv,float t){
  float r=length(uv);
  float a=atan(uv.y,uv.x)+uSpin+uSwirl*10.0*(0.55-r)-t*0.12;
  vec2 q=vec2(cos(a),sin(a))*r*64.0;
  float f=1.0;
  for(int i=0;i<8;i++){
    float k=float(i);
    if(k>=uDetail)break;
    q+=vec2(sin(q.y*0.12*f+t*0.6+k*1.3)+0.6*sin((q.x+q.y)*0.083*f-t*0.4+k),cos(q.x*0.11*f-t*0.5+k*2.1)+0.6*cos((q.x-q.y)*0.071*f+t*0.3+k*0.7))*(15.0/pow(f,0.8));
    q=rot(0.45)*q;
    f*=1.36;
  }
  return q;
}
float field(vec2 q,float r){return sin(q.x*0.16)+sin(q.y*0.15+sin(q.x*0.08)*1.3)+(r-0.25)*6.5;}
void main(){
  vec2 fc=gl_FragCoord.xy;
  if(uPix>0.5){fc=(floor(fc/uPix)+0.5)*uPix;}
  float diag=length(uResolution);
  vec2 uv=(fc-0.5*uResolution)/diag-uOff;
  vec2 m=(uMouse.xy-0.5)*uResolution/diag-uOff;
  uv-=m*0.18*uMouse.z;
  vec2 dm=uv-(m*0.82);
  float near=exp(-dot(dm,dm)*38.0)*uMouse.z;
  uv=m*0.82+rot((0.9+uStir*1.6)*near)*dm;
  uv/=max(uScale,0.05);
  float r=length(uv);
  float t=uT*0.07;
  vec2 q=fold(uv,t);
  float n=field(q,r);
  float e=0.0008;
  float nx=field(fold(uv+vec2(e,0.0),t),r);
  float ny=field(fold(uv+vec2(0.0,e),t),r);
  vec2 g=clamp(vec2(nx-n,ny-n)/e*0.0035,-3.0,3.0);
  float kc=max(uContrast,0.2)*0.22;
  float w1=smoothstep(0.5-0.5/kc,0.5+0.5/kc,n*0.5+0.24);
  float w2=smoothstep(0.5-0.5/kc,0.5+0.5/kc,-n*0.5-0.04);
  vec3 gap=mix(uC3,mix(uC3,vec3(1.0),0.86),uLm);
  vec3 c=gap;
  c=mix(c,uC1,w1);
  c=mix(c,uC2,w2);
  vec3 nrm=normalize(vec3(-g,1.0));
  float spec=pow(max(dot(nrm,normalize(vec3(-0.45,0.6,0.75))),0.0),7.0);
  float sheen=pow(max(dot(nrm,normalize(vec3(0.3,0.5,1.0))),0.0),3.0);
  c+=(spec*1.7+sheen*0.25-0.22)*uGloss*0.75*(w1+w2);
  c*=1.0-0.2*(1.0-max(w1,w2))*(1.0-uLm);
  c=mix(c,vec3(1.0),0.3*uLm);
  if(uCrt>0.0){
    vec2 st=gl_FragCoord.xy/uResolution;
    float sl=0.5+0.5*sin(gl_FragCoord.y*3.14159/max(uPix,2.0));
    c*=1.0-uCrt*0.1*sl;
    vec2 e2=st*(1.0-st);
    c*=mix(1.0,clamp(pow(e2.x*e2.y*16.0,0.1),0.0,1.0),uCrt);
  }
  c=mix(vec3(dot(c,vec3(0.299,0.587,0.114))),c,uSat);
  c+=(h21(gl_FragCoord.xy+fract(uT)*61.0)-0.5)*uGrain*0.3;
  c+=(h21(gl_FragCoord.xy)-0.5)/255.0;
  c=clamp(c,0.0,1.0);
  gl_FragColor=uBgc.a>0.5?vec4(mix(uBgc.rgb,c,uOpacity),1.0):vec4(c,1.0)*uOpacity;
}`;

const OFFSET: [number, number] = [0, 0];

const px = (v?: number | string) => (typeof v === 'string' && /^\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : v);

/** Two paints swirled into each other around a center, with glossy highlights, chunky pixels and an optional CRT finish; the cursor stirs it and a click spins a whirlpool. */
export function PaintSwirl({
  color1 = '#DE443B',
  color2 = '#006BB4',
  color3 = '#162325',
  contrast = 3.5,
  lighting = 0.4,
  swirl = 0.25,
  speed = 1,
  rotationSpeed = 0,
  scale = 1,
  detail = 5,
  offset = OFFSET,
  pixelSize = 1.5,
  crt = 0,
  mouseInteraction = true,
  mouseStrength = 1,
  clickSwirl = true,
  intro = true,
  lightMode = false,
  opacity = 1,
  maxDevicePixelRatio = 2,
  saturation = 1,
  grain = 0,
  dropSize = 1,
  backgroundColor,
  paused = false,
  width,
  height,
  ref,
  className,
  style,
}: PaintSwirlProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const api = useRef<PaintSwirlHandle>({ drop: () => {}, replay: () => {} });
  useImperativeHandle(ref, () => ({ drop: (px, py) => api.current.drop(px, py), replay: () => api.current.replay() }), []);
  const latest = useRef({ color1, color2, color3, contrast, lighting, swirl, speed, rotationSpeed, scale, detail, offset, pixelSize, crt, mouseInteraction, mouseStrength, clickSwirl, intro, lightMode, opacity, maxDevicePixelRatio, saturation, grain, dropSize, backgroundColor, paused });

  useEffect(() => {
    latest.current = { color1, color2, color3, contrast, lighting, swirl, speed, rotationSpeed, scale, detail, offset, pixelSize, crt, mouseInteraction, mouseStrength, clickSwirl, intro, lightMode, opacity, maxDevicePixelRatio, saturation, grain, dropSize, backgroundColor, paused };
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
    const x = { spin: 0, whirl: 0, stir: 0, sx: 0.5, sy: 0.5 };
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
      if (v.clickSwirl) x.whirl = v.dropSize;
    };
    api.current = {
      drop: (px = 0.5, py = 0.5) => {
        s.clicks[s.ci] = [px, 1 - py, s.real];
        s.ci = (s.ci + 1) % 4;
        x.whirl = latest.current.dropSize;
      },
      replay: () => {
        s.intro = 0;
      },
    };
    const onLeave = () => {
      s.aim = 0;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);

    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: Math.max(0.5, Math.min(maxDevicePixelRatio ?? 2, 2)),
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
        s.t += dt * (v.paused ? 0 : v.speed);
        s.intro = v.intro ? Math.min(1, s.intro + dt / 2.2) : 1;
        if (reduced) {
          s.t = 4;
          s.intro = 1;
        }
        if (!v.paused) x.spin += dt * v.rotationSpeed * 0.12;
        x.whirl *= Math.exp(-dt * 0.9);
        const on = v.mouseInteraction ? s.hover * v.mouseStrength : 0;
        x.stir += (Math.min(s.vel * 2, 1.5) * on - x.stir) * (1 - Math.exp(-dt * 3));
        x.sx += (s.mx - x.sx) * (1 - Math.exp(-dt * 2));
        x.sy += (s.my - x.sy) * (1 - Math.exp(-dt * 2));
        const io = 1 - s.intro;
        return {
          uT: s.t,
          uC1: col(v.color1),
          uC2: col(v.color2),
          uC3: col(v.color3),
          uContrast: v.contrast,
          uGloss: v.lighting,
          uSwirl: v.swirl + x.whirl * 0.6 + io * io * 0.8,
          uSpin: x.spin + x.whirl * x.whirl * 2.5 + io * io * io * 5,
          uScale: v.scale,
          uDetail: Math.max(1, Math.min(8, Math.round(v.detail))),
          uOff: [v.offset[0], v.offset[1]],
          uPix: v.pixelSize * s.px,
          uCrt: v.crt,
          uMouse: [x.sx, x.sy, on],
          uStir: x.stir,
          uLm: v.lightMode ? 1 : 0,
          uOpacity: v.opacity * (0.2 + 0.8 * Math.min(1, s.intro * 3)),
          uSat: v.saturation,
          uGrain: v.grain,
          uBgc: v.backgroundColor ? [...col(v.backgroundColor), 1] : [0, 0, 0, 0],
        };
      },
    });
    return () => {
      stop();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [maxDevicePixelRatio]);

  return <canvas ref={canvas} aria-hidden="true" className={cn(ROOT, className)} style={{ width: px(width), height: px(height), ...style }} />;
}
