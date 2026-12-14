'use client';

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type LeanCardProps = {
  /** Photo that fills the card. */
  imageSrc?: string;
  /** Alternative text for the photo. */
  altText?: string;
  /** Content on the face of the card, over the photo or instead of it. */
  children?: ReactNode;
  /** Text in the small tag that follows the cursor and swings as it moves. */
  captionText?: string;
  /** Shows the caption tag on hover. */
  showTooltip?: boolean;
  /** Content that floats in front of the card, lifted off its surface. */
  overlayContent?: ReactNode;
  /** Shows the overlay content. */
  displayOverlayContent?: boolean;
  /** How far the overlay floats in front, in px. */
  overlayDepth?: number;
  /** Content for the back of the card. Clicking, tapping or pressing Enter flips the card over. */
  backContent?: ReactNode;
  /** Flips the card when it is clicked. Needs backContent. */
  flipOnClick?: boolean;
  /** Controls which side shows. Leave it unset to let clicks flip the card. */
  flipped?: boolean;
  /** Called with the new side whenever the card is flipped. */
  onFlip?: (flipped: boolean) => void;
  /** Called when the card is clicked or activated with the keyboard. */
  onClick?: (event: MouseEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>) => void;
  /** Width of the area that reacts to the cursor. */
  containerWidth?: number | string;
  /** Height of the area that reacts to the cursor. */
  containerHeight?: number | string;
  /** Width of the card. */
  imageWidth?: number | string;
  /** Height of the card. */
  imageHeight?: number | string;
  /** How far the card tilts toward the cursor, in degrees. */
  rotateAmplitude?: number;
  /** How much the card grows when hovered. */
  scaleOnHover?: number;
  /** Viewing distance in px. Lower values give a stronger 3D effect. */
  perspective?: number | string;
  /** Corner radius of the card. */
  radius?: number | string;
  /** From 0 to 1. Low values snap to the cursor, high values glide and settle with a soft bounce. */
  smoothness?: number;
  /** Strength of the light that catches the surface and edges as the card tilts, from 0 to 1. */
  glare?: number;
  /** Color of the glare. */
  glareColor?: string;
  /** Strength of the soft shadow under the card, which shifts and grows as the card lifts, from 0 to 1. */
  shadow?: number;
  /** How far layers and the photo shift with the tilt. 0 keeps everything flat. */
  parallax?: number;
  /** Limits the tilt to following the cursor left and right, or up and down. */
  axis?: 'both' | 'horizontal' | 'vertical';
  /** Tilts away from the cursor instead of toward it. */
  reverse?: boolean;
  /** The card follows the cursor anywhere on the page, not only while hovered. */
  trackWindow?: boolean;
  /** The card drifts and sways gently while idle. */
  floating?: boolean;
  /** Tilts the card as a phone or tablet is moved. Asks for permission on iOS on the first tap. */
  gyroscope?: boolean;
  /** The card rises and settles into place when it first scrolls into view. */
  intro?: boolean;
  /** Wait before the intro, in ms. Stagger it across a row of cards. */
  introDelay?: number;
  /** Heading on the face of the card, bottom left. */
  title?: string;
  /** Line under the heading that fades in on hover. */
  description?: string;
  /** Floating photo layers drawn over the photo; depth is how far each follows the tilt, from 0 to 1. */
  layers?: { image: string; depth: number }[];
  /** How far a layer with depth 1 shifts with the tilt, in px. */
  maxTranslation?: number;
  /** How the layers and the text come in when the card first scrolls into view. */
  revealAnimation?: 'slide' | 'fade' | 'scale' | 'none';
  /** Wait between one reveal step and the next, in ms. */
  staggerDelay?: number;
  /** Shines a soft light on the card where the cursor is. */
  spotlight?: boolean;
  /** Color of the spotlight. */
  spotlightColor?: string;
  /** Opens this address when the card is clicked. */
  href?: string;
  /** Where the address opens. */
  target?: '_blank' | '_self' | '_parent' | '_top';
  /** Label announced for the card; replaces the default. */
  ariaLabel?: string;
  /** Turns the tilt off on touch screens. */
  disableOnMobile?: boolean;
  /** Stops the motion when the visitor asks for reduced motion. */
  respectReducedMotion?: boolean;
  /** Extra class names for the card. */
  className?: string;
  /** Extra class names for the title and description block. */
  contentClassName?: string;
  /** Inline styles for the card. */
  style?: CSSProperties;
};

const S = {
  root: 'relative m-0 grid place-items-center',
  card: 'relative cursor-pointer outline-none [transform-style:preserve-3d] focus-visible:ring-2 focus-visible:ring-ring',
  face: 'absolute inset-0 overflow-hidden [backface-visibility:hidden]',
  fill: 'pointer-events-none absolute inset-0',
  content: 'pointer-events-none absolute inset-0 flex flex-col justify-end',
  tip: 'pointer-events-none absolute left-0 top-0 z-10 whitespace-nowrap',
};

const svg = (body: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400' preserveAspectRatio='xMidYMid slice'>${body}</svg>`)}`;
const SKY = svg(
  "<defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop stop-color='#0a1a47'/><stop offset='.5' stop-color='#1c3d85'/><stop offset='.82' stop-color='#2c3a5e'/><stop offset='1' stop-color='#9a5a3a'/></linearGradient><filter id='b' x='-20%' y='-20%' width='140%' height='140%'><feGaussianBlur stdDeviation='8'/></filter></defs><rect width='400' height='400' fill='url(#g)'/><g filter='url(#b)' fill='#a9bdf0' opacity='.6'><ellipse cx='70' cy='70' rx='70' ry='16'/><ellipse cx='250' cy='110' rx='95' ry='20'/><ellipse cx='150' cy='170' rx='80' ry='15'/><ellipse cx='330' cy='40' rx='60' ry='12'/><ellipse cx='40' cy='200' rx='60' ry='12'/><ellipse cx='320' cy='210' rx='70' ry='14'/></g><g filter='url(#b)' fill='#081029' opacity='.75'><ellipse cx='120' cy='255' rx='170' ry='30'/><ellipse cx='330' cy='290' rx='150' ry='32'/><ellipse cx='90' cy='330' rx='160' ry='30'/></g>",
);
const px = (value: number | string) => (typeof value === 'number' ? `${value}px` : value);
const TRACKS = [
  ['Open Sky', '3:41'],
  ['Pier Lights', '4:05'],
  ['Canola', '2:58'],
  ['Low Tide', '3:22'],
  ['Last Light', '4:47'],
];

export type LeanCardLayerProps = {
  /** How far the content floats above the card face, in px. Negative sinks behind. */
  depth?: number;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

/** Floats its content above the face of a LeanCard; it shifts with the tilt. */
export function LeanCardLayer({ depth = 30, children, className, style }: LeanCardLayerProps) {
  return (
    <div
      className={className}
      style={{ ...style, transform: `translate3d(calc(var(--pk-sx, 0) * ${depth}px), calc(var(--pk-sy, 0) * ${depth}px), 0)`, willChange: 'transform' }}
    >
      {children}
    </div>
  );
}

const SAMPLE_FRONT = (
  <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', padding: 18, color: '#fff', background: 'linear-gradient(to top, rgba(4,8,22,0.75), transparent 45%)' }}>
    <LeanCardLayer depth={20}>
      <div style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.2 }}>Open Sky</div>
      <div style={{ marginTop: 4, fontSize: 12, opacity: 0.75 }}>Blue Hour</div>
    </LeanCardLayer>
    <LeanCardLayer depth={40}>
      <span style={{ display: 'grid', placeItems: 'center', width: 40, height: 40, borderRadius: '50%', background: '#fff', color: '#0b1020' }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden>
          <path d="M7 4.5v15l12-7.5z" />
        </svg>
      </span>
    </LeanCardLayer>
  </div>
);

const SAMPLE_BACK = (
  <div style={{ position: 'absolute', inset: 0, padding: 18, color: '#f4f4f5', background: '#17171c', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 'inherit', fontSize: 13 }}>
    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
      <img src={SKY} alt="" style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover' }} />
      <div>
        <div style={{ fontSize: 15, fontWeight: 600 }}>Open Sky</div>
        <div style={{ marginTop: 2, fontSize: 12, opacity: 0.6 }}>Blue Hour · 5 tracks</div>
      </div>
    </div>
    <ol style={{ listStyle: 'none', margin: '14px 0 0', padding: 0 }}>
      {TRACKS.map(([title, time], i) => (
        <li key={title} style={{ display: 'flex', gap: 14, padding: '9.5px 0', opacity: i ? 0.6 : 1, fontWeight: i ? 400 : 600 }}>
          <span style={{ width: 10 }}>{i + 1}</span>
          <span style={{ flex: 1 }}>{title}</span>
          <span>{time}</span>
        </li>
      ))}
    </ol>
  </div>
);

/** A photo card that tilts in 3D toward the cursor, with glare, shadow, floating layers and a back side. */
export function LeanCard({
  imageSrc,
  altText = 'Tilted card image',
  children,
  captionText = '',
  showTooltip = true,
  overlayContent = null,
  displayOverlayContent = false,
  overlayDepth = 30,
  backContent = null,
  flipOnClick = true,
  flipped,
  onFlip,
  onClick,
  containerWidth = '100%',
  containerHeight = '300px',
  imageWidth = '300px',
  imageHeight = '300px',
  rotateAmplitude = 12,
  scaleOnHover = 1.05,
  perspective = 800,
  radius = 15,
  smoothness = 0.6,
  glare = 0.5,
  glareColor = '#ffffff',
  shadow = 0.5,
  parallax = 1,
  axis = 'both',
  reverse = false,
  trackWindow = false,
  floating = false,
  gyroscope = true,
  intro = true,
  introDelay = 0,
  title = '',
  description = '',
  layers,
  maxTranslation = 20,
  revealAnimation = 'slide',
  staggerDelay = 100,
  spotlight = false,
  spotlightColor = 'rgba(255, 255, 255, 0.5)',
  href,
  target = '_self',
  ariaLabel,
  disableOnMobile = false,
  respectReducedMotion = true,
  className = '',
  contentClassName = '',
  style,
}: LeanCardProps) {
  const area = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLElement>(null);
  const [own, setOwn] = useState(false);
  const [shown, setShown] = useState(false);
  const sample = !imageSrc && !children && !backContent;
  const front = sample ? (title || description ? null : SAMPLE_FRONT) : children;
  const back = sample ? SAMPLE_BACK : backContent;
  const photo = sample ? SKY : imageSrc;
  const side = flipped ?? own;
  const goal = useRef({ side });
  useEffect(() => {
    goal.current.side = side;
  }, [side]);

  useEffect(() => {
    const host = area.current;
    const el = card.current;
    if (!host || !el) return;
    const still = (respectReducedMotion && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || (disableOnMobile && window.matchMedia('(pointer: coarse)').matches);
    const k = still || smoothness <= 0 ? 0 : 60 + (1 - smoothness) ** 2 * 560;
    const c = 2 * (1 - smoothness * 0.42) * Math.sqrt(k || 1);
    // value, velocity, target for: tilt x, tilt y, hover, flip, intro
    const v = [0, 0, 0, goal.current.side ? 1 : 0, intro && !still ? 1 : 0];
    const d = [0, 0, 0, 0, 0];
    const t = [0, 0, 0, v[3], v[4]];
    let frame = 0;
    let last = 0;
    let over = false;
    let onCard = false;
    let visible = false;
    let tilt: [number, number] | null = null;
    let tx = 0;
    let ty = 0;
    let lx = 0;
    let px0 = 50;
    let py0 = 50;
    let swing = 0;
    let timer = 0;
    const t0 = performance.now();
    const sign = reverse ? -1 : 1;

    const aim = (nx: number, ny: number) => {
      t[0] = axis === 'horizontal' ? 0 : -ny * rotateAmplitude * sign;
      t[1] = axis === 'vertical' ? 0 : nx * rotateAmplitude * sign;
    };
    const draw = () => {
      const lift = v[2];
      const rad = Math.PI / 180;
      el.style.transform = `translate3d(0, ${(v[4] * 36).toFixed(2)}px, 0) rotateX(${(v[0] + v[4] * 16).toFixed(2)}deg) rotateY(${(v[1] + v[3] * 180).toFixed(2)}deg) scale(${(1 + (scaleOnHover - 1) * lift).toFixed(4)})`;
      el.style.opacity = String(Math.max(0, Math.min(1, 1 - v[4] * 1.2)));
      const fx = v[3] > 0.5 ? -1 : 1;
      el.style.setProperty('--pk-sx', (Math.sin(v[1] * rad) * parallax * fx).toFixed(4));
      el.style.setProperty('--pk-sy', (-Math.sin(v[0] * rad) * parallax).toFixed(4));
      el.style.setProperty('--pk-nx', ((v[1] / (rotateAmplitude || 1)) * fx).toFixed(4));
      el.style.setProperty('--pk-ny', ((-v[0] / (rotateAmplitude || 1))).toFixed(4));
      el.style.setProperty('--pk-sp', String(Math.max(0, Math.min(1, lift))));
      el.style.setProperty('--pk-px', `${px0.toFixed(1)}%`);
      el.style.setProperty('--pk-py', `${py0.toFixed(1)}%`);
      const amp = rotateAmplitude || 1;
      el.style.setProperty('--pk-gx', `${(50 + (v[1] / amp) * 42 * sign).toFixed(1)}%`);
      el.style.setProperty('--pk-gy', `${(50 - (v[0] / amp) * 42 * sign).toFixed(1)}%`);
      const lean = Math.min(1, Math.hypot(v[0], v[1]) / amp);
      el.style.setProperty('--pk-g', (glare * (0.12 + 0.5 * lean) * Math.max(lift, lean)).toFixed(3));
      el.style.setProperty('--pk-sh', (shadow * (0.45 + 0.4 * lift)).toFixed(3));
      el.style.setProperty('--pk-shx', `${(-v[1] * 1.3).toFixed(1)}px`);
      el.style.setProperty('--pk-shy', `${(14 + lift * 12 + v[0] * 1.3).toFixed(1)}px`);
      const tag = tip.current;
      if (tag) {
        tag.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${swing.toFixed(2)}deg)`;
        tag.style.opacity = onCard && showTooltip ? '1' : '0';
      }
    };
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.032);
      last = now;
      const idle = !over && !tilt && !trackWindow;
      if (floating && idle && !still && visible) {
        const s = (now - t0) / 1000;
        t[0] = Math.sin(s * 0.9) * rotateAmplitude * 0.35;
        t[1] = Math.cos(s * 0.7) * rotateAmplitude * 0.45;
      } else if (tilt && !over) {
        aim(tilt[0], tilt[1]);
      }
      t[3] = goal.current.side ? 1 : 0;
      let moving = false;
      for (let i = 0; i < 5; i += 1) {
        const stiff = i === 3 ? 90 : i === 4 ? 70 : k;
        const damp = i === 3 ? 15 : i === 4 ? 13 : c;
        if (!stiff || (still && i !== 3)) {
          v[i] = t[i];
          d[i] = 0;
          continue;
        }
        if (still) {
          v[i] = t[i];
          continue;
        }
        d[i] += (-stiff * (v[i] - t[i]) - damp * d[i]) * dt;
        v[i] += d[i] * dt;
        if (Math.abs(v[i] - t[i]) > 0.0015 || Math.abs(d[i]) > 0.01) moving = true;
      }
      swing += (0 - swing) * Math.min(1, dt * 7);
      if (Math.abs(swing) > 0.05) moving = true;
      draw();
      frame = moving || (floating && idle && visible && !still) ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      const box = host.getBoundingClientRect();
      const r = box.width / (host.offsetWidth || 1) || 1;
      const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
      if (inside !== over) {
        over = inside;
        t[2] = over ? 1 : 0;
        if (!over) onCard = false;
        if (!over && !trackWindow) aim(0, 0);
      }
      if (over || trackWindow) {
        const cb = el.getBoundingClientRect();
        onCard = over && event.clientX >= cb.left && event.clientX <= cb.right && event.clientY >= cb.top && event.clientY <= cb.bottom;
        px0 = ((event.clientX - cb.left) / (cb.width || 1)) * 100;
        py0 = ((event.clientY - cb.top) / (cb.height || 1)) * 100;
        const span = trackWindow && !over ? [window.innerWidth / 2, window.innerHeight / 2] : [cb.width / 2, cb.height / 2];
        const nx = Math.max(-1, Math.min(1, (event.clientX - (cb.left + cb.width / 2)) / (span[0] || 1)));
        const ny = Math.max(-1, Math.min(1, (event.clientY - (cb.top + cb.height / 2)) / (span[1] || 1)));
        aim(nx, ny);
      }
      if (over) {
        const nx = (event.clientX - box.left) / r;
        swing = Math.max(-18, Math.min(18, swing + (nx - lx) * 0.5));
        lx = nx;
        tx = nx + 14;
        ty = (event.clientY - box.top) / r + 16;
      }
      wake();
    };
    const away = () => {
      over = false;
      onCard = false;
      t[2] = 0;
      aim(0, 0);
      wake();
    };
    const onTilt = (event: DeviceOrientationEvent) => {
      if (event.gamma === null || event.beta === null) return;
      tilt = [Math.max(-1, Math.min(1, event.gamma / 30)), Math.max(-1, Math.min(1, (event.beta - 45) / 30))];
      wake();
    };
    const ask = () => {
      const api = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
      api?.requestPermission?.().catch(() => undefined);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && t[4]) {
        timer = window.setTimeout(() => {
          t[4] = 0;
          wake();
        }, introDelay);
      }
      if (visible) wake();
    });
    io.observe(host);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', away);
    if (gyroscope) {
      window.addEventListener('deviceorientation', onTilt);
      host.addEventListener('pointerdown', ask, { once: true });
    }
    host.addEventListener('pk-flip', wake);
    draw();
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', away);
      window.removeEventListener('deviceorientation', onTilt);
      host.removeEventListener('pointerdown', ask);
      host.removeEventListener('pk-flip', wake);
    };
  }, [rotateAmplitude, scaleOnHover, smoothness, glare, shadow, parallax, axis, reverse, trackWindow, floating, gyroscope, intro, introDelay, showTooltip, respectReducedMotion, disableOnMobile]);

  useEffect(() => {
    area.current?.dispatchEvent(new Event('pk-flip'));
  }, [side]);

  useEffect(() => {
    const host = area.current;
    if (!host) return;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setShown(true);
      io.disconnect();
    });
    io.observe(host);
    return () => io.disconnect();
  }, []);

  const activate = (event: MouseEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>) => {
    onClick?.(event);
    if (href) {
      if (target === '_self') window.location.assign(href);
      else window.open(href, target, 'noopener');
      return;
    }
    if (!back || !flipOnClick) return;
    const next = !side;
    if (flipped === undefined) setOwn(next);
    onFlip?.(next);
  };
  const round = px(radius);
  const faceStyle: CSSProperties = { borderRadius: round };
  const hidden = revealAnimation === 'none' ? 'none' : revealAnimation === 'scale' ? 'scale(0.9)' : revealAnimation === 'fade' ? 'none' : 'translateY(18px)';
  const reveal = (step: number): CSSProperties =>
    revealAnimation === 'none'
      ? {}
      : { opacity: shown ? 1 : 0, transform: shown ? 'none' : hidden, transition: `opacity 600ms ease ${step * staggerDelay}ms, transform 600ms cubic-bezier(0.22, 1, 0.36, 1) ${step * staggerDelay}ms` };
  const clickable = Boolean(href) || (back && flipOnClick);

  return (
    <figure ref={area} data-slot="lean-card" className={S.root} style={{ width: px(containerWidth), height: px(containerHeight), perspective: px(perspective) }}>
      <div
        ref={card}
        role={clickable ? (href ? 'link' : 'button') : undefined}
        tabIndex={clickable ? 0 : undefined}
        aria-pressed={back && flipOnClick && !href ? side : undefined}
        aria-label={ariaLabel ?? (back && flipOnClick && !href ? `${altText}, flip card` : undefined)}
        onClick={activate}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          activate(event);
        }}
        className={cn(S.card, className)}
        style={{ width: px(imageWidth), height: px(imageHeight), maxWidth: '100%', borderRadius: round, willChange: 'transform', ...style }}
      >
        <div
          aria-hidden
          className={S.fill}
          style={{ inset: '6%', borderRadius: round, background: '#000', filter: 'blur(22px)', opacity: 'var(--pk-sh, 0)', transform: 'translate3d(var(--pk-shx, 0px), var(--pk-shy, 14px), -30px)' }}
        />
        <div className={S.face} style={faceStyle}>
          {photo && (
            <img
              src={photo}
              alt={altText}
              draggable={false}
              className={S.fill}
              style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'translate3d(calc(var(--pk-sx, 0) * -14px), calc(var(--pk-sy, 0) * -14px), 0) scale(1.08)' }}
            />
          )}
          {layers?.map((layer, i) => (
            <div key={i} className={S.fill} style={reveal(i)}>
              <img
                src={layer.image}
                alt=""
                draggable={false}
                className={S.fill}
                style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `translate3d(calc(var(--pk-nx, 0) * ${layer.depth * maxTranslation}px * ${parallax}), calc(var(--pk-ny, 0) * ${layer.depth * maxTranslation}px * ${parallax}), 0) scale(1.1)` }}
              />
            </div>
          ))}
          {front}
          {(title || description) && (
            <div className={cn(S.content, contentClassName)} style={{ padding: 16, color: '#fff', background: 'linear-gradient(to top, rgba(0,0,0,0.65), transparent 55%)' }}>
              <div style={reveal((layers?.length ?? 0) + 1)}>
                <div style={{ fontSize: 18, fontWeight: 600, lineHeight: 1.2, transform: 'translateY(calc(var(--pk-sp, 0) * -4px))' }}>{title}</div>
                {description && <div style={{ marginTop: 4, fontSize: 12, opacity: 'calc(var(--pk-sp, 0) * 0.85)' }}>{description}</div>}
              </div>
            </div>
          )}
          {spotlight && <div aria-hidden className={S.fill} style={{ borderRadius: 'inherit', opacity: 'var(--pk-sp, 0)', background: `radial-gradient(circle at var(--pk-px, 50%) var(--pk-py, 50%), ${spotlightColor}, transparent 55%)`, mixBlendMode: 'soft-light' }} />}
          <div
            aria-hidden
            className={S.fill}
            style={{
              borderRadius: 'inherit',
              opacity: 'var(--pk-g, 0)',
              background: `radial-gradient(circle at var(--pk-gx, 50%) var(--pk-gy, 50%), ${glareColor}, transparent 62%)`,
              boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${glareColor} 55%, transparent)`,
              mixBlendMode: 'soft-light',
            }}
          />
          <div aria-hidden className={S.fill} style={{ borderRadius: 'inherit', opacity: 'calc(var(--pk-g, 0) * 0.55)', background: `radial-gradient(circle at var(--pk-gx, 50%) var(--pk-gy, 50%), ${glareColor}, transparent 55%)` }} />
        </div>
        {displayOverlayContent && overlayContent && (
          <div className={S.fill} style={{ transform: `translateZ(${overlayDepth}px)`, backfaceVisibility: 'hidden' }}>
            {overlayContent}
          </div>
        )}
        {back && (
          <div className={S.face} style={{ ...faceStyle, transform: 'rotateY(180deg)' }}>
            {back}
          </div>
        )}
      </div>
      {captionText && (
        <figcaption
          ref={tip}
          className={S.tip}
          style={{ padding: '4px 10px', borderRadius: 4, background: '#fff', color: '#18181b', fontSize: 10, fontWeight: 500, opacity: 0, transition: 'opacity 150ms', transformOrigin: '0 0', boxShadow: '0 4px 14px rgba(0,0,0,0.25)' }}
        >
          {captionText}
        </figcaption>
      )}
    </figure>
  );
}
