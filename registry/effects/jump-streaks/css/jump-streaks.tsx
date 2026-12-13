'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import './jump-streaks.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type JumpStreaksProps = {
  /** Width of the effect, a number of pixels or any CSS length. */
  width?: number | string;
  /** Height of the effect, a number of pixels or any CSS length. */
  height?: number | string;
  /** How fast the streaks rush out. */
  speed?: number;
  /** The main streak colour. */
  primaryColor?: string;
  /** The second streak colour. */
  secondaryColor?: string;
  /** The third streak colour. */
  tertiaryColor?: string;
  /** Number of streaks around the centre. */
  streakCount?: number;
  /** How long each streak is stretched. */
  stretchFactor?: number;
  /** Brightness of the streaks. */
  intensity?: number;
  /** Enable compression on mouse click. */
  interactionEnabled?: boolean;
  /** Rotates the whole tunnel, in radians. */
  rotation?: number;
  /** How sharply streaks fade in near the centre. Higher values keep the centre darker. */
  fadePower?: number;
  /** Opacity of the whole effect. */
  opacity?: number;
  /** Render resolution. Lower is cheaper on large screens. */
  quality?: 'low' | 'medium' | 'high';
  /** The most frames drawn a second. */
  maxFPS?: number;
  /** Stop drawing while the effect is scrolled out of view. */
  pauseWhenOffscreen?: boolean;
  className?: string;
  /** Content placed over the streaks. */
  children?: ReactNode;
};


const S = {
  root: 'pk-jump-streaks',
  canvas: 'pk-jump-streaks__canvas',
  content: 'pk-jump-streaks__content',
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const FRAGMENT = `uniform float uT;uniform vec3 uMouse;uniform vec4 uBg;uniform float uInk;uniform vec3 uK0;uniform vec3 uK1;uniform vec3 uK2;uniform vec3 uK3;
float h11(float p){p=fract(p*0.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 p3=fract(vec3(p.xyx)*0.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float vn(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=0.5;}return s/0.9375;}
uniform float uSpeed;uniform float uInt;uniform float uRot;uniform float uOp;uniform float uStretch;uniform float uFade;uniform float uComp;uniform float uCount;uniform vec3 uC0;uniform vec3 uC1;uniform vec3 uC2;
vec4 layer(float r,float a,float nA,float seed){
  vec4 acc=vec4(0.0);
  float ib=floor(a/6.2831853*nA);
  for(int di=-1;di<=1;di++){
    float i=mod(ib+float(di)+nA,nA);
    vec2 id=vec2(i,seed);
    vec3 h=vec3(h21(id),h21(id+7.7),h21(id+19.3));
    float z=fract(h.x*13.0+uT*uSpeed*0.35*(0.35+0.65*h.y));
    float sq=1.0-0.3*uComp;
    float rh=(0.1+1.6*pow(z,2.3))*sq;
    float zt=max(z-uStretch*(1.0+3.0*h.y)*(1.0-0.6*uComp),0.0);
    float rt=(0.1+1.6*pow(zt,2.3))*sq;
    float as=(i+0.5+(h.z-0.5)*0.8)/nA*6.2831853;
    float da=a-as;da=mod(da+3.14159265,6.2831853)-3.14159265;
    float t=(r-rt)/max(rh-rt,1e-4);
    float w=(0.0014+0.0105*rh)*(0.6+0.8*h.y)*(0.3+0.7*clamp(t,0.0,1.0));
    float soft=0.06;
    float along=smoothstep(-soft,soft,t)*(1.0-smoothstep(1.0-soft,1.0+soft,t));
    float cross=1.0-smoothstep(w*0.45,w*1.25,abs(da)*r);
    float core=1.0-smoothstep(0.0,w*0.6,abs(da)*r);
    float vis=pow(smoothstep(0.0,0.35,z),uFade*0.5)*(1.0-smoothstep(0.93,1.0,z));
    vec3 c=h.z<0.4?uC0:(h.z<0.75?uC1:uC2);
    float hd=smoothstep(0.55,1.0,t);
    float k=along*cross*vis*(0.25+0.9*t*t);
    acc+=vec4(c*k+vec3(core*along*vis*(0.1+0.7*hd)),k);
  }
  return acc;
}
void main(){
  vec2 res=uResolution;
  vec2 p=(gl_FragCoord.xy-0.5*res)/res.y;
  float r=length(p);
  float a=atan(p.y,p.x)+uRot;a=mod(a,6.2831853);
  vec4 acc=vec4(0.0);
  acc+=layer(r,a,uCount*0.5,1.0);
  acc+=layer(r,a,uCount*0.7,11.0);
  acc+=layer(r,a,uCount*0.9,23.0);
  acc+=layer(r,a,uCount*1.2,37.0);
  vec3 c=acc.rgb*uInt;
  float al=clamp(max(c.r,max(c.g,c.b)),0.0,1.0)*uOp;
  vec3 sc=c/max(max(c.r,max(c.g,c.b)),0.001);
  gl_FragColor=vec4(sc*al,al);
}`;

export function JumpStreaks({
  width = '100%',
  height = '100%',
  speed = 0.5,
  primaryColor = '#5227FF',
  secondaryColor = '#FF9FFC',
  tertiaryColor = '#B19EEF',
  streakCount = 128,
  stretchFactor = 0.05,
  intensity = 1,
  interactionEnabled = true,
  rotation = 0,
  fadePower = 2,
  opacity = 1,
  quality = 'medium',
  maxFPS = 60,
  pauseWhenOffscreen = true,
  className,
  children,
}: JumpStreaksProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  const look = { width, height, speed, primaryColor, secondaryColor, tertiaryColor, streakCount, stretchFactor, intensity, interactionEnabled, rotation, fadePower, opacity, quality, maxFPS, pauseWhenOffscreen };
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
      comp: 0,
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
      if (latest.current.interactionEnabled) press(px, py);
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
      maxDpr: () => ({ low: 0.6, medium: 1.25, high: 2 })[latest.current.quality],
      maxFps: () => latest.current.maxFPS,
      pauseOffscreen: latest.current.pauseWhenOffscreen,
      uniforms: (): Record<string, ShaderValue> => {
        const f = frame();
        const { v, dt } = f;
        s.t += dt * (reduced ? 0 : 1);
        if (reduced) s.t = 6;
        s.comp += ((v.interactionEnabled ? s.down : 0) - s.comp) * (1 - Math.exp(-dt * 5));
        const extra: Record<string, ShaderValue> = {
          uSpeed: v.speed,
          uInt: v.intensity,
          uRot: v.rotation,
          uOp: v.opacity,
          uStretch: v.stretchFactor,
          uFade: v.fadePower,
          uComp: s.comp,
          uCount: Math.round(v.streakCount),
          uC0: col(v.primaryColor),
          uC1: col(v.secondaryColor),
          uC2: col(v.tertiaryColor),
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
    <div ref={root} data-slot="jump-streaks" className={cn(S.root, className)} style={{ width, height }}>
      <canvas ref={canvas} aria-hidden="true" className={S.canvas} />
      {children ? <div className={S.content}>{children}</div> : null}
    </div>
  );
}
