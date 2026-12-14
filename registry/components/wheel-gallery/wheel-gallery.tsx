'use client';

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { cn } from '@/lib/utils';

export type WheelGalleryProps = {
  /** The pictures, as URLs (one URL is a circle of one). They sit evenly around the circle. */
  images?: string | string[];
  /** Radius of the circle as a percentage of the width. */
  radiusPercent?: number;
  /** Width of each picture in pixels, before the scale. */
  itemWidth?: number;
  /** Height of each picture in pixels, before the scale. */
  itemHeight?: number;
  /** Scale applied to every picture. */
  itemScale?: number;
  /** Corner radius of the pictures in pixels. */
  borderRadius?: number;
  /** Drag to turn the circle. It keeps turning after a throw. */
  enableDrag?: boolean;
  /** How quickly a throw slows down, from 0 to 1; lower keeps more momentum. */
  throwResistance?: number;
  /** Length of the opening animation in seconds. */
  animationDuration?: number;
  /** Show each picture's number in its corner. */
  showNumbers?: boolean;
  /** Turn on its own, in degrees per second. 0 keeps it still. */
  autoSpin?: number;
  /** Called when a picture is clicked, before it opens. */
  onItemClick?: (index: number, image: string) => void;
  className?: string;
  itemClassName?: string;
  style?: CSSProperties;
};

const scene = (i: number) => {
  const h = (i * 47 + 190) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h} 70% 60%)"/><stop offset="1" stop-color="hsl(${(h + 50) % 360} 80% 82%)"/></linearGradient></defs><rect width="400" height="500" fill="url(#s)"/><circle cx="${300 - (i % 3) * 90}" cy="130" r="46" fill="#fff" fill-opacity=".8"/><path d="M0 330Q120 250 240 320T400 290V500H0Z" fill="hsl(${(h + 30) % 360} 45% 40%)"/><path d="M0 410Q150 340 280 400T400 380V500H0Z" fill="hsl(${h} 55% 24%)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};
const DEFAULT_IMAGES = Array.from({ length: 8 }, (_, i) => scene(i));

const S = {
  root: 'relative block h-[600px] w-full touch-none select-none overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[enabled=true]:cursor-grab data-[drag=true]:cursor-grabbing',
  item: 'absolute top-1/2 left-1/2 cursor-pointer overflow-hidden bg-[var(--muted)] shadow-[0_14px_36px_-16px_rgba(0,0,0,0.55)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[dim=true]:pointer-events-none data-[dim=true]:opacity-45 data-[dim=true]:blur-[8px] data-[anim=true]:transition-[transform,filter,opacity] data-[anim=true]:duration-[550ms] data-[anim=true]:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
  image: 'pointer-events-none block size-full object-cover',
  number: 'pointer-events-none absolute top-2 left-2.5 text-xs font-semibold tracking-wide text-white tabular-nums [text-shadow:0_1px_6px_rgba(0,0,0,0.5)]',
};

const pad = (n: number) => String(n + 1).padStart(3, '0');
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/** Pictures set evenly on a circle that you drag and throw; it coasts to a stop, can turn on its own, and a click brings one picture forward while the rest blur. */
export function WheelGallery({
  images: given = DEFAULT_IMAGES,
  radiusPercent = 15,
  itemWidth = 200,
  itemHeight = 250,
  itemScale = 0.85,
  borderRadius = 16,
  enableDrag = true,
  throwResistance = 0.35,
  animationDuration = 0.9,
  showNumbers = true,
  autoSpin = 5,
  onItemClick,
  className,
  itemClassName,
  style,
}: WheelGalleryProps) {
  const root = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLDivElement | null)[]>([]);
  const [open, setOpen] = useState(-1);
  const [anim, setAnim] = useState(false);
  const images = typeof given === 'string' ? [given] : given;
  const n = images.length;

  const live = useRef({ rot: 0, vel: 0, intro: 0, last: 0, visible: false, dragging: false });
  const drag = useRef({ active: false, moved: false, x: 0, y: 0, angle: 0, time: 0 });
  const cfg = useRef({ radiusPercent, itemWidth, itemHeight, itemScale, throwResistance, animationDuration, autoSpin, open, n });

  useEffect(() => {
    cfg.current = { radiusPercent, itemWidth, itemHeight, itemScale, throwResistance, animationDuration, autoSpin, open, n };
  });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const s = live.current;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) s.intro = 1;
    const place = () => {
      const c = cfg.current;
      const w = el.clientWidth;
      const h = el.clientHeight;
      const R = (w * c.radiusPercent) / 100 * ease(s.intro);
      const iw = c.itemWidth * c.itemScale;
      const ih = c.itemHeight * c.itemScale;
      const lift = Math.min(2.6, (h * 0.78) / ih, (w * 0.86) / iw);
      for (let i = 0; i < c.n; i++) {
        const node = items.current[i];
        if (!node) continue;
        const a = ((i / c.n) * 360 + s.rot) * (Math.PI / 180);
        if (c.open === i) {
          node.style.transform = `translate(-50%, -50%) scale(${lift})`;
          node.style.zIndex = '1000';
        } else {
          node.style.transform = `translate(-50%, -50%) translate3d(${(R * Math.sin(a)).toFixed(2)}px, ${(-R * Math.cos(a)).toFixed(2)}px, 0)`;
          node.style.zIndex = String(i + 1);
        }
        node.style.opacity = s.intro < 1 ? String(Math.min(1, 0.2 + s.intro * 1.4)) : '';
      }
    };
    let frame = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - s.last) / 1000 || 0.016);
      s.last = now;
      const c = cfg.current;
      if (s.intro < 1) s.intro = Math.min(1, s.intro + dt / Math.max(0.05, c.animationDuration));
      if (c.open < 0 && !s.dragging) {
        s.rot += s.vel * dt;
        s.vel *= Math.exp(-dt * (0.5 + c.throwResistance * 6));
        if (Math.abs(s.vel) < 0.05) s.vel = 0;
        if (!still && s.vel === 0) s.rot += c.autoSpin * dt;
      }
      place();
      frame = requestAnimationFrame(loop);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (s.visible) {
        s.last = performance.now();
        frame = requestAnimationFrame(loop);
      }
    };
    const io = new IntersectionObserver(([entry]) => {
      s.visible = entry.isIntersecting;
      run();
    });
    io.observe(el);
    const ro = new ResizeObserver(place);
    ro.observe(el);
    place();
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
    };
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => setAnim(false), 650);
    return () => clearTimeout(id);
  }, [open, anim]);

  const toggle = (i: number) => {
    setAnim(true);
    setOpen((cur) => (cur === i ? -1 : i));
  };

  const angleAt = (event: PointerEvent) => {
    const r = root.current?.getBoundingClientRect();
    if (!r) return 0;
    return (Math.atan2(event.clientY - (r.top + r.height / 2), event.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
  };

  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (!enableDrag || event.button !== 0 || open >= 0) return;
    const d = drag.current;
    d.active = true;
    d.moved = false;
    d.x = event.clientX;
    d.y = event.clientY;
    d.angle = angleAt(event);
    d.time = event.timeStamp;
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const s = live.current;
    if (!d.active) return;
    if (!d.moved) {
      if (Math.hypot(event.clientX - d.x, event.clientY - d.y) < 6) return;
      d.moved = true;
      s.dragging = true;
      s.vel = 0;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.dataset.drag = 'true';
    }
    const a = angleAt(event);
    let delta = a - d.angle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    const dt = Math.max(0.001, (event.timeStamp - d.time) / 1000);
    s.rot += delta;
    s.vel = s.vel * 0.6 + (delta / dt) * 0.4;
    d.angle = a;
    d.time = event.timeStamp;
  };
  const up = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d.active) return;
    d.active = false;
    live.current.dragging = false;
    delete event.currentTarget.dataset.drag;
    if (event.timeStamp - d.time > 90) live.current.vel = 0;
    if (d.moved) requestAnimationFrame(() => (d.moved = false));
  };

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && open >= 0) toggle(open);
    else if (open < 0 && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      live.current.vel += (event.key === 'ArrowRight' ? 1 : -1) * (360 / Math.max(1, n)) * 2.2;
    }
  };

  return (
    <div
      ref={root}
      data-slot="wheel-gallery"
      data-enabled={enableDrag && open < 0}
      data-open={open >= 0}
      role="group"
      aria-label="Image circle"
      tabIndex={0}
      className={cn(S.root, className)}
      style={style}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={onKey}
      onClick={(event) => {
        if (open >= 0 && event.target === event.currentTarget) toggle(open);
      }}
    >
      {images.map((src, i) => (
        <div
          key={i}
          ref={(node) => {
            items.current[i] = node;
          }}
          role="button"
          tabIndex={0}
          aria-label={`Picture ${i + 1} of ${n}${open === i ? ', open' : ''}`}
          data-anim={anim}
          data-dim={open >= 0 && open !== i}
          className={cn(S.item, itemClassName)}
          style={{ width: itemWidth * itemScale, height: itemHeight * itemScale, borderRadius, transform: 'translate(-50%, -50%) scale(0)' }}
          onClick={() => {
            if (drag.current.moved) return;
            if (open !== i) onItemClick?.(i, src);
            toggle(i);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              if (open !== i) onItemClick?.(i, src);
              toggle(i);
            }
          }}
        >
          <img src={src} alt="" draggable={false} className={S.image} />
          {showNumbers ? <span className={S.number}>{pad(i)}</span> : null}
        </div>
      ))}
    </div>
  );
}
