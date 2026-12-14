'use client';

import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref } from 'react';
import { cn } from '@/lib/utils';

export type PhotoTrailHandle = {
  /** Throw a ring of images out from a point, the middle of the area by default. */
  burst: (x?: number, y?: number) => void;
  /** Remove every image now. */
  clear: () => void;
};

export type PhotoTrailProps = {
  /** Where the trail appears: the nearest positioned parent, or the whole page. */
  scope?: 'container' | 'page';
  /** The image addresses shown in turn; with none, soft gradient cards are used. */
  items?: string[];
  /** Width of each image in pixels, or any CSS length. */
  size?: number | string;
  /** Width divided by height for each image. */
  aspectRatio?: number;
  /** Corner radius of the images, in pixels or any CSS length. */
  radius?: number | string;
  /** How far the pointer travels, in pixels, before the next image appears. */
  threshold?: number;
  /** Seconds an image stays before it fades out. */
  lifetime?: number;
  /** Size an image starts at as it appears: 0 grows it from nothing, 1 shows it at full size right away. */
  appearScale?: number;
  /** How far each picture starts zoomed in before settling inside its frame; 1 turns it off. */
  zoom?: number;
  /** Brightness flash as an image appears, 0 to 1. */
  flash?: number;
  /** Size an image shrinks or grows to while it fades out; 1 keeps its size. */
  exitScale?: number;
  /** How far images keep flying in the pointer's direction as they fade, 0 to 1. */
  drift?: number;
  /** Random tilt of each image, in degrees. */
  rotation?: number;
  /** Random size variation between images, 0 to 1. */
  sizeVariance?: number;
  /** Turns each image to face the direction the pointer is moving. */
  alignToMotion?: boolean;
  /** Keeps this many of the newest images on screen in a pile instead of fading each on its own; 0 turns it off. */
  stack?: number;
  /** Tilts images in 3D toward the edge where they appear, in degrees. */
  tilt?: number;
  className?: string;
  /** How the picture fills its frame. */
  fit?: 'cover' | 'contain';
  /** Which part of the picture stays in view when it is cropped. */
  position?: 'center' | 'top' | 'bottom' | 'left' | 'right';
  /** A print frame around each image: a plain border or a polaroid with a wider bottom. */
  frame?: 'none' | 'border' | 'polaroid';
  /** Width of the frame, in pixels. */
  frameWidth?: number;
  /** Colour of the frame. */
  frameColor?: string;
  /** Strength of the drop shadow under each image, 0 to 1. */
  shadow?: number;
  /** The most images on screen at once. */
  maxCount?: number;
  /** How much images lean into the direction the pointer is moving, 0 to 1. */
  lean?: number;
  /** How much of the pointer's speed an image keeps, so it slides on after it is dropped. */
  toss?: number;
  /** How quickly a tossed image slows down, 0 (glides) to 1 (stops at once). */
  friction?: number;
  /** Pixels per second squared an image falls by; negative values float up. */
  gravity?: number;
  /** How far images are scattered in depth, so some sit nearer than others. */
  depth?: number;
  /** How far images spin while they last, in half turns. */
  spin?: number;
  /** How much an image overshoots as it lands, 0 to 1. */
  bounce?: number;
  /** Blur an image starts with as it appears, 0 to 1. */
  blur?: number;
  /** Blur added as an image leaves, 0 to 1. */
  motionBlur?: number;
  /** How far the colour drains from the images, 0 to 1. */
  desaturate?: number;
  /** Which image sits on top: the newest or the oldest. */
  stacking?: 'newest' | 'oldest';
  /** The order images appear in. */
  order?: 'sequence' | 'random';
  /** Draw trails on its own with natural strokes while the pointer is away, and three seconds after it stops moving. */
  autoplay?: boolean;
  /** How fast the automatic strokes move. */
  autoplaySpeed?: number;
  /** Images that pop out in a ring when you click or tap; 0 turns it off. */
  burst?: number;
  /** Whether the trail sits over the content or behind it. */
  layer?: 'front' | 'back';
  /** A fill behind the images. */
  backgroundColor?: string;
  /** Stops new images from appearing. */
  paused?: boolean;
  /** Content shown in the same area. */
  children?: ReactNode;
  ref?: Ref<PhotoTrailHandle>;
};

const EASE = 'cubic-bezier(0.2, 0.7, 0.2, 1)';

type Live = { node: HTMLElement; base: string; dx: number; dy: number; timer: number; leaving: boolean };

/** Images pop up along the pointer's path, one after another, then shrink and fade away. */
export function PhotoTrail({
  scope = 'container',
  items = [],
  size = 190,
  aspectRatio = 1.1,
  radius = 15,
  threshold = 80,
  lifetime = 0.4,
  appearScale = 1,
  zoom = 1,
  flash = 0,
  exitScale = 0.2,
  drift = 0,
  rotation = 0,
  sizeVariance = 0,
  alignToMotion = false,
  stack = 0,
  tilt = 0,
  className,
  fit = 'cover',
  position = 'center',
  frame = 'none',
  frameWidth = 8,
  frameColor = '#faf8f4',
  shadow = 0,
  maxCount = 40,
  lean = 0,
  toss = 0,
  friction = 0.4,
  gravity = 0,
  depth = 0,
  spin = 0,
  bounce = 0,
  blur = 0,
  motionBlur = 0,
  desaturate = 0,
  stacking = 'newest',
  order = 'sequence',
  autoplay = false,
  autoplaySpeed = 1,
  burst = 0,
  layer: side = 'front',
  backgroundColor = 'transparent',
  paused = false,
  children,
  ref,
}: PhotoTrailProps) {
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<PhotoTrailHandle>({ burst: () => {}, clear: () => {} });
  useImperativeHandle(ref, () => ({ burst: (x, y) => api.current.burst(x, y), clear: () => api.current.clear() }), []);
  const imagesKey = items.join('\n');
  const latest = useRef({ size, aspectRatio, radius, threshold, lifetime, appearScale, zoom, flash, exitScale, drift, rotation, sizeVariance, alignToMotion, stack, tilt, fit, position, frame, frameWidth, frameColor, shadow, maxCount, lean, toss, friction, gravity, depth, spin, bounce, blur, motionBlur, desaturate, stacking, order, autoplay, autoplaySpeed, burst, paused });
  useEffect(() => {
    latest.current = { size, aspectRatio, radius, threshold, lifetime, appearScale, zoom, flash, exitScale, drift, rotation, sizeVariance, alignToMotion, stack, tilt, fit, position, frame, frameWidth, frameColor, shadow, maxCount, lean, toss, friction, gravity, depth, spin, bounce, blur, motionBlur, desaturate, stacking, order, autoplay, autoplaySpeed, burst, paused };
  });

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const sources = imagesKey ? imagesKey.split('\n') : [];
    sources.forEach((src) => {
      new Image().src = src;
    });
    const live: Live[] = [];
    let last: { x: number; y: number } | null = null;
    let travelled = 0;
    let index = 0;
    let layer = 0;
    let moveAt = -1e9;
    let autoLast: { x: number; y: number } | null = null;
    let raf = 0;

    const leave = (entry: Live) => {
      if (entry.leaving) return;
      entry.leaving = true;
      window.clearTimeout(entry.timer);
      const p = latest.current;
      const fly = p.drift * 160;
      const out = entry.node.animate(
        [
          { transform: `${entry.base} scale(1)`, opacity: 1, filter: 'blur(0px)' },
          { transform: `translate3d(${(entry.dx * fly).toFixed(1)}px, ${(entry.dy * fly).toFixed(1)}px, 0) ${entry.base} scale(${p.exitScale})`, opacity: 0, filter: `blur(${(p.motionBlur * 8).toFixed(1)}px)` },
        ],
        { duration: Math.max(120, p.lifetime * 450), easing: 'cubic-bezier(0.4, 0, 0.7, 0.2)', fill: 'both' },
      );
      out.onfinish = () => {
        entry.node.remove();
        const at = live.indexOf(entry);
        if (at >= 0) live.splice(at, 1);
      };
    };

    const spawn = (x: number, y: number, dx: number, dy: number, w: number, h: number, speed = 0) => {
      const p = latest.current;
      const vary = 1 + (Math.random() - 0.5) * p.sizeVariance;
      const node = document.createElement('div');
      node.style.position = 'absolute';
      node.style.width = typeof p.size === 'number' ? `${p.size * vary}px` : `calc(${p.size} * ${vary.toFixed(3)})`;
      el.appendChild(node);
      const width = node.offsetWidth;
      const height = width / Math.max(0.1, p.aspectRatio);
      Object.assign(node.style, {
        left: `${(x - width / 2).toFixed(1)}px`,
        top: `${(y - height / 2).toFixed(1)}px`,
        height: `${height.toFixed(1)}px`,
        borderRadius: typeof p.radius === 'number' ? `${p.radius}px` : p.radius,
        overflow: 'hidden',
        pointerEvents: 'none',
        willChange: 'transform, opacity',
        zIndex: String(p.stacking === 'oldest' ? 1000 - ++layer : ++layer),
      });
      let inner: HTMLElement = node;
      const pick = p.order === 'random' ? Math.floor(Math.random() * Math.max(2, sources.length) * 7) : index;
      const filter = p.desaturate > 0 ? `saturate(${(1 - p.desaturate).toFixed(2)})` : '';
      if (p.frame !== 'none') {
        node.style.boxSizing = 'border-box';
        node.style.background = p.frameColor;
        node.style.padding = p.frame === 'polaroid' ? `${p.frameWidth}px ${p.frameWidth}px ${p.frameWidth * 3}px` : `${p.frameWidth}px`;
      }
      if (p.shadow > 0) node.style.boxShadow = `0 ${(14 * p.shadow).toFixed(1)}px ${(34 * p.shadow).toFixed(1)}px rgba(0,0,0,${(0.4 * p.shadow).toFixed(2)})`;
      if (sources.length) {
        const img = document.createElement('img');
        img.src = sources[pick % sources.length];
        img.alt = '';
        img.draggable = false;
        Object.assign(img.style, { width: '100%', height: '100%', objectFit: p.fit, objectPosition: p.position, display: 'block', filter });
        node.appendChild(img);
        inner = img;
      } else if (p.frame !== 'none' || filter) {
        const card = document.createElement('div');
        const hue = (pick * 47) % 360;
        Object.assign(card.style, { width: '100%', height: '100%', filter, background: `linear-gradient(135deg, hsl(${hue} 80% 72%), hsl(${(hue + 50) % 360} 75% 58%))` });
        node.appendChild(card);
      } else {
        const hue = (pick * 47) % 360;
        node.style.background = `linear-gradient(135deg, hsl(${hue} 80% 72%), hsl(${(hue + 50) % 360} 75% 58%))`;
      }
      index += 1;

      const turn = (p.alignToMotion ? (Math.atan2(dy, dx) * 180) / Math.PI + 90 : 0) + (Math.random() - 0.5) * 2 * p.rotation + dx * p.lean * 25;
      const tiltCss = p.tilt ? `perspective(900px) rotateY(${((x / w - 0.5) * 2 * p.tilt).toFixed(1)}deg) rotateX(${(-(y / h - 0.5) * 2 * p.tilt).toFixed(1)}deg) ` : '';
      const away = p.depth ? `perspective(900px) translateZ(${((Math.random() - 0.3) * p.depth * 220).toFixed(0)}px) ` : '';
      const base = `${away}${tiltCss}rotate(${turn.toFixed(1)}deg)`;
      const animated = p.appearScale !== 1 || p.flash > 0 || p.blur > 0 || p.bounce > 0;
      node.animate(
        [
          { transform: `${base} scale(${p.appearScale})`, opacity: p.appearScale < 1 ? 0 : 1, filter: `brightness(${1 + p.flash * 2.5}) blur(${(p.blur * 12).toFixed(1)}px)` },
          { transform: `${base} scale(1)`, opacity: 1, filter: 'brightness(1) blur(0px)' },
        ],
        { duration: animated ? 320 : 1, easing: p.bounce > 0 ? `cubic-bezier(0.34, ${(1 + p.bounce * 1.2).toFixed(2)}, 0.64, 1)` : EASE, fill: 'both' },
      );
      const life = Math.max(0.2, p.lifetime);
      if (p.toss > 0 || p.gravity !== 0) {
        const reach = speed * p.toss * 0.5;
        const frames = Array.from({ length: 9 }, (_, k) => {
          const t = k / 8;
          const slide = 1 - (1 - t) ** (1 + 3 * (1 - Math.min(1, Math.max(0, p.friction))) + 1);
          return { translate: `${(dx * reach * slide).toFixed(1)}px ${(dy * reach * slide + 0.5 * p.gravity * (t * life) ** 2).toFixed(1)}px` };
        });
        node.animate(frames, { duration: life * 1000, easing: 'linear', fill: 'both' });
      }
      if (p.spin > 0) node.animate([{ rotate: '0deg' }, { rotate: `${((Math.random() < 0.5 ? -1 : 1) * p.spin * 180).toFixed(0)}deg` }], { duration: life * 1000, easing: 'ease-out', fill: 'both' });
      if (p.zoom !== 1 && sources.length && inner !== node) inner.animate([{ transform: `scale(${p.zoom})` }, { transform: 'scale(1)' }], { duration: 700, easing: EASE, fill: 'both' });

      const entry: Live = { node, base, dx, dy, timer: 0, leaving: false };
      live.push(entry);
      const pile = Math.round(p.stack);
      if (pile > 0) {
        const staying = live.filter((item) => !item.leaving);
        staying.slice(0, Math.max(0, staying.length - pile)).forEach(leave);
      } else entry.timer = window.setTimeout(() => leave(entry), Math.max(0, p.lifetime) * 550);
      if (live.length > Math.max(1, p.maxCount)) leave(live[0]);
    };

    const feed = (x: number, y: number, speed: number) => {
      if (latest.current.paused) return;
      if (last) {
        const dx = x - last.x;
        const dy = y - last.y;
        const d = Math.hypot(dx, dy);
        travelled += d;
        if (travelled >= Math.max(latest.current.threshold, 8) && d > 0) {
          travelled = 0;
          spawn(x, y, dx / d, dy / d, el.offsetWidth, el.offsetHeight, speed);
        }
      }
      last = { x, y };
    };
    const local = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      const k = box.width / (el.offsetWidth || 1) || 1;
      return { x: (event.clientX - box.left) / k, y: (event.clientY - box.top) / k };
    };
    let moveT = 0;
    const onMove = (event: PointerEvent) => {
      const { x, y } = local(event);
      if (x < 0 || y < 0 || x > el.offsetWidth || y > el.offsetHeight) return onLeave();
      moveAt = event.timeStamp;
      const gap = Math.max(1, event.timeStamp - moveT) / 1000;
      const speed = last && gap < 0.3 ? Math.hypot(x - last.x, y - last.y) / gap : 0;
      moveT = event.timeStamp;
      feed(x, y, Math.min(speed, 3000));
    };
    const ring = (x: number, y: number) => {
      const n = Math.round(latest.current.burst);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.3;
        spawn(x + Math.cos(a) * 24, y + Math.sin(a) * 24, Math.cos(a), Math.sin(a), el.offsetWidth, el.offsetHeight, 700);
      }
    };
    const onDown = (event: PointerEvent) => {
      if (latest.current.burst <= 0 || latest.current.paused) return;
      const { x, y } = local(event);
      if (x < 0 || y < 0 || x > el.offsetWidth || y > el.offsetHeight) return;
      if (event.target instanceof Element && event.target.closest('a, button, input, textarea, select, [role="button"]')) return;
      ring(x, y);
    };
    const auto = (now: number) => {
      raf = requestAnimationFrame(auto);
      const p = latest.current;
      if (!p.autoplay || p.paused || now - moveAt < 3000) {
        autoLast = null;
        return;
      }
      const t = (now / 1000) * 2.4 * Math.max(0.1, p.autoplaySpeed);
      const x = el.offsetWidth * (0.5 + 0.36 * Math.sin(t));
      const y = el.offsetHeight * (0.5 + 0.3 * Math.sin(t * 1.31 + 1));
      const speed = autoLast ? Math.min(3000, Math.hypot(x - autoLast.x, y - autoLast.y) * 60) : 0;
      autoLast = { x, y };
      feed(x, y, speed);
    };
    api.current = {
      burst: (x, y) => ring(x ?? el.offsetWidth / 2, y ?? el.offsetHeight / 2),
      clear: () => {
        live.forEach((entry) => {
          window.clearTimeout(entry.timer);
          entry.node.remove();
        });
        live.length = 0;
      },
    };
    raf = requestAnimationFrame(auto);
    const onLeave = () => {
      if (!last) return;
      last = null;
      travelled = 0;
      const wait = Math.max(0, latest.current.lifetime) * 550;
      live.forEach((entry) => {
        if (!entry.leaving && !entry.timer) entry.timer = window.setTimeout(() => leave(entry), wait);
      });
    };

    const html = document.documentElement;
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('blur', onLeave);
    html.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('blur', onLeave);
      html.removeEventListener('pointerleave', onLeave);
      live.forEach((entry) => {
        window.clearTimeout(entry.timer);
        entry.node.remove();
      });
    };
  }, [imagesKey]);

  return (
    <>
      {children !== undefined && children !== null ? side === 'back' ? <div style={{ position: 'relative', zIndex: 11 }}>{children}</div> : children : null}
      <div
        ref={root}
        aria-hidden
        data-slot="photo-trail"
        className={cn('pointer-events-none absolute inset-0 z-10 overflow-hidden', className)}
        style={{
          ...(scope === 'page' ? { position: 'fixed', zIndex: 50 } : null),
          ...(side === 'back' && scope !== 'page' ? { zIndex: 10 } : null),
          ...(backgroundColor !== 'transparent' ? { backgroundColor } : null),
        }}
      />
    </>
  );
}
