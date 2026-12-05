'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './contour-drift.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type ContourDriftProps = {
  /** First color the lines blend through. */
  color1?: string;
  /** Second color the lines blend through. */
  color2?: string;
  /** Third color the lines blend through. */
  color3?: string;
  /** How fast the colors drift across the lines. 0 keeps them in place. */
  colorCycleSpeed?: number;
  /** How fast the waves flow. 0 freezes them. */
  speed?: number;
  /** Number of lines across the height of the container. */
  lineCount?: number;
  /** Thickness of the lines, in px. */
  lineWidth?: number;
  /** Strength of the soft glow around each line. */
  glow?: number;
  /** Overall brightness of the lines. */
  brightness?: number;
  /** Strength of the band of light that drifts through the lines, from 0 to 1. At 0 every line is lit evenly. */
  highlight?: number;
  /** Width of the band of light. Higher values light more lines at once. */
  highlightWidth?: number;
  /** How strongly the lines bend into waves. */
  warpIntensity?: number;
  /** Size of the waves. Higher values give broad, sweeping curves. */
  warpScale?: number;
  /** Angle of the lines, in degrees. */
  rotation?: number;
  /** Fades the lines out toward the edges of the container, from 0 to 1. */
  edgeFade?: number;
  /** The lines spread apart and light up around the cursor. */
  enableMouseInteraction?: boolean;
  /** How strongly the lines react to the cursor. */
  mouseInfluence?: number;
  /** A click sends a smooth wave rolling out through the lines. */
  clickRipple?: boolean;
  /** The lines draw in across the container on mount. */
  intro?: boolean;
  /** Draws the lines as ink for light backgrounds. */
  lightMode?: boolean;
  /** Overall opacity, from 0 to 1. */
  opacity?: number;
  /** Highest pixel ratio the canvas renders at. */
  maxDevicePixelRatio?: number;
  className?: string;
  style?: CSSProperties;
};

const ROOT = 'pk-contour-drift';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const FRAGMENT = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n*37.1+11.3));}
float vn(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=0.5;}return s/0.96875;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
vec3 sat3(vec3 c,float s){float l=dot(c,vec3(0.299,0.587,0.114));return max(mix(vec3(l),c,s),0.0);}
vec4 lit(vec3 c,float o){c=clamp(c,0.0,1.0);float a=max(c.r,max(c.g,c.b));return vec4(c,a)*o;}
vec4 ink(vec3 c,float k,float o){k=clamp(k,0.0,1.0)*o;return vec4(c*k,k);}
uniform float uT;uniform float uCyc;uniform vec3 uC1;uniform vec3 uC2;uniform vec3 uC3;uniform float uCount;uniform float uWidth;uniform float uGlow;uniform float uBright;uniform float uHi;uniform float uHiW;uniform float uWarp;uniform float uWScale;uniform float uRot;uniform float uEdge;uniform vec3 uMouse;uniform vec3 uClick;uniform vec3 uClick2;uniform float uIntro;uniform float uLight;uniform float uOpacity;
float ringw(vec2 p,vec3 c,float asp){
  vec2 d=p-(c.xy-0.5)*vec2(asp,1.0);
  float l=length(d);
  float r=c.z*0.55;
  return sin((l-r)*14.0)*exp(-pow((l-r)/0.16,2.0))*exp(-c.z*1.1)*step(0.0,c.z)*step(c.z,9.0);
}
float warp(vec2 p,float asp){
  vec2 q=rot(-uRot)*p/uWScale;
  float t=uT;
  float w=sin(q.x*2.1+t*0.9+sin(q.y*1.7-t*0.5)*1.3)*0.5;
  w+=sin(q.x*1.2-q.y*2.3+t*0.6)*0.32;
  w+=sin(q.x*4.3+q.y*1.1-t*1.1+sin(q.x*1.5+t*0.3)*2.0)*0.14;
  w*=0.26*uWarp*uWScale;
  vec2 m=p-(uMouse.xy-0.5)*vec2(asp,1.0);
  w+=exp(-dot(m,m)/0.07)*0.045*uMouse.z;
  w+=(ringw(p,uClick,asp)+ringw(p,uClick2,asp))*0.03;
  return w;
}
float phase(vec2 p,float asp){
  vec2 q=rot(-uRot)*p;
  return (q.y+warp(p,asp))*uCount;
}
void main(){
  float asp=uResolution.x/uResolution.y;
  vec2 st=gl_FragCoord.xy/uResolution;
  vec2 p=(st-0.5)*vec2(asp,1.0);
  float e=1.0/uResolution.y;
  float ph=phase(p,asp);
  float gx=phase(p+vec2(e,0.0),asp)-ph;
  float gy=phase(p+vec2(0.0,e),asp)-ph;
  float grad=max(length(vec2(gx,gy)),0.0001);
  float d=abs(fract(ph)-0.5);
  d=(0.5-d)/grad;
  float hw=uWidth*0.5;
  float core=1.0-smoothstep(hw-0.6,hw+0.6,d);
  float halo=exp(-d/(hw*2.2+1.0))*uGlow*0.45;
  float w=warp(p,asp);
  vec2 q=rot(-uRot)*p;
  float band=0.5+0.5*sin(w*38.0/max(uWarp,0.2)+q.x*2.2+uT*0.8);
  band=pow(band,1.6/uHiW);
  float spacing=clamp(1.0/(grad*uResolution.y/uCount),0.4,2.2);
  float shade=mix(1.0,0.12+0.88*band*spacing,clamp(uHi,0.0,1.0));
  vec2 m=p-(uMouse.xy-0.5)*vec2(asp,1.0);
  shade+=exp(-dot(m,m)/0.06)*0.3*min(uMouse.z,2.0);
  float cm=0.5+0.5*sin(q.x*1.6+w*6.0+uCyc*0.7);
  float cn=0.5+0.5*sin(q.y*2.1-uCyc*0.45+1.7);
  vec3 colr=mix(mix(uC1,uC2,cm),uC3,cn*0.6);
  float line=floor(ph);
  float prog=uIntro*1.35-h21(vec2(line,3.0))*0.3;
  float drawn=smoothstep(0.0,0.06,prog-st.x*0.9-0.02);
  vec2 ec=abs(st-0.5)*2.0;
  float fade=1.0-uEdge*smoothstep(1.0-uEdge*0.9-0.05,1.0,max(ec.x,ec.y));
  float k=clamp((core+halo)*shade*uBright,0.0,1.0)*drawn*fade;
  if(uLight>0.5){gl_FragColor=ink(colr*0.14*min(1.0,0.7/max(dot(colr,vec3(0.33)),0.2)),k,uOpacity);return;}
  gl_FragColor=vec4(colr*k,k)*uOpacity;
}`;

/** Fine parallel lines that bend into slow silk-like waves, with a band of light drifting through them. The lines open up around the cursor and a click rolls a wave through. */
export function ContourDrift({
  color1 = '#ffffff',
  color2 = '#ffffff',
  color3 = '#ffffff',
  colorCycleSpeed = 1,
  speed = 0.3,
  lineCount = 72,
  lineWidth = 1.3,
  glow = 0.6,
  brightness = 1,
  highlight = 1,
  highlightWidth = 1,
  warpIntensity = 1,
  warpScale = 1,
  rotation = -33,
  edgeFade = 0,
  enableMouseInteraction = true,
  mouseInfluence = 2,
  clickRipple = true,
  intro = true,
  lightMode = false,
  opacity = 1,
  maxDevicePixelRatio = 2,
  className,
  style,
}: ContourDriftProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ color1, color2, color3, colorCycleSpeed, speed, lineCount, lineWidth, glow, brightness, highlight, highlightWidth, warpIntensity, warpScale, rotation, edgeFade, enableMouseInteraction, mouseInfluence, clickRipple, intro, lightMode, opacity, maxDevicePixelRatio });

  useEffect(() => {
    latest.current = { color1, color2, color3, colorCycleSpeed, speed, lineCount, lineWidth, glow, brightness, highlight, highlightWidth, warpIntensity, warpScale, rotation, edgeFade, enableMouseInteraction, mouseInfluence, clickRipple, intro, lightMode, opacity, maxDevicePixelRatio };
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
    const x = { cyc: 0 };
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
        s.t += dt * (false ? 0 : v.speed * 0.6);
        s.intro = v.intro ? Math.min(1, s.intro + dt / 1.8) : 1;
        if (reduced) {
          s.t = 4;
          s.intro = 1;
        }
        x.cyc += dt * v.colorCycleSpeed;
        const hit = s.clicks[(s.ci + 3) % 4];
        const hit2 = s.clicks[(s.ci + 2) % 4];
        return {
          uT: s.t,
          uCyc: reduced ? 0 : x.cyc,
          uC1: col(v.color1),
          uC2: col(v.color2),
          uC3: col(v.color3),
          uCount: Math.max(1, v.lineCount),
          uWidth: v.lineWidth * s.px,
          uGlow: v.glow,
          uBright: v.brightness,
          uHi: v.highlight,
          uHiW: Math.max(0.05, v.highlightWidth),
          uWarp: v.warpIntensity,
          uWScale: Math.max(0.05, v.warpScale),
          uRot: (v.rotation * Math.PI) / 180,
          uEdge: v.edgeFade,
          uMouse: [s.mx, s.my, v.enableMouseInteraction ? s.hover * v.mouseInfluence : 0],
          uClick: [hit[0], hit[1], v.clickRipple ? s.real - hit[2] : 99],
          uClick2: [hit2[0], hit2[1], v.clickRipple ? s.real - hit2[2] : 99],
          uIntro: s.intro,
          uLight: v.lightMode ? 1 : 0,
          uOpacity: v.opacity,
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

  return <canvas ref={canvas} aria-hidden="true" className={cn(ROOT, className)} style={style} />;
}
