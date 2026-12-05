'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import './magnetic-pull.css';

export type MagneticPullProps = {
  /** What gets pulled toward the pointer. */
  children?: ReactNode;
  /** Distance in pixels around the element where the pointer starts to pull it. */
  padding?: number;
  /** How far it follows the pointer: the offset is divided by this, so 1 follows the pointer and higher values move less. */
  magnetStrength?: number;
  /** With several magnets in range, only the nearest exclusive one is pulled; turn it off to let a group lean together. */
  exclusive?: boolean;
  /** Limits the movement to one axis. */
  axis?: 'both' | 'x' | 'y';
  /** Caps how far it can move from its resting place, in pixels. */
  maxOffset?: number;
  /** Maximum 3D tilt toward the pointer, in degrees. */
  tilt?: number;
  /** Scale of the element while the pointer pulls it. */
  scale?: number;
  /** Spring stiffness: higher reacts faster. */
  stiffness?: number;
  /** Spring damping: lower lets it overshoot and wobble back. */
  damping?: number;
  /** Spring mass: higher feels heavier. */
  mass?: number;
  /** Turns the pull off and lets the element spring back to rest. */
  disabled?: boolean;
  /** Called when the pointer enters or leaves the magnetic area. */
  onActiveChange?: (active: boolean) => void;
  /** Class for the outer wrapper, which stays in place. */
  wrapperClassName?: string;
  /** Class for the inner element that moves. */
  innerClassName?: string;
  style?: CSSProperties;
};

type Instance = {
  wrap: HTMLElement;
  options: () => { padding: number; exclusive: boolean; disabled: boolean };
  pull: (x: number, y: number, k: number, half: { w: number; h: number }) => void;
  release: () => void;
};

const instances = new Set<Instance>();

function onPointer(event: PointerEvent) {
  let nearest: Instance | null = null;
  let best = Infinity;
  const hits: { item: Instance; x: number; y: number; k: number; w: number; h: number; exclusive: boolean }[] = [];
  instances.forEach((item) => {
    const { padding, exclusive, disabled } = item.options();
    const box = item.wrap.getBoundingClientRect();
    const k = box.width / (item.wrap.offsetWidth || 1) || 1;
    const x = event.clientX - (box.left + box.width / 2);
    const y = event.clientY - (box.top + box.height / 2);
    const within = !disabled && Math.abs(x) < box.width / 2 + padding * k && Math.abs(y) < box.height / 2 + padding * k;
    if (!within) return item.release();
    hits.push({ item, x: x / k, y: y / k, k, w: box.width / k / 2 + padding, h: box.height / k / 2 + padding, exclusive });
    const d = Math.hypot(x, y);
    if (exclusive && d < best) {
      best = d;
      nearest = item;
    }
  });
  hits.forEach((hit) => {
    if (hit.exclusive && hit.item !== nearest) hit.item.release();
    else hit.item.pull(hit.x, hit.y, hit.k, { w: hit.w, h: hit.h });
  });
}

const releaseAll = () => instances.forEach((item) => item.release());

function register(item: Instance) {
  if (!instances.size) {
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('blur', releaseAll);
    document.documentElement.addEventListener('pointerleave', releaseAll);
  }
  instances.add(item);
  return () => {
    instances.delete(item);
    if (instances.size) return;
    window.removeEventListener('pointermove', onPointer);
    window.removeEventListener('blur', releaseAll);
    document.documentElement.removeEventListener('pointerleave', releaseAll);
  };
}

/** Pulls its child toward the pointer on a spring when the pointer comes close, and lets it spring back. */
export function MagneticPull({
  children,
  padding = 100,
  magnetStrength = 2,
  exclusive = true,
  axis = 'both',
  maxOffset,
  tilt = 0,
  scale = 1,
  stiffness = 170,
  damping = 16,
  mass = 1,
  disabled = false,
  onActiveChange,
  wrapperClassName,
  innerClassName,
  style,
}: MagneticPullProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const latest = useRef({ padding, magnetStrength, exclusive, axis, maxOffset, tilt, scale, stiffness, damping, mass, disabled, onActiveChange });
  useEffect(() => {
    latest.current = { padding, magnetStrength, exclusive, axis, maxOffset, tilt, scale, stiffness, damping, mass, disabled, onActiveChange };
  });

  useEffect(() => {
    const el = wrap.current;
    const child = inner.current;
    if (!el || !child) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // x, y offset, two tilt angles and scale, each on the same spring
    const at = [0, 0, 0, 0, 1];
    const to = [0, 0, 0, 0, 1];
    const speed = [0, 0, 0, 0, 0];
    let active = false;
    let frame = 0;
    let last = 0;

    const tick = (now: number) => {
      frame = 0;
      const p = latest.current;
      const dt = Math.min((now - last) / 1000, 0.032);
      last = now;
      let energy = 0;
      for (let step = 0; step < 4; step++) {
        for (let i = 0; i < 5; i++) {
          const unit = i === 4 ? 100 : 1;
          const force = (to[i] - at[i]) * p.stiffness - speed[i] * p.damping;
          speed[i] += (force / Math.max(0.05, p.mass)) * (dt / 4);
          at[i] += speed[i] * (dt / 4);
          energy += (Math.abs(to[i] - at[i]) + Math.abs(speed[i]) * 0.02) * unit;
        }
      }
      if (energy < 0.02) for (let i = 0; i < 5; i++) at[i] = to[i];
      const flat = !at[2] && !at[3];
      child.style.transform = `${flat ? '' : 'perspective(600px) '}translate3d(${at[0].toFixed(2)}px, ${at[1].toFixed(2)}px, 0)${flat ? '' : ` rotateX(${at[2].toFixed(2)}deg) rotateY(${at[3].toFixed(2)}deg)`} scale(${at[4].toFixed(4)})`;
      if (energy >= 0.02) frame = requestAnimationFrame(tick);
      else if (!active) child.style.transform = '';
    };
    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const setActive = (next: boolean) => {
      if (active === next) return;
      active = next;
      el.toggleAttribute('data-magnet-active', next);
      latest.current.onActiveChange?.(next);
    };

    const unregister = register({
      wrap: el,
      options: () => ({ padding: latest.current.padding, exclusive: latest.current.exclusive, disabled: latest.current.disabled || still }),
      pull: (x, y, _k, half) => {
        const p = latest.current;
        let dx = p.axis === 'y' ? 0 : x / Math.max(0.1, p.magnetStrength);
        let dy = p.axis === 'x' ? 0 : y / Math.max(0.1, p.magnetStrength);
        const d = Math.hypot(dx, dy);
        if (p.maxOffset !== undefined && d > p.maxOffset) {
          dx *= p.maxOffset / d;
          dy *= p.maxOffset / d;
        }
        to[0] = dx;
        to[1] = dy;
        to[2] = p.axis === 'x' ? 0 : -(y / half.h) * p.tilt;
        to[3] = p.axis === 'y' ? 0 : (x / half.w) * p.tilt;
        to[4] = p.scale;
        setActive(true);
        wake();
      },
      release: () => {
        if (!active) return;
        to[0] = to[1] = to[2] = to[3] = 0;
        to[4] = 1;
        setActive(false);
        wake();
      },
    });

    return () => {
      unregister();
      cancelAnimationFrame(frame);
      child.style.transform = '';
      el.removeAttribute('data-magnet-active');
    };
  }, []);

  return (
    <div ref={wrap} data-slot="magnetic-pull" className={['pk-magnetic-pull', wrapperClassName].filter(Boolean).join(' ')} style={style}>
      <div ref={inner} className={['pk-magnetic-pull__inner', innerClassName].filter(Boolean).join(' ')}>
        {children}
      </div>
    </div>
  );
}
