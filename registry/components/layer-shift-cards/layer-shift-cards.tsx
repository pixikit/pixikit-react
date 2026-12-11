'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';

export type LayerShiftCardsProps = {
  /** Image URLs, one per card; they repeat until cardCount is filled. */
  images?: string[];
  /** How many cards are shown. */
  cardCount?: number;
  /** Camera distance in px; lower is stronger depth. */
  perspective?: number;
  /** How strongly the layers shift with the pointer. */
  mouseSensitivity?: number;
  /** Width of a card in px; by default it follows the container. */
  cardWidth?: number;
  /** Height of a card in px; by default three quarters of the width. */
  cardHeight?: number;
  /** Seconds the cards take to spread out and gather again. */
  animationDuration?: number;
  /** Fades and softens the cards that sit far back. */
  enableDepthFog?: boolean;
  /** How strong the fog is. */
  fogIntensity?: number;
  /** Cards near the pointer lean toward it. */
  enableMagneticAttraction?: boolean;
  /** How far, in px, a card leans toward the pointer. */
  magneticStrength?: number;
  /** Called when a card is clicked. */
  onCardClick?: (index: number, imageUrl: string) => void;
  className?: string;
  style?: CSSProperties;
};

const art = (i: number) => {
  const h = (i * 53 + 15) % 360;
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h} 42% 82%)"/><stop offset="1" stop-color="hsl(${(h + 36) % 360} 36% 56%)"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><path d="M0 300V200l90-80 120 70 190-100v210z" fill="hsl(${h} 26% 36%)" opacity=".8"/><circle cx="${80 + (i % 5) * 55}" cy="70" r="28" fill="#fff" opacity=".55"/></svg>`,
  )}`;
};
const DEFAULT_IMAGES = Array.from({ length: 12 }, (_, i) => art(i));

const S = {
  root: 'relative h-[700px] w-full touch-pan-y select-none overflow-hidden',
  stage: 'absolute inset-0 block [transform-style:preserve-3d]',
  card: 'absolute left-0 top-0 block cursor-pointer overflow-hidden rounded-xl border-0 bg-[var(--muted)] p-0 shadow-[0_18px_34px_-14px_rgb(0_0_0/0.4)] outline-none will-change-transform focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
  image: 'pointer-events-none block size-full max-w-none object-cover',
};

const ease = (t: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);

export function LayerShiftCards({
  images = DEFAULT_IMAGES,
  cardCount = images.length,
  perspective = 2500,
  mouseSensitivity = 3,
  cardWidth,
  cardHeight,
  animationDuration = 1.2,
  enableDepthFog = false,
  fogIntensity = 1,
  enableMagneticAttraction = false,
  magneticStrength = 50,
  onCardClick,
  className,
  style,
}: LayerShiftCardsProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const els = useRef<(HTMLButtonElement | null)[]>([]);
  const [size, setSize] = useState({ w: 1168, h: 700 });
  const count = Math.max(1, Math.min(48, Math.round(cardCount)));
  const list = Array.from({ length: count }, (_, i) => images[i % Math.max(1, images.length)]);
  const cw = cardWidth ?? Math.max(150, Math.min(420, size.w * 0.32));
  const ch = cardHeight ?? cw * 0.75;
  const cfg = { count, perspective, mouseSensitivity, cw, ch, animationDuration, enableDepthFog, fogIntensity, enableMagneticAttraction, magneticStrength, w: size.w, h: size.h };
  const cfgRef = useRef(cfg);
  const kickRef = useRef(() => {});
  useEffect(() => {
    cfgRef.current = cfg;
    kickRef.current();
  });

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(root);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let prev = 0;
    let m = 0;
    let hover = false;
    let tx = 0;
    let ty = 0;
    let px = 0;
    let py = 0;
    let cx = 0;
    let cy = 0;
    let seen = true;

    const draw = () => {
      const c = cfgRef.current;
      const rx = c.w * 0.5;
      const ry = c.h * 0.46;
      for (let i = 0; i < c.count; i++) {
        const el = els.current[i];
        if (!el) continue;
        const stag = c.count > 1 ? (i / (c.count - 1)) * 0.35 : 0;
        const kk = ease(m * 1.35 - stag);
        const a = i * 2.39996;
        const r = 0.3 + 0.7 * Math.sqrt((i + 0.5) / c.count);
        const far = ((i * 5) % c.count) / Math.max(1, c.count - 1);
        const zs = (far - 0.5) * 900;
        const sx = Math.cos(a) * r * rx;
        const sy = Math.sin(a) * r * ry;
        const stx = (((i * 37) % 5) - 2) * 12;
        const sty = (((i * 53) % 5) - 2) * 9;
        const srot = (((i * 29) % 7) - 3) * 1.8;
        const df = 0.25 + far * 1.5;
        let x = stx + (sx - stx) * kk;
        let y = sty + (sy - sty) * kk;
        const z = -i * 24 * (1 - kk) + zs * kk;
        const rot = srot * (1 - kk) + (((i * 17) % 9) - 4) * 1.2 * kk;
        x += px * c.mouseSensitivity * 9 * df * kk;
        y += py * c.mouseSensitivity * 9 * df * kk;
        if (c.enableMagneticAttraction && kk > 0.5) {
          const gx = c.w / 2 + x - cx;
          const gy = c.h / 2 + y - cy;
          const d = Math.hypot(gx, gy);
          const pull = Math.max(0, 1 - d / 320) * c.magneticStrength;
          if (d > 0.001) {
            x -= (gx / d) * pull;
            y -= (gy / d) * pull;
          }
        }
        el.style.transform = `translate3d(${(c.w / 2 - c.cw / 2 + x).toFixed(2)}px, ${(c.h / 2 - c.ch / 2 + y).toFixed(2)}px, ${z.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${(1 + kk * (0.42 + 0.55 * far - 1)).toFixed(3)})`;
        el.style.zIndex = String(Math.round(1000 + z));
        if (c.enableDepthFog) {
          const back = (1 - far) * kk;
          el.style.opacity = String(1 - Math.min(0.85, back * 0.6 * c.fogIntensity));
          el.style.filter = `blur(${(back * 1.6 * c.fogIntensity).toFixed(2)}px) saturate(${1 - Math.min(0.9, back * 0.5 * c.fogIntensity)})`;
        } else {
          el.style.opacity = '';
          el.style.filter = '';
        }
      }
      const stage = root.firstElementChild as HTMLElement | null;
      if (stage) stage.style.transform = `rotateX(${(-py * c.mouseSensitivity * 0.5 * m).toFixed(3)}deg) rotateY(${(px * c.mouseSensitivity * 0.5 * m).toFixed(3)}deg)`;
    };

    const frame = (now: number) => {
      raf = 0;
      const c = cfgRef.current;
      const dt = Math.min(0.05, (now - prev) / 1000 || 0.016);
      prev = now;
      const goal = hover ? 1 : 0;
      const step = dt / Math.max(0.05, c.animationDuration);
      m = reduce ? goal : m < goal ? Math.min(goal, m + step) : Math.max(goal, m - step);
      const kp = 1 - Math.exp(-dt * 7);
      px += (tx - px) * kp;
      py += (ty - py) * kp;
      draw();
      const busy = m !== goal || Math.abs(tx - px) > 0.001 || Math.abs(ty - py) > 0.001;
      if (busy || (hover && c.enableMagneticAttraction)) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (raf || !seen) return;
      prev = performance.now();
      raf = requestAnimationFrame(frame);
    };
    kickRef.current = kick;

    const track = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      hover = true;
      cx = e.clientX - r.left;
      cy = e.clientY - r.top;
      tx = (cx / Math.max(1, r.width) - 0.5) * 2;
      ty = (cy / Math.max(1, r.height) - 0.5) * 2;
      kick();
    };
    const enter = (e: PointerEvent) => {
      hover = true;
      track(e);
    };
    const leave = () => {
      hover = false;
      tx = 0;
      ty = 0;
      kick();
    };
    const io = new IntersectionObserver(([en]) => {
      seen = en.isIntersecting;
      if (seen) kick();
    });
    io.observe(root);
    root.addEventListener('pointerenter', enter);
    root.addEventListener('pointermove', track);
    root.addEventListener('pointerleave', leave);
    root.addEventListener('pointercancel', leave);
    draw();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      root.removeEventListener('pointerenter', enter);
      root.removeEventListener('pointermove', track);
      root.removeEventListener('pointerleave', leave);
      root.removeEventListener('pointercancel', leave);
    };
  }, []);

  return (
    <div ref={rootRef} data-slot="layer-shift-cards" className={[S.root, className].filter(Boolean).join(' ')} style={{ perspective, ...style }}>
      <div className={S.stage}>
        {list.map((src, i) => (
          <button key={i} ref={(el) => void (els.current[i] = el)} type="button" data-slot="layer-shift-card" aria-label={`Image ${i + 1}`} className={S.card} style={{ width: cw, height: ch }} onClick={() => onCardClick?.(i, src)}>
            <img src={src} alt="" draggable={false} className={S.image} />
          </button>
        ))}
      </div>
    </div>
  );
}
