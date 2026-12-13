'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import './star-fountain.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type StarFountainProps = {
  /** How fast the stars stream out. */
  speed?: number;
  /** How many stars each stream carries. */
  density?: number;
  /** Number of star streams around the source. */
  starCount?: number;
  /** The colour of the stars and the glow. */
  color?: string;
  /** Horizontal position of the source, from 0 (left) to 1 (right). */
  centerX?: number;
  /** Vertical position of the source. 0.5 puts it on the bottom edge of the frame. */
  centerY?: number;
  /** Size of the stars. */
  starSize?: number;
  /** Brightness of the stars and the glow. */
  brightness?: number;
  /** Opacity of the whole effect. */
  opacity?: number;
  /** Strength of the petal-shaped bloom around the source. */
  flowerIntensity?: number;
  /** How quickly the stars twinkle. */
  twinkleSpeed?: number;
  /** How much the stars sway sideways as they travel. */
  wobbleAmount?: number;
  /** Brightness of the inner layer of smaller stars. */
  innerLayerIntensity?: number;
  /** Brightness of the outer layer of larger stars. */
  outerLayerIntensity?: number;
  /** How far the stars carry before they fade. Higher values reach further up the frame. */
  fadeHeight?: number;
  className?: string;
};


const S = {
  root: 'pk-star-fountain',
  canvas: 'pk-star-fountain__canvas',
  content: 'pk-star-fountain__content',
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const FRAGMENT = `uniform float uT;uniform vec3 uMouse;uniform vec4 uBg;uniform float uInk;uniform vec3 uK0;uniform vec3 uK1;uniform vec3 uK2;uniform vec3 uK3;
float h11(float p){p=fract(p*0.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 p3=fract(vec3(p.xyx)*0.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float vn(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=0.5;}return s/0.9375;}
uniform float uSpeed;uniform float uDens;uniform float uCount;uniform float uSize;uniform float uTwk;uniform float uWob;uniform float uInner;uniform float uOuter;uniform vec2 uOrg;uniform float uBright;uniform float uOp;uniform float uFlower;uniform float uFade;uniform vec3 uCol;
float layer(float r,float a,float nA,float seed,float sizeK,float slow){
  float acc=0.0;
  float ib=floor(a/6.2831853*nA);
  for(int di=-1;di<=1;di++){
    float i=mod(ib+float(di)+nA,nA);
    for(int k=0;k<3;k++){
      vec2 id=vec2(i,float(k)+seed);
      vec3 h=vec3(h21(id),h21(id+17.3),h21(id+41.1));
      float p=clamp(uDens*2.0-float(k)*0.7,0.0,1.0);
      if(h.z>p)continue;
      float life=fract(h.x*7.0+uT*uSpeed*slow*(0.05+0.09*h.y));
      float rs=pow(life,1.6)*1.6;
      float as=(i+0.15+0.7*h.y)/nA*6.2831853+uWob*0.02*sin(uT*1.3+h.x*30.0+rs*7.0);
      float da=a-as;
      da=mod(da+3.14159265,6.2831853)-3.14159265;
      float len=(0.012+0.05*life)*sizeK*1.6;
      float t=(r-(rs-len))/len;
      float along=smoothstep(0.0,0.7,t)*(1.0-smoothstep(1.0,1.15,t));
      float w=(0.0007+0.0022*life)*uSize/0.3*sizeK;
      float cross=1.0-smoothstep(w*0.4,w*1.4,abs(da)*r);
      float bright=exp(-rs*1.8/(uFade*0.4))*(0.45+0.8*h.x);
      float tw=0.75+0.25*sin(uT*uTwk*8.0+h.y*40.0);
      acc+=along*cross*bright*tw;
    }
  }
  return acc;
}
void main(){
  vec2 res=uResolution;
  vec2 p=(gl_FragCoord.xy-uOrg*res)/res.y;
  float r=length(p);
  float a=atan(p.y,p.x);if(a<0.0)a+=6.2831853;
  float st=layer(r,a,uCount*2.4,1.0,1.0,1.0)*uOuter+layer(r,a,uCount*1.5,7.0,0.6,1.6)*uInner;
  float bl=uFlower*1.6*exp(-r*3.4)*(0.45+0.55*pow(abs(cos(a*2.5+uT*0.1)),2.0))*(0.8+0.2*sin(uT*0.7+a*3.0))+uFlower*0.16*exp(-r*2.0);
  float t=(st+bl)*uBright;
  float al=clamp(t,0.0,1.0)*uOp;
  gl_FragColor=vec4(uCol*al,al);
}`;

export function StarFountain({
  speed = 1,
  density = 0.5,
  starCount = 100,
  color = '#e3b3ea',
  centerX = 0.5,
  centerY = 0.5,
  starSize = 0.3,
  brightness = 1,
  opacity = 1,
  flowerIntensity = 0.5,
  twinkleSpeed = 0.2,
  wobbleAmount = 1,
  innerLayerIntensity = 1,
  outerLayerIntensity = 1.5,
  fadeHeight = 2.5,
  className,
}: StarFountainProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  const look = { speed, density, starCount, color, centerX, centerY, starSize, brightness, opacity, flowerIntensity, twinkleSpeed, wobbleAmount, innerLayerIntensity, outerLayerIntensity, fadeHeight };
  const latest = useRef(look);

  useEffect(() => {
    latest.current = look;
  });

  useEffect(() => {
    const box = root.current;
    const cv = canvas.current;
    if (!box || !cv) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cache = new Map<string, [number, number, number]>();
    const col = (value: string): [number, number, number] => {
      const live = /var\(|currentcolor/i.test(value);
      let c = live ? undefined : cache.get(value);
      if (!c) {
        c = cssColor(value, box);
        if (!live) cache.set(value, c);
      }
      return c;
    };
    const lum = (c: [number, number, number]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    const s = {
      t: 0,
      real: 0,
      last: 0,
      mx: 0.5,
      my: 0.5,
      tx: 0.5,
      ty: 0.5,
      aim: 0,
      hover: 0,
      vel: 0,
      down: 0,
      ci: 0,
      n: 0,
      fg: 1,
      clicks: [
        [0.5, 0.5, -99],
        [0.5, 0.5, -99],
        [0.5, 0.5, -99],
        [0.5, 0.5, -99],
      ],
      
    };
    const locate = (event: PointerEvent) => {
      const r = box.getBoundingClientRect();
      const px = (event.clientX - r.left) / Math.max(r.width, 1);
      const py = 1 - (event.clientY - r.top) / Math.max(r.height, 1);
      return [px, py, px >= 0 && px <= 1 && py >= 0 && py <= 1] as const;
    };
    const press = (px: number, py: number) => {
      s.clicks[s.ci] = [px, py, s.real];
      s.ci = (s.ci + 1) % 4;
      
    };
    
    const onMove = (event: PointerEvent) => {
      const [px, py, inside] = locate(event);
      s.aim = inside ? 1 : 0;
      if (!inside) return;
      
      s.tx = px;
      s.ty = py;
    };
    const onDown = (event: PointerEvent) => {
      const [px, py, inside] = locate(event);
      if (!inside) return;
      s.tx = px;
      s.ty = py;
      s.aim = 1;
      s.down = 1;
      if (event.pointerType === 'touch') {
        s.mx = px;
        s.my = py;
      }
      if (false) press(px, py);
    };
    const onUp = (event: PointerEvent) => {
      s.down = 0;
      if (event.pointerType === 'touch') s.aim = 0;
    };
    const onLeave = () => {
      s.aim = 0;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    const detach = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
    const frame = () => {
      const v = latest.current;
      const now = performance.now();
      const dt = s.last ? Math.min((now - s.last) / 1000, 0.1) : 0;
      s.last = now;
      s.real += dt;
      const ox = s.mx;
      const oy = s.my;
      s.mx += (s.tx - s.mx) * (1 - Math.exp(-dt * 9));
      s.my += (s.ty - s.my) * (1 - Math.exp(-dt * 9));
      s.hover += (s.aim - s.hover) * (1 - Math.exp(-dt * 5));
      s.vel += ((dt > 0 ? Math.hypot(s.mx - ox, s.my - oy) / dt : 0) - s.vel) * (1 - Math.exp(-dt * 8));
      if (s.n++ % 30 === 0) s.fg = lum(col('currentColor'));
      const bgv: string = 'transparent';
      const clear = !bgv || bgv === 'transparent';
      const bgc = clear ? ([0, 0, 0] as [number, number, number]) : col(bgv);
      const light = clear ? s.fg < 0.5 : lum(bgc) > 0.5;
      const mode = (v as { mode?: string }).mode ?? 'auto';
      const ink = mode === 'ink' ? true : mode === 'glow' ? false : light;
      const age = (i: number) => Math.min(s.real - s.clicks[i][2], 99);
      return { v, dt, bgc, clear, ink, age };
    };


    const stop = mountShader(cv, {
      fragment: FRAGMENT,
      maxDpr: 2,
      uniforms: (): Record<string, ShaderValue> => {
        const f = frame();
        const { v, dt } = f;
        s.t += dt * (reduced ? 0 : 1);
        if (reduced) s.t = 5;
        const extra: Record<string, ShaderValue> = {
          uSpeed: v.speed,
          uDens: v.density,
          uCount: Math.round(v.starCount),
          uSize: v.starSize,
          uTwk: v.twinkleSpeed,
          uWob: v.wobbleAmount,
          uInner: v.innerLayerIntensity,
          uOuter: v.outerLayerIntensity,
          uOrg: [v.centerX, v.centerY - 0.5],
          uBright: v.brightness,
          uOp: v.opacity,
          uFlower: v.flowerIntensity,
          uFade: v.fadeHeight,
          uCol: col(v.color),
        };
        return { uT: s.t, uMouse: [s.mx, s.my, s.hover], uBg: f.clear ? [0, 0, 0, 0] : [...f.bgc, 1], uInk: f.ink ? 1 : 0, uK0: [s.clicks[0][0], s.clicks[0][1], f.age(0)], uK1: [s.clicks[1][0], s.clicks[1][1], f.age(1)], uK2: [s.clicks[2][0], s.clicks[2][1], f.age(2)], uK3: [s.clicks[3][0], s.clicks[3][1], f.age(3)], ...extra };
      },
    });
    return () => {
      stop();
      detach();
    };
  }, []);

  return (
    <div ref={root} data-slot="star-fountain" className={cn(S.root, className)}>
      <canvas ref={canvas} aria-hidden="true" className={S.canvas} />
    </div>
  );
}
