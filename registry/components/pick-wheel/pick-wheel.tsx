'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';

export type PickWheelProps = {
  /** Labels rendered as the wheel options. */
  items?: string[];
  /** Index of the option selected on mount. */
  defaultSelected?: number;
  /** Called whenever the wheel settles on a new option. */
  onChange?: (index: number, item: string) => void;
  /** Resting color of the option labels. */
  textColor?: string;
  /** Color an option blends toward as it reaches the middle of the wheel. */
  activeColor?: string;
  /** Edge of the container the wheel curves around. */
  side?: 'left' | 'right';
  /** Font size of the option labels in rem. */
  fontSize?: number;
  /** Vertical distance between options as a multiple of the font size. */
  spacing?: number;
  /** Depth of the circular curve; 0 flattens the wheel into a straight list. */
  curve?: number;
  /** Angle in degrees between neighboring options; higher values curl the wheel tighter. */
  tilt?: number;
  /** Blur in pixels added per step away from the middle. */
  blur?: number;
  /** Opacity lost per step away from the middle. */
  fade?: number;
  /** Opacity floor for the furthest options. */
  minOpacity?: number;
  /** Easing time constant in milliseconds; higher values feel heavier. */
  smoothing?: number;
  /** Padding in pixels between the anchored edge and the centered option. */
  inset?: number;
  /** Wrap around infinitely instead of stopping at the first and last option. */
  loop?: boolean;
  /** Allow dragging the wheel with a pointer, in addition to scroll and arrow keys. */
  draggable?: boolean;
  /** URL of a short tick sound played when the selection changes; empty disables it. */
  soundUrl?: string;
  /** Playback volume of the tick sound. */
  soundVolume?: number;
  className?: string;
};

const DEFAULT_ITEMS = ['Ambient', 'House', 'Techno', 'Jazz', 'Lo-Fi', 'Synthwave', 'Trance', 'Funk', 'Disco', 'Hip-Hop', 'Chillwave', 'Drum & Bass'];

const S = {
  root: 'relative block size-full min-h-[27.5rem] cursor-grab touch-none select-none overflow-hidden outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-current',
  option: 'absolute top-1/2 whitespace-nowrap font-medium leading-none will-change-transform',
};

export function PickWheel({
  items = DEFAULT_ITEMS,
  defaultSelected = 3,
  onChange,
  textColor = 'var(--muted-foreground)',
  activeColor = 'var(--foreground)',
  side = 'left',
  fontSize = 3,
  spacing = 1.4,
  curve = 1,
  tilt = 6,
  blur = 2,
  fade = 0.25,
  minOpacity = 0.05,
  smoothing = 200,
  inset = 80,
  loop = false,
  draggable = true,
  soundUrl = '',
  soundVolume = 0.5,
  className = '',
}: PickWheelProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const options = useRef<(HTMLDivElement | null)[]>([]);
  const audio = useRef<HTMLAudioElement | null>(null);
  const motion = useRef({ pos: defaultSelected, goal: defaultSelected, frame: 0, last: 0, wheel: 0, drag: null as null | { y: number; pos: number; ratio: number } });
  const [selected, setSelected] = useState(defaultSelected);
  const count = items.length;
  const live = useRef({ count, loop, fontSize, spacing, curve, tilt, blur, fade, minOpacity, smoothing, side });
  useLayoutEffect(() => {
    live.current = { count, loop, fontSize, spacing, curve, tilt, blur, fade, minOpacity, smoothing, side };
  });

  const paint = useCallback(() => {
    const o = live.current;
    const el = root.current;
    if (!el) return;
    const px = o.fontSize * parseFloat(getComputedStyle(document.documentElement).fontSize || '16');
    const step = px * o.spacing;
    const radius = step / Math.max(0.01, Math.tan((Math.max(0.1, o.tilt) * Math.PI) / 180));
    const flip = o.side === 'right' ? -1 : 1;
    options.current.forEach((node, index) => {
      if (!node) return;
      let d = index - motion.current.pos;
      if (o.loop && o.count > 0) d = ((((d + o.count / 2) % o.count) + o.count) % o.count) - o.count / 2;
      const away = Math.abs(d);
      const angle = d * o.tilt * Math.min(1, o.curve > 0 ? 1 : 0);
      const pull = o.curve * radius * (1 - Math.cos((d * o.tilt * Math.PI) / 180));
      node.style.transform = `translate(${-flip * pull}px, calc(-50% + ${d * step}px)) rotate(${flip * angle}deg)`;
      node.style.opacity = String(Math.max(o.minOpacity, 1 - o.fade * away));
      node.style.filter = away * o.blur > 0.05 ? `blur(${(away * o.blur).toFixed(2)}px)` : 'none';
      node.style.setProperty('--near', `${Math.round(Math.max(0, 1 - away) * 100)}%`);
      node.style.visibility = away * step > el.offsetHeight ? 'hidden' : 'visible';
    });
  }, []);

  const tickRef = useRef<(now: number) => void>(() => {});
  const tick = useCallback(
    (now: number) => {
      const m = motion.current;
      const dt = Math.min(0.05, (now - (m.last || now)) / 1000);
      m.last = now;
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!m.drag) m.pos += (m.goal - m.pos) * (still ? 1 : 1 - Math.exp((-dt * 1000) / Math.max(1, live.current.smoothing)));
      paint();
      const done = !m.drag && Math.abs(m.goal - m.pos) < 0.001;
      if (done) m.pos = m.goal;
      m.frame = done ? 0 : requestAnimationFrame((t) => tickRef.current(t));
      if (done) {
        m.last = 0;
        paint();
      }
    },
    [paint],
  );

  const wake = useCallback(() => {
    if (!motion.current.frame) motion.current.frame = requestAnimationFrame((t) => tickRef.current(t));
  }, [tick]);
  useEffect(() => {
    tickRef.current = tick;
  }, [tick]);

  const wrap = useCallback((index: number) => (((index % count) + count) % count), [count]);

  const go = useCallback(
    (goal: number) => {
      const m = motion.current;
      const next = loop ? Math.round(goal) : Math.min(count - 1, Math.max(0, Math.round(goal)));
      if (next === m.goal) return wake();
      m.goal = next;
      const index = wrap(next);
      setSelected(index);
      onChange?.(index, items[index]);
      if (soundUrl) {
        audio.current ??= new Audio(soundUrl);
        if (audio.current.src !== new URL(soundUrl, window.location.href).href) audio.current.src = soundUrl;
        audio.current.volume = Math.min(1, Math.max(0, soundVolume));
        audio.current.currentTime = 0;
        audio.current.play().catch(() => {});
      }
      wake();
    },
    [loop, count, wrap, onChange, items, soundUrl, soundVolume, wake],
  );

  useLayoutEffect(paint);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    // The wheel moves one option per notch and keeps the page from scrolling while it has room.
    const onWheel = (event: WheelEvent) => {
      const m = motion.current;
      const atEnd = !loop && ((event.deltaY < 0 && m.goal <= 0) || (event.deltaY > 0 && m.goal >= count - 1));
      if (atEnd) return;
      event.preventDefault();
      m.wheel += event.deltaY;
      if (Math.abs(m.wheel) >= 40) {
        go(m.goal + Math.sign(m.wheel));
        m.wheel = 0;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    const observer = new ResizeObserver(paint);
    observer.observe(el);
    return () => {
      el.removeEventListener('wheel', onWheel);
      observer.disconnect();
      cancelAnimationFrame(motion.current.frame);
      motion.current.frame = 0;
    };
  }, [go, loop, count, paint]);

  const onKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const m = motion.current;
    const to = event.key === 'ArrowDown' ? m.goal + 1 : event.key === 'ArrowUp' ? m.goal - 1 : event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 : null;
    if (to === null) return;
    event.preventDefault();
    go(to);
  };

  const onDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggable) return;
    const el = event.currentTarget;
    el.setPointerCapture(event.pointerId);
    motion.current.drag = { y: event.clientY, pos: motion.current.pos, ratio: el.getBoundingClientRect().height / (el.offsetHeight || 1) || 1 };
  };

  const onMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const m = motion.current;
    if (!m.drag) return;
    const step = fontSize * parseFloat(getComputedStyle(document.documentElement).fontSize || '16') * spacing;
    const next = m.drag.pos - (event.clientY - m.drag.y) / m.drag.ratio / step;
    m.pos = loop ? next : Math.min(count - 1 + 0.35, Math.max(-0.35, next));
    wake();
  };

  const onUp = () => {
    const m = motion.current;
    if (!m.drag) return;
    m.drag = null;
    go(m.pos);
  };

  return (
    <div
      ref={root}
      role="listbox"
      tabIndex={0}
      aria-activedescendant={`${id}-${selected}`}
      aria-orientation="vertical"
      className={`${S.root} ${className}`}
      style={{ fontSize: `${fontSize}rem`, cursor: draggable ? undefined : 'default' }}
      onKeyDown={onKey}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      {items.map((item, index) => (
        <div
          key={index}
          id={`${id}-${index}`}
          ref={(node) => {
            options.current[index] = node;
          }}
          role="option"
          aria-selected={index === selected}
          className={S.option}
          style={{
            [side]: inset,
            transformOrigin: side === 'left' ? '0 50%' : '100% 50%',
            color: `color-mix(in srgb, ${activeColor} var(--near, 0%), ${textColor})`,
          }}
          onClick={() => {
            const m = motion.current;
            let d = index - wrap(Math.round(m.goal));
            if (loop) d = ((((d + count / 2) % count) + count) % count) - count / 2;
            go(m.goal + d);
          }}
        >
          {item}
        </div>
      ))}
    </div>
  );
}
