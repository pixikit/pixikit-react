'use client';

import { useEffect, useRef } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type DuskStrandsProps = {
  /** Width of the effect. */
  width?: string | number;
  /** Height of the effect. */
  height?: string | number;
  /** Number of strands. */
  lineCount?: number;
  /** How far the strands swing. */
  waveAmplitude?: number;
  /** How many swings the strands make across the frame. */
  waveFrequency?: number;
  /** Thickness of each strand. */
  lineThickness?: number;
  /** Spread of the haze around each strand. */
  lineGlow?: number;
  /** Colour of the strands. */
  lineColor?: string;
  /** Brightness of the strands. */
  lineIntensity?: number;
  /** Colour of the pulse running along each strand. */
  pulseColor?: string;
  /** How fast the pulse travels. */
  pulseSpeed?: number;
  /** How tight the pulse is; higher is narrower. */
  pulseWidth?: number;
  /** Brightness of the pulse. */
  pulseIntensity?: number;
  /** Splits the colours at the edges of each strand. */
  chromaticAberration?: number;
  /** Fill behind the strands. Transparent shows the page. */
  backgroundColor?: string;
  /** Opacity of the whole effect. */
  opacity?: number;
  /** Highest device pixel ratio drawn. */
  dpr?: number;
  /** Content laid over the effect. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'relative block h-full min-h-60 w-full overflow-hidden',
  canvas: 'pointer-events-none absolute inset-0 block size-full',
  content: 'relative z-10 size-full',
};

const DEFAULTS = {
  width: "100%",
  height: "100%",
  lineCount: 2,
  waveAmplitude: 0.5,
  waveFrequency: 1.8,
  lineThickness: 0.05,
  lineGlow: 0.01,
  lineColor: "#4D33CC",
  lineIntensity: 3,
  pulseColor: "#CC4D4D",
  pulseSpeed: 0.25,
  pulseWidth: 35,
  pulseIntensity: 5.5,
  chromaticAberration: 0.05,
  backgroundColor: "transparent",
  opacity: 1,
  dpr: 1.5,
};


type State = {
  t: number;
  real: number;
  last: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  hover: number;
  inside: boolean;
  ev: number[][];
  evi: number;
  spawn: number;
  q: number;
  ema: number;
  light: number;
  lightAt: number;
};

const freshState = (): State => ({ t: 0, real: 0, last: 0, x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, hover: 0, inside: false, ev: Array.from({ length: 8 }, () => [0.5, 0.5, 99, 0]), evi: 0, spawn: 0, q: 1, ema: 0, light: 1, lightAt: -9 });

// luminance of the nearest painted backdrop, so a transparent canvas knows if the page is light
function pageLight(el: Element): number {
  for (let node: Element | null = el; node; node = node.parentElement) {
    const c = getComputedStyle(node).backgroundColor;
    if (c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') {
      const [r, g, b] = cssColor(c);
      return 0.299 * r + 0.587 * g + 0.114 * b;
    }
  }
  return 1;
}

const FRAGMENT = `uniform float uT;uniform float uReal;uniform vec2 uPtr;uniform float uHov;uniform float uBoost;uniform vec4 uBg;uniform float uOpacity;uniform float uInk;uniform float uAsp;
uniform vec4 uE0;uniform vec4 uE1;uniform vec4 uE2;uniform vec4 uE3;uniform vec4 uE4;uniform vec4 uE5;uniform vec4 uE6;uniform vec4 uE7;
uniform float uLineCount;
uniform float uWaveAmplitude;
uniform float uWaveFrequency;
uniform float uLineThickness;
uniform float uLineGlow;
uniform vec3 uLineColor;
uniform float uLineIntensity;
uniform vec3 uPulseColor;
uniform float uPulseSpeed;
uniform float uPulseWidth;
uniform float uPulseIntensity;
uniform float uChromaticAberration;
float hash(float n){return fract(sin(n*127.1+311.7)*43758.5453);}
float hash2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vnoise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash2(i),hash2(i+vec2(1.0,0.0)),f.x),mix(hash2(i+vec2(0.0,1.0)),hash2(i+vec2(1.0,1.0)),f.x),f.y);}
vec3 hot(vec3 c,float k){return mix(c,vec3(1.0),clamp(k,0.0,1.0)*(1.0-uInk));}
vec4 finish(vec3 tint,float a){
  a=clamp(a,0.0,1.0);
  tint=mix(tint,tint*tint*0.6,uInk*0.35);
  vec4 bg=vec4(uBg.rgb*uBg.a,uBg.a);
  return (vec4(tint*a,a)+bg*(1.0-a))*uOpacity;
}

void main(){
  vec2 res=uResolution;
  float asp=res.x/res.y;
  vec2 uv=gl_FragCoord.xy/res;
  float t=uT;
  float n=max(uLineCount,1.0);
  vec3 acc=vec3(0.0);
  vec3 ca=vec3(-1.0,0.0,1.0)*uChromaticAberration*0.07;
  for(int i=0;i<6;i++){
    if(float(i)>=n)break;
    float fk=float(i);
    float x=uv.x*asp;
    float sway=uWaveAmplitude*0.25*(sin(x*uWaveFrequency*1.67+t*0.25+fk*3.14159)+0.35*sin(x*uWaveFrequency*0.7-t*0.17+fk*1.3));
    vec3 dv=(uv.y-0.5-sway+ca)/0.25;
    vec3 dd=(dv-floor(dv+0.5))*0.25;
    vec3 ad=abs(dd);
    vec3 core=1.0-smoothstep(vec3(0.0),vec3(uLineThickness*0.4),ad);
    core*=core;
    vec3 soft=uLineGlow/(dd*dd+uLineGlow);
    float pc=fract(t*uPulseSpeed+fk*0.37)*1.7-0.35;
    float pu=exp(-pow(abs(uv.x-pc)*uPulseWidth*0.12,2.0));
    vec3 hotc=exp(-pow(dd/(uLineThickness*0.16),vec3(2.0)));
    float fam=mix(1.0,0.28,min(fk,1.0));
    acc+=uLineColor*(core*uLineIntensity*0.2+soft*uLineIntensity*0.05)*fam;
    acc+=(uPulseColor*(core*pu*uPulseIntensity*0.1)+vec3(hotc*(0.5+pu*0.8))*0.9)*fam;
  }
  float m=max(acc.r,max(acc.g,acc.b));
  float a=1.0-exp(-m*1.2);
  gl_FragColor=finish(acc/max(m,0.001),a);
}`;

/** Soft glowing strands sweeping across the frame in a twilight haze, with a warm pulse of light running along each one. */
export function DuskStrands({
  width = '100%',
  height = '100%',
  lineCount = 2,
  waveAmplitude = 0.5,
  waveFrequency = 1.8,
  lineThickness = 0.05,
  lineGlow = 0.01,
  lineColor = '#4D33CC',
  lineIntensity = 3,
  pulseColor = '#CC4D4D',
  pulseSpeed = 0.25,
  pulseWidth = 35,
  pulseIntensity = 5.5,
  chromaticAberration = 0.05,
  backgroundColor = 'transparent',
  opacity = 1,
  dpr = 1.5,
  children,
  className,
  style,
}: DuskStrandsProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef<State>(freshState());
  const latest = useRef({ width, height, lineCount, waveAmplitude, waveFrequency, lineThickness, lineGlow, lineColor, lineIntensity, pulseColor, pulseSpeed, pulseWidth, pulseIntensity, chromaticAberration, backgroundColor, opacity, dpr });

  useEffect(() => {
    latest.current = { width, height, lineCount, waveAmplitude, waveFrequency, lineThickness, lineGlow, lineColor, lineIntensity, pulseColor, pulseSpeed, pulseWidth, pulseIntensity, chromaticAberration, backgroundColor, opacity, dpr };
  });

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const s = state.current;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cache = new Map<string, [number, number, number]>();
    const rgb = (value: string) => {
      let c = cache.get(value);
      if (!c) {
        c = cssColor(value, el);
        cache.set(value, c);
      }
      return c;
    };
    if (still) s.t = 6;
    const locate = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const x = (event.clientX - rect.left) / rect.width;
      const y = 1 - (event.clientY - rect.top) / rect.height;
      return x >= 0 && x <= 1 && y >= 0 && y <= 1 ? [x, y] : null;
    };
    const onMove = (event: PointerEvent) => {
      const at = locate(event);
      s.inside = at !== null;
      if (!at) return;
      const moved = Math.hypot(at[0] - s.tx, at[1] - s.ty);
      s.tx = at[0];
      s.ty = at[1];
      void moved;
    };
    const onDown = (event: PointerEvent) => {
      const at = locate(event);
      if (!at) return;
      s.inside = true;
      s.tx = at[0];
      s.ty = at[1];
      if (event.pointerType === 'touch') {
        s.x = at[0];
        s.y = at[1];
      }
    };
    const onOut = () => {
      s.inside = false;
    };
    const onUp = (event: PointerEvent) => {
      if (event.pointerType === 'touch') s.inside = false;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    document.documentElement.addEventListener('pointerleave', onOut);
    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: () => Math.min(latest.current.dpr, 3) * s.q,
      uniforms: (): Record<string, ShaderValue> => {
        const raw = latest.current;
        const v = raw;
        const now = performance.now();
        const dt = s.last ? Math.min((now - s.last) / 1000, 0.1) : 0;
        s.last = now;
        const step = still ? 0 : dt;
        const k = 1 - Math.exp(-dt * 7);
        s.x += (s.tx - s.x) * k;
        s.y += (s.ty - s.y) * k;
        const on = true;
        s.hover += ((s.inside && on ? 1 : 0) - s.hover) * (1 - Math.exp(-dt * 5));
        const boost = s.hover * 0;
        s.t += step * 1 * (1 + boost * 0.5);
        s.real += step;
        for (const e of s.ev) e[2] += step;
        if (dt > 0) {
          s.ema += (dt - s.ema) * 0.05;
          if (s.ema > 0.024) s.q = Math.max(0.5, s.q - 0.02);
          else if (s.ema < 0.018) s.q = Math.min(1, s.q + 0.005);
        }
        if (s.real - s.lightAt > 1 || s.lightAt < 0) {
          s.lightAt = s.real;
          s.light = pageLight(el);
          cache.clear();
        }
        const bgRaw: string = v.backgroundColor;
        const clear = /^(transparent|none)$/i.test(bgRaw.trim());
        const bg = clear ? ([1, 1, 1] as [number, number, number]) : rgb(bgRaw);
        const lum = clear ? s.light : 0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2];
        const ink = lum > 0.55;
        return {
          uT: s.t,
          uReal: s.real,
          uPtr: [s.x, s.y],
          uHov: s.hover,
          uBoost: boost,
          uBg: [bg[0], bg[1], bg[2], clear ? 0 : 1],
          uOpacity: v.opacity,
          uInk: ink ? 1 : 0,
          uAsp: el.clientWidth / Math.max(el.clientHeight, 1),
          uE0: [0, 0, 99, 0],
          uE1: [0, 0, 99, 0],
          uE2: [0, 0, 99, 0],
          uE3: [0, 0, 99, 0],
          uE4: [0, 0, 99, 0],
          uE5: [0, 0, 99, 0],
          uE6: [0, 0, 99, 0],
          uE7: [0, 0, 99, 0],
          uLineCount: v.lineCount,
          uWaveAmplitude: v.waveAmplitude,
          uWaveFrequency: v.waveFrequency,
          uLineThickness: v.lineThickness,
          uLineGlow: v.lineGlow,
          uLineColor: rgb(v.lineColor),
          uLineIntensity: v.lineIntensity,
          uPulseColor: rgb(v.pulseColor),
          uPulseSpeed: v.pulseSpeed,
          uPulseWidth: v.pulseWidth,
          uPulseIntensity: v.pulseIntensity,
          uChromaticAberration: v.chromaticAberration,
        };
      },
    });
    return () => {
      stop();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      document.documentElement.removeEventListener('pointerleave', onOut);
    };
  }, []);

  return (
    <div data-slot="dusk-strands" data-paused={undefined} className={cn(S.root, className)} style={{ width, height, ...style }}>
      <canvas ref={canvas} aria-hidden="true" className={S.canvas} />
      {children ? <div className={S.content}>{children}</div> : null}
    </div>
  );
}
