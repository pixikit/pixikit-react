'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type RingTextProps = {
  /** The text laid out around the ring; end it with a separator for a seamless loop. */
  text?: string;
  /** Seconds for one full turn; 0 keeps the ring still until it is dragged. */
  spinDuration?: number;
  /** What happens while the pointer is over the ring; goBonkers also shrinks it a little. */
  onHover?: 'slowDown' | 'speedUp' | 'pause' | 'goBonkers';
  /** Which way the ring turns. */
  direction?: 'clockwise' | 'counterclockwise';
  /** Let people grab the ring and fling it; it coasts, then eases back to its cruise speed. */
  draggable?: boolean;
  /** How far the ring tilts in 3D toward the pointer, in degrees; 0 turns it off. */
  hoverTilt?: number;
  /** Lean the ring back in perspective, in degrees, so it orbits the centre like a planet ring. */
  tilt?: number;
  /** The diameter of the ring, in pixels. */
  size?: number;
  /** The size of the letters, in pixels. */
  fontSize?: number;
  /** The weight of the letters. */
  fontWeight?: number;
  /** Extra space between letters, in em; applies when fill is off. */
  letterSpacing?: number;
  /** The colour of the letters and centre content; empty follows the surrounding text. */
  color?: string;
  /** Where the first letter sits, in degrees clockwise from the top. */
  startAngle?: number;
  /** Spread the letters evenly around the whole ring; off keeps natural spacing and leaves a gap. */
  fill?: boolean;
  /** How many times the text repeats around the ring. */
  repeat?: number;
  /** Draw a thin circle just inside the letters. */
  ring?: boolean;
  /** The colour of the inner circle; empty matches the letters. */
  ringColor?: string;
  /** Content shown in the middle of the ring; it tilts with the ring. */
  children?: ReactNode;
  className?: string;
};

const cls = {
  root: 'relative inline-block shrink-0 select-none [perspective:800px]',
  sr: 'absolute size-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)]',
  tilt: 'absolute inset-0 [transform-style:preserve-3d]',
  spin: 'absolute inset-0 will-change-transform',
  letter: 'absolute left-1/2 top-1/2 inline-block whitespace-pre leading-none',
  circle: 'absolute rounded-full border border-solid opacity-50',
  centre: 'absolute inset-0 flex items-center justify-center',
};

const QUERY = '(prefers-reduced-motion: reduce)';
const HOVER = { slowDown: 0.5, speedUp: 4, pause: 0, goBonkers: 20 };

/** Text set around a ring that spins, reacts to hover and can be flung. */
export function RingText({
  text = '',
  spinDuration = 20,
  onHover = 'speedUp',
  direction = 'clockwise',
  draggable = false,
  hoverTilt = 0,
  tilt = 0,
  size = 200,
  fontSize = 24,
  fontWeight = 900,
  letterSpacing = 0,
  color = '',
  startAngle = 0,
  fill = true,
  repeat = 1,
  ring = false,
  ringColor = '',
  children,
  className,
}: RingTextProps) {
  const root = useRef<HTMLDivElement>(null);
  const lean = useRef<HTMLDivElement>(null);
  const spinner = useRef<HTMLDivElement>(null);
  const copies = Math.max(1, Math.round(repeat));
  const letters = Array.from({ length: copies }, () => Array.from(text));
  const radius = size / 2 - fontSize / 2;

  // Each letter is turned to its angle and pushed out to the ring.
  useEffect(() => {
    const box = spinner.current;
    if (!box) return;
    let live = true;
    const place = () => {
      if (!live) return;
      const spans = Array.from(box.querySelectorAll<HTMLElement>('[data-letter]'));
      const total = spans.length;
      const perCopy = total / copies;
      let angle = startAngle;
      spans.forEach((span, i) => {
        let at: number;
        if (fill) at = startAngle + (360 / total) * i;
        else {
          if (i % perCopy === 0) angle = startAngle + (360 / copies) * (i / perCopy);
          const arc = ((span.offsetWidth + letterSpacing * fontSize) / Math.max(1, radius)) * (180 / Math.PI);
          at = angle + arc / 2;
          angle += arc;
        }
        span.style.transform = `translate(-50%, -50%) rotate(${at.toFixed(3)}deg) translateY(${-radius}px)`;
      });
    };
    place();
    document.fonts?.ready.then(place);
    return () => {
      live = false;
    };
  }, [text, copies, startAngle, fill, letterSpacing, fontSize, fontWeight, radius]);

  useEffect(() => {
    const box = root.current;
    const plate = lean.current;
    const wheel = spinner.current;
    if (!box || !plate || !wheel) return;
    const still = window.matchMedia(QUERY).matches;
    const way = direction === 'counterclockwise' ? -1 : 1;
    const cruise = still || spinDuration <= 0 ? 0 : (360 / spinDuration) * way;
    let angle = 0;
    let velocity = cruise;
    let scale = 1;
    let hovered = false;
    let dragging = false;
    let grip = 0;
    let gripTime = 0;
    let tiltX = 0;
    let tiltY = 0;
    let goalX = 0;
    let goalY = 0;
    let visible = false;
    let frame = 0;
    let last = 0;

    const centre = () => {
      const rect = box.getBoundingClientRect();
      return [rect.left + rect.width / 2, rect.top + rect.height / 2, rect.width / 2];
    };
    const draw = () => {
      wheel.style.transform = `rotate(${angle.toFixed(2)}deg)`;
      plate.style.transform = `rotateX(${(tilt + tiltX).toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
    };
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const goal = hovered && !dragging ? cruise * HOVER[onHover] : cruise;
      if (!dragging) {
        velocity += (goal - velocity) * (1 - Math.exp(-dt * 3));
        angle += velocity * dt;
      }
      scale += ((hovered && onHover === 'goBonkers' ? 0.8 : 1) - scale) * (1 - Math.exp(-dt * 8));
      tiltX += (goalX - tiltX) * (1 - Math.exp(-dt * 8));
      tiltY += (goalY - tiltY) * (1 - Math.exp(-dt * 8));
      draw();
      const resting =
        !dragging && Math.abs(velocity) < 0.01 && Math.abs(goal) < 0.01 && Math.abs(goalX - tiltX) < 0.01 && Math.abs(goalY - tiltY) < 0.01 && Math.abs(scale - (hovered && onHover === 'goBonkers' ? 0.8 : 1)) < 0.001;
      frame = visible && !resting ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (frame || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const pointerAngle = (event: PointerEvent) => {
      const [cx, cy] = centre();
      return (Math.atan2(event.clientY - cy, event.clientX - cx) * 180) / Math.PI;
    };

    const onEnter = () => {
      hovered = true;
      wake();
    };
    const onLeave = () => {
      hovered = false;
      goalX = 0;
      goalY = 0;
      wake();
    };
    const onMove = (event: PointerEvent) => {
      if (hoverTilt && !still) {
        const [cx, cy, half] = centre();
        goalY = Math.max(-1, Math.min(1, (event.clientX - cx) / half)) * hoverTilt;
        goalX = -Math.max(-1, Math.min(1, (event.clientY - cy) / half)) * hoverTilt;
      }
      if (dragging) {
        const now = performance.now();
        const at = pointerAngle(event);
        let delta = at - grip;
        if (delta > 180) delta -= 360;
        if (delta < -180) delta += 360;
        angle += delta;
        const dt = Math.max(1, now - gripTime) / 1000;
        velocity = velocity * 0.6 + (delta / dt) * 0.4;
        grip = at;
        gripTime = now;
      }
      wake();
    };
    const onDown = (event: PointerEvent) => {
      if (!draggable) return;
      dragging = true;
      grip = pointerAngle(event);
      gripTime = performance.now();
      velocity = 0;
      box.setPointerCapture(event.pointerId);
      wake();
    };
    const onUp = () => {
      dragging = false;
      wake();
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    io.observe(box);
    draw();
    box.addEventListener('pointerenter', onEnter);
    box.addEventListener('pointerleave', onLeave);
    box.addEventListener('pointermove', onMove);
    box.addEventListener('pointerdown', onDown);
    box.addEventListener('pointerup', onUp);
    box.addEventListener('pointercancel', onUp);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      box.removeEventListener('pointerenter', onEnter);
      box.removeEventListener('pointerleave', onLeave);
      box.removeEventListener('pointermove', onMove);
      box.removeEventListener('pointerdown', onDown);
      box.removeEventListener('pointerup', onUp);
      box.removeEventListener('pointercancel', onUp);
    };
  }, [spinDuration, onHover, direction, draggable, hoverTilt, tilt]);

  const gap = fontSize + 6;

  return (
    <div
      ref={root}
      data-slot="ring-text"
      className={cn(cls.root, className)}
      style={{
        width: size,
        height: size,
        color: color || undefined,
        cursor: draggable ? 'grab' : undefined,
        touchAction: draggable ? 'none' : undefined,
      }}
    >
      <span className={cls.sr}>{text}</span>
      <div ref={lean} className={cls.tilt}>
        <div ref={spinner} aria-hidden="true" className={cls.spin} style={{ fontSize, fontWeight }}>
          {letters.map((copy, c) =>
            copy.map((char, i) => (
              <span key={`${c}:${i}`} data-letter="" className={cls.letter}>
                {char}
              </span>
            )),
          )}
          {ring && (
            <span className={cls.circle} style={{ inset: gap, borderColor: ringColor || 'currentColor' }} />
          )}
        </div>
        {children != null && <div className={cls.centre}>{children}</div>}
      </div>
    </div>
  );
}
