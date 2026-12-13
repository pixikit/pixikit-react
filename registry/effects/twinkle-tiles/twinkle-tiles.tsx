'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';

export type TwinkleTilesProps = {
  /** The side the tiles are densest on; they thin out toward the opposite side. */
  direction?: 'right' | 'left' | 'top' | 'bottom';
  /** How many tiles fit across the width. */
  gridSize?: number;
  /** The size of each square inside its cell, 0.1 to 0.98. */
  squareSize?: number;
  /** Where the thinning begins, 0 at the dense side to 1 at the far side. */
  fadeStart?: number;
  /** Where the last tile disappears, 0 at the dense side to 1 at the far side. */
  fadeEnd?: number;
  /** How sharply the density drops between the two. Higher thins out faster. */
  falloff?: number;
  /** The dimmest a twinkling tile gets, 0 to 1. */
  minBrightness?: number;
  /** How fast the tiles twinkle. */
  twinkleSpeed?: number;
  /** How far each tile swings between dim and bright, 0 to 1. */
  twinkleStrength?: number;
  /** A gain on every tile's brightness. */
  intensity?: number;
  /** The opacity of all the tiles. */
  opacity?: number;
  /** The colour of the tiles; any CSS colour. */
  squareColor?: string;
  /** The colour behind the tiles. Transparent by default, so the page shows through. */
  backgroundColor?: string;
  /** The highest device pixel ratio drawn. */
  dpr?: number;
  className?: string;
  /** Inline styles for the canvas. */
  style?: CSSProperties;
};

const S = {
  root: 'pointer-events-none block h-full min-h-60 w-full',
};

const DIRECTIONS = ['right', 'left', 'top', 'bottom'];

const FRAGMENT = `
uniform vec3 uColor;
uniform float uDir, uGrid, uSize, uFadeStart, uFadeEnd, uFalloff, uMin, uSpeed, uStrength, uIntensity, uOpacity;
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
void main() {
  float cell = uResolution.x / uGrid;
  vec2 g = gl_FragCoord.xy / cell;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  vec2 uv = (id + 0.5) * cell / uResolution;
  float s = uDir < 0.5 ? uv.x : (uDir < 1.5 ? 1.0 - uv.x : (uDir < 2.5 ? uv.y : 1.0 - uv.y));
  float d = 1.0 - s;
  float mask = pow(1.0 - smoothstep(uFadeStart, max(uFadeEnd, uFadeStart + 0.001), d), uFalloff);
  float present = step(hash(id), mask);
  float rate = 1.0 + hash(id + 7.3) * 2.0;
  float wave = 0.5 + 0.5 * sin(uTime * uSpeed * rate * 3.0 + hash(id + 19.1) * 6.2831);
  float level = mix(1.0, wave, uStrength);
  float bright = mix(uMin * 0.3, 1.0, pow(level, 2.5)) * mix(0.3, 1.0, mask);
  float hs = uSize * 0.5;
  float aa = 1.0 / cell;
  float shape = 1.0 - smoothstep(hs - aa, hs + aa, max(abs(f.x), abs(f.y)));
  float a = clamp(present * shape * bright * uIntensity * uOpacity, 0.0, 1.0);
  gl_FragColor = vec4(uColor * a, a);
}
`;

/** A grid of small squares that twinkle, thickest on one side and thinning out toward the other. */
export function TwinkleTiles({
  direction = 'right',
  gridSize = 52,
  squareSize = 0.57,
  fadeStart = 0.33,
  fadeEnd = 1,
  falloff = 1.25,
  minBrightness = 0.55,
  twinkleSpeed = 1.4,
  twinkleStrength = 0.94,
  intensity = 1,
  opacity = 1,
  squareColor = '#BB29FF',
  backgroundColor = 'transparent',
  dpr = 1.5,
  className,
  style,
}: TwinkleTilesProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ direction, gridSize, squareSize, fadeStart, fadeEnd, falloff, minBrightness, twinkleSpeed, twinkleStrength, intensity, opacity, squareColor, dpr });

  useEffect(() => {
    live.current = { direction, gridSize, squareSize, fadeStart, fadeEnd, falloff, minBrightness, twinkleSpeed, twinkleStrength, intensity, opacity, squareColor, dpr };
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frames = 0;
    let rgb: [number, number, number] = [0, 0, 0];
    let seen = '';
    return mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: () => live.current.dpr,
      uniforms: (): Record<string, ShaderValue> => {
        const v = live.current;
        if (v.squareColor !== seen || frames++ % 90 === 0) {
          rgb = cssColor(v.squareColor, el);
          seen = v.squareColor;
        }
        return {
          uColor: rgb,
          uDir: Math.max(0, DIRECTIONS.indexOf(v.direction)),
          uGrid: Math.max(2, v.gridSize),
          uSize: v.squareSize,
          uFadeStart: v.fadeStart,
          uFadeEnd: v.fadeEnd,
          uFalloff: Math.max(0.05, v.falloff),
          uMin: v.minBrightness,
          uSpeed: v.twinkleSpeed,
          uStrength: v.twinkleStrength,
          uIntensity: v.intensity,
          uOpacity: v.opacity,
        };
      },
    });
  }, []);

  return <canvas ref={ref} aria-hidden data-slot="twinkle-tiles" className={cn(S.root, className)} style={{ backgroundColor, ...style }} />;
}
