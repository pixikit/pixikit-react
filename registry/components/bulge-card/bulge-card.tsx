'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { mountShader } from '@/lib/pixikit/shader-canvas';

export type BulgeCardProps = {
  /** Width of the area the card sits in. */
  width?: number | string;
  /** Height of the area the card sits in. */
  height?: number | string;
  /** Width of the card in pixels; it never grows past its area. */
  cardWidth?: number | string;
  /** Card height divided by card width. */
  aspectRatio?: number;
  /** The image on the card. Files from another site need CORS headers. */
  imageSrc?: string;
  /** Alternative text announced for the card. */
  alt?: string;
  /** Size of the bulge, as a share of the card. */
  radius?: number;
  /** How far the image swells under the cursor. */
  strength?: number;
  /** How quickly the bulge catches the pointer: lower is slower and smoother. */
  dampening?: number;
  /** Transition duration in seconds for hover in and out. */
  transitionDuration?: number;
  /** Corner radius of the card. */
  borderRadius?: string | number;
  /** Content laid over the card. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

const art = () =>
  `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 468"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d9c4"/><stop offset=".55" stop-color="#f0b39a"/><stop offset="1" stop-color="#d98a8f"/></linearGradient><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fb3c9"/><stop offset="1" stop-color="#3f6786"/></linearGradient></defs><rect width="360" height="468" fill="url(#s)"/><circle cx="240" cy="170" r="58" fill="#fff3df"/><path d="M0 300c60-50 110-70 170-40s120 10 190-30v238H0z" fill="#9c6f86"/><path d="M0 340c70-40 120-30 190 0s110 20 170-10v138H0z" fill="#6f4c6a"/><rect y="372" width="360" height="96" fill="url(#w)"/><g stroke="#e9f2f7" stroke-width="2" stroke-linecap="round" opacity=".6"><path d="M40 396h70M150 410h90M270 392h60M80 432h110M220 444h100"/></g><path d="M236 372c-8 6-24 8-34 14h72c-10-6-26-8-38-14z" fill="#fff3df" opacity=".55"/></svg>',
  )}`;

const DEFAULT_SRC = art();

const FRAGMENT = `
uniform sampler2D uImage; uniform vec2 uImageSize;
uniform vec2 uPos;
uniform float uRadius, uStrength, uEnv;
void main(){
  vec2 uv = gl_FragCoord.xy / uResolution;
  float asp = uResolution.x / uResolution.y;
  vec2 d = (uv - uPos) * vec2(asp, 1.);
  float r = length(d) / max(.05, uRadius * .6);
  float w = pow(max(0., 1. - r * r), 2.);
  float k = uStrength * uEnv * .4;
  vec2 src = uPos + (uv - uPos) * (1. - k * w);
  float ca = asp;
  float ia = uImageSize.x / max(uImageSize.y, 1.);
  vec2 s = vec2(min(1., ca / ia), min(1., ia / ca));
  vec2 tex = clamp((src - .5) * s + .5, 0., 1.);
  vec3 col = uImageSize.x < 1. ? vec3(.9) : texture2D(uImage, tex).rgb;
  col += w * uEnv * .05;
  gl_FragColor = vec4(col, 1.);
}`;

const S = {
  root: 'relative grid min-h-[320px] place-items-center',
  card: 'relative max-w-full touch-pan-y overflow-hidden shadow-[0_18px_40px_-18px_rgb(0_0_0/0.45)]',
  canvas: 'absolute inset-0 block size-full',
  fallback: 'absolute inset-0 block size-full object-cover',
  over: 'absolute inset-0',
};

export function BulgeCard({
  width = '100%',
  height = '100%',
  cardWidth = 360,
  aspectRatio = 1.3,
  imageSrc = DEFAULT_SRC,
  alt = 'Card image',
  radius = 0.95,
  strength = 1.1,
  dampening = 0.07,
  transitionDuration = 0.8,
  borderRadius = '16px',
  children,
  className,
  style,
}: BulgeCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);
  const live = { radius, strength, dampening, transitionDuration };
  const liveRef = useRef(live);
  useEffect(() => {
    liveRef.current = live;
  });

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = imageSrc;
    imageRef.current = img;
  }, [imageSrc]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const card = cardRef.current;
    if (!canvas || !card) return;
    const m = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, env: 0, over: false, last: 0 };
    const onMove = (event: PointerEvent) => {
      const box = card.getBoundingClientRect();
      m.tx = Math.min(1, Math.max(0, (event.clientX - box.left) / Math.max(1, box.width)));
      m.ty = 1 - Math.min(1, Math.max(0, (event.clientY - box.top) / Math.max(1, box.height)));
      if (!m.over) {
        m.over = true;
        m.x = m.tx;
        m.y = m.ty;
      }
    };
    const onLeave = () => {
      m.over = false;
    };
    card.addEventListener('pointermove', onMove);
    card.addEventListener('pointerenter', onMove);
    card.addEventListener('pointerleave', onLeave);
    card.addEventListener('pointercancel', onLeave);
    const stop = mountShader(canvas, {
      fragment: FRAGMENT,
      maxDpr: 2,
      onUnsupported: () => setFailed(true),
      textures: () => ({ uImage: imageRef.current }),
      uniforms: () => {
        const L = liveRef.current;
        const now = performance.now();
        const dt = m.last ? Math.min(0.05, (now - m.last) / 1000) : 0;
        m.last = now;
        const follow = 1 - Math.pow(1 - Math.min(0.99, Math.max(0.001, L.dampening)), dt * 60);
        m.x += (m.tx - m.x) * follow;
        m.y += (m.ty - m.y) * follow;
        const step = dt / Math.max(0.05, L.transitionDuration);
        m.env = m.over ? Math.min(1, m.env + step) : Math.max(0, m.env - step);
        const eased = m.env * m.env * (3 - 2 * m.env);
        return { uPos: [m.x, m.y], uRadius: L.radius, uStrength: L.strength, uEnv: eased };
      },
    });
    return () => {
      stop();
      card.removeEventListener('pointermove', onMove);
      card.removeEventListener('pointerenter', onMove);
      card.removeEventListener('pointerleave', onLeave);
      card.removeEventListener('pointercancel', onLeave);
    };
  }, []);

  return (
    <div data-slot="bulge-card" className={[S.root, className].filter(Boolean).join(' ')} style={{ width, height, ...style }}>
      <div ref={cardRef} role="img" aria-label={alt} className={S.card} style={{ width: cardWidth, aspectRatio: `${1} / ${aspectRatio}`, borderRadius }}>
        {failed ? <img src={imageSrc} alt="" draggable={false} className={S.fallback} /> : <canvas ref={canvasRef} aria-hidden className={S.canvas} />}
        {children ? <div className={S.over}>{children}</div> : null}
      </div>
    </div>
  );
}
