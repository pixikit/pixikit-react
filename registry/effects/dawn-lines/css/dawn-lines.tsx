'use client';

import { useEffect, useImperativeHandle, useRef, type CSSProperties, type ReactNode, type Ref } from 'react';
import './dawn-lines.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type DawnLinesHandle = {
  /** Fires a volley at a 0 to 1 horizontal position. */
  launch: (x?: number, strength?: number) => void;
  /** Restarts the intro. */
  replay: () => void;
};

export type DawnLinesProps = {
  /** A named look. Values you leave at their default follow it; anything you set wins. */
  preset?: 'classic' | 'magenta' | 'lavender' | 'ember' | 'ice' | 'rain' | 'dusk' | 'sparks';
  /** Tail and haze colour, then line colour. Each line runs from a hot head through the line colour into the tail colour. */
  colors?: [string, string];
  /** Fill behind the lines. Transparent shows the page; on a light backdrop the lines are drawn as ink. */
  backgroundColor?: string;
  /** How many lines rise from the horizon. */
  density?: number;
  /** Speed of the lines and the sparks. */
  speed?: number;
  /** Line width in CSS pixels. */
  lineWidth?: number;
  /** Length of the fading tail behind each head. */
  lineLength?: number;
  /** Vertical position of the horizon. -0.65 sits on the bottom edge and higher values lift it. */
  horizonHeight?: number;
  /** Brightness of the horizon line and the glow around it. */
  horizonGlow?: number;
  /** Perspective. Distant lines start a little above the horizon, thinner and dimmer, inside a soft haze. */
  depth?: number;
  /** Width of the visible field and of the horizon glow. */
  spread?: number;
  /** Strength of the hover updraft. Lines under the pointer rise faster and denser. */
  updraft?: number;
  /** Brightness of the fine rising sparks. 0 hides them. */
  particles?: number;
  /** Hover lifts a column of lines and a click launches a volley from the horizon. Volleys stack. */
  interactive?: boolean;
  /** The horizon opens from the centre and the lines rise into view on mount. */
  intro?: boolean;
  /** Stops the motion. Reduced motion shows a still frame. */
  paused?: boolean;
  /** Maximum device pixel ratio of the canvas, capped at 2. */
  dpr?: number;
  /** Gives launch(x, strength) and replay(). */
  ref?: Ref<DawnLinesHandle>;
  /** Content laid over the effect, such as a hero headline. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const cls = {
  root: 'pk-dawn-lines',
  canvas: 'pk-dawn-lines-canvas',
  content: 'pk-dawn-lines-content',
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
uniform float uPx;uniform float uT;uniform float uReal;uniform vec3 uTail;uniform vec3 uLine;uniform float uDensity;uniform float uLen;uniform float uLw;uniform float uHy;uniform float uGlowH;uniform float uDepth;uniform float uSpread;uniform float uUp;uniform float uPart;uniform vec3 uMouse;uniform float uIntroK;
uniform vec4 uC0;uniform vec4 uC1;uniform vec4 uC2;uniform vec4 uC3;
vec2 gSize;
// one layer of rising lines: x is brightness, y is 0 at the horizon and 1 at the head
vec2 layer(vec2 p,float colW,float seed,float t,float dens,float lw,float yh,float amp){
  float ci=floor(p.x/colW);
  float cx=(ci+0.5)*colW;
  float r=h21(vec2(ci,seed));
  if(r>dens){return vec2(0.0);}
  float r2=h21(vec2(ci+5.0,seed+7.0));
  float r3=h21(vec2(ci+3.0,seed+13.0));
  float hm=0.03+0.97*pow(h21(vec2(ci+9.0,seed+21.0)),1.9);
  float cyc=fract(t*(0.14+0.3*r2)+r3*10.0);
  float head=yh+amp*hm*(0.15+0.85*cyc);
  float f=(p.y-yh)/max(head-yh,1.0);
  if(f<0.0||f>1.0){return vec2(0.0);}
  float fade=smoothstep(0.0,0.08,cyc)*(1.0-smoothstep(0.6,1.0,cyc));
  float k=pow(f,2.4/uLen)*fade;
  float xm=1.0-smoothstep(lw*0.5-0.4,lw*0.5+0.6,abs(p.x-cx));
  return vec2(k*xm,f);
}
vec2 volley(vec2 p,vec4 c,float yh){
  if(c.z>3.0||c.z<0.0){return vec2(0.0);}
  float colW=5.0;
  float ci=floor(p.x/colW);
  float cx=(ci+0.5)*colW;
  float r=h21(vec2(ci,floor(c.x*917.0)));
  float dx=(cx-c.x*gSize.x)/(gSize.y*0.12);
  float w=exp(-dx*dx);
  if(r>0.55*w){return vec2(0.0);}
  float sp=(0.45+0.75*h21(vec2(ci+2.0,c.x*31.0)))*c.w;
  float head=yh+gSize.y*sp*c.z*(1.0-0.12*c.z);
  float f=(p.y-yh)/max(head-yh,1.0);
  if(f<0.0||f>1.0){return vec2(0.0);}
  float k=pow(f,1.8/uLen)*(1.0-smoothstep(1.2,2.6,c.z));
  float xm=1.0-smoothstep(uLw*0.5-0.4,uLw*0.5+0.7,abs(p.x-cx));
  return vec2(k*xm*1.2,f);
}
void main(){
  vec2 p=gl_FragCoord.xy/uPx;
  gSize=uResolution/uPx;
  float yh=uHy*gSize.y;
  float cxp=p.x-gSize.x*0.5;
  float open=smoothstep(0.0,0.6,uIntroK);
  float rise=uIntroK*uIntroK*(3.0-2.0*uIntroK);
  float hw2=gSize.x*0.46*uSpread*open;
  float field=1.0-smoothstep(hw2*0.82,hw2,abs(cxp));
  float amp=gSize.y*0.9*rise;
  float t=uT;
  vec2 a=layer(p,6.0,1.0,t,0.36*uDensity,uLw,yh,amp);
  vec2 b=layer(p+vec2(2.5,0.0),9.0,2.0,t*0.8,0.3*uDensity,uLw,yh,amp*0.8);
  float yfar=yh+gSize.y*0.03*uDepth;
  vec2 c=layer(p+vec2(1.0,0.0),4.0,3.0,t*0.55,0.5*uDensity*uDepth,uLw*0.7,yfar,amp*0.34);
  c.x*=0.45;
  float mdx=(p.x-uMouse.x*gSize.x)/(gSize.y*0.11);
  float under=exp(-mdx*mdx)*uMouse.z*uUp;
  vec2 d=layer(p+vec2(4.0,0.0),5.0,4.0,t*2.2+uReal*0.3,0.5*clamp(under,0.0,1.0),uLw,yh,amp*1.1);
  vec2 e=volley(p,uC0,yh);
  vec2 g=volley(p,uC1,yh);
  vec2 h=volley(p,uC2,yh);
  vec2 i2=volley(p,uC3,yh);
  float k=(a.x+b.x+c.x)*field+d.x*clamp(under*1.5,0.0,1.0)+e.x+g.x+h.x+i2.x;
  float grad=max(max(a.x*a.y,b.x*b.y),max(max(c.x*c.y,d.x*d.y),max(max(e.x*e.y,g.x*g.y),max(h.x*h.y,i2.x*i2.y))));
  grad=k>0.001?clamp(grad/max(k,0.001)*1.4,0.0,1.0):0.0;
  // sparks
  float sp=0.0;
  vec2 q=vec2(p.x,p.y-uT*26.0)/34.0;
  vec2 qi=floor(q);
  vec2 qf=fract(q)-0.5;
  float sr=h21(qi);
  vec2 off=(h22(qi+3.0)-0.5)*0.7;
  float alt=clamp((p.y-yh)/(gSize.y*0.75),0.0,1.0);
  float tw=0.5+0.5*sin(uReal*2.0+sr*40.0);
  sp=step(0.86,sr)*exp(-dot(qf-off,qf-off)*(260.0+500.0*h21(qi+9.0)))*tw*(1.0-alt)*step(yh,p.y)*field*uPart*rise;
  // horizon
  float dy=(p.y-yh);
  float hx=1.0-smoothstep(hw2*0.55,hw2*0.98,abs(cxp));
  float lineH=exp(-abs(dy)/0.9)*hx*uGlowH*open;
  float nx=cxp/(gSize.x*0.21*uSpread);
  lineH*=0.45+0.55*exp(-nx*nx*0.6);
  float haze=exp(-nx*nx)*exp(-abs(dy)/(gSize.y*(dy>0.0?0.045+0.05*uDepth:0.03)))*uGlowH*0.8*open;
  vec3 lc=mix(uTail,uLine,grad);
  if(uInk>0.5){
    vec3 ic=inkOf(mix(uTail,uLine,0.35+0.65*grad))*mix(1.0,0.45,grad*grad);
    haze=max(haze-0.03,0.0)*1.06;
    float ink=clamp(k*0.95+sp*0.8+lineH*0.9+haze*0.5+(h21(gl_FragCoord.xy)-0.5)*0.01,0.0,1.0);
    vec3 hc=inkOf(uLine);
    vec3 mixc=(ic*k+hc*(sp+lineH)+mix(hc,uLine,0.5)*haze*0.5)/max(k+sp+lineH+haze*0.5,0.0001);
    gl_FragColor=inkOut(mixc,ink);
    return;
  }
  vec3 light=mix(lc,vec3(1.0),smoothstep(0.75,1.0,grad)*0.9)*k*1.25;
  light+=mix(uLine,vec3(1.0),0.5)*sp*1.3;
  light+=mix(uLine,vec3(1.0),0.75)*lineH*1.3;
  light+=mix(uTail,uLine,0.5)*haze*0.5;
  gl_FragColor=glowOut(light);
}`;

const DEFAULTS: Record<string, unknown> = {
  preset: 'classic',
  colors: ['#8B5CF6', '#FF9FFC'],
  backgroundColor: 'transparent',
  density: 1,
  speed: 0.6,
  lineWidth: 1,
  lineLength: 1,
  horizonHeight: -0.45,
  horizonGlow: 1,
  depth: 0.5,
  spread: 1,
  updraft: 1,
  particles: 1,
  interactive: true,
  intro: true,
  paused: false,
  dpr: 2,
};

const PRESETS: Record<string, Record<string, unknown>> = {
  magenta: { colors: ['#6B288A', '#FF9FFC'], lineLength: 0.8, horizonGlow: 1.15 },
  lavender: {
    colors: ['#5227FF', '#B19EEF'],
    speed: 0.45,
    lineLength: 1.35,
    particles: 0.8,
  },
  ember: { colors: ['#B91C1C', '#FF7A27'], speed: 0.7, horizonGlow: 1.25, depth: 0.6 },
  ice: {
    colors: ['#2563EB', '#A5F3FC'],
    speed: 0.45,
    lineLength: 1.5,
    particles: 0.6,
  },
  rain: {
    colors: ['#4F46E5', '#C7D2FE'],
    density: 1.5,
    speed: 1.1,
    lineWidth: 0.75,
    lineLength: 0.7,
    depth: 0.7,
    particles: 0.4,
  },
  dusk: { horizonHeight: -0.05, horizonGlow: 1.3, depth: 0.8, spread: 1.2 },
  sparks: {
    colors: ['#5227FF', '#FF9FFC'],
    density: 0.6,
    lineLength: 0.7,
    particles: 2,
  },
};

const same = (a: unknown, b: unknown) => JSON.stringify(a).toLowerCase() === JSON.stringify(b).toLowerCase();

// a value still at its default follows the chosen preset
function withPreset<T extends Record<string, unknown>>(raw: T, key: string): T {
  const look = PRESETS[String(raw[key])];
  if (!look) return raw;
  const out: Record<string, unknown> = { ...raw };
  for (const name in look) {
    if (raw[name] === undefined || same(raw[name], DEFAULTS[name])) out[name] = look[name];
  }
  return out as T;
}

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

/** Thin lines of light lift off a glowing horizon and fade as they climb, with fine sparks drifting between them. The column under the pointer rises faster and a click launches a volley. */
export function DawnLines({
  preset = 'classic',
  colors = ['#8B5CF6', '#FF9FFC'],
  backgroundColor = 'transparent',
  density = 1,
  speed = 0.6,
  lineWidth = 1,
  lineLength = 1,
  horizonHeight = -0.45,
  horizonGlow = 1,
  depth = 0.5,
  spread = 1,
  updraft = 1,
  particles = 1,
  interactive = true,
  intro = true,
  paused = false,
  dpr = 2,
  ref,
  children,
  className,
  style,
}: DawnLinesProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ preset, colors, backgroundColor, density, speed, lineWidth, lineLength, horizonHeight, horizonGlow, depth, spread, updraft, particles, interactive, intro, paused, dpr });
  const api = useRef<DawnLinesHandle>({ launch: () => {}, replay: () => {} });
  useImperativeHandle(ref, () => ({ launch: (...args) => api.current.launch(...args), replay: (...args) => api.current.replay(...args) }), []);

  useEffect(() => {
    latest.current = { preset, colors, backgroundColor, density, speed, lineWidth, lineLength, horizonHeight, horizonGlow, depth, spread, updraft, particles, interactive, intro, paused, dpr };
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
      const v = withPreset(latest.current, 'preset');
      if (v.interactive) fire(px, py);
    };
    const onLeave = () => {
      s.aim = 0;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    api.current = {
      launch: (px = 0.5, strength = 1) => fire(px, 0, strength),
      replay: () => {
        s.intro = 0;
      },
    };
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
      maxDpr: Math.max(0.5, Math.min(dpr, 2)),
      uniforms: (): Record<string, ShaderValue> => {
        const v = withPreset(latest.current, 'preset');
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
        const paused = v.paused;
        s.t += paused ? 0 : dt * (v.speed);
        s.intro = v.intro ? Math.min(1, s.intro + dt / 2.2) : 1;
        if (reduced) {
          s.t = 4;
          s.intro = 1;
        }
        if (s.real - s.pageAt > 1) {
          s.pageAt = s.real;
          s.page = backdrop(host);
          cache.clear();
        }
        const bgRaw = v.backgroundColor;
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
          uPx: s.px,
          uT: s.t,
          uReal: s.real,
          uTail: col(v.colors[0]),
          uLine: col(v.colors[1]),
          uDensity: v.density,
          uLen: Math.max(0.05, v.lineLength),
          uLw: v.lineWidth,
          uHy: 0.335 + v.horizonHeight * 0.5,
          uGlowH: v.horizonGlow,
          uDepth: v.depth,
          uSpread: v.spread,
          uUp: v.interactive ? v.updraft : 0,
          uPart: v.particles,
          uMouse: [s.mx, s.my, s.hover],
          uIntroK: s.intro,
          uC0: click(0),
          uC1: click(1),
          uC2: click(2),
          uC3: click(3),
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

  return (
    <div ref={root} data-slot="dawn-lines" className={cn(cls.root, className)} style={style}>
      <canvas ref={canvas} aria-hidden="true" className={cls.canvas} />
      {children ? <div className={cls.content}>{children}</div> : null}
    </div>
  );
}
