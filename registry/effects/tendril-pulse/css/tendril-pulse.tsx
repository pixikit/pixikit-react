'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import './tendril-pulse.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type TendrilPulseProps = {
  /** How fast the web shifts. 0 holds it still. */
  speed?: number;
  /** Zoom of the pattern. Lower values give fewer, larger cells. */
  scale?: number;
  /** Brightness of the veins and their hot cores. */
  intensity?: number;
  /** Tint of the veins. The haze around them leans cooler and the cores run toward white. */
  color?: string;
  /** How quickly the glow drops away from a vein. Higher values give thinner, sharper tendrils. */
  falloff?: number;
  /** Number of folding passes. More passes give a more tangled web. */
  complexity?: number;
  /** Makes the whole web swell and settle in a slow rhythm. */
  breathing?: boolean;
  /** Content laid over the effect, such as a hero headline. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const cls = {
  root: 'pk-tendril-pulse',
  canvas: 'pk-tendril-pulse-canvas',
  content: 'pk-tendril-pulse-content',
};

const FRAGMENT = `uniform vec3 uBg;uniform float uBgA;uniform float uInk;uniform float uOpacity;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h11(float n){return fract(sin(n*127.1)*43758.5453);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n*37.1+11.3));}
float vn(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=0.5;}return s/0.96875;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
vec3 sat3(vec3 c,float s){float l=dot(c,vec3(0.299,0.587,0.114));return max(mix(vec3(l),c,s),0.0);}
vec3 hueRot(vec3 c,float a){const vec3 k=vec3(0.57735);float ca=cos(a);return c*ca+cross(k,c)*sin(a)+k*dot(k,c)*(1.0-ca);}
vec3 inkOf(vec3 c){float l=dot(c,vec3(0.299,0.587,0.114));return sat3(c,1.0+l*0.9)*mix(1.0,0.72,smoothstep(0.35,0.9,l));}
float dith(){return (h21(gl_FragCoord.xy)-0.5)/255.0;}
vec4 glowOut(vec3 light){light=max(light,0.0);vec3 c=uBg*uBgA+light+dith();float a=max(uBgA,clamp(max(light.r,max(light.g,light.b)),0.0,1.0));return vec4(clamp(c,0.0,1.0),a)*uOpacity;}
vec4 inkOut(vec3 c,float k){k=clamp(k,0.0,1.0);vec3 o=uBg*uBgA*(1.0-k)+c*k;float a=uBgA+k*(1.0-uBgA);return vec4(o,a)*uOpacity;}
uniform float uT;uniform float uScale;uniform float uInt;uniform vec3 uCol;uniform float uFall;uniform float uIter;uniform float uBreath;
void main(){
  vec2 uv=(gl_FragCoord.xy-0.5*uResolution)/uResolution.y;
  float br=1.0+uBreath*0.12*sin(uT*1.3);
  vec2 q=uv*uScale*13.0*br+vec2(3.1,1.7);
  float f=1.0;
  for(int i=0;i<50;i++){
    if(float(i)>=uIter){break;}
    float fi=float(i);
    float ff=min(f,3.2);
    q+=vec2(sin(q.y*ff*0.5+uT*0.9+fi*1.7),cos(q.x*ff*0.46-uT*0.7+fi*2.3))*0.7/f;
    q=rot(0.37)*q;
    f*=1.28;
  }
  float a=abs(sin(q.x*0.5));
  float b=abs(sin(q.y*0.5));
  float d=min(a,b);
  float nd=sqrt(a*a+b*b);
  float pulse=0.75+0.25*sin(uT*1.7+q.x*0.3+q.y*0.2);
  float halo=exp(-d*d*3.2*uFall*uFall);
  float vk=clamp(14.0/uIter,0.12,1.0);
  float vein=exp(-d*d*90.0*uFall)*vk;
  float core=exp(-d*d*1600.0*uFall)*exp(-nd*nd*3.0)*pulse;
  float hot=exp(-nd*nd*26.0*uFall)*pulse;
  float k=uInt*0.5;
  vec3 cool=mix(vec3(0.58,0.52,1.0),hueRot(uCol,-1.05),0.2);
  cool=mix(cool,vec3(dot(cool,vec3(0.333))),0.1);
  if(uInk>0.5){
    float kh=clamp((halo*0.5+vein*0.22+hot*0.25)*k,0.0,1.0);
    vec3 c=mix(mix(cool,vec3(1.0),0.28),mix(uCol,vec3(1.0),0.1),clamp((vein*vein*0.55+hot)*k,0.0,1.0));
    c=mix(c,vec3(1.0),clamp((core*1.1+hot*hot*1.3)*k,0.0,1.0));
    gl_FragColor=inkOut(clamp(c,0.0,1.0),kh);
    return;
  }
  vec3 light=cool*(halo*0.42+vein*0.3)*k+uCol*vein*vein*0.35*k+mix(uCol,vec3(1.0),0.7)*(core*1.2+hot*0.9)*k;
  gl_FragColor=glowOut(light);
}`;

// the nearest painted backdrop, so a transparent canvas knows if the page is light
function backdrop(el: Element): [number, number, number] {
  let node: Element | null = el;
  while (node) {
    const c = getComputedStyle(node).backgroundColor;
    const m = c.match(/[\d.]+/g);
    if (m && m.length >= 3 && (m.length < 4 || Number(m[3]) > 0.5)) {
      return [Number(m[0]) / 255, Number(m[1]) / 255, Number(m[2]) / 255];
    }
    node = node.parentElement;
  }
  return [1, 1, 1];
}

/** A slow web of glowing tendrils: soft veins of haze wrap around large cells, and where veins meet they flare into thin hot filaments that keep shifting. */
export function TendrilPulse({
  speed = 0.5,
  scale = 0.5,
  intensity = 2,
  color = '#FF9FFC',
  falloff = 1.15,
  complexity = 10,
  breathing = false,
  children,
  className,
  style,
}: TendrilPulseProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ speed, scale, intensity, color, falloff, complexity, breathing });

  useEffect(() => {
    latest.current = { speed, scale, intensity, color, falloff, complexity, breathing };
  });

  useEffect(() => {
    const el = canvas.current;
    const host = root.current;
    if (!el || !host) return;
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
      clicks: [
        [0.5, 0.5, -99, 1],
        [0.5, 0.5, -99, 1],
        [0.5, 0.5, -99, 1],
        [0.5, 0.5, -99, 1],
      ],
      ci: 0,
      trail: Array.from({ length: 8 }, () => [0.5, 0.5, -99]),
      ti: 0,
      mark: 0,
      page: [1, 1, 1] as [number, number, number],
      pageAt: -9,
    };
    const locate = (event: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const px = (event.clientX - r.left) / Math.max(r.width, 1);
      const py = 1 - (event.clientY - r.top) / Math.max(r.height, 1);
      return [px, py, px >= 0 && px <= 1 && py >= 0 && py <= 1] as const;
    };
    const fire = (px: number, py: number, strength = 1) => {
      s.clicks[s.ci] = [px, py, s.real, strength];
      s.ci = (s.ci + 1) % 4;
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
      const hit = event.target instanceof Element ? event.target : null;
      if (hit && hit.closest('a, button, input, select, textarea, [role="button"]')) return;
      const v = latest.current;
      if (true) fire(px, py);
    };
    const onLeave = () => {
      s.aim = 0;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    const click = (i: number): [number, number, number, number] => {
      const c = s.clicks[(s.ci + 3 - i) % 4];
      return [c[0], c[1], s.real - c[2], c[3]];
    };
    const trail = (i: number): [number, number, number] => {
      const c = s.trail[(s.ti + 7 - i) % 8];
      return [c[0], c[1], s.real - c[2]];
    };
    void click;
    void trail;
    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: 2,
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
        const paused = false;
        s.t += paused ? 0 : dt * (v.speed);
        s.intro = false ? Math.min(1, s.intro + dt / 1.6) : 1;
        if (reduced) {
          s.t = 4;
          s.intro = 1;
        }
        if (s.real - s.pageAt > 1) {
          s.pageAt = s.real;
          s.page = backdrop(host);
          cache.clear();
        }
        const bgRaw = 'transparent';
        const clear = bgRaw === 'transparent';
        const bg = clear ? s.page : col(bgRaw);
        const light = bg[0] * 0.299 + bg[1] * 0.587 + bg[2] * 0.114 > 0.55;
        const ink = light;
        void paused;
        return {
          uBg: bg,
          uBgA: clear ? 0 : 1,
          uInk: ink ? 1 : 0,
          uOpacity: 1,
          uT: s.t,
          uScale: Math.max(0.05, v.scale),
          uInt: v.intensity,
          uCol: col(v.color),
          uFall: v.falloff,
          uIter: v.complexity,
          uBreath: v.breathing ? 1 : 0,
        };
      },
    });
    return () => {
      stop();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <div ref={root} data-slot="tendril-pulse" className={cn(cls.root, className)} style={style}>
      <canvas ref={canvas} aria-hidden="true" className={cls.canvas} />
      {children ? <div className={cls.content}>{children}</div> : null}
    </div>
  );
}
