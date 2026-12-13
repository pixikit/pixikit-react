'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { cssColor, mountShader, type ShaderValue } from '@/lib/pixikit/shader-canvas';


export type TileScreenProps = {
  /** The width of the frame. A number is pixels. */
  width?: number | string;
  /** The height of the frame. A number is pixels. */
  height?: number | string;
  /** Tiles over a moving wave of colour, or over a video you supply. */
  variant?: 'shader' | 'video';
  /** The video the tiles show when variant is video. Nothing is drawn until it is set. */
  videoSrc?: string;
  /** How fast the wave rolls. */
  speed?: number;
  /** The first colour of the wave; any CSS colour. */
  color1?: string;
  /** The second colour of the wave. */
  color2?: string;
  /** The third colour of the wave. */
  color3?: string;
  /** How much colour the wave carries, from grey at 0 to vivid at 2. */
  waveIntensity?: number;
  /** How wide each wave band is. Small values draw thin arcs, large ones fill the frame. */
  waveWidth?: number;
  /** The size of each tile, in pixels. */
  pixelSize?: number;
  /** How dark the lines between the tiles are, 0 to 1. */
  borderIntensity?: number;
  /** The opacity of the tiles. */
  opacity?: number;
  /** The render resolution. Lower is cheaper on very large screens. */
  quality?: 'low' | 'medium' | 'high';
  /** Content placed over the tiles. */
  children?: ReactNode;
  /** Classes for the frame. It fills its parent, with a 240px minimum height. */
  className?: string;
};

const S = {
  root: 'relative block h-full min-h-60 w-full overflow-hidden',
  canvas: 'pointer-events-none absolute inset-0 block size-full',
  content: 'relative size-full',
};

const VARIANT_OPTIONS = ['shader', 'video'];
const V_QUALITY: Record<string, number> = { low: 0.5, medium: 0.75, high: 1 };

const FRAGMENT = `
precision highp float;
uniform float uT, uDpr;
uniform vec2 uPtr;
uniform float uPtrOn;
uniform float uVariant, uSpeed, uWaveIntensity, uWaveWidth, uPixelSize, uBorderIntensity, uOpacity;
uniform vec3 uColor1, uColor2, uColor3;
uniform sampler2D uVideo;
uniform vec2 uVideoSize;

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}
float hash21(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main() {
  float cell = max(uPixelSize * uDpr, 1.0);
  vec2 g = gl_FragCoord.xy / cell;
  vec2 f = fract(g);
  vec2 uv = (floor(g) + 0.5) * cell / uResolution;
  float aspect = uResolution.x / uResolution.y;
  vec3 c;
  float a;
  if (uVariant > 0.5) {
    if (uVideoSize.x < 1.0) { gl_FragColor = vec4(0.0); return; }
    float va = uVideoSize.x / uVideoSize.y;
    vec2 q = uv - 0.5;
    if (aspect > va) q.y *= va / aspect; else q.x *= aspect / va;
    c = texture2D(uVideo, q + 0.5).rgb;
    a = 1.0;
  } else {
    float t = uT * uSpeed;
    vec2 p = (uv - vec2(-0.25, 0.5)) * vec2(aspect, 1.0);
    float warp = (vnoise(p * 1.3 + vec2(0.0, t * 0.15)) - 0.5) * 1.1;
    float ph = length(p) * 1.15 - t * 0.55 + warp;
    float w1 = 0.5 + 0.5 * sin(ph * 6.2832);
    vec2 p2 = (uv - vec2(1.2, 0.15)) * vec2(aspect, 1.0);
    float ph2 = length(p2) * 0.95 + t * 0.4 + warp * 0.8;
    float w2 = 0.5 + 0.5 * sin(ph2 * 6.2832);
    float w = 0.5 * (w1 + w2);
    float expo = 8.0 / (uWaveWidth + 0.25);
    float band = pow(w, expo);
    float h = fract(ph * 0.5 + ph2 * 0.25 + warp * 0.5);
    c = h < 0.3333 ? mix(uColor1, uColor2, h * 3.0) : (h < 0.6667 ? mix(uColor2, uColor3, (h - 0.3333) * 3.0) : mix(uColor3, uColor1, (h - 0.6667) * 3.0));
    float lum = dot(c, vec3(0.299, 0.587, 0.114));
    c = clamp(mix(vec3(lum), c, uWaveIntensity), 0.0, 1.0);
    a = clamp(band * (0.3 + 0.25 * uWaveIntensity), 0.0, 1.0);
  }
  vec2 e = min(f, 1.0 - f) * cell;
  float line = 1.0 - smoothstep(0.0, max(1.0, uDpr * 0.9), min(e.x, e.y));
  c = mix(c, c * 0.6, line * uBorderIntensity);
  float A = clamp(a * uOpacity, 0.0, 1.0);
  gl_FragColor = vec4(c * A, A);
}

`;

/** A grid of flat tiles that shows a rolling wave of colour, or a video, through lines between the tiles. */
export function TileScreen({
  width = '100%',
  height = '100%',
  variant = 'shader',
  videoSrc = '',
  speed = 0.3,
  color1 = '#5227FF',
  color2 = '#FF9FFC',
  color3 = '#27C5FF',
  waveIntensity = 1,
  waveWidth = 20,
  pixelSize = 10,
  borderIntensity = 0.8,
  opacity = 1,
  quality = 'high',
  children,
  className,
}: TileScreenProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  const live = useRef({ variant, speed, color1, color2, color3, waveIntensity, waveWidth, pixelSize, borderIntensity, opacity, quality, videoSrc });

  useEffect(() => {
    live.current = { variant, speed, color1, color2, color3, waveIntensity, waveWidth, pixelSize, borderIntensity, opacity, quality, videoSrc };
  });

  useEffect(() => {
    const el = canvas.current;
    const host = box.current;
    if (!el || !host) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let clock = still ? 4 : 0;
    let last = performance.now();
    let frames = 0;
    const quality = 1;
    const lag = 0;
    const hues = new Map<string, [number, number, number]>();
    const rgb = (value: string): [number, number, number] => {
      let c = hues.get(value);
      if (!c || frames % 120 === 0) {
        c = cssColor(value, el);
        hues.set(value, c);
      }
      return c;
    };


    const video = document.createElement('video');
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';
    let source = '';
    const sync = () => {
      const next = live.current.variant === 'video' ? live.current.videoSrc : '';
      if (next === source) return;
      source = next;
      if (next) {
        video.src = next;
        void video.play().catch(() => {});
      } else {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
    };
    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: () => 2 * quality * (V_QUALITY[live.current.quality] ?? 1),
      textures: () => ({ uVideo: live.current.variant === 'video' && live.current.videoSrc ? video : null }),
      uniforms: (): Record<string, ShaderValue> => {
        const V = live.current;
        const now = performance.now();
        const dt = Math.min((now - last) / 1000, 0.1);
        last = now;
        frames++;
        if (!still) clock += dt;
        sync();
        return {
          uT: clock,
          uDpr: el.width / Math.max(el.clientWidth, 1),
          uVariant: Math.max(0, VARIANT_OPTIONS.indexOf(V.variant)),
          uSpeed: V.speed,
          uColor1: rgb(V.color1),
          uColor2: rgb(V.color2),
          uColor3: rgb(V.color3),
          uWaveIntensity: V.waveIntensity,
          uWaveWidth: V.waveWidth,
          uPixelSize: V.pixelSize,
          uBorderIntensity: V.borderIntensity,
          uOpacity: V.opacity,

        };
      },
    });
    return () => {
      video.pause();
      video.removeAttribute('src');
      video.load();
      stop();
    };
  }, []);

  return (
    <div ref={box} data-slot="tile-screen" className={cn(S.root, className)} style={{ width, height }}>
      <canvas ref={canvas} aria-hidden className={S.canvas} />
      {children ? <div className={S.content}>{children}</div> : null}
    </div>
  );
}
