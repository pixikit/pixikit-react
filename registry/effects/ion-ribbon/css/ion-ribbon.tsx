'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './ion-ribbon.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type IonRibbonProps = {
  /** Colors of the two ribbons of plasma. */
  colors?: [string, string];
  /** Overall speed of the animation. */
  speed?: number;
  /** How fast the first ribbon travels. */
  speed1?: number;
  /** How fast the second ribbon travels. */
  speed2?: number;
  /** Direction of the second ribbon. Use -1 to send it against the first. */
  dir2?: number;
  /** How far the first ribbon curls around its path. */
  bend1?: number;
  /** How far the second ribbon curls around its path. */
  bend2?: number;
  /** Thickness of the ribbons. */
  thickness?: number;
  /** Camera lens. Lower values give a wider, deeper view. */
  focalLength?: number;
  /** Rotation of the whole effect, in degrees. */
  rotationDeg?: number;
  /** Horizontal shift of the view, in px. */
  xOffset?: number;
  /** Vertical shift of the view, in px. */
  yOffset?: number;
  /** Brightness of the plasma. */
  brightness?: number;
  /** Strength of the soft light spilling around the plasma. */
  glow?: number;
  /** How white-hot the brightest parts get, from 0 to 1. */
  core?: number;
  /** Strength of the film grain. */
  grain?: number;
  /** Detail of the ribbons, from 0.25 to 1. Lower values render faster on slow devices. */
  quality?: number;
  /** Swells and brightens the plasma near the cursor. */
  mouseInteraction?: boolean;
  /** Unfolds the plasma and fades it in on mount. */
  intro?: boolean;
  /** Fades the edges into the page, from 0 to 1. */
  fade?: number;
  /** Opacity of the whole effect. */
  opacity?: number;
  /** Draws the plasma as glowing glass with white cores for light backgrounds. */
  lightMode?: boolean;
  /** Freezes the animation. */
  paused?: boolean;
  /** Maximum device pixel ratio, capped at 2. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

const ROOT = 'pk-ion-ribbon';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const FRAGMENT = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n*37.1+11.3));}
float vn(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=0.5;}return s/0.96875;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
vec3 sat3(vec3 c,float s){float l=dot(c,vec3(0.299,0.587,0.114));return max(mix(vec3(l),c,s),0.0);}
vec4 lit(vec3 c,float o){c=clamp(c,0.0,1.0);float a=max(c.r,max(c.g,c.b));return vec4(c,a)*o;}
vec4 ink(vec3 c,float k,float o){k=clamp(k,0.0,1.0)*o;return vec4(c*k,k);}
uniform float uReal;uniform vec3 uC1;uniform vec3 uC2;uniform vec2 uP;uniform vec2 uBend;uniform float uThick;uniform float uZoom;uniform float uRot;uniform vec2 uOff;uniform float uBright;uniform float uGlow;uniform float uCore;uniform float uGrain;uniform float uQuality;uniform vec3 uMouse;uniform float uIntro;uniform float uFade;uniform float uOpacity;uniform float uLight;
float mid(float x,float ph,float bend,float seed){
  float c=0.22*bend*sin(x*1.1+ph*0.7+seed);
  float n=floor(1.0+3.0*uQuality);
  for(int i=1;i<=4;i++){
    float k=float(i);
    if(k>n)break;
    c+=0.05*bend/k*sin(x*(1.3+1.1*k)+seed*2.0*k-ph*0.3*k);
  }
  return c*uIntro;
}
vec4 ribbon(vec2 p,float ph,float bend,float seed,float swell,vec3 tint){
  float skew=0.95*clamp(bend,-2.0,2.0);
  float xs=p.x+skew*(p.y-mid(p.x,ph,bend,seed));
  float d=p.y-mid(xs,ph,bend,seed);
  float tw=sin(xs*2.7+ph*0.7+seed*1.7);
  float W=uThick*0.57*(0.3+0.7*uIntro)*(1.0+swell*0.45);
  float open=pow(abs(tw),0.85);
  float w=W*open;
  float side=0.5+0.5*sign(d)*sign(tw);
  float e=uThick*(0.02+0.16*open*mix(0.25,1.0,side))+0.003;
  float sd=abs(d)-w;
  float rim=exp(-pow(sd/e,2.0));
  float hot=exp(-pow(sd/(e*0.5),2.0))*mix(0.35,1.0,side);
  float halo=exp(-max(sd,0.0)*(11.0/pow(max(uGlow,0.05),0.6)))*0.2*sqrt(max(uGlow,0.0));
  float inner=step(sd,0.0)*0.07*uGlow;
  float blob=exp(-pow(d/max(w*0.26,0.002),2.0))*exp(-pow((1.0-open)/0.3,2.0))*smoothstep(0.03,0.12,w)*(0.35+0.65*side);
  vec3 colr=tint*(rim*0.7+halo+inner+blob*0.55);
  colr=mix(colr,vec3(1.0),clamp((hot+blob*0.7)*uCore*2.3,0.0,1.0));
  float al=clamp(rim+halo+inner+blob,0.0,1.0);
  return vec4(colr*clamp(al*1.2,0.0,1.0),al);
}
void main(){
  float asp=uResolution.x/uResolution.y;
  vec2 st=gl_FragCoord.xy/uResolution;
  vec2 p=(gl_FragCoord.xy-0.5*uResolution-uOff)/uResolution.y;
  p=rot(uRot)*p*uZoom;
  vec2 m=rot(uRot)*((uMouse.xy-0.5)*vec2(asp,1.0))*uZoom;
  float near=exp(-dot(p-m,p-m)/0.09)*uMouse.z;
  vec4 a=ribbon(p+vec2(0.0,-0.05),uP.x,uBend.x,0.0,near,uC1);
  vec4 b=ribbon(p+vec2(0.0,0.07),uP.y,uBend.y,2.4,near,uC2);
  vec3 colr=a.rgb*(1.0-b.a*0.55)+b.rgb;
  float gain=0.72*uBright*(1.0+near*0.5)*uIntro;
  colr*=gain;
  float alpha=clamp(max(a.a,b.a)*gain,0.0,1.0);
  colr+=(h21(gl_FragCoord.xy+fract(uReal)*57.0)-0.5)*uGrain*2.0*alpha;
  vec2 ec=abs(st-0.5)*2.0;
  float fd=1.0-uFade*smoothstep(1.0-uFade*0.9-0.05,1.0,max(ec.x,ec.y));
  colr=clamp(colr,0.0,1.0)*fd;
  float k=clamp(max(colr.r,max(colr.g,colr.b)),0.0,1.0);
  if(uLight>0.5){
    float kk=alpha*fd;
    gl_FragColor=vec4(clamp(colr,0.0,1.0)*kk/max(k,0.001),kk)*uOpacity;
    return;
  }
  gl_FragColor=vec4(colr,k)*uOpacity;
}`;

const COLORS: [string, string] = ['#A855F7', '#06B6D4'];

/** Two ribbons of glowing plasma that twist around each other and travel across the area, with white-hot cores and soft light spilling around them. They swell and brighten near the cursor. */
export function IonRibbon({
  colors = COLORS,
  speed = 1,
  speed1 = 0.05,
  speed2 = 0.05,
  dir2 = 1,
  bend1 = 1,
  bend2 = 0.5,
  thickness = 0.3,
  focalLength = 1.25,
  rotationDeg = 0,
  xOffset = 0,
  yOffset = 0,
  brightness = 1,
  glow = 1,
  core = 0.6,
  grain = 0.03,
  quality = 1,
  mouseInteraction = true,
  intro = true,
  fade = 0,
  opacity = 1,
  lightMode = false,
  paused = false,
  dpr,
  className,
  style,
}: IonRibbonProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ colors, speed, speed1, speed2, dir2, bend1, bend2, thickness, focalLength, rotationDeg, xOffset, yOffset, brightness, glow, core, grain, quality, mouseInteraction, intro, fade, opacity, lightMode, paused, dpr });

  useEffect(() => {
    latest.current = { colors, speed, speed1, speed2, dir2, bend1, bend2, thickness, focalLength, rotationDeg, xOffset, yOffset, brightness, glow, core, grain, quality, mouseInteraction, intro, fade, opacity, lightMode, paused, dpr };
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
    const x = { p1: 0, p2: 0 };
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
      maxDpr: Math.max(0.5, Math.min(dpr ?? 2, 2)),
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
        s.intro = v.intro ? Math.min(1, s.intro + dt / 2) : 1;
        if (reduced) {
          s.t = 4;
          s.intro = 1;
        }
        const adv = v.paused || reduced ? 0 : dt * v.speed * 8;
        x.p1 += adv * v.speed1;
        x.p2 += adv * v.speed2 * v.dir2;
        const ie = 1 - Math.pow(1 - s.intro, 3);
        return {
          uReal: s.real,
          uC1: col(v.colors[0] ?? '#A855F7'),
          uC2: col(v.colors[1] ?? v.colors[0] ?? '#06B6D4'),
          uP: [x.p1, x.p2],
          uBend: [v.bend1, v.bend2],
          uThick: v.thickness,
          uZoom: 1.25 / Math.max(0.1, v.focalLength),
          uRot: (v.rotationDeg * Math.PI) / 180,
          uOff: [v.xOffset * s.px, v.yOffset * s.px],
          uBright: v.brightness,
          uGlow: v.glow,
          uCore: v.core,
          uGrain: v.grain,
          uQuality: Math.max(0.25, Math.min(v.quality, 1)),
          uMouse: [s.mx, s.my, v.mouseInteraction ? s.hover : 0],
          uIntro: ie,
          uFade: v.fade,
          uOpacity: v.opacity,
          uLight: v.lightMode ? 1 : 0,
        };
      },
    });
    return () => {
      stop();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [dpr]);

  return <canvas ref={canvas} aria-hidden="true" className={cn(ROOT, className)} style={style} />;
}
