'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import './topo-lines.css';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type TopoLinesProps = {
  /** Color of the contour lines. The brightest lines glow toward white. */
  color?: string;
  /** How many contour lines stack up the tallest mountain. */
  lineCount?: number;
  /** Width of the lines in px. Nearer lines draw a little thicker. */
  lineWidth?: number;
  /** Draws every fifth line bolder and brighter, like the index lines on a map. */
  majorLines?: boolean;
  /** How tall the mountains rise. 0 lays the map flat. */
  elevation?: number;
  /** How much height the land keeps as it reaches the camera. Low values settle it flat so the view stays clear. */
  foreground?: number;
  /** Size of the landforms. Larger values give broader mountains. */
  scale?: number;
  /** Fine wobble in the lines and small rings on the plains, from 0 to 1. */
  detail?: number;
  /** Camera angle in degrees, from a low view across the land to 90 for straight down. */
  tilt?: number;
  /** How fast the camera glides over the land. */
  speed?: number;
  /** Which way the camera travels. */
  direction?: 'forward' | 'backward' | 'left' | 'right';
  /** How quickly the landforms reshape over time. 0 keeps the terrain still. */
  morph?: number;
  /** Soft bloom around the lit lines. */
  glow?: number;
  /** Softens lines away from the focus point, which follows the cursor. */
  depthOfField?: number;
  /** How quickly the land fades into the distance. 1 leaves only the foreground. */
  fog?: number;
  /** Overall brightness of the lines. */
  brightness?: number;
  /** Overall opacity of the effect. */
  opacity?: number;
  /** Lets the cursor light and shape the terrain, and tilts the camera toward it. */
  mouseInteraction?: boolean;
  /** Lift raises the land under the cursor, trace lights the contour at its height, light only lights it. */
  hoverEffect?: 'lift' | 'trace' | 'light';
  /** Size of the area the cursor affects. */
  mouseRadius?: number;
  /** How high the land lifts and how brightly it lights. */
  mouseStrength?: number;
  /** How long the lifted land takes to settle back, from 0 to 1. */
  trail?: number;
  /** How far the camera leans toward the cursor, from 0 to 1. */
  parallax?: number;
  /** Pulse sends a ring of light rolling out over the land, peak raises a new mountain. */
  clickEffect?: 'pulse' | 'peak' | 'none';
  /** Survey markers on a grid across the land. A few blink, and the ones near the cursor get a target frame. */
  markers?: 'none' | 'plus' | 'dots';
  /** How often brief data glitches slice through the lines, from 0 to 1. Clicks set one off too. */
  glitch?: number;
  /** The map fades in flat and rises into mountains on mount. */
  intro?: boolean;
  /** Draws the lines as crisp ink for light backgrounds. */
  lightMode?: boolean;
  /** Maximum device pixel ratio, capped at 2. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

const ROOT = 'pk-topo-lines';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const FRAGMENT = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n*37.1+11.3));}
float vn(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.3,9.1);a*=0.5;}return s/0.96875;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
vec3 sat3(vec3 c,float s){float l=dot(c,vec3(0.299,0.587,0.114));return max(mix(vec3(l),c,s),0.0);}
vec4 lit(vec3 c,float o){c=clamp(c,0.0,1.0);float a=max(c.r,max(c.g,c.b));return vec4(c,a)*o;}
vec4 ink(vec3 c,float k,float o){k=clamp(k,0.0,1.0)*o;return vec4(c*k,k);}
uniform float uReal;uniform vec3 uCol;uniform float uCount;uniform float uWidth;uniform float uMajor;uniform float uElev;uniform float uElevRef;uniform float uFg;uniform float uScale;uniform float uDetail;uniform float uTilt;uniform vec2 uCam;uniform float uMorph;uniform float uGlow;uniform float uDof;uniform float uFog;uniform float uBright;uniform float uOpacity;uniform vec3 uMouse;uniform vec3 uPoint;uniform float uHover;uniform float uMRad;uniform float uMStr;uniform vec2 uLook;uniform vec3 uClick;uniform vec2 uClickCam;uniform float uFx;uniform float uMarks;uniform float uGlitch;uniform float uLight;
uniform vec3 uK1;uniform vec3 uK2;uniform vec3 uK3;uniform vec2 uKc1;uniform vec2 uKc2;uniform vec2 uKc3;
vec3 gLift;vec3 gPeak;vec3 gP1;vec3 gP2;vec3 gP3;vec2 gCam;
float land(vec2 p){
  vec2 q=p*0.6/uScale;
  vec2 m=vec2(uMorph,uMorph*0.7);
  float n=vn(q+m)*0.62+vn(q*2.1-m+vec2(7.3,2.9))*0.26+vn(q*4.3+vec2(1.7,9.2))*0.12;
  float h=pow(smoothstep(0.56,0.93,n),1.25)*1.6;
  float near=mix(uFg,1.0,smoothstep(0.8,4.5,length(p-gCam)));
  h=h*near*uElev+(vn(p*1.9+vec2(3.1,5.7)+m*2.0)-0.45)*0.09*uDetail*near;
  vec2 d=p-gLift.xy;
  h+=exp(-dot(d,d)/(0.7*uMRad*uMRad))*gLift.z;
  d=p-gPeak.xy;h+=exp(-dot(d,d)/0.14)*gPeak.z;
  d=p-gP1.xy;h+=exp(-dot(d,d)/0.14)*gP1.z;
  d=p-gP2.xy;h+=exp(-dot(d,d)/0.14)*gP2.z;
  d=p-gP3.xy;h+=exp(-dot(d,d)/0.14)*gP3.z;
  return h;
}
vec3 camRay(vec2 uv,float asp){
  float pitch=uTilt-uLook.y;
  vec3 fwd=vec3(sin(uLook.x)*cos(pitch),-sin(pitch),cos(uLook.x)*cos(pitch));
  vec3 right=normalize(vec3(fwd.z,0.0,-fwd.x)+vec3(0.0001,0.0,0.0));
  vec3 up=cross(fwd,right);
  vec2 c=(uv-0.5)*vec2(asp,1.0);
  return normalize(fwd*1.25+right*c.x+up*c.y);
}
vec2 groundHit(vec3 ro,vec3 rd){
  float t=rd.y<-0.01?ro.y/-rd.y:14.0;
  return ro.xz+rd.xz*min(t,14.0);
}
vec3 peakAt(vec3 k,vec2 kc,float camH,float asp){
  vec2 cg=groundHit(vec3(kc.x,camH,kc.y),camRay(k.xy,asp));
  float env=uFx>1.5?smoothstep(0.0,0.5,k.z)*exp(-max(k.z-0.5,0.0)*0.35)*step(0.0,k.z)*step(k.z,20.0):0.0;
  return vec3(cg,env*0.62);
}
void main(){
  float asp=uResolution.x/uResolution.y;
  vec2 st=gl_FragCoord.xy/uResolution;
  float band=floor(st.y*26.0);
  float slot=floor(uReal*9.0);
  float gl=step(1.0-0.1*uGlitch,h21(vec2(band*0.37,slot)))*step(0.001,uGlitch);
  gl=max(gl,step(uClick.z,0.22)*step(0.6,h21(vec2(band,floor(uClick.z*30.0))))*step(0.001,uGlitch));
  st.x+=(h21(vec2(band,slot+5.0))-0.5)*0.12*gl;
  float camH=mix(1.7,5.5,smoothstep(0.7,1.57,uTilt));
  gCam=uCam;
  vec3 ro=vec3(uCam.x,camH,uCam.y);
  vec3 mrd=camRay(uMouse.xy,asp);
  vec2 mg=groundHit(ro,mrd);
  gLift=vec3(mg,uHover<0.5?uMouse.z*uMStr*0.55:0.0);
  gPeak=peakAt(uClick,uClickCam,camH,asp);
  gP1=peakAt(uK1,uKc1,camH,asp);
  gP2=peakAt(uK2,uKc2,camH,asp);
  gP3=peakAt(uK3,uKc3,camH,asp);
  vec3 rd=camRay(st,asp);
  float t=0.2;
  float hit=0.0;
  float prev=0.2;
  for(int i=0;i<64;i++){
    vec3 p=ro+rd*t;
    if(p.y<land(p.xz)){hit=1.0;break;}
    prev=t;
    t+=0.05+t*0.05;
    if(t>16.0){break;}
  }
  if(hit<0.5){gl_FragColor=vec4(0.0);return;}
  float a=prev;float b=t;
  for(int i=0;i<6;i++){
    float mid=0.5*(a+b);
    vec3 p=ro+rd*mid;
    if(p.y<land(p.xz)){b=mid;}else{a=mid;}
  }
  t=0.5*(a+b);
  vec3 pos=ro+rd*t;
  float h=land(pos.xz);
  float e=0.02+t*0.004;
  float hx=land(pos.xz+vec2(e,0.0))-h;
  float hz=land(pos.xz+vec2(0.0,e))-h;
  vec3 nrm=normalize(vec3(-hx,e,-hz));
  float unit=uCount/uElevRef;
  float lv=h*unit;
  float gw=length(vec2(hx,hz))/e*unit;
  float wpp=t/(uResolution.y*1.25);
  float ndv=clamp(dot(nrm,-rd),0.15,1.0);
  float nearest=floor(lv+0.5);
  float df=abs(lv-nearest);
  vec2 gl2=vec2(hx,hz)/e*unit;
  vec2 fd=normalize(rd.xz+vec2(0.0,0.0001));
  float gpx=length(vec2(dot(gl2,vec2(fd.y,-fd.x))*wpp,dot(gl2,fd)*wpp/ndv));
  float dpx=df/max(gpx,0.00001);
  float major=uMajor*step(abs(mod(nearest,5.0)),0.5);
  float focus=uPoint.z>0.01?length(vec3(mg.x-ro.x,camH,mg.y-ro.z)):camH*2.2;
  float blur=uDof*abs(t-focus)/focus*3.0*(uResolution.y/600.0);
  float hw=uWidth*0.5*(1.0+0.5*major)*(1.0+0.5/(1.0+t));
  float line=(1.0-smoothstep(hw-0.7,hw+0.7+blur,dpx))*smoothstep(0.02,0.12,gw)/(1.0+blur*0.35);
  float halo=exp(-dpx/(hw*3.0+1.5+blur))*uGlow*0.24*smoothstep(0.02,0.12,gw);
  float fogv=exp(-t*t*uFog*0.03-t*uFog*0.12);
  float lightv=0.6+0.5*clamp(h/(uElevRef*1.2),0.0,1.0)+0.35*major;
  vec2 md=pos.xz-mg;
  float mnear=exp(-dot(md,md)/(1.1*uMRad*uMRad))*uPoint.z;
  if(uHover>0.5&&uHover<1.5){
    float mlv=land(mg)*unit;
    lightv+=exp(-pow((lv-mlv)*1.4,2.0))*mnear*uMStr*2.2;
  }else{
    lightv+=mnear*uMStr*1.4;
  }
  if(uFx>0.5&&uFx<1.5){
    float cr=length(pos.xz-gPeak.xy);
    lightv+=exp(-pow((cr-uClick.z*2.6)/0.35,2.0))*exp(-uClick.z*0.7)*1.8*step(0.0,uClick.z);
  }
  float mark=0.0;
  if(uMarks>0.5){
    vec2 gq=pos.xz/1.4;
    vec2 gi=floor(gq);
    vec2 gf=(fract(gq)-0.5)*1.4;
    float sp=wpp*1.4;
    float blink=step(0.82,h21(gi))*(0.5+0.5*sin(uReal*3.0+h21(gi+3.0)*6.28));
    if(uMarks<1.5){mark=(1.0-smoothstep(sp,sp*2.0,min(abs(gf.x),abs(gf.y))))*step(max(abs(gf.x),abs(gf.y)),0.07);}
    else{mark=1.0-smoothstep(0.02,0.02+sp*1.5,length(gf));}
    mark*=0.55+blink;
    vec2 gcen=(gi+0.5)*1.4;
    float tgt=exp(-dot(gcen-mg,gcen-mg)/(1.2*uMRad*uMRad))*uPoint.z;
    float fr=abs(max(abs(gf.x),abs(gf.y))-0.14);
    mark+=(1.0-smoothstep(sp,sp*2.0,fr))*step(0.07,min(abs(gf.x),abs(gf.y)))*tgt;
  }
  float k=(line+halo)*lightv*(1.0+0.7*clamp((uCount-22.0)/38.0,0.0,1.0))+mark*0.8;
  k*=fogv*uBright*(1.0+gl*0.8);
  k=clamp(k,0.0,1.0);
  vec3 colr=mix(uCol,vec3(1.0),clamp(k*k*0.75+mnear*0.2*line,0.0,1.0));
  if(uLight>0.5){gl_FragColor=ink(uCol*0.6,clamp((line*lightv+mark)*fogv*uBright,0.0,1.0),uOpacity);return;}
  gl_FragColor=vec4(colr*k,k)*uOpacity;
}`;

/** A flight over a map made of glowing contour lines: mountains rise out of a dark plain and fade into fog. The land lifts under the cursor and a click rolls a ring of light across it. */
export function TopoLines({
  color = '#4f7cff',
  lineCount = 22,
  lineWidth = 1.2,
  majorLines = true,
  elevation = 1,
  foreground = 0.2,
  scale = 1,
  detail = 0.35,
  tilt = 32,
  speed = 0.25,
  direction = 'forward',
  morph = 0.2,
  glow = 0.6,
  depthOfField = 0.4,
  fog = 0.35,
  brightness = 1,
  opacity = 1,
  mouseInteraction = true,
  hoverEffect = 'lift',
  mouseRadius = 1,
  mouseStrength = 0.6,
  trail = 0.3,
  parallax = 0.5,
  clickEffect = 'pulse',
  markers = 'none',
  glitch = 0,
  intro = true,
  lightMode = false,
  dpr,
  className,
  style,
}: TopoLinesProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ color, lineCount, lineWidth, majorLines, elevation, foreground, scale, detail, tilt, speed, direction, morph, glow, depthOfField, fog, brightness, opacity, mouseInteraction, hoverEffect, mouseRadius, mouseStrength, trail, parallax, clickEffect, markers, glitch, intro, lightMode, dpr });

  useEffect(() => {
    latest.current = { color, lineCount, lineWidth, majorLines, elevation, foreground, scale, detail, tilt, speed, direction, morph, glow, depthOfField, fog, brightness, opacity, mouseInteraction, hoverEffect, mouseRadius, mouseStrength, trail, parallax, clickEffect, markers, glitch, intro, lightMode, dpr };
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
    const x = { cx: 0, cz: 0, lx: 0.5, ly: 0.5, lift: 0, ks: [[0, 0], [0, 0], [0, 0], [0, 0]], mt: 0, yaw: 0, pitch: 0 };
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
      x.ks[(s.ci + 3) % 4] = [x.cx, x.cz];
      void v;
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
        s.t += dt * (false ? 0 : 1);
        s.intro = v.intro ? Math.min(1, s.intro + dt / 2.4) : 1;
        if (reduced) {
          s.t = 4;
          s.intro = 1;
        }
        const mv = reduced ? 0 : v.speed * dt * 1.4;
        if (v.direction === 'forward') x.cz += mv;
        else if (v.direction === 'backward') x.cz -= mv;
        else if (v.direction === 'left') x.cx -= mv;
        else x.cx += mv;
        x.mt += reduced ? 0 : dt * v.morph * 0.5;
        const on = v.mouseInteraction ? 1 : 0;
        const lag = 1 - Math.exp(-dt / (0.08 + v.trail * 1.6));
        x.lx += (s.mx - x.lx) * lag;
        x.ly += (s.my - x.ly) * lag;
        x.lift += (s.aim * on - x.lift) * lag;
        const pe = 1 - Math.exp(-dt * 3);
        x.yaw += ((s.mx - 0.5) * 0.3 * v.parallax * s.hover * on - x.yaw) * pe;
        x.pitch += ((s.my - 0.5) * 0.14 * v.parallax * s.hover * on - x.pitch) * pe;
        const hit = s.clicks[(s.ci + 3) % 4];
        const fx = v.clickEffect === 'pulse' ? 1 : v.clickEffect === 'peak' ? 2 : 0;
        return {
          uReal: s.real,
          uCol: col(v.color),
          uCount: Math.max(1, v.lineCount),
          uWidth: v.lineWidth * s.px,
          uMajor: v.majorLines ? 1 : 0,
          uElev: v.elevation * (0.04 + 0.96 * s.intro * s.intro * (3 - 2 * s.intro)),
          uElevRef: Math.max(0.05, v.elevation),
          uFg: v.foreground,
          uScale: Math.max(0.05, v.scale),
          uDetail: v.detail,
          uTilt: (Math.max(5, Math.min(v.tilt, 90)) * Math.PI) / 180,
          uCam: [x.cx, x.cz],
          uMorph: x.mt,
          uGlow: v.glow,
          uDof: v.depthOfField,
          uFog: v.fog,
          uBright: v.brightness * Math.min(1, s.intro * 3),
          uOpacity: v.opacity,
          uMouse: [x.lx, x.ly, x.lift],
          uPoint: [s.mx, s.my, s.hover * on],
          uHover: v.hoverEffect === 'trace' ? 1 : v.hoverEffect === 'light' ? 2 : 0,
          uMRad: Math.max(0.05, v.mouseRadius),
          uMStr: v.mouseStrength,
          uLook: [x.yaw, x.pitch],
          uClick: [hit[0], hit[1], fx ? s.real - hit[2] : 99],
          uClickCam: x.ks[(s.ci + 3) % 4],
          uK1: [s.clicks[(s.ci + 2) % 4][0], s.clicks[(s.ci + 2) % 4][1], fx ? s.real - s.clicks[(s.ci + 2) % 4][2] : 99],
          uK2: [s.clicks[(s.ci + 1) % 4][0], s.clicks[(s.ci + 1) % 4][1], fx ? s.real - s.clicks[(s.ci + 1) % 4][2] : 99],
          uK3: [s.clicks[s.ci][0], s.clicks[s.ci][1], fx ? s.real - s.clicks[s.ci][2] : 99],
          uKc1: x.ks[(s.ci + 2) % 4],
          uKc2: x.ks[(s.ci + 1) % 4],
          uKc3: x.ks[s.ci],
          uFx: fx,
          uMarks: v.markers === 'plus' ? 1 : v.markers === 'dots' ? 2 : 0,
          uGlitch: v.glitch,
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
