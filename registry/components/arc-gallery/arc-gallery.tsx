'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { cn } from '@/lib/utils';

export type ArcGalleryItem = { image: string; text?: string; description?: string; alt?: string };

export type ArcGalleryProps = {
  /** The images. text is the title under a card, description shows under it when the card is open, alt names the image. */
  items?: ArcGalleryItem[];
  /** Curvature of the arc: positive lowers the cards at the edges, negative lifts them, 0 lays them flat. */
  bend?: number;
  /** Card height relative to the container, from 0.2 to 2. */
  itemSize?: number;
  /** Card width divided by height; images are cropped to fill. */
  itemAspect?: number;
  /** Space between cards as a fraction of the card width. */
  gap?: number;
  /** Corner radius as a fraction of the card size, from 0 (square) to 0.5 (fully round). */
  borderRadius?: number;
  /** How much the cards ripple while the gallery moves; 0 keeps them flat. */
  wave?: number;
  /** Fades the cards out toward the left and right edges, from 0 to 0.5 of the width. */
  fadeEdges?: number;
  /** Strength of the soft shadow under each card. */
  shadow?: number;
  /** Color of the titles and the keyboard focus ring. */
  textColor?: string;
  /** CSS font shorthand for the titles; the size scales with the cards, so 30px is the default size. */
  font?: string;
  /** A stylesheet URL or a font file to load for the titles; the loaded family replaces the family in font. */
  fontUrl?: string;
  /** Shows the title of each card under it. */
  showTitles?: boolean;
  /** How far the gallery travels per drag or wheel movement. */
  scrollSpeed?: number;
  /** How quickly the gallery catches up with the input, from 0.001 (floaty) to 1 (instant). */
  scrollEase?: number;
  /** Settles on the nearest card after dragging or scrolling. */
  snap?: boolean;
  /** Speed of an automatic drift: 1 moves about one card every four seconds, negative values drift the other way. */
  autoScroll?: number;
  /** Shows the images in grayscale and brings the color back on hover, focus or when opened. */
  grayscale?: boolean;
  /** Clicking a card opens it to its full image; when off, clicking a card centers it. */
  openOnClick?: boolean;
  /** Glides the cards in when the gallery mounts. */
  intro?: boolean;
  /** Called when a card is clicked. */
  onItemClick?: (item: ArcGalleryItem, index: number) => void;
  /** Called when a different card becomes the centered one. */
  onActiveChange?: (index: number) => void;
  /** Kept for parity with canvas galleries; images here are drawn by the browser at the display's own pixel ratio. */
  dpr?: number;
  className?: string;
  style?: CSSProperties;
};

const scene = (i: number) => {
  const h = (i * 53 + 205) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h} 72% 54%)"/><stop offset=".65" stop-color="hsl(${(h + 40) % 360} 82% 75%)"/><stop offset="1" stop-color="hsl(${(h + 75) % 360} 88% 83%)"/></linearGradient></defs><rect width="1200" height="800" fill="url(#s)"/><circle cx="${820 - (i % 3) * 220}" cy="${210 + (i % 2) * 60}" r="74" fill="#fff" fill-opacity=".85"/><path d="M0 520Q300 400 600 500T1200 450V800H0Z" fill="hsl(${(h + 25) % 360} 48% 42%)"/><path d="M0 620Q340 510 680 600T1200 560V800H0Z" fill="hsl(${(h + 12) % 360} 54% 30%)"/><path d="M0 720Q400 630 740 700T1200 670V800H0Z" fill="hsl(${h} 58% 18%)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const DEFAULT_ITEMS: ArcGalleryItem[] = ['Pier', 'Night Field', 'Daybreak', 'Clouds', 'Night Pier', 'Meadow', 'Afterglow'].map((text, i) => ({
  image: scene(i),
  text,
  description: 'A wide view, opened to its full frame.',
}));

const mod = (v: number, n: number) => ((v % n) + n) % n;
const clock = () => performance.now();

/** Image cards on an arc that you drag, scroll or step through; they ripple as they move, snap to the nearest card and open to the full image. */
export function ArcGallery({
  items = DEFAULT_ITEMS,
  bend = 3,
  itemSize = 1,
  itemAspect = 0.78,
  gap = 0.26,
  borderRadius = 0.05,
  wave = 1,
  fadeEdges = 0.12,
  shadow = 0.25,
  textColor = '#ffffff',
  font = 'bold 30px Figtree',
  fontUrl,
  showTitles = true,
  scrollSpeed = 2,
  scrollEase = 0.05,
  snap = true,
  autoScroll = 0,
  grayscale = false,
  openOnClick = true,
  intro = true,
  onItemClick,
  onActiveChange,
  dpr,
  className,
  style,
}: ArcGalleryProps) {
  void dpr;
  const root = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [open, setOpen] = useState(-1);
  const [family, setFamily] = useState('');
  const count = items.length;

  const cardH = Math.max(40, size.h * 0.49 * Math.min(2, Math.max(0.2, itemSize)));
  const cardW = cardH * itemAspect;
  const stride = cardW * (1 + gap);
  const copies = count ? Math.max(1, Math.ceil((size.w + stride * 4) / (count * stride))) : 0;
  const total = count * copies;

  const cfg = useRef({ bend, wave, scrollSpeed, scrollEase, snap, autoScroll, stride, total, count, w: size.w, open, onActiveChange });
  const m = useRef({ pos: intro ? -2.4 : 0, target: 0, raf: 0, last: 0, dragging: false, hover: false, quiet: 0, active: 0, visible: true });
  const drag = useRef({ x: 0, target: 0, moved: false });

  useEffect(() => {
    cfg.current = { bend, wave, scrollSpeed, scrollEase, snap, autoScroll, stride, total, count, w: size.w, open, onActiveChange };
  });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    const io = new IntersectionObserver(([entry]) => (m.current.visible = entry.isIntersecting));
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  // Loads a font file or stylesheet for the titles.
  useEffect(() => {
    if (!fontUrl) return;
    if (/\.(woff2?|ttf|otf)(\?|$)/i.test(fontUrl)) {
      const name = `pk-gallery-${Math.abs([...fontUrl].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7))}`;
      const face = new FontFace(name, `url(${fontUrl})`);
      face.load().then((loaded) => {
        document.fonts.add(loaded);
        setFamily(name);
      }, () => {});
      return;
    }
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = fontUrl;
    document.head.appendChild(link);
    return () => link.remove();
  }, [fontUrl]);

  const place = useCallback((vel: number) => {
    const c = cfg.current;
    const s = m.current;
    if (!c.total || !c.w) return;
    const radius = c.bend ? (c.w * 4.2) / Math.abs(c.bend) : 0;
    const sign = Math.sign(c.bend);
    for (let n = 0; n < c.total; n++) {
      const el = cards.current[n];
      if (!el) continue;
      const off = mod(n - s.pos + c.total / 2, c.total) - c.total / 2;
      const x = off * c.stride;
      if (Math.abs(x) > c.w / 2 + c.stride * 1.2) {
        el.style.visibility = 'hidden';
        continue;
      }
      el.style.visibility = 'visible';
      let cx = x;
      let cy = 0;
      let rot = 0;
      if (radius) {
        const a = Math.max(-1.3, Math.min(1.3, x / radius));
        cx = radius * Math.sin(a);
        cy = sign * radius * (1 - Math.cos(a));
        rot = (sign * a * 180) / Math.PI;
      }
      cy += Math.sin(off * 1.9) * Math.max(-1, Math.min(1, vel * 0.5)) * c.wave * 14;
      el.style.transform = `translate(-50%, -50%) translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      el.style.zIndex = c.open === n ? '5' : '1';
    }
    const active = mod(Math.round(s.pos), c.count || 1);
    if (active !== s.active) {
      s.active = active;
      c.onActiveChange?.(active);
    }
  }, []);

  useEffect(() => {
    const s = m.current;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) s.pos = s.target;
    const loop = (now: number) => {
      const c = cfg.current;
      const dt = Math.min(0.05, (now - s.last) / 1000 || 0.016);
      s.last = now;
      if (s.visible) {
        if (c.autoScroll && !s.hover && !s.dragging && c.open < 0 && now > s.quiet) s.target += (c.autoScroll / 4) * dt;
        else if (c.snap && !s.dragging && now > s.quiet - 1400) s.target += (Math.round(s.target) - s.target) * Math.min(1, dt * 7);
        const before = s.pos;
        const k = still ? 1 : 1 - Math.pow(1 - Math.min(1, Math.max(0.001, c.scrollEase)), dt * 60);
        s.pos += (s.target - s.pos) * k;
        place((s.pos - before) / dt);
      }
      s.raf = requestAnimationFrame(loop);
    };
    s.last = performance.now();
    s.raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(s.raf);
  }, [place]);

  useEffect(() => {
    place(0);
  }, [place, size, bend, itemSize, itemAspect, gap, total, open]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const c = cfg.current;
      if (c.open >= 0) return;
      e.preventDefault();
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      m.current.target += (d * c.scrollSpeed * 0.4) / Math.max(1, c.stride);
      m.current.quiet = performance.now() + 1600;
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  useEffect(() => {
    if (open < 0) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(-1);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const nearest = (n: number) => {
    const s = m.current;
    return s.target + (mod(n - s.target + total / 2, total) - total / 2);
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, target: m.current.target, moved: false };
    if (open >= 0) return;
    m.current.dragging = true;
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const s = m.current;
    if (!s.dragging) return;
    const el = e.currentTarget;
    const ratio = el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1;
    const dx = (e.clientX - drag.current.x) / ratio;
    if (Math.abs(dx) > 5 && !drag.current.moved) {
      drag.current.moved = true;
      el.setPointerCapture(e.pointerId);
    }
    if (!drag.current.moved) return;
    s.target = drag.current.target - (dx * scrollSpeed * 0.8) / Math.max(1, stride);
    s.quiet = performance.now() + 1600;
  };
  const up = () => {
    m.current.dragging = false;
  };

  const pick = (n: number) => {
    if (drag.current.moved) return;
    const index = n % count;
    onItemClick?.(items[index], index);
    m.current.target = nearest(n);
    m.current.quiet = clock() + 1600;
    if (openOnClick) setOpen((was) => (was === n ? -1 : n));
  };

  const fade = Math.min(0.5, Math.max(0, fadeEdges)) * 100;
  const mask = fade > 0 && open < 0 ? `linear-gradient(to right, transparent, #000 ${fade}%, #000 ${100 - fade}%, transparent)` : undefined;
  const titleSize = (parseFloat(/(\d+(?:\.\d+)?)px/.exec(font)?.[1] ?? '30') / 30) * Math.max(11, cardH * 0.066);
  const weight = /\b(bold|[1-9]00)\b/.exec(font)?.[1] ?? 'normal';
  const linked = fontUrl && !/\.(woff2?|ttf|otf)(\?|$)/i.test(fontUrl) ? /family=([^:&]+)/.exec(fontUrl) : null;
  const face = family || (linked ? decodeURIComponent(linked[1]).replace(/\+/g, ' ') : '') || font.replace(/^.*?\d+(?:\.\d+)?px\s*/, '') || 'inherit';
  const openW = Math.min(size.w * 0.76, size.h * 0.78 * 1.5);
  const openH = openW / 1.5;

  return (
    <div
      ref={root}
      role="region"
      aria-label="Image gallery"
      data-slot="arc-gallery"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerEnter={() => (m.current.hover = true)}
      onPointerLeave={() => (m.current.hover = false)}
      onClick={(e) => {
        if (open >= 0 && e.target === e.currentTarget) setOpen(-1);
      }}
      className={cn('relative h-[500px] w-full touch-pan-y select-none overflow-hidden', className)}
      style={{ cursor: open >= 0 ? 'default' : 'grab', '--cgal-text': textColor, ...style } as CSSProperties}
    >
      <div
        className={'absolute inset-0'}
        onClick={(e) => {
          if (open >= 0 && e.target === e.currentTarget) setOpen(-1);
        }}
        style={{ maskImage: mask, WebkitMaskImage: mask }}
      >
      {Array.from({ length: total }, (_, n) => {
        const item = items[n % count];
        const isOpen = open === n;
        const hidden = open >= 0 && !isOpen;
        return (
          <div
            key={n}
            ref={(el) => {
              cards.current[n] = el;
            }}
            className={'absolute left-1/2 top-[46%] will-change-transform'}
            style={{ opacity: hidden ? 0 : 1, transition: 'opacity 0.35s ease', pointerEvents: hidden ? 'none' : undefined }}
          >
            <button
              type="button"
              tabIndex={n < count ? 0 : -1}
              aria-hidden={n < count ? undefined : true}
              aria-label={`${item.alt ?? item.text ?? 'Image'}, ${(n % count) + 1} of ${count}`}
              aria-expanded={openOnClick ? isOpen : undefined}
              onClick={() => pick(n)}
              onFocus={() => {
                if (!drag.current.moved && !m.current.dragging) m.current.target = nearest(n);
              }}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
                e.preventDefault();
                const next = mod((n % count) + (e.key === 'ArrowRight' ? 1 : -1), count);
                cards.current[next]?.querySelector('button')?.focus({ preventScroll: true });
              }}
              className={'group relative block cursor-pointer overflow-hidden border-0 bg-transparent p-0 outline-none transition-[width,height,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:shadow-[0_0_0_2px_var(--cgal-text)] motion-reduce:transition-none'}
              style={{
                width: isOpen ? openW : cardW,
                height: isOpen ? openH : cardH,
                borderRadius: Math.min(cardW, cardH) * Math.min(0.5, Math.max(0, borderRadius)) * (isOpen ? 0.6 : 1),
                boxShadow: `0 ${Math.round(cardH * 0.08)}px ${Math.round(cardH * 0.16)}px -${Math.round(cardH * 0.06)}px rgb(0 0 0 / ${Math.min(1, shadow)})`,
              }}
            >
              <img
                src={item.image}
                alt=""
                draggable={false}
                className={'pointer-events-none size-full object-cover transition-[filter] duration-300 group-hover:grayscale-0 group-focus-visible:grayscale-0'}
                style={{ filter: grayscale && !isOpen ? 'grayscale(1)' : undefined }}
              />
            </button>
            {showTitles && (item.text || (isOpen && item.description)) && (
              <span
                className={'pointer-events-none absolute left-1/2 top-full flex -translate-x-1/2 flex-col items-center gap-1 whitespace-nowrap text-center text-[var(--cgal-text)]'}
                style={{ marginTop: cardH * 0.045, fontFamily: `${face}, ui-sans-serif, system-ui, sans-serif`, fontWeight: weight, fontSize: titleSize }}
              >
                {item.text}
                {isOpen && item.description && (
                  <span className={'text-[0.72em] font-normal opacity-70'}>{item.description}</span>
                )}
              </span>
            )}
          </div>
        );
      })}
      </div>
      {open >= 0 && (
        <button
          type="button"
          aria-label="Close image"
          onClick={() => setOpen(-1)}
          className={'absolute right-3 top-3 z-10 grid size-8 cursor-pointer [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:-inset-y-[6px] [@media(pointer:coarse)]:after:-inset-x-[6px] [@media(pointer:coarse)]:after:content-[""] place-items-center rounded-full border-0 bg-black/40 text-white outline-none backdrop-blur hover:bg-black/60 focus-visible:shadow-[0_0_0_2px_var(--cgal-text)]'}
        >
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      )}
    </div>
  );
}
