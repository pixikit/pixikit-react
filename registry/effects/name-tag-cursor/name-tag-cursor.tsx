'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { createLoop, reducedMotion, trackPointer } from '@/lib/pixikit/pointer-field';

export type SpringOptions = {
  stiffness?: number;
  damping?: number;
  mass?: number;
};

export type NameTagCursorProps = {
  /** The name on the tag. */
  name?: string;
  /** Replaces the arrow; a function receives the colour. */
  arrow?: ReactNode | ((color: string) => ReactNode);
  /** Replaces the whole tag, name and all. */
  label?: ReactNode;
  /** Colour of the arrow and the tag; any CSS colour. */
  color?: string;
  /** Colour of the text on the tag. */
  textColor?: string;
  /** Size of the arrow, in pixels. */
  size?: number;
  /** Rest angle of the arrow, in degrees. */
  tilt?: number;
  /** Turns the arrow to point the way the pointer is moving. */
  directionAwareTilt?: boolean;
  /** Degrees the tag leans with horizontal speed. */
  labelTiltStrength?: number;
  /** When the cursor shows: `always` once the pointer is over, `hover` while it is over, `press` only while pressed. */
  trigger?: 'always' | 'hover' | 'press';
  /** Shows the name tag next to the arrow. */
  showLabel?: boolean;
  /** Hides the system pointer over the surface. */
  hideNativeCursor?: boolean;
  /** Fills the viewport so the cursor follows everywhere. */
  fullScreen?: boolean;
  /** How stiff the arrow's spring is; higher follows faster. */
  stiffness?: number;
  /** How quickly the arrow settles; higher overshoots less. */
  damping?: number;
  /** Weight of the arrow; higher is lazier. */
  mass?: number;
  /** How stiff the tag's spring is. */
  labelStiffness?: number;
  /** How quickly the tag settles. */
  labelDamping?: number;
  /** Weight of the tag. */
  labelMass?: number;
  /** Replaces the three arrow spring values at once. */
  spring?: SpringOptions;
  /** Replaces the three tag spring values at once. */
  labelSpring?: SpringOptions;
  /** Pixels from the pointer to the arrow tip. */
  offset?: { x?: number; y?: number };
  /** Pixels from the pointer to the tag; follows the size when left out. */
  labelOffset?: { x?: number; y?: number };
  /** Scale of the arrow while the pointer is pressed. */
  pressScale?: number;
  /** Class names for the parts. */
  classNames?: { root?: string; cursor?: string; arrow?: string; label?: string; labelText?: string };
  /** Skips touch pointers. */
  hideOnTouch?: boolean;
  /** Stacking order of the cursor. */
  zIndex?: number;
};

const S = {
  root: 'pointer-events-none absolute inset-0 overflow-hidden data-[full=true]:fixed',
  cursor: 'absolute top-0 left-0 opacity-0 will-change-transform transition-opacity duration-150 data-[visible=true]:opacity-100',
  arrow: 'absolute top-0 left-0 block origin-top-left will-change-transform',
  label: 'absolute top-0 left-0 origin-top-left whitespace-nowrap opacity-0 will-change-transform transition-opacity duration-150 data-[visible=true]:opacity-100',
  labelText: 'inline-block rounded-full px-3 py-1 text-sm leading-tight font-medium',
};

type Spring = { p: number; v: number };

const HIDE_ID = 'name-tag-cursor-hide';

const hideCursor = (el: HTMLElement) => {
  if (!document.getElementById(HIDE_ID)) {
    const style = document.createElement('style');
    style.id = HIDE_ID;
    style.textContent = '[data-name-tag-host], [data-name-tag-host] * { cursor: none !important; }';
    document.head.appendChild(style);
  }
  el.setAttribute('data-name-tag-host', '');
  return () => el.removeAttribute('data-name-tag-host');
};

const step = (s: Spring, to: number, k: number, c: number, m: number, dt: number) => {
  s.v += (((to - s.p) * k - s.v * c) / m) * dt;
  s.p += s.v * dt;
};

/** A custom pointer that follows on springs, turns with the motion and carries a name tag. */
export function NameTagCursor({
  name = 'Sophie',
  arrow,
  label,
  color = '#F39C2A',
  textColor = '#ffffff',
  size = 28,
  tilt = -14,
  directionAwareTilt = true,
  labelTiltStrength = 8,
  trigger = 'hover',
  showLabel = true,
  hideNativeCursor = true,
  fullScreen = false,
  stiffness = 380,
  damping = 32,
  mass = 0.6,
  labelStiffness = 220,
  labelDamping = 26,
  labelMass = 0.7,
  spring,
  labelSpring,
  offset,
  labelOffset,
  pressScale = 0.92,
  classNames,
  hideOnTouch = true,
  zIndex = 50,
}: NameTagCursorProps) {
  const root = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const arrowEl = useRef<HTMLSpanElement>(null);
  const labelEl = useRef<HTMLDivElement>(null);
  const cfg = useRef({ size, tilt, directionAwareTilt, labelTiltStrength, trigger, showLabel, hideNativeCursor, stiffness, damping, mass, labelStiffness, labelDamping, labelMass, spring, labelSpring, offset, labelOffset, pressScale, hideOnTouch });
  const sync = useRef(() => {});
  useEffect(() => {
    cfg.current = { size, tilt, directionAwareTilt, labelTiltStrength, trigger, showLabel, hideNativeCursor, stiffness, damping, mass, labelStiffness, labelDamping, labelMass, spring, labelSpring, offset, labelOffset, pressScale, hideOnTouch };
    sync.current();
  });

  useEffect(() => {
    const el = root.current;
    const curEl = cursor.current;
    const arrEl = arrowEl.current;
    const lblEl = labelEl.current;
    if (!el || !curEl || !arrEl || !lblEl) return;
    const still = reducedMotion();
    const scope = fullScreen ? 'page' : 'container';
    const sx = { p: 0, v: 0 };
    const sy = { p: 0, v: 0 };
    const lx = { p: 0, v: 0 };
    const ly = { p: 0, v: 0 };
    const rot = { p: 0, v: 0 };
    const lrot = { p: 0, v: 0 };
    const press = { p: 1, v: 0 };
    const aim = { x: 0, y: 0 };
    let heading = 0;
    let inside = false;
    let pressed = false;
    let placed = false;

    const visible = () => {
      const t = cfg.current.trigger;
      return inside && (t !== 'press' || pressed);
    };

    const loop = createLoop((dt) => {
      const c = cfg.current;
      const a = { k: c.spring?.stiffness ?? c.stiffness, c: c.spring?.damping ?? c.damping, m: Math.max(0.05, c.spring?.mass ?? c.mass) };
      const b = { k: c.labelSpring?.stiffness ?? c.labelStiffness, c: c.labelSpring?.damping ?? c.labelDamping, m: Math.max(0.05, c.labelSpring?.mass ?? c.labelMass) };
      const ox = c.offset?.x ?? 0;
      const oy = c.offset?.y ?? 0;
      const lox = c.labelOffset?.x ?? c.size * 0.9;
      const loy = c.labelOffset?.y ?? c.size * 0.2 + 6;
      const speed = Math.hypot(sx.v, sy.v);
      if (c.directionAwareTilt && !still) {
        if (speed > 80) {
          const want = (Math.atan2(sy.v, sx.v) * 180) / Math.PI + 135;
          heading = want - 360 * Math.round((want - heading) / 360);
        } else heading = 360 * Math.round(heading / 360);
      }
      const rotTo = still ? 0 : c.tilt + (c.directionAwareTilt ? heading : 0);
      const lrotTo = still ? 0 : Math.max(-1, Math.min(1, lx.v / 700)) * c.labelTiltStrength;
      const n = Math.max(1, Math.ceil(dt / (1 / 120)));
      for (let i = 0; i < n; i++) {
        const h = dt / n;
        if (still) {
          sx.p = aim.x;
          sy.p = aim.y;
          lx.p = aim.x;
          ly.p = aim.y;
          sx.v = sy.v = lx.v = ly.v = 0;
        } else {
          step(sx, aim.x, a.k, a.c, a.m, h);
          step(sy, aim.y, a.k, a.c, a.m, h);
          step(lx, aim.x, b.k, b.c, b.m, h);
          step(ly, aim.y, b.k, b.c, b.m, h);
        }
        step(rot, rotTo, 260, 24, 1, h);
        step(lrot, lrotTo, 220, 20, 1, h);
        step(press, pressed ? c.pressScale : 1, 500, 30, 1, h);
      }
      arrEl.style.transform = `translate3d(${sx.p + ox}px, ${sy.p + oy}px, 0) rotate(${rot.p}deg) scale(${press.p})`;
      lblEl.style.transform = `translate3d(${lx.p + lox}px, ${ly.p + loy}px, 0) rotate(${lrot.p}deg)`;
      const motion = Math.abs(aim.x - sx.p) + Math.abs(aim.y - sy.p) + Math.abs(aim.x - lx.p) + Math.abs(aim.y - ly.p) + Math.abs(sx.v) + Math.abs(sy.v) + Math.abs(lx.v) + Math.abs(rotTo - rot.p) + Math.abs(lrotTo - lrot.p) + Math.abs(press.p - (pressed ? c.pressScale : 1)) * 100;
      return inside && motion > 0.15;
    });

    const apply = () => {
      const v = String(visible());
      curEl.dataset.visible = v;
      lblEl.dataset.visible = String(visible());
    };
    const place = (x: number, y: number) => {
      aim.x = sx.p = lx.p = x;
      aim.y = sy.p = ly.p = y;
      sx.v = sy.v = lx.v = ly.v = 0;
      placed = true;
    };
    sync.current = apply;
    const skip = (touch: boolean) => touch && cfg.current.hideOnTouch;

    const stop = trackPointer(el, scope, {
      enter: (p) => {
        if (skip(p.touch)) return;
        inside = true;
        if (!placed) place(p.x, p.y);
        apply();
      },
      move: (p) => {
        if (skip(p.touch)) return;
        aim.x = p.x;
        aim.y = p.y;
        if (!placed) place(p.x, p.y);
        loop.wake();
      },
      down: (p) => {
        if (skip(p.touch)) return;
        pressed = true;
        apply();
        loop.wake();
      },
      up: () => {
        pressed = false;
        apply();
        loop.wake();
      },
      leave: () => {
        inside = false;
        pressed = false;
        apply();
      },
    });
    return () => {
      loop.stop();
      stop();
    };
  }, [fullScreen]);

  useEffect(() => {
    const host = fullScreen ? document.body : root.current?.parentElement;
    if (!host || !hideNativeCursor) return;
    return hideCursor(host);
  }, [hideNativeCursor, fullScreen]);

  const arrowNode = typeof arrow === 'function' ? arrow(color) : arrow;
  return (
    <div ref={root} aria-hidden data-slot="name-tag-cursor" data-full={fullScreen} className={cn(S.root, classNames?.root)} style={{ zIndex }}>
      <div ref={cursor} className={cn(S.cursor, classNames?.cursor)} data-visible="false">
        <span ref={arrowEl} className={cn(S.arrow, classNames?.arrow)} style={{ width: size, height: size }}>
          {arrowNode ?? (
            <svg viewBox="0 0 24 24" width={size} height={size} style={{ display: 'block', filter: 'drop-shadow(0 1px 1.5px rgb(0 0 0 / 0.3))' }}>
              <path d="M3 2.2v17.4l4.7-4.2 3 6.6 3.1-1.4-3-6.5h6.5z" fill={color} stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
            </svg>
          )}
        </span>
        <div ref={labelEl} data-visible="false" className={cn(S.label, classNames?.label)} style={{ display: showLabel ? undefined : 'none' }}>
          {label ?? (
            <span className={cn(S.labelText, classNames?.labelText)} style={{ backgroundColor: color, color: textColor }}>
              {name}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
