'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

export type GradientBadgeProps = {
  /** The badge text. */
  label?: string;
  /** Custom content; replaces `label`. */
  children?: ReactNode;
  /** The colours that travel across the badge. */
  colors?: string[];
  /** Seconds a colour takes to reach its next spot, or to travel one full band with `slide`. */
  speed?: number;
  /** Direction of the sliding bands, in degrees. */
  angle?: number;
  /** Length of one full run of the sliding bands, in px. */
  spread?: number;
  /** `drift` lets soft blobs of colour wander, `slide` moves bands across, `none` holds still. */
  motion?: 'drift' | 'slide' | 'none';
  /** Size of each drifting blob, in px. */
  blobSize?: number;
  /** Blur of the drifting blobs, in px. */
  blobBlur?: number;
  /** Runs the colours the other way. */
  reverse?: boolean;
  /** Rotation of the whole badge, in degrees. */
  tilt?: number;
  /** Badge height, in px. */
  height?: number;
  /** Space left and right of the text, in px. */
  paddingX?: number;
  /** Corner radius, in px. */
  radius?: number;
  /** Text size, in px. */
  fontSize?: number;
  /** Text weight. */
  fontWeight?: number;
  /** Letter case of the text. */
  textCase?: 'none' | 'capitalize' | 'uppercase';
  /** Space between letters, in em. */
  tracking?: number;
  /** Text colour. */
  textColor?: string;
  /** A soft blurred copy of the colours behind the badge. */
  glow?: boolean;
  /** Blur of the glow, in px. */
  glowBlur?: number;
  /** Strength of the glow, 0 to 1. */
  glowOpacity?: number;
  /** Stops the colours where they are. */
  paused?: boolean;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'relative inline-flex select-none items-center justify-center whitespace-nowrap align-middle leading-none',
  clip: 'pointer-events-none absolute inset-0 overflow-hidden',
  glow: 'pointer-events-none absolute inset-0 overflow-hidden',
  blob: 'absolute left-1/2 top-1/2 rounded-full transition-transform ease-in-out will-change-transform motion-reduce:transition-none',
  band: 'absolute inset-y-0 left-0 will-change-transform motion-reduce:[animation:none!important]',
  text: 'relative',
};

const KEYFRAMES = '@keyframes pk-gradient-badge-slide{to{transform:translateX(var(--pk-gradient-badge-shift))}}';

const DEFAULT_COLORS = ['#ff4fa3', '#ff9a3c', '#ffe14a', '#5be0a0', '#4fb8ff', '#b06bff'];

/** A small pill label with colours that keep travelling across it. */
export function GradientBadge({
  label = 'New',
  children,
  colors = DEFAULT_COLORS,
  speed = 2,
  angle = 100,
  spread = 90,
  motion = 'drift',
  blobSize = 43,
  blobBlur = 6,
  reverse = false,
  tilt = 0,
  height = 16,
  paddingX = 8,
  radius = 6,
  fontSize = 10,
  fontWeight = 600,
  textCase = 'capitalize',
  tracking = 0,
  textColor = '#ffffff',
  glow = false,
  glowBlur = 8,
  glowOpacity = 0.6,
  paused = false,
  className = '',
  style,
}: GradientBadgeProps) {
  const list = colors.length ? colors : DEFAULT_COLORS;
  const root = useRef<HTMLSpanElement>(null);

  // Each beat every blob gets a new spot; the CSS transition carries it there.
  useEffect(() => {
    const el = root.current;
    if (!el || motion !== 'drift') return;
    const blobs = [...el.querySelectorAll<HTMLElement>('[data-blob]')];
    const place = (random: boolean) => {
      const w = el.offsetWidth * 0.9;
      const h = el.offsetHeight * 0.9;
      blobs.forEach((blob, index) => {
        const angleAt = (index / blobs.length) * Math.PI * 2;
        const x = random ? (Math.random() * 2 - 1) * w : Math.cos(angleAt) * w * 0.6;
        const y = random ? (Math.random() * 2 - 1) * h : Math.sin(angleAt) * h * 0.6;
        blob.style.transform = `translate(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px))`;
      });
    };
    place(false);
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer = 0;
    const observer = new IntersectionObserver(([entry]) => {
      window.clearInterval(timer);
      if (!entry.isIntersecting) return;
      place(true);
      timer = window.setInterval(() => place(true), Math.max(0.2, speed) * 1000);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [motion, paused, speed, list.length, glow]);

  const period = Math.max(10, spread);
  // One horizontal step that lands the bands exactly on themselves.
  const sin = Math.max(0.2, Math.abs(Math.sin((angle * Math.PI) / 180)));
  const shift = period / sin;
  const stops = [...list, list[0]].map((color, index) => `${color} ${((index / list.length) * period).toFixed(2)}px`);
  const band: CSSProperties = {
    width: `calc(100% + ${shift.toFixed(2)}px)`,
    backgroundImage: `repeating-linear-gradient(${angle}deg, ${stops.join(', ')})`,
    animation: motion !== 'none' ? `pk-gradient-badge-slide ${Math.max(0.2, speed)}s linear infinite` : undefined,
    animationDirection: reverse ? 'reverse' : 'normal',
    animationPlayState: paused ? 'paused' : 'running',
    ['--pk-gradient-badge-shift' as string]: `${(-shift).toFixed(2)}px`,
  };

  const fill =
    motion === 'drift' ? (
      list.map((color, index) => (
        <span key={index} data-blob="" className={S.blob} style={{ width: blobSize, height: blobSize, backgroundColor: color, filter: `blur(${blobBlur}px)`, transitionDuration: `${Math.max(0.2, speed)}s`, transform: 'translate(-50%, -50%)' }} />
      ))
    ) : (
      <span className={S.band} style={band} />
    );

  return (
    <span
      ref={root}
      className={[S.root, className].filter(Boolean).join(' ')}
      style={{
        height,
        padding: `0 ${paddingX}px`,
        borderRadius: radius,
        fontSize,
        fontWeight,
        letterSpacing: `${tracking}em`,
        textTransform: textCase,
        color: textColor,
        transform: tilt ? `rotate(${tilt}deg)` : undefined,
        ...style,
      }}
    >
      <style>{KEYFRAMES}</style>
      {glow && (
        <span aria-hidden="true" className={S.glow} style={{ borderRadius: radius, filter: `blur(${glowBlur}px)`, opacity: glowOpacity }}>
          {fill}
        </span>
      )}
      <span aria-hidden="true" className={S.clip} style={{ borderRadius: radius }}>
        {fill}
      </span>
      <span className={S.text}>{children ?? label}</span>
    </span>
  );
}
