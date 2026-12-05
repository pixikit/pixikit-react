'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type ToneColumnsProps = {
  /** Width of the root; it fills its container when not set. */
  width?: string | number;
  /** Height of the root; it fills its container when not set. */
  height?: string | number;
  /** Number of stripes in one repeat, 1 to 32. */
  barCount?: number;
  /** Curve of the ramp inside a stripe; low values keep most of it light with a short dark edge. */
  gradientPower?: number;
  /** Shifts the ramp between its dark and light end, 0 to 1. */
  balance?: number;
  /** How fast the ramps travel along the stripes. */
  speed?: number;
  /** How far each stripe runs ahead of the one before it. */
  phaseSpread?: number;
  /** How many times the set of stripes repeats, each repeat mirrored. */
  mirrorRepeat?: number;
  /** How much every second stripe travels the other way, 0 to 1. */
  alternateDirection?: number;
  /** How fast the wave swings from one direction to the other. */
  invertSpeed?: number;
  /** How far the wave swings between the stripes. */
  phaseRange?: number;
  /** Easing strength of the wave across the stripes: 1 is linear, 2 quadratic, 3 cubic. */
  curvePower?: number;
  /** Easing of the wave across the stripes; the numbers 0, 1 and 2 pick the same three. */
  easingMode?: number | 'Ease In' | 'Ease Out' | 'Ease In-Out';
  /** Vertical columns when on, horizontal rows when off. */
  vertical?: boolean;
  /** Tint of the ramp. */
  color?: string;
  /** Color the ramp fades into. */
  backgroundColor?: string;
  /** Opacity of the whole effect. */
  opacity?: number;
  /** Lets the pointer shift the wave. */
  cursorInteraction?: boolean;
  /** Classes for the root element; give it a height. */
  className?: string;
  /** Inline styles for the root element. */
  style?: CSSProperties;
  /** Content layered above the effect. */
  children?: ReactNode;
};

const FRAGMENT = `uniform float uT;uniform vec2 uMouse;uniform vec2 uVel;uniform float uHover;uniform float uIntro;uniform float uAge;
uniform vec3 uClick0;uniform vec3 uClick1;uniform vec3 uClick2;uniform vec3 uClick3;
uniform float uBarCount;
uniform float uGradientPower;
uniform float uBalance;
uniform float uSpeed;
uniform float uPhaseSpread;
uniform float uMirrorRepeat;
uniform float uAlternateDirection;
uniform float uInvertSpeed;
uniform float uPhaseRange;
uniform float uCurvePower;
uniform float uVertical;
uniform vec3 uColor;
uniform vec3 uBackgroundColor;
uniform float uOpacity;
uniform float uCursorInteraction;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5;float s=0.0;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
mat2 rot(float a){float c=cos(a);float s=sin(a);return mat2(c,-s,s,c);}
vec4 over(vec3 bg,float bgA,vec3 c,float a){a=clamp(a,0.0,1.0);return vec4(c*a+bg*bgA*(1.0-a),a+bgA*(1.0-a));}
uniform float uEasingMode;
float easeF(float x,float pw,float mode){
  float a=pow(x,pw);
  float b=1.0-pow(1.0-x,pw);
  float c=x<0.5?0.5*pow(2.0*x,pw):1.0-0.5*pow(2.0-2.0*x,pw);
  return mode<0.5?a:(mode<1.5?b:c);
}
void main(){
  vec2 uv=gl_FragCoord.xy/uResolution;
  float u=mix(uv.y,uv.x,uVertical);
  float v=mix(uv.x,1.0-uv.y,uVertical);
  float m=u*max(floor(uMirrorRepeat+0.5),1.0);
  float f=fract(m);
  if(mod(floor(m),2.0)>0.5){f=1.0-f;}
  float n=max(floor(uBarCount+0.5),1.0);
  float id=min(floor(f*n),n-1.0);
  float x=n>1.5?id/(n-1.0):0.0;
  float e=easeF(x,uCurvePower,uEasingMode);
  float swing=sin(uT*uInvertSpeed*3.0);
  float dir=mix(1.0,mod(id,2.0)>0.5?-1.0:1.0,uAlternateDirection);
  float ph=e*uPhaseSpread*0.25*uPhaseRange*0.5*swing;
  ph+=(uMouse.x-0.5)*2.0*uHover*e;
  float g=fract(v+ph+uT*uSpeed*dir);
  float pw=max(uGradientPower,0.001);
  float jump=0.6-0.6*uBalance;
  float lum=g<0.4?mix(jump,1.0,pow(g/0.4,1.0+2.0*uBalance)):pow(1.0-(g-0.4)/0.6,pw*(1.0+10.0*uBalance));
  lum=clamp(lum,0.0,1.0);
  float d=(hash(gl_FragCoord.xy)-0.5)/255.0;
  vec3 col=mix(uColor,uBackgroundColor,lum)+d;
  gl_FragColor=vec4(col*uOpacity,uOpacity);
}`;

/** Columns of a soft gradient that slide against each other in a mirrored wave. */
export function ToneColumns({
  width,
  height,
  barCount = 8,
  gradientPower = 0.2,
  balance = 0.15,
  speed = 0.1,
  phaseSpread = 4,
  mirrorRepeat = 2,
  alternateDirection = 0,
  invertSpeed = 0.2,
  phaseRange = 2,
  curvePower = 1,
  easingMode = 'Ease In',
  vertical = true,
  color = '#ffffff',
  backgroundColor = '#000000',
  opacity = 1,
  cursorInteraction = false,
  className,
  style,
  children,
}: ToneColumnsProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ barCount, gradientPower, balance, speed, phaseSpread, mirrorRepeat, alternateDirection, invertSpeed, phaseRange, curvePower, easingMode, vertical, color, backgroundColor, opacity, cursorInteraction });
  const api = useRef({ pulse: (_x: number, _y: number) => {}, replay: () => {} });

  useEffect(() => {
    latest.current = { barCount, gradientPower, balance, speed, phaseSpread, mirrorRepeat, alternateDirection, invertSpeed, phaseRange, curvePower, easingMode, vertical, color, backgroundColor, opacity, cursorInteraction };
  });

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cache = new Map<string, [number, number, number]>();
    const color = (value: string) => {
      let rgb = cache.get(value);
      if (!rgb) {
        rgb = cssColor(value, el);
        cache.set(value, rgb);
      }
      return rgb;
    };
    const clicks: [number, number, number][] = [];
    let time = still ? 4 : 0;
    let age = still ? 99 : 0;
    let last = performance.now();
    let px = 0.5;
    let py = 0.5;
    let mx = 0.5;
    let my = 0.5;
    let vx = 0;
    let vy = 0;
    let inside = false;
    let hover = 0;

    const local = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      px = (event.clientX - rect.left) / Math.max(rect.width, 1);
      py = 1 - (event.clientY - rect.top) / Math.max(rect.height, 1);
      inside = px >= 0 && px <= 1 && py >= 0 && py <= 1;
    };
    const onDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (target?.closest?.('a, button, input, select, textarea, label')) return;
      local(event);
      if (inside) {
        clicks.unshift([px, py, 0]);
        clicks.length = Math.min(clicks.length, 4);
      }
    };
    const onLeave = () => {
      inside = false;
    };
    api.current = {
      pulse: (x, y) => {
        clicks.unshift([x, y, 0]);
        clicks.length = Math.min(clicks.length, 4);
      },
      replay: () => {
        age = 0;
      },
    };

    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: Math.min(window.devicePixelRatio || 1, 2),
      uniforms: (): Record<string, ShaderValue> => {
        const v = latest.current;
        const now = performance.now();
        const gap = (now - last) / 1000;
        const dt = Math.min(gap, 0.1);
        last = now;
        const step = still ? 0 : dt;
        time += step * 1;

        age += step;
        for (const click of clicks) click[2] += step;
        const k = 1 - Math.exp(-dt * 6);
        const ox = mx;
        const oy = my;
        mx += (px - mx) * k;
        my += (py - my) * k;
        if (dt > 0) {
          vx += ((mx - ox) / dt - vx) * k;
          vy += ((my - oy) / dt - vy) * k;
        }
        hover += ((v.cursorInteraction && inside ? 1 : 0) - hover) * (1 - Math.exp(-dt * 5));
        const at = (i: number): [number, number, number] => clicks[i] ?? [0.5, 0.5, 99];
        return {
          uT: time,
          uMouse: [mx, my],
          uVel: [vx, vy],
          uHover: hover,
          uIntro: 1,
          uAge: age,
          uClick0: at(0),
          uClick1: at(1),
          uClick2: at(2),
          uClick3: at(3),
          uBarCount: v.barCount,
          uGradientPower: v.gradientPower,
          uBalance: v.balance,
          uSpeed: v.speed,
          uPhaseSpread: v.phaseSpread,
          uMirrorRepeat: v.mirrorRepeat,
          uAlternateDirection: v.alternateDirection,
          uInvertSpeed: v.invertSpeed,
          uPhaseRange: v.phaseRange,
          uCurvePower: v.curvePower,
          uVertical: v.vertical ? 1 : 0,
          uColor: color(v.color),
          uBackgroundColor: color(v.backgroundColor),
          uOpacity: v.opacity,
          uCursorInteraction: v.cursorInteraction ? 1 : 0,
          uEasingMode: typeof v.easingMode === 'number' ? v.easingMode : Math.max(['Ease In', 'Ease Out', 'Ease In-Out'].indexOf(v.easingMode), 0),
        };
      },
    });

    window.addEventListener('pointermove', local, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      stop();
      window.removeEventListener('pointermove', local);
      window.removeEventListener('pointerdown', onDown);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <div data-slot="tone-columns" className={cn('relative block h-full min-h-60 w-full overflow-hidden', className)} style={{ width, height, ...style }}>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 block size-full" />
      {children != null && <div className="relative size-full">{children}</div>}
    </div>
  );
}
