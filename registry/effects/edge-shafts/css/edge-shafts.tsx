'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './edge-shafts.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type EdgeShaftsProps = {
  /** Color of the first layer of rays, on the upper side of the fan. */
  rayColor1?: string;
  /** Color of the second layer of rays, on the lower side of the fan. */
  rayColor2?: string;
  /** Balance between the two layers, from 0 (only the first color) to 1 (only the second). */
  blend?: number;
  /** Corner or side the light shines in from. */
  origin?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'right' | 'left';
  /** How fast the rays shimmer and sway. 0 freezes them. */
  speed?: number;
  /** Brightness of the light. */
  intensity?: number;
  /** How wide the rays fan out. */
  spread?: number;
  /** How many separate rays the light breaks into. Higher values give finer rays. */
  density?: number;
  /** How crisp the edges of the rays are, from soft haze at 0 to defined beams at 1. */
  sharpness?: number;
  /** Rotates the rays, in degrees. */
  tilt?: number;
  /** How quickly the light fades with distance. Lower values let the rays reach further. */
  falloff?: number;
  /** Brightness of the glow where the light enters. */
  glow?: number;
  /** Color saturation of the light. 0 is grayscale. */
  saturation?: number;
  /** Amount of dust drifting in the light, from 0 to 1. Specks only show inside the rays. */
  dust?: number;
  /** The rays lean toward the cursor and the ray under it brightens. */
  followMouse?: boolean;
  /** How strongly the rays follow the cursor, from 0 to 1. */
  mouseInfluence?: number;
  /** The rays grow out from their source on mount. */
  intro?: boolean;
  /** Renders the rays as soft tinted light for light backgrounds. */
  lightMode?: boolean;
  /** Overall opacity, from 0 to 1. */
  opacity?: number;
  /** Highest pixel ratio the canvas renders at. */
  maxDevicePixelRatio?: number;
  className?: string;
  style?: CSSProperties;
};

const ROOT = 'pk-edge-shafts';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const FRAGMENT = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n*37.1+11.3));}
float vn(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=0.5;}return s/0.96875;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
vec3 sat3(vec3 c,float s){float l=dot(c,vec3(0.299,0.587,0.114));return max(mix(vec3(l),c,s),0.0);}
vec4 lit(vec3 c,float o){c=clamp(c,0.0,1.0);float a=max(c.r,max(c.g,c.b));return vec4(c,a)*o;}
vec4 ink(vec3 c,float k,float o){k=clamp(k,0.0,1.0)*o;return vec4(c*k,k);}
uniform float uT;uniform vec2 uSrc;uniform vec2 uDir;uniform float uFlip;uniform vec3 uC1;uniform vec3 uC2;uniform float uBlend;uniform float uInt;uniform float uSpread;uniform float uDens;uniform float uSharp;uniform float uFall;uniform float uGlow;uniform float uSat;uniform float uDust;uniform float uInfl;uniform vec3 uMouse;uniform float uIntro;uniform float uLight;uniform float uOpacity;
float sang(vec2 a,vec2 b){return atan(a.x*b.y-a.y*b.x,dot(a,b));}
float rays(float a,float t,float k,float seed){
  float r=0.5+0.5*sin(a*k+t*0.21+seed+sin(a*k*0.43-t*0.13+seed)*1.6);
  float q=0.5+0.5*sin(a*k*2.3-t*0.17+seed*2.0);
  return r*(0.5+0.5*q);
}
void main(){
  float asp=uResolution.x/uResolution.y;
  vec2 st=gl_FragCoord.xy/uResolution;st.y=1.0-st.y;
  vec2 P=vec2(st.x,st.y/asp);
  vec2 S=vec2(uSrc.x,uSrc.y/asp);
  vec2 M=vec2(uMouse.x,uMouse.y/asp);
  vec2 v=P-S;
  float dist=length(v);
  float am=sang(uDir,M-S);
  vec2 dir=normalize(mix(uDir,normalize(M-S),clamp(uInfl*1.6,0.0,1.0)*smoothstep(0.0,0.4,uMouse.z)));
  float ang=sang(dir,v)*uFlip;
  float halfA=0.17*max(uSpread,0.1);
  float cone=exp(-pow(ang/halfA,2.0)*0.9);
  float t=uT;
  float k=uDens/halfA*0.9;
  float s1=rays(ang,t,k,0.0);
  float s2=rays(ang,-t*0.8,k*0.7,4.0);
  float lo=mix(0.0,0.3,clamp(uSharp,0.0,1.0));
  float hi=mix(1.0,0.7,clamp(uSharp,0.0,1.0));
  s1=smoothstep(lo,hi,s1);s2=smoothstep(lo,hi,s2);
  float side=smoothstep(-halfA*0.7,halfA*0.7,ang);
  float w1=(1.0-side)*(1.0-clamp(uBlend,0.0,1.0))*2.0;
  float w2=side*clamp(uBlend,0.0,1.0)*2.0;
  float reach=clamp((uIntro*2.2-dist)/0.25,0.0,1.0);
  float fall=exp(-dist*pow(max(uFall,0.0)/1.6,uFall<1.6?2.6:0.3)*2.56);
  float under=exp(-pow((sang(dir,v)-sang(dir,M-S))/0.05,2.0))*uInfl*uMouse.z;
  float beam=cone*fall*reach*(1.0+3.5*under)*(1.0+1.2*clamp((1.6-uFall)/1.1,0.0,1.0));
  float dustv=0.0;
  if(uDust>0.0){vec2 g=P*vec2(90.0,90.0)+vec2(uT*0.05,-uT*0.03);vec2 id=floor(g);vec2 f=fract(g)-0.5;vec2 r=h22(id);float tw=0.5+0.5*sin(uT*0.5+r.x*40.0);dustv=step(1.0-uDust*0.5,r.y)*smoothstep(0.12,0.0,length(f-(r-0.5)*0.6))*tw;}
  vec3 light=(uC1*s1*w1*0.8+uC2*s2*w2)*beam*0.38;
  light+=mix(uC1,uC2,clamp(uBlend,0.0,1.0))*exp(-dist*6.5)*uGlow*0.18*uIntro;
  light+=vec3(1.0)*dustv*beam*1.5;
  light=sat3(light,uSat)*uInt;
  light+=(h21(gl_FragCoord.xy)-0.5)/255.0;
  if(uLight>0.5){float kk=clamp(dot(light,vec3(0.4)),0.0,1.0);vec3 base=sat3(mix(uC1,uC2,side),1.4)*0.75;gl_FragColor=ink(base,kk*0.7,uOpacity);return;}
  gl_FragColor=lit(light,uOpacity);
}`;

const ORIGIN: Record<string, [number, number, number, number]> = {
  'top-right': [1.04, -0.06, -0.72, 0.69],
  'top-left': [-0.04, -0.06, 0.72, 0.69],
  'bottom-right': [1.04, 1.06, -0.72, -0.69],
  'bottom-left': [-0.04, 1.06, 0.72, -0.69],
  right: [1.05, 0.5, -1, 0],
  left: [-0.05, 0.5, 1, 0],
};

/** Two layers of light fanning in from a corner or side, a warm one and a cool one, that shimmer, lean toward the cursor and brighten under it. */
export function EdgeShafts({
  rayColor1 = '#FFC46B',
  rayColor2 = '#96c8ff',
  blend = 0.6,
  origin = 'top-right',
  speed = 2.5,
  intensity = 2,
  spread = 2,
  density = 5,
  sharpness = 0.5,
  tilt = 0,
  falloff = 1.6,
  glow = 1,
  saturation = 1,
  dust = 0,
  followMouse = true,
  mouseInfluence = 0.5,
  intro = true,
  lightMode = false,
  opacity = 1,
  maxDevicePixelRatio = 2,
  className,
  style,
}: EdgeShaftsProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ rayColor1, rayColor2, blend, origin, speed, intensity, spread, density, sharpness, tilt, falloff, glow, saturation, dust, followMouse, mouseInfluence, intro, lightMode, opacity, maxDevicePixelRatio });

  useEffect(() => {
    latest.current = { rayColor1, rayColor2, blend, origin, speed, intensity, spread, density, sharpness, tilt, falloff, glow, saturation, dust, followMouse, mouseInfluence, intro, lightMode, opacity, maxDevicePixelRatio };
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
        s.t += dt * (false ? 0 : v.speed);
        s.intro = v.intro ? Math.min(1, s.intro + dt / 1.8) : 1;
        if (reduced) {
          s.t = 4;
          s.intro = 1;
        }
        const o = ORIGIN[v.origin] ?? ORIGIN['top-right'];
        const ta = (v.tilt * Math.PI) / 180;
        const dx = o[2] * Math.cos(ta) - o[3] * Math.sin(ta);
        const dy = o[2] * Math.sin(ta) + o[3] * Math.cos(ta);
        return {
          uT: s.t,
          uSrc: [o[0], o[1]],
          uDir: [dx, dy],
          uFlip: (o[2] < 0 ? -1 : 1) * (o[3] < 0 ? -1 : 1),
          uC1: col(v.rayColor1),
          uC2: col(v.rayColor2),
          uBlend: v.blend,
          uInt: v.intensity,
          uSpread: v.spread,
          uDens: v.density,
          uSharp: v.sharpness,
          uFall: v.falloff,
          uGlow: v.glow,
          uSat: v.saturation,
          uDust: v.dust,
          uInfl: v.followMouse ? v.mouseInfluence : 0,
          uMouse: [s.mx, 1 - s.my, s.hover],
          uIntro: 1 - (1 - s.intro) * (1 - s.intro),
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
