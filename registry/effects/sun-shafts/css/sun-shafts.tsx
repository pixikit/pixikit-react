'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './sun-shafts.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type SunShaftsProps = {
  /** Where the light comes from: 'top-center', 'top-left', 'top-right', 'left', 'right', 'bottom-center', 'bottom-left' or 'bottom-right'. */
  raysOrigin?: 'top-center' | 'top-left' | 'top-right' | 'left' | 'right' | 'bottom-center' | 'bottom-left' | 'bottom-right';
  /** Color of the light. */
  raysColor?: string;
  /** Animation speed. 0 freezes the rays. */
  raysSpeed?: number;
  /** How wide the beam opens. Lower values give a tight spotlight. */
  lightSpread?: number;
  /** How far the rays reach, in container widths. */
  rayLength?: number;
  /** How many separate shafts the beam splits into. */
  rayDensity?: number;
  /** Turns the beam by this many degrees. */
  tilt?: number;
  /** How crisp the edges of the shafts are, from 0 to 1. */
  raySharpness?: number;
  /** Brightness of the glow around the light source. */
  glow?: number;
  /** Drifting haze that breaks the shafts up, like dust in the air, from 0 to 1. */
  haze?: number;
  /** How much the light cools toward blue as it travels away from the source, from 0 to 1. */
  atmosphere?: number;
  /** Overall brightness of the light. */
  intensity?: number;
  /** The rays slowly breathe brighter and dimmer. */
  pulsating?: boolean;
  /** How far the rays travel before they dim, in container widths. */
  fadeDistance?: number;
  /** Color saturation of the light. */
  saturation?: number;
  /** The beam turns toward the cursor. */
  followMouse?: boolean;
  /** How far the beam turns toward the cursor, from 0 to 1. */
  mouseInfluence?: number;
  /** The cursor blocks the light and casts a soft shadow down the rays. */
  cursorShadow?: boolean;
  /** Clicking sends a wave of light down the rays. */
  clickPulse?: boolean;
  /** Film grain over the rays, from 0 to 1. */
  noiseAmount?: number;
  /** Makes the rays waver as if seen through heat. */
  distortion?: number;
  /** The rays grow out from the source on mount. */
  intro?: boolean;
  /** Prints the light as soft colored ink so it sits on light pages. */
  lightMode?: boolean;
  /** Overall opacity, from 0 to 1. */
  opacity?: number;
  /** Highest pixel ratio the canvas renders at. */
  maxDevicePixelRatio?: number;
  className?: string;
  style?: CSSProperties;
};

const ROOT = 'pk-sun-shafts';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const FRAGMENT = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n*37.1+11.3));}
float vn(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=0.5;}return s/0.96875;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
vec3 sat3(vec3 c,float s){float l=dot(c,vec3(0.299,0.587,0.114));return max(mix(vec3(l),c,s),0.0);}
vec4 lit(vec3 c,float o){c=clamp(c,0.0,1.0);float a=max(c.r,max(c.g,c.b));return vec4(c,a)*o;}
vec4 ink(vec3 c,float k,float o){k=clamp(k,0.0,1.0)*o;return vec4(c*k,k);}
uniform float uT;uniform vec2 uSrc;uniform vec2 uDir;uniform vec3 uColor;uniform float uSpread;uniform float uLen;uniform float uDens;uniform float uSharp;uniform float uGlow;uniform float uHaze;uniform float uAtmo;uniform float uInt;uniform float uBreath;uniform float uFade;uniform float uSat;uniform float uInfl;uniform float uShadow;uniform vec3 uMouse;uniform float uA0;uniform float uA1;uniform float uNoise;uniform float uDist;uniform float uIntro;uniform float uLight;uniform float uOpacity;
float sang(vec2 a,vec2 b){return atan(a.x*b.y-a.y*b.x,dot(a,b));}
void main(){
  float asp=uResolution.x/uResolution.y;
  vec2 st=gl_FragCoord.xy/uResolution;st.y=1.0-st.y;
  vec2 P=vec2(st.x,st.y/asp);
  vec2 S=vec2(uSrc.x,uSrc.y/asp);
  vec2 M=vec2(uMouse.x,uMouse.y/asp);
  vec2 v=P-S;
  v+=uDist*0.02*vec2(sin(P.y*40.0+uT*2.3),cos(P.x*33.0-uT*1.9))*length(v);
  float dist=length(v);
  vec2 dir=normalize(mix(uDir,normalize(M-S),clamp(uInfl,0.0,1.0)*uMouse.z));
  float ang=sang(dir,v);
  float am=sang(dir,M-S);
  float dm=length(M-S);
  float halfA=max(uSpread,0.05)*1.6;
  float cone=pow(clamp(1.0-abs(ang)/halfA,0.0,1.0),1.2);
  float a=ang/halfA*uDens;
  float r1=0.5+0.5*sin(a*15.0+uT*0.35+sin(a*6.3-uT*0.22)*1.4);
  float r2=0.5+0.5*sin(a*34.0-uT*0.3+2.1+sin(a*11.0+uT*0.17));
  float sh=r1*(0.55+0.45*r2);
  sh=mix(0.55+0.45*sh,0.25+0.75*smoothstep(0.15,0.75,sh),clamp(uSharp,0.0,1.0));
  float hz=fbm(vec2(ang*5.0,dist*3.5-uT*0.12));
  sh*=mix(1.0,0.35+1.3*hz,clamp(uHaze,0.0,1.0));
  float reach=max(uLen*0.5*uIntro,0.001);
  float lenF=clamp(1.0-dist/reach,0.0,1.0);
  float fall=exp(-dist*4.0/max(uFade,0.05));
  float beam=cone*sh*lenF*fall;
  float shade=exp(-pow((ang-am)/(0.035+0.07*max(dist-dm,0.0)),2.0))*smoothstep(dm,dm+0.04,dist);
  beam*=1.0-0.8*shade*uShadow*uMouse.z;
  float p0=exp(-pow((dist-0.2-uA0*0.75)/0.1,2.0))*exp(-uA0*1.3);
  float p1=exp(-pow((dist-0.2-uA1*0.75)/0.1,2.0))*exp(-uA1*1.3);
  beam*=1.0+2.2*(p0+p1);
  beam*=1.0-uBreath*(0.25+0.25*sin(uT*1.6));
  float src=exp(-max(dist-0.2,0.0)*11.0)*uGlow*0.3*pow(clamp(1.0-abs(ang)/(halfA*2.2),0.0,1.0),0.6)*uIntro*(1.0+p0+p1);
  vec3 c=mix(uColor,uColor*vec3(0.5,0.68,1.0),clamp(uAtmo,0.0,1.0)*smoothstep(0.05,0.7,dist));
  float wide=pow(clamp(1.0-abs(ang)/(halfA*2.4),0.0,1.0),1.5)*exp(-dist*1.4/max(uFade,0.05))*uIntro;
  float gl2=uGlow*(0.75+0.25*uGlow);
  vec3 light=sat3(c,uSat)*(beam*0.3+gl2*(beam*0.5+wide*0.6)+src*0.6)*uInt;
  light*=1.0-clamp(uNoise,0.0,1.0)*1.6*h21(gl_FragCoord.xy+fract(uT)*91.0);
  light+=(h21(gl_FragCoord.xy)-0.5)/255.0;
  if(uLight>0.5){float k=clamp(dot(light,vec3(0.33))*1.1,0.0,1.0);vec3 inkc=mix(vec3(0.95,0.75,0.3),sat3(c,uSat)*vec3(0.25,0.45,0.95),0.5+0.5*smoothstep(0.0,0.6,dist));gl_FragColor=ink(inkc,k*0.75,uOpacity);return;}
  gl_FragColor=lit(light,uOpacity);
}`;

const ORIGIN: Record<string, [number, number, number, number]> = {
  'top-center': [0.5, -0.3, 0, 1],
  'top-left': [-0.12, -0.2, 0.7071, 0.7071],
  'top-right': [1.12, -0.2, -0.7071, 0.7071],
  left: [-0.2, 0.5, 1, 0],
  right: [1.2, 0.5, -1, 0],
  'bottom-center': [0.5, 1.3, 0, -1],
  'bottom-left': [-0.12, 1.2, 0.7071, -0.7071],
  'bottom-right': [1.12, 1.2, -0.7071, -0.7071],
};

/** Shafts of light fanning out from an edge or corner, with haze, a glow at the source, a cursor that turns the beam and casts a shadow, and a pulse of light on click. */
export function SunShafts({
  raysOrigin = 'top-center',
  raysColor = '#ffffff',
  raysSpeed = 1,
  lightSpread = 0.5,
  rayLength = 3,
  rayDensity = 1,
  tilt = 0,
  raySharpness = 0.35,
  glow = 0.6,
  haze = 0.25,
  atmosphere = 1,
  intensity = 1,
  pulsating = false,
  fadeDistance = 1,
  saturation = 1,
  followMouse = true,
  mouseInfluence = 0.1,
  cursorShadow = true,
  clickPulse = true,
  noiseAmount = 0,
  distortion = 0,
  intro = true,
  lightMode = false,
  opacity = 1,
  maxDevicePixelRatio = 2,
  className,
  style,
}: SunShaftsProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ raysOrigin, raysColor, raysSpeed, lightSpread, rayLength, rayDensity, tilt, raySharpness, glow, haze, atmosphere, intensity, pulsating, fadeDistance, saturation, followMouse, mouseInfluence, cursorShadow, clickPulse, noiseAmount, distortion, intro, lightMode, opacity, maxDevicePixelRatio });

  useEffect(() => {
    latest.current = { raysOrigin, raysColor, raysSpeed, lightSpread, rayLength, rayDensity, tilt, raySharpness, glow, haze, atmosphere, intensity, pulsating, fadeDistance, saturation, followMouse, mouseInfluence, cursorShadow, clickPulse, noiseAmount, distortion, intro, lightMode, opacity, maxDevicePixelRatio };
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
    const age = (i: number) => s.real - s.clicks[i][2];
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
        s.t += dt * (false ? 0 : v.raysSpeed);
        s.intro = v.intro ? Math.min(1, s.intro + dt / 1.8) : 1;
        if (reduced) {
          s.t = 4;
          s.intro = 1;
        }
        const o = ORIGIN[v.raysOrigin] ?? ORIGIN['top-center'];
        const ta = (v.tilt * Math.PI) / 180;
        const dx = o[2] * Math.cos(ta) - o[3] * Math.sin(ta);
        const dy = o[2] * Math.sin(ta) + o[3] * Math.cos(ta);
        const pulseOn = v.clickPulse ? 1 : 0;
        return {
          uT: s.t,
          uSrc: [o[0], o[1]],
          uDir: [dx, dy],
          uColor: col(v.raysColor),
          uSpread: v.lightSpread,
          uLen: v.rayLength,
          uDens: v.rayDensity,
          uSharp: v.raySharpness,
          uGlow: v.glow,
          uHaze: v.haze,
          uAtmo: v.atmosphere,
          uInt: v.intensity,
          uBreath: v.pulsating ? 1 : 0,
          uFade: v.fadeDistance,
          uSat: v.saturation,
          uInfl: v.followMouse ? v.mouseInfluence : 0,
          uShadow: v.cursorShadow ? 1 : 0,
          uMouse: [s.mx, 1 - s.my, s.hover],
          uA0: pulseOn ? age(0) : 99,
          uA1: pulseOn ? age(1) : 99,
          uNoise: v.noiseAmount,
          uDist: v.distortion,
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
