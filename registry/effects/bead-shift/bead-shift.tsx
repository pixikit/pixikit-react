'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type BeadShiftProps = {
  /** How fast the field shifts; 0 holds it still. */
  speed?: number;
  /** How coarse the pattern is. Higher values pack in more beads. */
  scale?: number;
  /** The size of each bead. */
  size?: number;
  /** How soft and grainy the bead edges are, 0.1 to 1. */
  blur?: number;
  /** The colour of the beads; any CSS colour. */
  color?: string;
  className?: string;
};

const S = {
  root: 'pointer-events-none block h-full min-h-60 w-full',
};

const FRAGMENT = `
uniform vec3 uColor;
uniform float uClock, uScale, uSize, uBlur;
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uResolution) / min(uResolution.x, uResolution.y);
  float t = uClock;
  float r = length(p);
  vec2 q = p * (1.0 + 0.06 * sin(r * 3.0 - t * 0.8));
  q += 0.015 * vec2(sin(p.y * 5.0 + t * 0.7), cos(p.x * 5.0 - t * 0.6));
  float cells = 4.0 + 16.0 * uScale;
  vec2 g = q * cells;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float rid = max(abs(id.x), abs(id.y)) / cells;
  float wave = 0.5 + 0.5 * sin(rid * 18.0 - t * 1.4 + hash(id) * 1.2);
  float outer = 0.25 + 0.75 * smoothstep(0.05, 0.8, rid);
  float radius = uSize * 0.2 * (0.03 + 0.97 * pow(wave, 6.0) * outer);
  float d = length(f);
  float core = (1.0 - smoothstep(radius * 0.7, radius, d)) * step(0.02, radius);
  float reach = (0.04 + uBlur * 0.3) * smoothstep(0.02, 0.1, radius);
  float halo = (1.0 - smoothstep(radius, radius + reach + 0.001, d)) * step(0.02, radius);
  float grain = hash(gl_FragCoord.xy + floor(uTime * 20.0));
  float a = max(core, step(grain, halo * 0.75) * 0.85);
  a = clamp(a, 0.0, 1.0);
  gl_FragColor = vec4(uColor * a, a);
}
`;

/** A field of glowing grainy beads that swell, thin and shift across a warped grid. */
export function BeadShift({ speed = 0.5, scale = 0.6, size = 0.6, blur = 0.5, color = '#FF9FFC', className }: BeadShiftProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ speed, scale, size, blur, color });

  useEffect(() => {
    live.current = { speed, scale, size, blur, color };
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frames = 0;
    let rgb: [number, number, number] = [1, 0.6, 1];
    let seen = '';
    let clock = 0;
    let last = performance.now();
    return mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: 2,
      uniforms: (): Record<string, ShaderValue> => {
        const v = live.current;
        const now = performance.now();
        clock += Math.min((now - last) / 1000, 0.1) * v.speed;
        last = now;
        if (v.color !== seen || frames++ % 90 === 0) {
          rgb = cssColor(v.color, el);
          seen = v.color;
        }
        return { uColor: rgb, uClock: clock, uScale: v.scale, uSize: v.size, uBlur: v.blur };
      },
    });
  }, []);

  return <canvas ref={ref} aria-hidden data-slot="bead-shift" className={cn(S.root, className)} />;
}
