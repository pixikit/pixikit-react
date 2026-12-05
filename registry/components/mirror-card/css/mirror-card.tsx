'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import './mirror-card.css';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

export type MirrorCardProps = {
  /** Name shown on the card. */
  name?: string;
  /** Role shown under the name. */
  role?: string;
  /** Label of the badge in the top left corner. */
  badge?: string;
  /** Label of the status chip in the top right corner. */
  status?: string;
  /** Color of the status dot. */
  statusColor?: string;
  /** Small label above the ID number. */
  idLabel?: string;
  /** ID number shown in the footer. */
  idValue?: string;
  /** Custom content for the card. Replaces the badge, name and footer. */
  children?: ReactNode;
  /** Dark graphite or light silver metal, with matching text. */
  theme?: 'dark' | 'light';
  /** Looping video the card reflects when the camera is off. Without one it reflects a soft studio. */
  videoSrc?: string;
  /** Reflects the camera feed, mirrored. Asks for camera access and falls back to the video. */
  webcam?: boolean;
  /** Called when camera access is denied or unavailable. */
  onWebcamError?: (error: Error) => void;
  /** Color of the metal. White gives plain steel. */
  tint?: string;
  /** How strongly the surface mirrors the scene, from 0 to 1. At 0 the card turns matte. */
  metalness?: number;
  /** Brushed grain of the metal, from 0 to 1. Stretches reflections along the grain. */
  roughness?: number;
  /** Blur of the reflection, in px. */
  blurStrength?: number;
  /** Removes color from the reflection, from 0 to 1. Lower it to see the scene in color. */
  grayscale?: number;
  /** Gentle bends in the surface that ripple the reflection. */
  warp?: number;
  /** Size of the bends. */
  warpScale?: number;
  /** Brightness of the light band that sweeps across the card as it tilts. */
  shine?: number;
  /** Width of the polished edge that catches the light, in px. */
  bevel?: number;
  /** Strength of the light that follows the cursor, from 0 to 1. */
  glare?: number;
  /** Tilts the card toward the cursor. */
  enableTilt?: boolean;
  /** Largest tilt angle, in degrees. */
  tiltStrength?: number;
  /** Fades the card in and sweeps the light across it once. */
  intro?: boolean;
  /** Width of the card. Numbers are in px. */
  width?: number | string;
  /** Height of the card. Numbers are in px. */
  height?: number | string;
  /** Corner radius, in px. */
  radius?: number;
  /** Extra class names for the card. */
  className?: string;
  /** Inline styles for the card. */
  style?: CSSProperties;
};

const S = {
  root: 'pk-mirror-card__root',
  card: 'pk-mirror-card__card',
  fill: 'pk-mirror-card__fill',
  body: 'pk-mirror-card__body',
};

const px = (value: number | string) => (typeof value === 'number' ? `${value}px` : value);
const STUDIO =
  'radial-gradient(90% 40% at 15% 10%, #9a9a9a 0%, transparent 75%), radial-gradient(80% 40% at 90% 95%, #8a8a8a 0%, transparent 75%), linear-gradient(118deg, #4a4a4a 0%, #3a3a3a 30%, #8f8f8f 50%, #3c3c3c 70%, #505050 100%)';
const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** A brushed metal card that mirrors a studio, a video or the camera, with a light band that sweeps as it tilts. */
export function MirrorCard({
  name = 'Alexander Doe',
  role = 'Senior Developer',
  badge = 'Verified',
  status = 'Active',
  statusColor = '#22c55e',
  idLabel = 'ID number',
  idValue = '8901 2345 6789',
  children,
  theme = 'dark',
  videoSrc,
  webcam = false,
  onWebcamError,
  tint = '#ffffff',
  metalness = 1,
  roughness = 0.3,
  blurStrength = 6,
  grayscale = 1,
  warp = 0.6,
  warpScale = 1,
  shine = 1,
  bevel = 3,
  glare = 0.5,
  enableTilt = true,
  tiltStrength = 12,
  intro = true,
  width = 320,
  height = 500,
  radius = 24,
  className = '',
  style,
}: MirrorCardProps) {
  const root = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [camera, setCamera] = useState(false);
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const fail = useRef(onWebcamError);
  useEffect(() => {
    fail.current = onWebcamError;
  }, [onWebcamError]);

  useEffect(() => {
    if (!webcam) return;
    let stream: MediaStream | null = null;
    let live = true;
    const media = navigator.mediaDevices;
    if (!media?.getUserMedia) {
      fail.current?.(new Error('Camera is not available'));
      return;
    }
    media
      .getUserMedia({ video: { facingMode: 'user' }, audio: false })
      .then((s) => {
        if (!live) return s.getTracks().forEach((track) => track.stop());
        stream = s;
        if (video.current) video.current.srcObject = s;
        setCamera(true);
      })
      .catch((error: unknown) => fail.current?.(error instanceof Error ? error : new Error(String(error))));
    return () => {
      live = false;
      stream?.getTracks().forEach((track) => track.stop());
      setCamera(false);
    };
  }, [webcam]);

  useEffect(() => {
    const host = root.current;
    const el = card.current;
    if (!host || !el) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let last = 0;
    let nx = 0;
    let ny = 0;
    let tx = 0;
    let ty = 0;
    let lit = 0;
    let want = 0;
    let over = false;
    let visible = false;
    let sweep = intro && !still ? 0 : -1;
    let shown = sweep < 0 ? 1 : 0;

    const draw = () => {
      el.style.transform = enableTilt ? `rotateX(${(-ny * tiltStrength).toFixed(2)}deg) rotateY(${(nx * tiltStrength).toFixed(2)}deg)` : 'none';
      el.style.opacity = shown.toFixed(3);
      el.style.setProperty('--pk-x', `${(50 + nx * 50).toFixed(1)}%`);
      el.style.setProperty('--pk-y', `${(50 + ny * 50).toFixed(1)}%`);
      el.style.setProperty('--pk-b', `${(50 - nx * 60 - ny * 30).toFixed(1)}%`);
      el.style.setProperty('--pk-rx', `${(-nx * 14).toFixed(1)}px`);
      el.style.setProperty('--pk-ry', `${(-ny * 14).toFixed(1)}px`);
      el.style.setProperty('--pk-l', lit.toFixed(3));
    };
    const tick = (now: number) => {
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      if (sweep >= 0 && visible) {
        sweep += dt / 1.4;
        shown = Math.min(1, sweep * 3);
        if (!over) {
          tx = -0.9 + Math.min(1, sweep) * 1.8;
          ty = -0.5 + Math.min(1, sweep);
        }
        if (sweep >= 1) {
          sweep = -1;
          shown = 1;
          if (!over) {
            tx = 0;
            ty = 0;
          }
        }
      }
      const k = still ? 1 : 1 - Math.exp(-dt * 8);
      nx += (tx - nx) * k;
      ny += (ty - ny) * k;
      lit += (want - lit) * (still ? 1 : 1 - Math.exp(-dt * 7));
      draw();
      const moving = Math.abs(tx - nx) + Math.abs(ty - ny) > 0.002 || Math.abs(want - lit) > 0.004;
      frame = moving || (sweep >= 0 && visible) ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      const box = host.getBoundingClientRect();
      over = true;
      tx = Math.max(-1, Math.min(1, ((event.clientX - box.left) / (box.width || 1)) * 2 - 1));
      ty = Math.max(-1, Math.min(1, ((event.clientY - box.top) / (box.height || 1)) * 2 - 1));
      want = 1;
      wake();
    };
    const onLeave = () => {
      over = false;
      tx = 0;
      ty = 0;
      want = 0;
      wake();
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    });
    io.observe(host);
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);
    host.addEventListener('pointercancel', onLeave);
    draw();
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      host.removeEventListener('pointercancel', onLeave);
    };
  }, [enableTilt, tiltStrength, intro]);

  const dark = theme === 'dark';
  const ink = dark ? '#fafafa' : '#18181b';
  const playing = camera || Boolean(videoSrc);
  const look: CSSProperties = {
    inset: -24,
    width: 'calc(100% + 48px)',
    height: 'calc(100% + 48px)',
    objectFit: 'cover',
    opacity: metalness,
    filter: `url(#${id}) blur(${blurStrength}px) grayscale(${grayscale}) brightness(${dark ? 0.72 : 1.25}) contrast(${dark ? 1.05 : 0.8})`,
    transform: `translate3d(var(--pk-rx, 0px), var(--pk-ry, 0px), 0)${camera ? ' scaleX(-1)' : ''}`,
  };

  return (
    <div ref={root} data-slot="mirror-card" data-theme={theme} className={cn(S.root, className)} style={{ width: px(width), height: px(height), maxWidth: '100%', ...style }}>
      <svg aria-hidden width="0" height="0" style={{ position: 'absolute' }}>
        <filter id={id} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency={0.006 / Math.max(0.1, warpScale)} numOctaves={2} seed={7} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={warp * 90} xChannelSelector="R" yChannelSelector="G" result="w" />
          <feGaussianBlur in="w" stdDeviation={`0 ${roughness * 26}`} />
        </filter>
      </svg>
      <div
        ref={card}
        className={S.card}
        style={{ borderRadius: radius, color: ink, background: dark ? '#2b2b2e' : '#d8d8dc', boxShadow: dark ? '0 34px 70px -34px rgba(0,0,0,0.8)' : '0 34px 70px -38px rgba(0,0,0,0.4)', willChange: 'transform' }}
      >
        {(webcam || videoSrc) && (
          <video ref={video} src={camera ? undefined : videoSrc || undefined} autoPlay loop muted playsInline aria-hidden className={S.fill} style={{ ...look, display: playing ? 'block' : 'none' }} />
        )}
        {!playing && <div aria-hidden className={S.fill} style={{ ...look, background: STUDIO }} />}
        <div aria-hidden className={S.fill} style={{ background: tint, mixBlendMode: 'multiply' }} />
        <div
          aria-hidden
          className={S.fill}
          style={{ opacity: roughness * 0.5, backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.09) 0 1px, transparent 1px 3px, rgba(0,0,0,0.08) 3px 4px, transparent 4px 7px)', mixBlendMode: 'overlay' }}
        />
        <div
          aria-hidden
          className={S.fill}
          style={{
            opacity: Math.min(1, shine * 0.5),
            backgroundImage: 'linear-gradient(118deg, transparent 34%, rgba(255,255,255,0.75) 50%, transparent 66%)',
            backgroundSize: '260% 100%',
            backgroundPosition: 'var(--pk-b, 50%) 0',
            filter: 'blur(14px)',
            mixBlendMode: dark ? 'screen' : 'soft-light',
          }}
        />
        <div aria-hidden className={S.fill} style={{ opacity: `calc(${glare} * var(--pk-l, 0) * 0.5)`, background: 'radial-gradient(circle 240px at var(--pk-x, 50%) var(--pk-y, 50%), #fff, transparent 70%)', mixBlendMode: 'soft-light' }} />
        {bevel > 0 && (
          <div
            aria-hidden
            className={S.fill}
            style={{
              borderRadius: 'inherit',
              padding: bevel,
              boxSizing: 'border-box',
              background: 'radial-gradient(70% 28% at 0% 45%, rgba(255,255,255,0.75), transparent), radial-gradient(70% 28% at 100% 45%, rgba(255,255,255,0.75), transparent), linear-gradient(180deg, rgba(255,255,255,0.3), rgba(255,255,255,0.14))',
              mask: 'linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)',
              WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
              WebkitMaskComposite: 'xor',
            }}
          />
        )}
        <div className={S.body} style={{ padding: 20, boxSizing: 'border-box' }}>
          {children ?? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 600 }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" {...stroke} aria-hidden>
                    <circle cx="12" cy="12" r="9" />
                    <path d="M8 12.5l3 3 5-6" />
                  </svg>
                  {badge}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, opacity: 0.85 }}>
                  <span aria-hidden style={{ width: 6, height: 6, borderRadius: '50%', background: statusColor }} />
                  {status}
                </span>
              </div>
              <div>
                <div style={{ fontSize: 25, fontWeight: 500, lineHeight: 1.2 }}>{name}</div>
                <div style={{ marginTop: 6, fontSize: 14, opacity: 0.7 }}>{role}</div>
                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 30 }}>
                  <div>
                    <div style={{ fontSize: 12, opacity: 0.7 }}>{idLabel}</div>
                    <div style={{ marginTop: 8, fontSize: 15, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', letterSpacing: '0.04em' }}>{idValue}</div>
                  </div>
                  <span style={{ display: 'grid', placeItems: 'center', width: 44, height: 44, borderRadius: 10, background: dark ? 'rgba(30,28,38,0.85)' : 'rgba(255,255,255,0.7)', border: '1px solid color-mix(in srgb, currentColor 14%, transparent)' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" {...stroke} aria-hidden>
                      <path d="M12 4a7 7 0 0 0-7 7v3M19 14v-3a7 7 0 0 0-3-5.7M8.5 20a14 14 0 0 0 .5-4v-5a3 3 0 0 1 6 0v3c0 2-.3 4-1 6M12 11v4a12 12 0 0 1-.8 4.500" />
                    </svg>
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
