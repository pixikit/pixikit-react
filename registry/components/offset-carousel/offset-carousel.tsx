'use client';

import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';

export type OffsetCarouselImage = string | { src: string; alt?: string };
export type OffsetCarouselHandle = { scrollToIndex: (index: number) => void; reset: () => void };

export type OffsetCarouselProps = {
  /** Image URLs or { src, alt }. They repeat until the row has at least eight slots. */
  images?: OffsetCarouselImage[];
  /** Width of each image in pixels. */
  imageWidth?: number;
  /** Height of each image in pixels. */
  imageHeight?: number;
  /** Space between images in pixels. */
  gap?: number;
  /** How far the picture inside each frame slides against the frame as it moves across the view, from 0 to 1. */
  parallaxIntensity?: number;
  /** Share of each picture that shows in its frame; lower values leave more room to slide. */
  uvScale?: number;
  /** Smoothing factor for the scroll lerp (0-1) */
  lerp?: number;
  /** Multiplier on wheel deltas */
  wheelSensitivity?: number;
  /** Multiplier on pointer-drag deltas */
  dragSensitivity?: number;
  /** Wrap the row so it scrolls forever in both directions. */
  loop?: boolean;
  /** Corner rounding in pixels. */
  borderRadius?: number;
  /** Drift in pixels per second; 0 turns it off. */
  autoplaySpeed?: number;
  /** Pause autoplay while the cursor is over the carousel */
  pauseOnHover?: boolean;
  /** Show a progress bar under the row. */
  showProgress?: boolean;
  className?: string;
  /** Imperative API: { scrollToIndex(i), reset() } */
  ref?: Ref<OffsetCarouselHandle>;
};

const swatch = (i: number) => {
  const hue = (i * 59 + 30) % 360;
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 480"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 55% 70%)"/><stop offset="1" stop-color="hsl(${(hue + 45) % 360} 50% 38%)"/></linearGradient></defs><rect width="360" height="480" fill="url(#g)"/><circle cx="${110 + (i % 3) * 60}" cy="170" r="80" fill="hsl(${hue} 75% 92% / .5)"/></svg>`,
  )}`;
};
const DEFAULT_IMAGES: OffsetCarouselImage[] = Array.from({ length: 8 }, (_, i) => ({ src: swatch(i), alt: `Gradient photo ${i + 1}` }));

const S = {
  root: 'relative w-full cursor-grab touch-pan-y select-none overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring)] active:cursor-grabbing',
  frame: 'absolute left-0 overflow-hidden will-change-transform',
  image: 'pointer-events-none absolute block max-w-none object-cover will-change-transform',
  track: 'pointer-events-none absolute bottom-6 left-1/2 h-[3px] w-40 -translate-x-1/2 overflow-hidden rounded-full bg-[var(--border)]',
  bar: 'size-full origin-left bg-[var(--foreground)]',
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function OffsetCarousel({
  images = DEFAULT_IMAGES,
  imageWidth = 360,
  imageHeight = 480,
  gap = 32,
  parallaxIntensity = 0.4,
  uvScale = 0.85,
  lerp = 0.08,
  wheelSensitivity = 1,
  dragSensitivity = 1.4,
  loop = true,
  borderRadius = 16,
  autoplaySpeed = 40,
  pauseOnHover = true,
  showProgress = true,
  className,
  ref,
}: OffsetCarouselProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const frameRefs = useRef<(HTMLDivElement | null)[]>([]);
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const barRef = useRef<HTMLDivElement>(null);
  const state = useRef({ cur: 0, target: 0 });
  const api = useRef({ to: (() => {}) as (i: number) => void, reset: (() => {}) as () => void });

  const base = images.length ? images : DEFAULT_IMAGES;
  const slots = loop ? Array.from({ length: base.length * Math.ceil(8 / base.length) }, (_, i) => base[i % base.length]) : base;
  const n = slots.length;
  const pitch = imageWidth + gap;

  useImperativeHandle(ref, () => ({ scrollToIndex: (i) => api.current.to(i), reset: () => api.current.reset() }), []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const s = state.current;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const total = n * pitch;
    let W = root.clientWidth;
    let hover = false;
    let dragging = false;
    let moved = 0;
    let lastX = 0;
    let raf = 0;
    let prev = performance.now();
    const maxScroll = () => Math.max(0, total - gap - W);
    const bound = () => {
      if (!loop) s.target = clamp(s.target, 0, maxScroll());
    };
    const slack = (imageWidth / uvScale - imageWidth) / 2;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const f = dt * 60;
      if (!dragging && !reduce && autoplaySpeed && !(pauseOnHover && hover)) s.target += autoplaySpeed * dt;
      bound();
      s.cur += (s.target - s.cur) * (1 - Math.pow(1 - clamp(lerp, 0.005, 1), f));
      if (loop) {
        const shift = Math.floor(s.cur / total) * total;
        s.cur -= shift;
        s.target -= shift;
      }
      for (let i = 0; i < n; i++) {
        const el = frameRefs.current[i];
        const im = imgRefs.current[i];
        if (!el || !im) continue;
        let x = i * pitch - s.cur;
        if (loop) x = ((((x + pitch) % total) + total) % total) - pitch;
        const off = (x + imageWidth / 2 - W / 2) / W;
        el.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
        el.style.visibility = x > W || x < -imageWidth ? 'hidden' : 'visible';
        im.style.transform = `translate3d(${clamp(-off * 2 * slack * parallaxIntensity * 2.5, -slack, slack).toFixed(2)}px, 0, 0)`;
      }
      const bar = barRef.current;
      if (bar) {
        const p = loop ? (((s.cur % total) + total) % total) / total : s.cur / Math.max(1, maxScroll());
        bar.style.transform = `scaleX(${clamp(p, 0, 1).toFixed(4)})`;
      }
      raf = requestAnimationFrame(tick);
    };
    const to = (i: number) => {
      const k = loop ? Math.round(i) : clamp(Math.round(i), 0, n - 1);
      s.target = k * pitch - (loop ? (W - imageWidth) / 2 : 0);
      bound();
    };
    api.current = { to, reset: () => (s.target = 0) };

    const onWheel = (e: WheelEvent) => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      s.target += d * wheelSensitivity;
      bound();
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true;
      moved = 0;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      moved += Math.abs(dx);
      if (moved > 6 && !root.hasPointerCapture(e.pointerId)) root.setPointerCapture(e.pointerId);
      s.target -= dx * dragSensitivity;
      bound();
    };
    const onUp = () => {
      dragging = false;
    };
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') hover = true;
    };
    const onLeave = () => {
      hover = false;
    };
    const onKey = (e: KeyboardEvent) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      s.target = (Math.round(s.target / pitch) + d) * pitch;
      bound();
    };
    const ro = new ResizeObserver(() => {
      W = root.clientWidth;
    });
    ro.observe(root);
    root.addEventListener('wheel', onWheel, { passive: true });
    root.addEventListener('pointerdown', onDown);
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerup', onUp);
    root.addEventListener('pointercancel', onUp);
    root.addEventListener('pointerenter', onEnter);
    root.addEventListener('pointerleave', onLeave);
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
      root.removeEventListener('pointerenter', onEnter);
      root.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('keydown', onKey);
    };
  }, [n, pitch, gap, imageWidth, uvScale, parallaxIntensity, lerp, wheelSensitivity, dragSensitivity, loop, autoplaySpeed, pauseOnHover]);

  return (
    <div ref={rootRef} data-slot="offset-carousel" role="group" aria-roledescription="carousel" aria-label="Image carousel" tabIndex={0} className={`${S.root} ${className ?? ''}`} style={{ height: imageHeight + 120 }}>
      {slots.map((img, i) => (
        <div
          key={i}
          ref={(el) => {
            frameRefs.current[i] = el;
          }}
          className={S.frame}
          style={{ width: imageWidth, height: imageHeight, top: 60, borderRadius }}
        >
          <img
            ref={(el) => {
              imgRefs.current[i] = el;
            }}
            src={typeof img === 'string' ? img : img.src}
            alt={typeof img === 'string' ? '' : (img.alt ?? '')}
            draggable={false}
            className={S.image}
            style={{ width: `${100 / uvScale}%`, height: `${100 / uvScale}%`, left: `${(-(1 / uvScale - 1) / 2) * 100}%`, top: `${(-(1 / uvScale - 1) / 2) * 100}%` }}
          />
        </div>
      ))}
      {showProgress ? (
        <div aria-hidden className={S.track}>
          <div ref={barRef} className={S.bar} />
        </div>
      ) : null}
    </div>
  );
}
