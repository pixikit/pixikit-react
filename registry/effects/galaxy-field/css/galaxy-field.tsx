'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './galaxy-field.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type GalaxyFieldProps = {
  /** Up to four colors the stars are picked from. Replaces the hue shift and saturation coloring. */
  starColors?: string[];
  /** Shifts the hue of the stars, in degrees. */
  hueShift?: number;
  /** Color saturation of the stars, from 0 to 1. */
  saturation?: number;
  /** How densely the stars are packed. */
  density?: number;
  /** Brightness of the glow around each star. */
  glowIntensity?: number;
  /** Size of each star glow. */
  starSize?: number;
  /** Strength of the cross flares on the brightest stars. */
  flareIntensity?: number;
  /** How much the stars twinkle, from 0 to 1. */
  twinkleIntensity?: number;
  /** How fast you travel through the stars. */
  starSpeed?: number;
  /** Overall speed of the animation. */
  speed?: number;
  /** How fast the starfield rotates. */
  rotationSpeed?: number;
  /** Number of star layers, from 2 to 8. */
  layers?: number;
  /** Whether you fly into the stars or drift back out of them. */
  direction?: 'forward' | 'backward';
  /** Lets the cursor interact with the stars. */
  mouseInteraction?: boolean;
  /** Pushes the stars away from the cursor. When off, the field shifts with the cursor instead. */
  mouseRepulsion?: boolean;
  /** Strength of the push away from the cursor. */
  repulsionStrength?: number;
  /** Pushes the stars away from the center without the cursor. 0 turns it off. */
  autoCenterRepulsion?: number;
  /** Clicking jumps forward at warp speed. */
  clickWarp?: boolean;
  /** Drops out of warp speed on mount. */
  intro?: boolean;
  /** Center of the starfield, from 0 to 1. */
  focal?: [number, number];
  /** Fixed rotation of the starfield as a [cos, sin] pair. */
  rotation?: [number, number];
  /** Shows the page behind the stars. When off, the stars sit on the background color. */
  transparent?: boolean;
  /** Background behind the stars when transparent is off, or the paper color in light mode. */
  backgroundColor?: string;
  /** Draws the stars as ink for light backgrounds. */
  lightMode?: boolean;
  /** Opacity of the whole effect. */
  opacity?: number;
  /** Freezes the animation. */
  disableAnimation?: boolean;
  /** Maximum device pixel ratio, capped at 2. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

const ROOT = 'pk-galaxy-field';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const FRAGMENT = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n*37.1+11.3));}
float vn(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=0.5;}return s/0.96875;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
vec3 sat3(vec3 c,float s){float l=dot(c,vec3(0.299,0.587,0.114));return max(mix(vec3(l),c,s),0.0);}
vec4 lit(vec3 c,float o){c=clamp(c,0.0,1.0);float a=max(c.r,max(c.g,c.b));return vec4(c,a)*o;}
vec4 ink(vec3 c,float k,float o){k=clamp(k,0.0,1.0)*o;return vec4(c*k,k);}
uniform float uT;uniform float uZ;uniform float uAng;uniform vec2 uRot;uniform vec2 uFocal;uniform float uDensity;uniform float uGlow;uniform float uSize;uniform float uFlare;uniform float uTwinkle;uniform float uLayers;uniform float uHue;uniform float uSat;uniform float uColN;uniform vec3 uC0;uniform vec3 uC1;uniform vec3 uC2;uniform vec3 uC3;uniform vec3 uMouse;uniform float uRep;uniform float uShift;uniform float uAuto;uniform float uWarp;uniform float uLight;uniform float uOpacity;uniform vec4 uBg;
vec3 hsv(float h,float s,float v){vec3 k=clamp(abs(mod(h*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0,0.0,1.0);return v*mix(vec3(1.0),k,s);}
vec3 tint(float h,float h2){
  if(uColN>0.5){float k=floor(h*uColN);return k<0.5?uC0:(k<1.5?uC1:(k<2.5?uC2:uC3));}
  return hsv(fract(uHue/360.0+(h-0.5)*0.22),clamp(uSat*(0.55+0.45*h2),0.0,1.0),1.0);
}
vec3 stars(vec2 uv,float seed,vec2 radial,float px,float sc){
  vec3 acc=vec3(0.0);
  vec2 id=floor(uv);vec2 gv=fract(uv)-0.5;
  for(int j=-1;j<=1;j++){for(int i=-1;i<=1;i++){
    vec2 o=vec2(float(i),float(j));
    vec2 cid=id+o;
    float n=h21(cid+seed);
    if(n>0.3*uDensity)continue;
    vec2 r=h22(cid*1.31+seed+3.7);
    vec2 d=gv-o-(r-0.5)*0.9;
    float along=dot(d,radial);
    d=(d-along*radial)+radial*along/(1.0+uWarp*3.5);
    float big=fract(n*91.7+r.x*7.3);
    float size=(0.3+0.7*big*big*big)*uSize;
    float dist=length(d);
    float gk=min(uGlow/0.3,4.0);
    float rad=(0.007*size*sc+px*1.0)*(0.6+0.4*gk);
    float core=1.0-smoothstep(0.0,rad,dist);
    float halo=exp(-dist/(rad*5.0))*0.5*big;
    float fl=smoothstep(0.9,0.99,big)*uFlare*(1.0-uWarp);
    float cross=(exp(-abs(d.x)/(px*0.9+0.0008))*exp(-abs(d.y)/(rad*4.5))+exp(-abs(d.y)/(px*0.9+0.0008))*exp(-abs(d.x)/(rad*4.5)))*0.55*fl;
    float tw=1.0-uTwinkle*(0.5+0.5*sin(uT*(1.2+r.y*4.0)+n*400.0));
    vec3 c=mix(tint(r.x,r.y),vec3(1.0),core*0.6);
    acc+=c*(core*(0.7+0.6*big)+halo+cross)*tw*gk;
  }}
  return acc;
}
void main(){
  vec2 p=(gl_FragCoord.xy-uFocal*uResolution)/uResolution.y;
  vec2 m=(uMouse.xy-uFocal)*uResolution/uResolution.y;
  float c0=uRot.x;float s0=uRot.y;
  vec3 light=vec3(0.0);
  for(int i=0;i<8;i++){
    float k=float(i);
    if(k>=uLayers)break;
    float depth=fract(k/uLayers+uZ);
    float scale=mix(16.0,2.2,depth);
    float fade=smoothstep(0.0,0.25,depth)*smoothstep(1.0,0.8,depth);
    vec2 q=p;
    vec2 dm=q-m;
    float r2=dot(dm,dm);
    q+=dm/(sqrt(r2)+0.02)*uRep*0.03*exp(-r2*7.0)*uMouse.z*(0.4+depth);
    q-=m*uShift*uMouse.z*0.25*depth;
    q+=normalize(q+vec2(0.0001))*uAuto*0.03*exp(-dot(q,q)*5.0)*(0.4+depth);
    q=mat2(c0,-s0,s0,c0)*(rot(uAng)*q);
    vec2 radial=normalize(q+vec2(0.00001));
    light+=stars(q*scale+k*vec2(37.7,91.3),k*17.0+1.0,radial,scale/uResolution.y,sqrt(scale))*fade*(0.5+0.5*depth);
  }
  light*=1.0+uWarp*0.6;
  if(uLight>0.5){
    float k=clamp(max(light.r,max(light.g,light.b)),0.0,1.0);
    vec3 inkc=mix(vec3(0.07,0.08,0.12),light/max(k,0.001)*0.35,uSat);
    vec4 o=ink(inkc,k,1.0);
    gl_FragColor=(vec4(uBg.rgb*uBg.a,uBg.a)*(1.0-o.a)+o)*uOpacity;
    return;
  }
  vec4 o=lit(light,1.0);
  gl_FragColor=(vec4(uBg.rgb*uBg.a,uBg.a)*(1.0-o.a)+o)*uOpacity;
}`;

const FOCAL: [number, number] = [0.5, 0.5];
const ROTATION: [number, number] = [1, 0];

/** A starfield you fly through: layered stars with glow, cross flares and twinkle that part around the pointer and jump to warp speed on click. */
export function GalaxyField({
  starColors,
  hueShift = 140,
  saturation = 0,
  density = 1,
  glowIntensity = 0.3,
  starSize = 1,
  flareIntensity = 1,
  twinkleIntensity = 0.3,
  starSpeed = 0.5,
  speed = 1,
  rotationSpeed = 0.1,
  layers = 4,
  direction = 'forward',
  mouseInteraction = true,
  mouseRepulsion = true,
  repulsionStrength = 2,
  autoCenterRepulsion = 0,
  clickWarp = true,
  intro = true,
  focal = FOCAL,
  rotation = ROTATION,
  transparent = true,
  backgroundColor = '#000000',
  lightMode = false,
  opacity = 1,
  disableAnimation = false,
  dpr,
  className,
  style,
}: GalaxyFieldProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ starColors, hueShift, saturation, density, glowIntensity, starSize, flareIntensity, twinkleIntensity, starSpeed, speed, rotationSpeed, layers, direction, mouseInteraction, mouseRepulsion, repulsionStrength, autoCenterRepulsion, clickWarp, intro, focal, rotation, transparent, backgroundColor, lightMode, opacity, disableAnimation, dpr });

  useEffect(() => {
    latest.current = { starColors, hueShift, saturation, density, glowIntensity, starSize, flareIntensity, twinkleIntensity, starSpeed, speed, rotationSpeed, layers, direction, mouseInteraction, mouseRepulsion, repulsionStrength, autoCenterRepulsion, clickWarp, intro, focal, rotation, transparent, backgroundColor, lightMode, opacity, disableAnimation, dpr };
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
    const x = { z: 0, rot: 0, warp: latest.current.intro ? 1 : 0 };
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
      if (v.clickWarp && !v.disableAnimation) x.warp = 1;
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
        s.t += dt * (v.disableAnimation ? 0 : v.speed);
        s.intro = v.intro ? Math.min(1, s.intro + dt / 1.6) : 1;
        if (reduced) {
          s.t = 4;
          s.intro = 1;
        }
        const go = v.disableAnimation || reduced ? 0 : 1;
        x.warp *= Math.exp(-dt * 1.6);
        if (reduced) x.warp = 0;
        x.z += dt * go * (v.direction === 'backward' ? -1 : 1) * (v.starSpeed * v.speed * 0.12 + x.warp * 1.4);
        x.rot += dt * go * v.rotationSpeed * v.speed;
        const cols = (v.starColors ?? []).slice(0, 4);
        const pick = (i: number) => (cols.length ? col(cols[i % cols.length]) : [1, 1, 1]);
        const active = v.mouseInteraction ? s.hover : 0;
        return {
          uT: s.t,
          uZ: x.z,
          uAng: x.rot,
          uRot: [v.rotation[0], v.rotation[1]],
          uFocal: [v.focal[0], v.focal[1]],
          uDensity: v.density,
          uGlow: v.glowIntensity,
          uSize: v.starSize,
          uFlare: v.flareIntensity,
          uTwinkle: v.twinkleIntensity,
          uLayers: Math.max(2, Math.min(8, Math.round(v.layers))),
          uHue: v.hueShift,
          uSat: v.saturation,
          uColN: cols.length,
          uC0: pick(0),
          uC1: pick(1),
          uC2: pick(2),
          uC3: pick(3),
          uMouse: [s.mx, s.my, active],
          uRep: v.mouseRepulsion ? v.repulsionStrength : 0,
          uShift: v.mouseRepulsion ? 0 : 1,
          uAuto: v.autoCenterRepulsion,
          uWarp: x.warp,
          uLight: v.lightMode ? 1 : 0,
          uOpacity: v.opacity,
          uBg: v.transparent ? [0, 0, 0, 0] : [...col(v.backgroundColor), 1],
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
