'use client';

import { useEffect, useRef, useState } from 'react';

export type AmbientCarouselImage = string | { src: string; alt?: string };

export type AmbientCarouselProps = {
  /** Image URLs or { src, alt }. */
  images?: AmbientCarouselImage[];
  className?: string;
  /** Tilt in degrees the cards beside the middle reach. */
  maxRotationDegrees?: number;
  /** How far back, in pixels, the outer cards sit. */
  maxDepthPx?: number;
  /** Scale the outer cards shrink to. */
  minScale?: number;
  /** Space between cards in pixels. */
  cardGap?: number;
  /** Share of speed kept each frame after a flick, from 0.5 to 0.99. */
  frictionFactor?: number;
  /** Mouse wheel sensitivity multiplier. Higher values make wheel scrolling more responsive. */
  wheelSensitivity?: number;
  /** Drag sensitivity multiplier. Higher values make dragging more responsive. */
  dragSensitivity?: number;
  /** Blur in pixels of the tinted background. */
  backgroundBlur?: number;
  /** Size of the tinted glow, as a share of the carousel. */
  gradientSize?: number;
  /** Strength of the tinted glow. */
  gradientIntensity?: number;
  /** Enable keyboard arrow keys navigation. When enabled, users can navigate the carousel using the left and right arrow keys. */
  enableKeyboard?: boolean;
  /** Called with the index of the middle card when it changes. */
  onCardChange?: (index: number) => void;
  /** Card width divided by height. */
  cardAspectRatio?: number;
  /** Index of the card in the middle at the start. */
  initialIndex?: number;
};

const swatch = (i: number) => {
  const hue = (i * 67 + 200) % 360;
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 70% 72%)"/><stop offset="1" stop-color="hsl(${(hue + 55) % 360} 60% 40%)"/></linearGradient></defs><rect width="300" height="300" fill="url(#g)"/><circle cx="${100 + (i % 3) * 40}" cy="120" r="60" fill="hsl(${hue} 80% 92% / .55)"/></svg>`,
  )}`;
};
const DEFAULT_IMAGES: AmbientCarouselImage[] = Array.from({ length: 6 }, (_, i) => ({ src: swatch(i), alt: `Gradient card ${i + 1}` }));

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const S = {
  root: 'relative h-[600px] w-full cursor-grab touch-pan-y select-none overflow-hidden outline-none [perspective:1800px] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)] active:cursor-grabbing',
  glow: 'pointer-events-none absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none',
  tint: 'absolute inset-[-12%] size-[124%] max-w-none object-cover opacity-0 transition-opacity duration-700 data-[on=true]:opacity-100 motion-reduce:transition-none',
  stage: 'absolute inset-0 [transform-style:preserve-3d]',
  card: 'absolute left-1/2 top-1/2 cursor-pointer origin-[90%_50%] overflow-hidden rounded-[2rem] border border-white/10 shadow-2xl will-change-transform',
  image: 'pointer-events-none block size-full max-w-none object-cover',
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function AmbientCarousel({
  images = DEFAULT_IMAGES,
  className,
  maxRotationDegrees = 28,
  maxDepthPx = 200,
  minScale = 0.85,
  cardGap = 15,
  frictionFactor = 0.95,
  wheelSensitivity = 0.8,
  dragSensitivity = 1,
  backgroundBlur = 24,
  gradientSize = 1,
  gradientIntensity = 0.25,
  enableKeyboard = true,
  onCardChange,
  cardAspectRatio = 1,
  initialIndex = 0,
}: AmbientCarouselProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const notify = useRef(onCardChange);
  const api = useRef({ go: (() => {}) as (i: number) => void });
  const list = images.length ? images : DEFAULT_IMAGES;
  const n = list.length;
  const start = clamp(Math.round(initialIndex), 0, n - 1);
  const [active, setActive] = useState(start);
  const state = useRef({ pos: start, vel: 0, target: null as number | null });

  useEffect(() => {
    notify.current = onCardChange;
  }, [onCardChange]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const s = state.current;
    const still = calm();
    let W = root.clientWidth;
    let H = root.clientHeight;
    let cardW = Math.min(window.innerWidth * 0.26, 360);
    let cardH = cardW / Math.max(0.3, cardAspectRatio);
    let pitch = cardW + cardGap;
    let dragging = false;
    let lastX = 0;
    let lastT = 0;
    let moved = 0;
    let lastIdx = Math.round(s.pos);
    let raf = 0;
    let prev = performance.now();

    const measure = () => {
      W = root.clientWidth;
      H = root.clientHeight;
      cardW = Math.min(window.innerWidth * 0.26, 360);
      cardH = cardW / Math.max(0.3, cardAspectRatio);
      pitch = cardW + cardGap;
    };
    const place = () => {
      for (let i = 0; i < n; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        let d = i - s.pos;
        d -= n * Math.round(d / n);
        const x = d * pitch;
        const e = Math.min(1, Math.abs(x) / (W / 2));
        const rot = -Math.sign(x) * maxRotationDegrees * e;
        const sc = 0.95 + (minScale - 0.95) * e;
        const far = Math.abs(x) > W / 2 + pitch;
        el.style.visibility = far ? 'hidden' : 'visible';
        if (far) continue;
        const z = maxDepthPx * (1 - e);
        el.style.width = `${cardW.toFixed(1)}px`;
        el.style.height = `${cardH.toFixed(1)}px`;
        el.style.zIndex = String(1000 + Math.round(z));
        el.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px), -50%, ${z.toFixed(2)}px) rotateY(${rot.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
        el.style.filter = e >= 0.99 ? 'blur(2px)' : 'none';
      }
    };
    const tick = (now: number) => {
      const f = Math.min(0.05, (now - prev) / 1000) * 60;
      prev = now;
      if (!dragging) {
        if (s.target !== null) {
          s.pos += (s.target - s.pos) * (still ? 1 : 1 - Math.pow(0.93, f));
          s.vel = 0;
          if (Math.abs(s.target - s.pos) < 0.001) {
            s.pos = s.target;
            s.target = null;
          }
        } else if (!still && Math.abs(s.vel) > 0.0015) {
          s.pos += s.vel * f;
          s.vel *= Math.pow(frictionFactor, f);
        } else s.vel = 0;
      }
      place();
      const idx = ((Math.round(s.pos) % n) + n) % n;
      if (idx !== lastIdx) {
        lastIdx = idx;
        setActive(idx);
        notify.current?.(idx);
      }
      raf = requestAnimationFrame(tick);
    };
    api.current.go = (i: number) => {
      const base = Math.round(s.pos);
      s.target = base + (((i - base) % n) + n + Math.floor(n / 2)) % n - Math.floor(n / 2);
      s.vel = 0;
    };
    const onWheel = (e: WheelEvent) => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      e.preventDefault();
      s.target = null;
      if (still) {
        s.pos += (d / pitch) * wheelSensitivity;
        return;
      }
      s.vel = clamp(s.vel + (d / pitch) * 0.3 * wheelSensitivity, -0.6, 0.6);
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true;
      moved = 0;
      s.target = null;
      s.vel = 0;
      lastX = e.clientX;
      lastT = e.timeStamp;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      moved += Math.abs(dx);
      if (moved > 6 && !root.hasPointerCapture(e.pointerId)) root.setPointerCapture(e.pointerId);
      const dp = (-dx / pitch) * dragSensitivity;
      s.pos += dp;
      s.vel = s.vel * 0.4 + dp * 0.6;
      lastX = e.clientX;
      lastT = e.timeStamp;
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (e.timeStamp - lastT > 90) s.vel = 0;
    };
    const onClickCapture = (e: MouseEvent) => {
      if (moved > 6) {
        e.stopPropagation();
        e.preventDefault();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (!enableKeyboard) return;
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      s.target = (s.target ?? s.pos) + (d * W * 0.55) / pitch;
      s.vel = 0;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    root.addEventListener('wheel', onWheel, { passive: false });
    root.addEventListener('pointerdown', onDown);
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerup', onUp);
    root.addEventListener('pointercancel', onUp);
    root.addEventListener('click', onClickCapture, true);
    root.addEventListener('keydown', onKey);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      root.removeEventListener('wheel', onWheel);
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerup', onUp);
      root.removeEventListener('pointercancel', onUp);
      root.removeEventListener('click', onClickCapture, true);
      root.removeEventListener('keydown', onKey);
    };
  }, [n, maxRotationDegrees, maxDepthPx, minScale, cardGap, frictionFactor, wheelSensitivity, dragSensitivity, enableKeyboard, cardAspectRatio]);

  const glow = `${Math.round(gradientSize * 50)}%`;
  const mask = `radial-gradient(ellipse ${glow} ${glow} at 50% 60%, #000 0%, transparent 100%)`;

  return (
    <div ref={rootRef} data-slot="ambient-carousel" role="group" aria-roledescription="carousel" aria-label="Image carousel" tabIndex={enableKeyboard ? 0 : -1} className={`${S.root} ${className ?? ''}`}>
      <div aria-hidden className={S.glow} style={{ maskImage: mask, WebkitMaskImage: mask, opacity: gradientIntensity }}>
        {list.map((img, i) => (
          <img key={i} src={typeof img === 'string' ? img : img.src} alt="" data-on={active === i} className={S.tint} style={{ filter: `blur(${backgroundBlur}px) saturate(1.6)` }} />
        ))}
      </div>
      <div className={S.stage}>
        {list.map((img, i) => (
          <div
            key={i}
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
            data-active={active === i}
            className={S.card}
            onClick={() => api.current.go(i)}
          >
            <img src={typeof img === 'string' ? img : img.src} alt={typeof img === 'string' ? `Image ${i + 1} of ${n}` : (img.alt ?? `Image ${i + 1} of ${n}`)} draggable={false} className={S.image} />
          </div>
        ))}
      </div>
    </div>
  );
}
