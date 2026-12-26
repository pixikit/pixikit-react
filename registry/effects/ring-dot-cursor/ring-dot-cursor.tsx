'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { createLoop, trackPointer } from '@/lib/pixikit/pointer-field';

export type RingDotCursorProps = {
  /** Diameter of the outer ring at rest, in pixels. */
  circleSize?: number;
  /** Diameter of the inner dot, in pixels. */
  dotSize?: number;
  /** Colour of the ring; any CSS colour. */
  circleColor?: string;
  /** Colour of the dot; any CSS colour. */
  dotColor?: string;
  /** Spring stiffness of the ring; higher follows faster. */
  circleStiffness?: number;
  /** Spring damping of the ring; higher settles with less overshoot. */
  circleDamping?: number;
  /** Spring stiffness of the dot. */
  dotStiffness?: number;
  /** Spring damping of the dot. */
  dotDamping?: number;
  /** Width of the ring line, in pixels. */
  circleBorderWidth?: number;
  className?: string;
  circleClassName?: string;
  dotClassName?: string;
  /** Shows the cursor for touch pointers as well. */
  showOnTouch?: boolean;
  zIndex?: number;
  /** Stretches the ring along its direction of travel. */
  elastic?: boolean;
  imageClassName?: string;
  /** Space between the ring and a hovered target, in pixels. */
  targetPadding?: number;
  /** CSS selectors of the elements the ring wraps around when hovered. */
  targets?: string[];
  /** One image per target, shown inside the ring while that target is hovered. */
  images?: (string | undefined)[];
  /** Scale of an image inside the ring, 0 to 1. */
  imageScale?: number;
  /** Seconds the image takes to appear. */
  imageAnimationDuration?: number;
  /** CSS mix-blend-mode of the ring and dot. */
  mixBlendMode?: string;
  /** Content drawn in the middle of the ring. */
  children?: ReactNode;
};

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const S = {
  root: 'pointer-events-none absolute inset-0 overflow-hidden',
  circle:
    'absolute top-0 left-0 box-border flex items-center justify-center overflow-hidden rounded-full border-solid opacity-0 will-change-transform transition-opacity duration-200 data-[visible=true]:opacity-100 motion-reduce:transition-none',
  dot: 'absolute top-0 left-0 rounded-full opacity-0 will-change-transform transition-opacity duration-150 data-[visible=true]:opacity-100 motion-reduce:transition-none',
  image: 'absolute inset-0 size-full object-cover opacity-0 ease-out data-[active=true]:opacity-100',
  content: 'relative z-[1] flex items-center justify-center',
};

type Spring = { p: number; v: number };

const spring = (p = 0): Spring => ({ p, v: 0 });
const step = (s: Spring, to: number, k: number, c: number, dt: number) => {
  s.v += ((to - s.p) * k - s.v * c) * dt;
  s.p += s.v * dt;
};

/** A ring and dot cursor that morphs around hovered targets. */
export function RingDotCursor({
  circleSize = 40,
  dotSize = 6,
  circleColor = 'currentColor',
  dotColor = 'currentColor',
  circleStiffness = 150,
  circleDamping = 20,
  dotStiffness = 300,
  dotDamping = 30,
  circleBorderWidth = 2,
  className,
  circleClassName,
  dotClassName,
  showOnTouch = false,
  zIndex = 9999,
  elastic = false,
  imageClassName,
  targetPadding = 0,
  targets = [],
  images = [],
  imageScale = 0.9,
  imageAnimationDuration = 0.6,
  mixBlendMode = 'normal',
  children,
}: RingDotCursorProps) {
  const root = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const imgs = useRef<(HTMLImageElement | null)[]>([]);
  const cfg = useRef({ circleSize, dotSize, circleStiffness, circleDamping, dotStiffness, dotDamping, elastic, targetPadding, targets, showOnTouch });
  useEffect(() => {
    cfg.current = { circleSize, dotSize, circleStiffness, circleDamping, dotStiffness, dotDamping, elastic, targetPadding, targets, showOnTouch };
  });

  useEffect(() => {
    const el = root.current;
    const ringEl = ring.current;
    const dotEl = dot.current;
    if (!el || !ringEl || !dotEl) return;
    const sx = spring();
    const sy = spring();
    const sw = spring();
    const sh = spring();
    const sr = spring();
    const dx = spring();
    const dy = spring();
    const aim = { x: 0, y: 0 };
    let target: Element | null = null;
    let targetIndex = -1;
    let shown = false;
    let placed = false;

    const still = calm();
    const loop = createLoop((dt) => {
      const c = cfg.current;
      const box = el.getBoundingClientRect();
      let tx = aim.x;
      let ty = aim.y;
      let tw = c.circleSize;
      let th = c.circleSize;
      let tr = c.circleSize / 2;
      if (target) {
        const r = target.getBoundingClientRect();
        tx = r.left - box.left + r.width / 2;
        ty = r.top - box.top + r.height / 2;
        tw = r.width + c.targetPadding * 2;
        th = r.height + c.targetPadding * 2;
        const raw = getComputedStyle(target).borderTopLeftRadius;
        const rad = raw.endsWith('%') ? (parseFloat(raw) / 100) * Math.min(r.width, r.height) : parseFloat(raw) || 0;
        tr = Math.min(rad + c.targetPadding, Math.min(tw, th) / 2);
      }
      const n = Math.max(1, Math.ceil(dt / (1 / 120)));
      for (let i = 0; i < n; i++) {
        const h = dt / n;
        step(sx, tx, c.circleStiffness, c.circleDamping, h);
        step(sy, ty, c.circleStiffness, c.circleDamping, h);
        step(sw, tw, c.circleStiffness, c.circleDamping, h);
        step(sh, th, c.circleStiffness, c.circleDamping, h);
        step(sr, tr, c.circleStiffness, c.circleDamping, h);
        step(dx, aim.x, c.dotStiffness, c.dotDamping, h);
        step(dy, aim.y, c.dotStiffness, c.dotDamping, h);
      }
      if (still) {
        for (const [s, to] of [[sx, tx], [sy, ty], [sw, tw], [sh, th], [sr, tr], [dx, aim.x], [dy, aim.y]] as const) {
          s.p = to;
          s.v = 0;
        }
      }
      let transform = `translate3d(${sx.p - sw.p / 2}px, ${sy.p - sh.p / 2}px, 0)`;
      if (c.elastic && !target) {
        const stretch = 1 + Math.min(Math.hypot(sx.v, sy.v) / 2200, 0.6);
        transform += ` rotate(${Math.atan2(sy.v, sx.v)}rad) scale(${stretch}, ${1 / Math.sqrt(stretch)})`;
      }
      ringEl.style.transform = transform;
      ringEl.style.width = `${Math.max(0, sw.p)}px`;
      ringEl.style.height = `${Math.max(0, sh.p)}px`;
      ringEl.style.borderRadius = `${Math.max(0, sr.p)}px`;
      dotEl.style.transform = `translate3d(${dx.p - c.dotSize / 2}px, ${dy.p - c.dotSize / 2}px, 0)`;
      const motion = Math.abs(tx - sx.p) + Math.abs(ty - sy.p) + Math.abs(tw - sw.p) + Math.abs(tr - sr.p) + Math.abs(sx.v) + Math.abs(sy.v) + Math.abs(sw.v) + Math.abs(dx.p - aim.x) + Math.abs(dy.p - aim.y);
      return shown && (motion > 0.2 || !!target);
    });

    const reveal = (on: boolean) => {
      shown = on;
      const v = String(on);
      ringEl.dataset.visible = v;
      dotEl.dataset.visible = String(on && !target);
    };
    const place = (x: number, y: number) => {
      const size = cfg.current.circleSize;
      aim.x = sx.p = dx.p = x;
      aim.y = sy.p = dy.p = y;
      sw.p = sh.p = size;
      sr.p = size / 2;
      for (const s of [sx, sy, sw, sh, sr, dx, dy]) s.v = 0;
      placed = true;
    };
    const pick = (cx: number, cy: number) => {
      const under = document.elementFromPoint(cx, cy);
      target = null;
      targetIndex = -1;
      if (!under) return;
      const list = cfg.current.targets;
      for (let i = 0; i < list.length; i++) {
        const hit = under.closest(list[i]);
        if (hit) {
          target = hit;
          targetIndex = i;
          return;
        }
      }
    };
    const apply = () => {
      dotEl.dataset.visible = String(shown && !target);
      imgs.current.forEach((img, i) => {
        if (img) img.dataset.active = String(i === targetIndex);
      });
    };

    const stop = trackPointer(el, 'container', {
      enter: (p) => {
        if (p.touch && !cfg.current.showOnTouch) return;
        if (!placed) place(p.x, p.y);
        reveal(true);
      },
      move: (p) => {
        if (p.touch && !cfg.current.showOnTouch) return;
        aim.x = p.x;
        aim.y = p.y;
        if (!placed) place(p.x, p.y);
        if (!shown) reveal(true);
        pick(p.cx, p.cy);
        apply();
        loop.wake();
      },
      leave: () => {
        reveal(false);
        target = null;
        targetIndex = -1;
        apply();
      },
    });
    return () => {
      loop.stop();
      stop();
    };
  }, []);

  return (
    <div ref={root} aria-hidden data-slot="ring-dot-cursor" className={cn(S.root, className)} style={{ zIndex, mixBlendMode: mixBlendMode as CSSProperties['mixBlendMode'] }}>
      <div
        ref={ring}
        data-slot="ring-dot-cursor-circle"
        className={cn(S.circle, circleClassName)}
        style={{ width: circleSize, height: circleSize, borderWidth: circleBorderWidth, borderColor: circleColor }}
      >
        {images.map((src, i) =>
          src ? (
            <img
              key={i}
              ref={(node) => {
                imgs.current[i] = node;
              }}
              src={src}
              alt=""
              data-active="false"
              className={cn(S.image, imageClassName)}
              style={{ transitionProperty: 'opacity, transform', transitionDuration: `${imageAnimationDuration}s`, transform: `scale(${imageScale})` }}
            />
          ) : null,
        )}
        {children ? <span className={S.content}>{children}</span> : null}
      </div>
      <div
        ref={dot}
        data-slot="ring-dot-cursor-dot"
        className={cn(S.dot, dotClassName)}
        style={{ width: dotSize, height: dotSize, backgroundColor: dotColor }}
      />
    </div>
  );
}
