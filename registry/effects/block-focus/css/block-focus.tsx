'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import './block-focus.css';
import { mountShader } from '@/lib/pixikit/shader-canvas';

export type BlockFocusProps = {
  /** The photo to draw; it must be served with CORS headers when it is on another origin. */
  image?: string;
  /** Describes the photo for screen readers. */
  alt?: string;
  /** Size in pixels of the largest blocks. */
  pixelSize?: number;
  /** Radius in pixels of the area around the pointer that is affected. */
  cursorRadius?: number;
  /** How softly the block size grows from the centre to the edge of the area; 0 is a hard edge. */
  falloff?: number;
  /** "reveal" starts blocky and turns sharp under the pointer; "pixelate" starts sharp and turns blocky. */
  mode?: 'reveal' | 'pixelate';
  /** How quickly the area catches the pointer; lower trails further behind. */
  smoothing?: number;
  /** Moves an invisible cursor over the photo while nobody is pointing at it. */
  autoDemo?: boolean;
  /** Speed of the invisible cursor. */
  autoSpeed?: number;
  /** Milliseconds after the pointer leaves before the invisible cursor resumes. */
  autoResumeDelay?: number;
  /** Inline styles for the container. */
  style?: CSSProperties;
  /** Extra class names for the container. */
  className?: string;
};

const S = {
  root: 'pk-block-focus',
  canvas: 'pk-block-focus__canvas',
  fallback: 'pk-block-focus__fallback',
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const FRAGMENT = `uniform sampler2D uImage;uniform vec2 uImageSize;
uniform vec2 uCursor;uniform float uRadius;uniform float uPixel;uniform float uFalloff;uniform float uMode;
vec2 cover(vec2 f){
  float k=max(uResolution.x/uImageSize.x,uResolution.y/uImageSize.y);
  vec2 sz=uImageSize*k;
  return (f-(uResolution-sz)*0.5)/sz;
}
vec3 tap(vec2 f){return texture2D(uImage,cover(f)).rgb;}
void main(){
  if(uImageSize.x<1.0){gl_FragColor=vec4(0.0);return;}
  vec2 f=gl_FragCoord.xy;
  float d=length(f-uCursor)/uRadius;
  float t=smoothstep(clamp(1.0-uFalloff,0.0,0.999),1.0,d);
  t=floor(t*7.0+0.5)/7.0;
  float s=uPixel*(uMode<0.5?t:1.0-t);
  vec3 c=tap(f);
  if(s>0.5){
    float b=max(floor(s+0.5),1.0);
    vec2 o=(floor(f/b)+0.5)*b;
    float q=b*0.25;
    vec3 blocky=(tap(o)+tap(o+vec2(q,q))+tap(o+vec2(-q,q))+tap(o+vec2(q,-q))+tap(o+vec2(-q,-q)))*0.2;
    c=mix(c,blocky,smoothstep(0.5,3.0,s));
  }
  gl_FragColor=vec4(c,1.0);
}`;

const wander = (p: number): [number, number] => [
  0.5 + 0.34 * Math.sin(p * 0.8) + 0.12 * Math.sin(p * 1.9 + 1.3),
  0.5 + 0.3 * Math.sin(p * 0.6 + 0.8) + 0.1 * Math.sin(p * 1.7 + 0.2),
];

/** A photo of square blocks that sharpen, or break up, in a soft area around the pointer, with an idle cursor that wanders on its own. */
export function BlockFocus({
  image = '',
  alt = '',
  pixelSize = 20,
  cursorRadius = 200,
  falloff = 0.5,
  mode = 'reveal',
  smoothing = 0.15,
  autoDemo = true,
  autoSpeed = 0.5,
  autoResumeDelay = 1500,
  style,
  className,
}: BlockFocusProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [unsupported, setUnsupported] = useState(false);
  const latest = useRef({ pixelSize, cursorRadius, falloff, mode, smoothing, autoDemo, autoSpeed, autoResumeDelay });

  useEffect(() => {
    latest.current = { pixelSize, cursorRadius, falloff, mode, smoothing, autoDemo, autoSpeed, autoResumeDelay };
  });

  useEffect(() => {
    const el = canvas.current;
    const host = root.current;
    if (!el || !host) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    if (image) img.src = image;

    let inside = false;
    let lastActive = -1e9;
    let tx = 0.5;
    let ty = 0.5;
    let x = 0.5;
    let y = 0.5;
    let active = still ? 1 : 0;
    let phase = 0;
    let last = performance.now();

    const move = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      tx = (event.clientX - rect.left) / Math.max(rect.width, 1);
      ty = (event.clientY - rect.top) / Math.max(rect.height, 1);
      inside = true;
      lastActive = event.timeStamp;
    };
    const leave = (event: PointerEvent) => {
      inside = false;
      lastActive = event.timeStamp;
    };

    const stop = mountShader(el, {
      fragment: FRAGMENT,
      maxDpr: 2,
      textures: () => ({ uImage: img }),
      onUnsupported: () => setUnsupported(true),
      uniforms: () => {
        const v = latest.current;
        const now = performance.now();
        const dt = still ? 0 : Math.min((now - last) / 1000, 0.1);
        last = now;
        if (still) {
          x = tx;
          y = ty;
        } else {
          const auto = v.autoDemo && !inside && now - lastActive > v.autoResumeDelay;
          if (auto) {
            phase += dt * v.autoSpeed * 1.6;
            [tx, ty] = wander(phase);
          }
          const want = inside || v.autoDemo ? 1 : 0;
          active += (want - active) * (1 - Math.exp(-dt * 6));
          const k = 1 - Math.pow(1 - Math.min(Math.max(v.smoothing, 0.005), 1), dt * 60);
          x += (tx - x) * k;
          y += (ty - y) * k;
        }
        const scale = el.width / Math.max(el.clientWidth, 1);
        return {
          uCursor: [x * el.width, (1 - y) * el.height],
          uRadius: Math.max(v.cursorRadius * scale * active, 1),
          uPixel: v.pixelSize * scale,
          uFalloff: v.falloff,
          uMode: v.mode === 'reveal' ? 0 : 1,
        };
      },
    });
    host.addEventListener('pointermove', move, { passive: true });
    host.addEventListener('pointerdown', move, { passive: true });
    host.addEventListener('pointerleave', leave);
    host.addEventListener('pointercancel', leave);
    return () => {
      stop();
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerdown', move);
      host.removeEventListener('pointerleave', leave);
      host.removeEventListener('pointercancel', leave);
    };
  }, [image]);

  return (
    <div
      ref={root}
      data-slot="block-focus"
      data-mode={mode}
      data-unsupported={unsupported ? '' : undefined}
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      className={cn(S.root, className)}
      style={style}
    >
      {unsupported ? (
        // eslint-disable-next-line @next/next/no-img-element
        image ? <img src={image} alt="" className={S.fallback} /> : null
      ) : (
        <canvas ref={canvas} className={S.canvas} />
      )}
    </div>
  );
}
