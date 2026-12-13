'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import './sparkle-tunnel.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type SparkleTunnelProps = {
  /** Width of the tunnel, a number of pixels or any CSS length. */
  width?: number | string;
  /** Height of the tunnel, a number of pixels or any CSS length. */
  height?: number | string;
  /** How fast the stars rush toward you. */
  speed?: number;
  /** The colour of the stars. */
  color?: string;
  /** How many stars fill the tunnel. */
  density?: number;
  /** Brightness of the stars. */
  brightness?: number;
  /** Size of the stars. */
  starSize?: number;
  /** How far from the centre the stars fade in. Higher values leave a wider dark core. */
  focalDepth?: number;
  /** How much the tunnel swirls and bends. */
  turbulence?: number;
  /** Animate on its own. Off holds a still frame. */
  autoPlay?: boolean;
  className?: string;
  /** Content placed over the tunnel. */
  children?: ReactNode;
};


const S = {
  root: 'pk-sparkle-tunnel',
  canvas: 'pk-sparkle-tunnel__canvas',
  content: 'pk-sparkle-tunnel__content',
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const FRAGMENT = `uniform float uT;uniform vec3 uMouse;uniform vec4 uBg;uniform float uInk;uniform vec3 uK0;uniform vec3 uK1;uniform vec3 uK2;uniform vec3 uK3;
float h11(float p){p=fract(p*0.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 p3=fract(vec3(p.xyx)*0.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float vn(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=0.5;}return s/0.9375;}
uniform float uSpeed;uniform float uDen;uniform float uBr;uniform float uSize;uniform float uFocal;uniform float uTurb;uniform vec3 uCol;
void main(){
  vec2 res=uResolution;
  vec2 p=(gl_FragCoord.xy-0.5*res)/res.y;
  float r=length(p);
  float a=atan(p.y,p.x);
  float lr=log(r+0.012);
  a+=uTurb*0.9*(fbm(vec2(lr*1.6-uT*0.25,a*1.3+uT*0.1))-0.5)+uTurb*0.18*sin(lr*2.5+uT*0.35);
  a=mod(a,6.2831853);
  float nA=floor(uDen*6.0);
  float K=uDen*0.5;
  float cl=lr*K-uT*uSpeed*0.55;
  float ia=floor(a/6.2831853*nA);
  float jl=floor(cl);
  float acc=0.0;
  for(int di=-1;di<=1;di++){
    for(int dj=-1;dj<=1;dj++){
      float i=mod(ia+float(di)+nA,nA);
      float j=jl+float(dj);
      vec2 id=vec2(i,j);
      vec4 h=vec4(h21(id),h21(id+13.7),h21(id+29.1),h21(id+51.3));
      if(h.z>0.3)continue;
      float as=(i+h.x)/nA*6.2831853;
      float cs=j+h.y;
      float da=a-as;da=mod(da+3.14159265,6.2831853)-3.14159265;
      float dr=(cl-cs)/K;
      float rs=exp(cs/K+uT*uSpeed*0.55/K)-0.012;
      float len=(0.01+0.045*uSpeed)*max(rs,0.02);
      float wd=uSize*0.05*max(rs,0.03)+0.0007;
      float dpx=da*r;
      float rr=dr*r;
      float along=(1.0-smoothstep(0.0,len,abs(rr+len*0.5)))*1.0;
      float cross=1.0-smoothstep(wd*0.5,wd*1.5,abs(dpx));
      float tw=0.55+0.45*sin(uT*(2.0+h.w*5.0)+h.w*60.0);
      float fade=smoothstep(uFocal,uFocal*4.0,r);
      acc+=along*cross*tw*fade*(0.5+0.8*h.w);
    }
  }
  float al=clamp(acc*uBr,0.0,1.0);
  gl_FragColor=vec4(uCol*al,al);
}`;

export function SparkleTunnel({
  width = '100%',
  height = '100%',
  speed = 1,
  color = '#B19EEF',
  density = 20,
  brightness = 1,
  starSize = 0.1,
  focalDepth = 0.05,
  turbulence = 0,
  autoPlay = true,
  className,
  children,
}: SparkleTunnelProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  const look = { width, height, speed, color, density, brightness, starSize, focalDepth, turbulence, autoPlay };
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
        s.t += dt * (v.autoPlay && !reduced ? 1 : 0);
        if (reduced) s.t = 6;
        const extra: Record<string, ShaderValue> = {
          uSpeed: v.speed,
          uDen: v.density,
          uBr: v.brightness,
          uSize: v.starSize,
          uFocal: v.focalDepth,
          uTurb: v.turbulence,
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
    <div ref={root} data-slot="sparkle-tunnel" data-paused={!autoPlay || undefined} className={cn(S.root, className)} style={{ width, height }}>
      <canvas ref={canvas} aria-hidden="true" className={S.canvas} />
      {children ? <div className={S.content}>{children}</div> : null}
    </div>
  );
}
