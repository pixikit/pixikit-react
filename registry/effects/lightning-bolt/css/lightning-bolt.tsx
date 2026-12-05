'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './lightning-bolt.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type LightningBoltProps = {
  /** Color of the lightning. The hottest parts glow white. */
  color?: string;
  /** How many bolts to draw, from 1 to 4. */
  bolts?: number;
  /** Space between bolts when there is more than one. */
  spread?: number;
  /** How many side branches split off and flash along the bolts, from 0 to 1. */
  branches?: number;
  /** Moves the bolts sideways. */
  xOffset?: number;
  /** Tilts the bolts, in degrees. 90 runs them across. */
  angle?: number;
  /** Scale of the jagged path. Higher is more crooked. */
  size?: number;
  /** Thickness of the bright core. */
  thickness?: number;
  /** How far the glow spreads around the bolts. */
  glow?: number;
  /** Overall brightness. */
  intensity?: number;
  /** How fast the bolts crawl. The motion loops seamlessly every 10 seconds at 1. */
  speed?: number;
  /** Strength of the flicker and sudden flashes, from 0 to 1. */
  flicker?: number;
  /** Bolts bend toward the cursor, crackle and grow extra branches near it. */
  mouseInteraction?: boolean;
  /** How strongly the bolts bend toward the cursor. */
  mouseStrength?: number;
  /** Clicking calls down a bolt that strikes the spot and briefly flashes the others. */
  clickStrike?: boolean;
  /** Lets the bolts descend from the top on first load. */
  intro?: boolean;
  /** Fades the edges into the page, from 0 to 1. */
  fade?: number;
  /** Opacity of the whole effect. */
  opacity?: number;
  /** Draws the lightning as crisp ink strokes for light backgrounds. */
  lightMode?: boolean;
  /** Freezes the animation. */
  paused?: boolean;
  /** Maximum device pixel ratio, capped at 2. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

const ROOT = 'pk-lightning-bolt';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const FRAGMENT = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n*37.1+11.3));}
float vn(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=0.5;}return s/0.96875;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
vec3 sat3(vec3 c,float s){float l=dot(c,vec3(0.299,0.587,0.114));return max(mix(vec3(l),c,s),0.0);}
vec4 lit(vec3 c,float o){c=clamp(c,0.0,1.0);float a=max(c.r,max(c.g,c.b));return vec4(c,a)*o;}
vec4 ink(vec3 c,float k,float o){k=clamp(k,0.0,1.0)*o;return vec4(c*k,k);}
uniform float uT;uniform vec3 uColor;uniform float uBolts;uniform float uSpread;uniform float uBranch;uniform float uXoff;uniform float uAngle;uniform float uSize;uniform float uThick;uniform float uGlow;uniform float uInt;uniform float uFlicker;uniform vec3 uMouse;uniform vec3 uStrike;uniform float uIntro;uniform float uFade;uniform float uOpacity;uniform float uLight;
float h31(vec3 p){p=fract(p*vec3(0.1031,0.1030,0.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p);vec3 f=fract(p);f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1.0,0.0,0.0)),f.x),mix(h31(i+vec3(0.0,1.0,0.0)),h31(i+vec3(1.0,1.0,0.0)),f.x),f.y),mix(mix(h31(i+vec3(0.0,0.0,1.0)),h31(i+vec3(1.0,0.0,1.0)),f.x),mix(h31(i+vec3(0.0,1.0,1.0)),h31(i+vec3(1.0,1.0,1.0)),f.x),f.y),f.z);}
float warp(vec2 p,float seed,vec2 lp){
  float a=0.0;float amp=0.62;float fq=0.85;
  for(int i=0;i<6;i++){a+=(n3(vec3(p*fq+seed,lp.x*(0.7+0.2*float(i))+seed)+vec3(0.0,lp.y*0.6,0.0))-0.5)*amp;fq*=2.05;amp*=0.52;}
  return a;
}
float glowOf(float d,float w){return w/(d+w*0.5);}
void main(){
  vec2 p=(gl_FragCoord.xy-0.5*uResolution)/(0.5*uResolution.y);
  vec2 m=(uMouse.xy-0.5)*2.0*vec2(uResolution.x/uResolution.y,1.0);
  vec2 sk=(uStrike.xy-0.5)*2.0*vec2(uResolution.x/uResolution.y,1.0);
  p=rot(-uAngle)*p;m=rot(-uAngle)*m;sk=rot(-uAngle)*sk;
  float ph=uT*0.6283185;
  vec2 lp=vec2(cos(ph),sin(ph))*1.3;
  float tip=1.0-uIntro*2.3;
  float px=2.0/uResolution.y;
  float tot=0.0;float core=0.0;
  float fl=1.0-uFlicker*0.4*n3(vec3(uT*9.0,3.0,7.0))+uFlicker*0.8*step(0.9,h21(vec2(floor(uT*7.0),4.0)));
  float flash=exp(-uStrike.z*7.0);
  float w=0.0085*uThick+px;
  for(int b=0;b<4;b++){
    float k=float(b);
    if(k>=uBolts)break;
    float x0=uXoff+(k-(uBolts-1.0)*0.5)*uSpread;
    float seed=k*13.7+2.0;
    float pull=exp(-pow((p.y-m.y)/0.5,2.0))*uMouse.z;
    float near=exp(-dot(p-m,p-m)*3.0)*uMouse.z;
    float dsp=warp(p*uSize,seed,lp)*2.1+(n3(vec3(p*9.0*uSize,uT*5.0+seed))-0.5)*0.22*near;
    float f=p.x-x0+dsp-(m.x-x0)*0.6*pull;
    float d=abs(f);
    float reveal=smoothstep(tip-0.05,tip+0.05,p.y);
    float line=glowOf(d,w)*reveal;
    float fog=exp(-d*7.0/max(uGlow,0.05))*(0.15+1.1*fbm(p*3.2+vec2(seed,uT*0.3)))*0.5*pow(max(uGlow,0.0),0.65)*reveal;
    tot+=(line*0.5+fog+exp(-d*22.0/max(uGlow,0.05))*0.35*reveal)*fl;
    core+=smoothstep(w*1.6,w*0.3,d)*reveal;
    for(int j=0;j<3;j++){
      float q=float(j);
      float slot=floor(uT*0.5+q*0.37+k*0.5);
      vec2 r=h22(vec2(slot,q*7.0+seed));
      float y0=mix(-0.5,0.8,r.x);
      float life=fract(uT*0.5+q*0.37+k*0.5);
      float on=step(1.0-min(uBranch+0.5*near,1.0),r.y*0.999)*smoothstep(0.0,0.06,life)*exp(-life*3.0);
      float dy=y0-p.y;
      float sgn=fract(r.y*17.0)>0.5?1.0:-1.0;
      float len=0.3+0.5*fract(r.x*7.3);
      float fb2=f+sgn*dy*0.7+(n3(vec3(p*5.0*uSize,seed+q*9.0+lp.x))-0.5)*0.35*smoothstep(0.0,0.15,dy);
      float seg=step(0.0,dy)*smoothstep(len,len*0.3,dy);
      tot+=glowOf(abs(fb2),w*0.4)*0.32*seg*on*reveal*fl;
    }
  }
  if(uStrike.z<1.2){
    float env=smoothstep(sk.y,sk.y+0.6,p.y);
    float fs=p.x-sk.x+warp(p*uSize*1.2,uStrike.x*31.0+floor(uStrike.z*12.0),lp)*1.1*env;
    float ds=abs(fs);
    float above=step(sk.y,p.y);
    float a=exp(-uStrike.z*4.5);
    tot+=(glowOf(ds,w*1.3)*0.7+exp(-ds*8.0)*0.4)*above*a;
    tot+=exp(-length(p-sk)*6.0)*1.8*a;
    core+=smoothstep(w*2.0,w*0.3,ds)*above*a;
  }
  tot*=uInt*(1.0+0.9*flash);
  vec2 e=abs(gl_FragCoord.xy/uResolution-0.5)*2.0;
  float edge=1.0-uFade*smoothstep(1.0-uFade,1.0,max(e.x,e.y));
  tot*=edge;
  if(uLight>0.5){float kk=clamp(core*1.2+tot*0.05,0.0,1.0)*edge;gl_FragColor=ink(uColor*0.55,kk,uOpacity);return;}
  vec3 c=uColor*tot*1.25+vec3(1.0)*pow(max(tot-0.45,0.0),1.3)*0.9;
  c+=(h21(gl_FragCoord.xy)-0.5)/255.0;
  gl_FragColor=lit(c,uOpacity);
}`;

/** Crawling bolts of lightning with glowing fog, branches and flicker that bend toward the cursor and strike where you click. */
export function LightningBolt({
  color = '#4d6bff',
  bolts = 1,
  spread = 0.6,
  branches = 0.5,
  xOffset = 0,
  angle = 0,
  size = 1,
  thickness = 1,
  glow = 1,
  intensity = 1,
  speed = 1,
  flicker = 0.6,
  mouseInteraction = true,
  mouseStrength = 1,
  clickStrike = true,
  intro = true,
  fade = 0,
  opacity = 1,
  lightMode = false,
  paused = false,
  dpr,
  className,
  style,
}: LightningBoltProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ color, bolts, spread, branches, xOffset, angle, size, thickness, glow, intensity, speed, flicker, mouseInteraction, mouseStrength, clickStrike, intro, fade, opacity, lightMode, paused, dpr });

  useEffect(() => {
    latest.current = { color, bolts, spread, branches, xOffset, angle, size, thickness, glow, intensity, speed, flicker, mouseInteraction, mouseStrength, clickStrike, intro, fade, opacity, lightMode, paused, dpr };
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
        s.t += dt * (v.paused ? 0 : v.speed * 4.5);
        s.intro = v.intro ? Math.min(1, s.intro + dt / 0.9) : 1;
        if (reduced) {
          s.t = 4;
          s.intro = 1;
        }
        const hit = v.clickStrike ? s.clicks[(s.ci + 3) % 4] : [0.5, 0.5, -99];
        return {
          uT: s.t,
          uColor: col(v.color),
          uBolts: Math.max(1, Math.min(4, Math.round(v.bolts))),
          uSpread: v.spread,
          uBranch: v.branches,
          uXoff: v.xOffset,
          uAngle: (v.angle * Math.PI) / 180,
          uSize: v.size,
          uThick: v.thickness,
          uGlow: v.glow,
          uInt: v.intensity,
          uFlicker: v.flicker,
          uMouse: [s.mx, s.my, v.mouseInteraction ? s.hover * v.mouseStrength : 0],
          uStrike: [hit[0], hit[1], s.real - hit[2]],
          uIntro: s.intro,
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
