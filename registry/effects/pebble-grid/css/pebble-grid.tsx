'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './pebble-grid.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type PebbleGridProps = {
  /** Width of the root element, in pixels or any CSS length. */
  width?: number | string;
  /** Height of the root element, in pixels or any CSS length. */
  height?: number | string;
  /** Speed of the swelling. */
  speed?: number;
  /** Number of colour plates, 1 to 3. Each extra plate runs a little out of phase and adds a fringe. */
  colorLayers?: number;
  /** Density of the grid. Higher values give more, smaller cells. */
  gridFrequency?: number;
  /** Strength of the rings. */
  gridIntensity?: number;
  /** Weight of each ring, as a share of its cell. */
  lineThickness?: number;
  /** How far the colour plates run out of phase with each other. */
  phaseOffset?: number;
  /** Speed of the slow wave that bends the grid. */
  waveSpeed?: number;
  /** How far the wave bends the grid. */
  waveIntensity?: number;
  /** How strongly the phase winds around the centre. */
  spiralIntensity?: number;
  /** Horizontal centre of the pattern. 1 is the middle, 0 the left edge, 2 the right. */
  centerX?: number;
  /** Vertical centre of the pattern. 1 is the middle. */
  centerY?: number;
  /** How quickly the pattern fades away from the centre. */
  falloff?: number;
  /** Tint of the rings. */
  colorTint?: string;
  /** Overall brightness. */
  brightness?: number;
  /** Fill used when the page is light. */
  lightBackground?: string;
  /** Fill used when the page is dark. */
  darkBackground?: string;
  className?: string;
  style?: CSSProperties;
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const cls = {
  root: 'pk-pebble-grid',
  canvas: 'pk-pebble-grid-canvas',
  content: 'pk-pebble-grid-content',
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
uniform float uT;uniform float uSpeed;uniform float uLayers;uniform float uFreq;uniform float uGridI;uniform float uThick;uniform float uPhase;uniform float uWaveS;uniform float uWaveI;uniform float uSpiral;uniform vec2 uCen;uniform float uFall;uniform vec3 uTint;uniform float uBright;
// x crisp ring, y soft shadow, z cell edge
vec3 pebble(vec2 p,float layer){
  vec2 w=p+uWaveI*0.06*vec2(sin(p.y*5.0+uT*uWaveS*2.0),cos(p.x*4.0-uT*uWaveS*1.6));
  vec2 g=w*uFreq/3.0;
  vec2 id=floor(g);
  vec2 f=fract(g)-0.5;
  vec2 cp=(id+0.5)*3.0/uFreq;
  float r=length(cp);
  float a=atan(cp.y,cp.x);
  float tt=uT*uSpeed*2.2;
  float n=h21(id+3.7);
  float ph=tt+uSpiral*2.2*sin(a+r*4.5-tt*0.35)+r*3.2+n*2.4;
  float sz=pow(0.5+0.5*sin(ph),0.7);
  float rad=0.05+0.33*sz;
  float lightA=n*6.2832+tt*0.6;
  vec2 q=abs(f-layer*uPhase*0.0028*vec2(cos(lightA),sin(lightA)));
  float d=pow(pow(q.x,3.2)+pow(q.y,3.2),1.0/3.2);
  float e=abs(d-rad);
  float th=max(uThick*0.42,0.004);
  float aa=uFreq/3.0/uResolution.y*1.5;
  float crisp=1.0-smoothstep(th*0.45-aa,th*1.55+aa,e);
  float soft=exp(-e*e/0.009);
  float fade=exp(-r*r*uFall*1.6);
  float cres=pow(0.5+0.5*cos(atan(f.y,f.x)-lightA),3.0);
  float hi=pow(0.5+0.5*sin(ph*0.5+n*5.0-tt*0.4),3.0)*(0.25+0.75*fade)+fade*0.35;
  return vec3(crisp*clamp(hi*1.5,0.0,1.0)*mix(cres,1.0,fade*0.35),soft*(0.35+0.65*sz),smoothstep(0.34,0.5,d))*vec3(uGridI,uGridI,1.0);
}
void main(){
  float asp=uResolution.x/uResolution.y;
  vec2 p=(gl_FragCoord.xy/uResolution-0.5)*vec2(asp,1.0)-uCen*vec2(asp,1.0)*0.5;
  vec3 a=pebble(p,0.0);
  vec3 b=uLayers>1.5?pebble(p,1.0):vec3(0.0);
  vec3 c=uLayers>2.5?pebble(p,2.0):vec3(0.0);
  vec3 crisp=vec3(a.x,b.x,c.x);
  float top=max(crisp.r,max(crisp.g,crisp.b));
  float haze=max(a.y,max(b.y,c.y));
  vec3 tint=mix(vec3(1.0),uTint*vec3(1.3,0.75,1.3),0.9);
  vec3 keep=clamp(crisp*tint*uBright*0.7,0.0,1.0);
  if(uInk>0.5){
    vec3 col=uBg*(1.0-0.05*a.z-0.14*haze);
    col*=1.0-clamp(vec3(top)-keep,0.0,1.0)*0.92;
    vec3 wash=clamp(uTint*vec3(0.85,0.6,1.25),0.0,1.0);
    col=mix(col,wash,clamp(top*uThick*3.4,0.0,0.92));
    float cross=pow(a.z,7.0)*exp(-dot(p,p)*150.0*uFall);
    col=mix(col,clamp(uTint*vec3(1.25,0.35,1.3),0.0,1.0),clamp(cross*1.1,0.0,0.85));
    col=mix(col,vec3(1.0),min(keep.r,min(keep.g+0.25*top,keep.b))*0.8);
    gl_FragColor=vec4(clamp(col,0.0,1.0),1.0);
    return;
  }
  float crossD=pow(a.z,7.0)*exp(-dot(p,p)*150.0*uFall);
  vec3 light=uTint*crossD*0.9+keep*1.1+haze*0.07*tint*uBright+vec3(0.02)*(1.0-a.z);
  gl_FragColor=vec4(clamp(uBg+light+dith(),0.0,1.0),1.0);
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

/** A grid of soft rounded squares that swell and shrink in turn, their phase winding around a centre so the pattern keeps folding into itself. Colour layers split the rings into fringes. */
export function PebbleGrid({
  width = '100%',
  height = '100%',
  speed = 0.3,
  colorLayers = 3,
  gridFrequency = 25,
  gridIntensity = 1,
  lineThickness = 0.06,
  phaseOffset = 10,
  waveSpeed = 0.2,
  waveIntensity = 0.1,
  spiralIntensity = 1,
  centerX = 1,
  centerY = 1,
  falloff = 1,
  colorTint = '#c084fc',
  brightness = 1.5,
  lightBackground = '#ffffff',
  darkBackground = '#000000',
  className,
  style,
}: PebbleGridProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ width, height, speed, colorLayers, gridFrequency, gridIntensity, lineThickness, phaseOffset, waveSpeed, waveIntensity, spiralIntensity, centerX, centerY, falloff, colorTint, brightness, lightBackground, darkBackground });

  useEffect(() => {
    latest.current = { width, height, speed, colorLayers, gridFrequency, gridIntensity, lineThickness, phaseOffset, waveSpeed, waveIntensity, spiralIntensity, centerX, centerY, falloff, colorTint, brightness, lightBackground, darkBackground };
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
      if (false) fire(px, py);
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
        s.t += paused ? 0 : dt * (1);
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
        const bgRaw = (s.page[0] * 0.299 + s.page[1] * 0.587 + s.page[2] * 0.114 > 0.5 ? v.lightBackground : v.darkBackground);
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
          uSpeed: v.speed,
          uLayers: Math.max(1, Math.min(3, Math.round(v.colorLayers))),
          uFreq: Math.max(1, v.gridFrequency),
          uGridI: v.gridIntensity,
          uThick: v.lineThickness,
          uPhase: v.phaseOffset,
          uWaveS: v.waveSpeed,
          uWaveI: v.waveIntensity,
          uSpiral: v.spiralIntensity,
          uCen: [v.centerX - 1, 1 - v.centerY],
          uFall: v.falloff,
          uTint: col(v.colorTint),
          uBright: v.brightness,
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
    <div ref={root} data-slot="pebble-grid" className={cn(cls.root, className)} style={{ width, height, ...style }}>
      <canvas ref={canvas} aria-hidden="true" className={cls.canvas} />
    </div>
  );
}
