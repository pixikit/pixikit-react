'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

export type ComparisonOptions = {
  initialPosition: number;
  orientation: 'horizontal' | 'vertical';
  enableInertia: boolean;
  dragOnHover: boolean;
  autoAnimate: boolean;
  reducedMotion: boolean;
  onPositionChange?: (position: number) => void;
  onDragStart?: () => void;
  onDragEnd?: () => void;
};

const clamp = (v: number) => (v < 0 ? 0 : v > 100 ? 100 : v);

/** Position, drag, inertia, hover follow, idle sweep and keyboard for a two-image divider. */
export function useComparison(options: ComparisonOptions) {
  const rootRef = useRef<HTMLDivElement>(null);
  const opts = useRef(options);
  const [position, setPosition] = useState(() => clamp(options.initialPosition));
  const [dragging, setDragging] = useState(false);
  const live = useRef({
    pos: clamp(options.initialPosition),
    target: null as number | null,
    rate: 8,
    vel: 0,
    drag: false,
    hover: false,
    grab: 0,
    last: 0,
    lastT: 0,
    idleAt: 0,
    sweep: 0,
    prevTs: 0,
    visible: true,
    still: false,
    raf: 0,
    kick: () => {},
  });

  useEffect(() => {
    opts.current = options;
  });

  const emit = useCallback((v: number) => {
    const s = live.current;
    if (Math.abs(v - s.pos) < 0.0005) return;
    s.pos = v;
    setPosition(v);
    opts.current.onPositionChange?.(v);
  }, []);

  useEffect(() => {
    const s = live.current;
    const root = rootRef.current;
    if (!root) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');

    const loop = (ts: number) => {
      s.raf = 0;
      const o = opts.current;
      s.still = o.reducedMotion || mq.matches;
      const dt = s.prevTs ? Math.min(0.05, (ts - s.prevTs) / 1000) : 1 / 60;
      s.prevTs = ts;
      let next = s.pos;
      let active = false;
      if (s.drag) {
        active = false;
      } else if (Math.abs(s.vel) > 0.5) {
        next = s.pos + s.vel * dt;
        s.vel *= Math.exp(-dt * 4);
        if (next <= 0 || next >= 100) {
          next = clamp(next);
          s.vel = 0;
        }
        active = true;
      } else if (s.target !== null) {
        const goal = s.target;
        next = s.still ? goal : s.pos + (goal - s.pos) * (1 - Math.exp(-dt * s.rate));
        if (Math.abs(goal - next) < 0.05) {
          next = goal;
          s.target = null;
        } else active = true;
      } else if (o.autoAnimate && !s.still && !s.hover) {
        active = true;
        if (ts - s.idleAt > 1500) {
          s.sweep += dt;
          const want = clamp(o.initialPosition + 18 * Math.sin(s.sweep * 0.9));
          next = s.pos + (want - s.pos) * (1 - Math.exp(-dt * 3));
        }
      }
      if (next !== s.pos) emit(next);
      if (active && s.visible) s.raf = requestAnimationFrame(loop);
    };

    s.kick = () => {
      if (!s.raf && s.visible) s.raf = requestAnimationFrame(loop);
    };

    const io = new IntersectionObserver(([entry]) => {
      s.visible = entry.isIntersecting;
      if (s.visible) {
        s.prevTs = 0;
        s.kick();
      } else if (s.raf) {
        cancelAnimationFrame(s.raf);
        s.raf = 0;
      }
    });
    io.observe(root);
    s.kick();
    return () => {
      io.disconnect();
      if (s.raf) cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.kick = () => {};
    };
  }, [emit]);

  const { initialPosition, autoAnimate } = options;
  useEffect(() => {
    const s = live.current;
    if (!s.drag && Math.abs(s.pos - initialPosition) > 0.01 && !autoAnimate) {
      s.target = clamp(initialPosition);
      s.rate = 8;
      s.vel = 0;
    }
    s.kick();
  }, [initialPosition, autoAnimate]);

  const fraction = (clientX: number, clientY: number) => {
    const rect = rootRef.current?.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return live.current.pos;
    return opts.current.orientation === 'vertical'
      ? ((clientY - rect.top) / rect.height) * 100
      : ((clientX - rect.left) / rect.width) * 100;
  };

  const onSliderPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const s = live.current;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // the pointer is already gone
    }
    e.currentTarget.focus({ preventScroll: true });
    s.drag = true;
    s.vel = 0;
    s.target = null;
    s.grab = fraction(e.clientX, e.clientY) - s.pos;
    s.last = s.pos;
    s.lastT = e.timeStamp;
    s.idleAt = e.timeStamp;
    setDragging(true);
    opts.current.onDragStart?.();
  };

  const onSliderPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = live.current;
    if (!s.drag) return;
    const v = clamp(fraction(e.clientX, e.clientY) - s.grab);
    const dt = (e.timeStamp - s.lastT) / 1000;
    if (dt > 0) s.vel = s.vel * 0.6 + ((v - s.last) / dt) * 0.4;
    s.last = v;
    s.lastT = e.timeStamp;
    s.idleAt = e.timeStamp;
    emit(v);
  };

  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    const s = live.current;
    if (!s.drag) return;
    s.drag = false;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    const o = opts.current;
    if (!o.enableInertia || s.still || e.timeStamp - s.lastT > 80) s.vel = 0;
    else s.vel = Math.max(-400, Math.min(400, s.vel));
    s.idleAt = e.timeStamp;
    o.onDragEnd?.();
    s.kick();
  };

  const onSliderKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const s = live.current;
    const step = e.shiftKey ? 10 : 1;
    let next: number | null = null;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = s.pos - step;
    else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = s.pos + step;
    else if (e.key === 'PageUp') next = s.pos + 10;
    else if (e.key === 'PageDown') next = s.pos - 10;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = 100;
    if (next === null) return;
    e.preventDefault();
    s.vel = 0;
    s.target = null;
    s.idleAt = e.timeStamp;
    emit(clamp(next));
    s.kick();
  };

  const onRootPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = live.current;
    if (!opts.current.dragOnHover || s.drag || e.pointerType !== 'mouse') return;
    s.hover = true;
    s.target = clamp(fraction(e.clientX, e.clientY));
    s.rate = 12;
    s.vel = 0;
    s.idleAt = e.timeStamp;
    s.kick();
  };

  const onRootPointerLeave = (e: PointerEvent<HTMLDivElement>) => {
    const s = live.current;
    if (!s.hover || s.drag) return;
    s.hover = false;
    s.target = clamp(opts.current.initialPosition);
    s.rate = 4;
    s.idleAt = e.timeStamp;
    s.kick();
  };

  return {
    rootRef,
    position,
    dragging,
    rootHandlers: { onPointerMove: onRootPointerMove, onPointerLeave: onRootPointerLeave },
    sliderHandlers: {
      onPointerDown: onSliderPointerDown,
      onPointerMove: onSliderPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onKeyDown: onSliderKeyDown,
    },
  };
}
