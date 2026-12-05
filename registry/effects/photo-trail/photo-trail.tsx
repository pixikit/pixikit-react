'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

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
};

const MAX_LIVE = 40;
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
}: PhotoTrailProps) {
  const root = useRef<HTMLDivElement>(null);
  const imagesKey = items.join('\n');
  const latest = useRef({ size, aspectRatio, radius, threshold, lifetime, appearScale, zoom, flash, exitScale, drift, rotation, sizeVariance, alignToMotion, stack, tilt });
  useEffect(() => {
    latest.current = { size, aspectRatio, radius, threshold, lifetime, appearScale, zoom, flash, exitScale, drift, rotation, sizeVariance, alignToMotion, stack, tilt };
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

    const leave = (entry: Live) => {
      if (entry.leaving) return;
      entry.leaving = true;
      window.clearTimeout(entry.timer);
      const p = latest.current;
      const fly = p.drift * 160;
      const out = entry.node.animate(
        [
          { transform: `${entry.base} scale(1)`, opacity: 1 },
          { transform: `translate3d(${(entry.dx * fly).toFixed(1)}px, ${(entry.dy * fly).toFixed(1)}px, 0) ${entry.base} scale(${p.exitScale})`, opacity: 0 },
        ],
        { duration: Math.max(120, p.lifetime * 450), easing: 'cubic-bezier(0.4, 0, 0.7, 0.2)', fill: 'both' },
      );
      out.onfinish = () => {
        entry.node.remove();
        const at = live.indexOf(entry);
        if (at >= 0) live.splice(at, 1);
      };
    };

    const spawn = (x: number, y: number, dx: number, dy: number, w: number, h: number) => {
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
        zIndex: String(++layer),
      });
      let inner: HTMLElement = node;
      if (sources.length) {
        const img = document.createElement('img');
        img.src = sources[index % sources.length];
        img.alt = '';
        img.draggable = false;
        Object.assign(img.style, { width: '100%', height: '100%', objectFit: 'cover', display: 'block' });
        node.appendChild(img);
        inner = img;
      } else {
        const hue = (index * 47) % 360;
        node.style.background = `linear-gradient(135deg, hsl(${hue} 80% 72%), hsl(${(hue + 50) % 360} 75% 58%))`;
      }
      index += 1;

      const turn = (p.alignToMotion ? (Math.atan2(dy, dx) * 180) / Math.PI + 90 : 0) + (Math.random() - 0.5) * 2 * p.rotation;
      const lean = p.tilt ? `perspective(900px) rotateY(${((x / w - 0.5) * 2 * p.tilt).toFixed(1)}deg) rotateX(${(-(y / h - 0.5) * 2 * p.tilt).toFixed(1)}deg) ` : '';
      const base = `${lean}rotate(${turn.toFixed(1)}deg)`;
      const animated = p.appearScale !== 1 || p.flash > 0;
      node.animate(
        [
          { transform: `${base} scale(${p.appearScale})`, opacity: p.appearScale < 1 ? 0 : 1, filter: `brightness(${1 + p.flash * 2.5})` },
          { transform: `${base} scale(1)`, opacity: 1, filter: 'brightness(1)' },
        ],
        { duration: animated ? 320 : 1, easing: EASE, fill: 'both' },
      );
      if (p.zoom !== 1 && inner !== node) inner.animate([{ transform: `scale(${p.zoom})` }, { transform: 'scale(1)' }], { duration: 700, easing: EASE, fill: 'both' });

      const entry: Live = { node, base, dx, dy, timer: 0, leaving: false };
      live.push(entry);
      const pile = Math.round(p.stack);
      if (pile > 0) {
        const staying = live.filter((item) => !item.leaving);
        staying.slice(0, Math.max(0, staying.length - pile)).forEach(leave);
      } else entry.timer = window.setTimeout(() => leave(entry), Math.max(0, p.lifetime) * 550);
      if (live.length > MAX_LIVE) leave(live[0]);
    };

    const onMove = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      const k = box.width / (el.offsetWidth || 1) || 1;
      const x = (event.clientX - box.left) / k;
      const y = (event.clientY - box.top) / k;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (x < 0 || y < 0 || x > w || y > h) return onLeave();
      if (last) {
        const dx = x - last.x;
        const dy = y - last.y;
        const d = Math.hypot(dx, dy);
        travelled += d;
        if (travelled >= Math.max(latest.current.threshold, 8) && d > 0) {
          travelled = 0;
          spawn(x, y, dx / d, dy / d, w, h);
        }
      }
      last = { x, y };
    };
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
    window.addEventListener('blur', onLeave);
    html.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('blur', onLeave);
      html.removeEventListener('pointerleave', onLeave);
      live.forEach((entry) => {
        window.clearTimeout(entry.timer);
        entry.node.remove();
      });
    };
  }, [imagesKey]);

  return (
    <div
      ref={root}
      aria-hidden
      data-slot="photo-trail"
      className={cn('pointer-events-none absolute inset-0 z-10 overflow-hidden', className)}
      style={scope === 'page' ? { position: 'fixed', zIndex: 50 } : undefined}
    />
  );
}
