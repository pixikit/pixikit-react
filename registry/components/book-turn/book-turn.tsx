'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';

export type BookTurnLeaf = { front: string; back: string; alt?: string; id?: string };

export type BookTurnProps = {
  /** Leaves of the book. Each entry takes front, back, optional alt text and an id. */
  pages?: BookTurnLeaf[];
  /** Width of a single leaf in pixels. */
  pageWidth?: number;
  /** Height of a single leaf in pixels. */
  pageHeight?: number;
  /** Corner radius of a leaf in pixels. */
  pageRadius?: number;
  /** Paper colour showing through while an image loads. */
  pageColor?: string;
  /** Perspective depth of the scene. Lower values exaggerate the turn. */
  perspective?: number;
  /** How far the book slides aside once a leaf is turned. */
  spineShift?: number;
  /** Angle a turned leaf rotates through, in degrees. */
  turnAngle?: number;
  /** Angle an unopened leaf tilts to when the pointer is over it. */
  peekAngle?: number;
  /** Seconds a single turn takes. */
  duration?: number;
  /** Seconds added per leaf when the whole book closes at once. */
  stagger?: number;
  /** Easing curve of the turn. */
  ease?: 'easeInOut' | 'easeOut' | 'circOut' | 'backOut';
  /** Drop shadow strength behind each leaf. Set to 0 to remove. */
  shadow?: number;
  /** Interaction that turns a leaf. Hover riffles through the book. */
  trigger?: 'click' | 'hover';
  /** Close every turned leaf when the pointer leaves the scene. */
  closeOnLeave?: boolean;
  /** Enable pointer and keyboard interaction. */
  interactive?: boolean;
  className?: string;
  style?: CSSProperties;
};

const art = (i: number) => {
  const h = (i * 47 + 20) % 360;
  const a = `hsl(${h} 45% 82%)`;
  const b = `hsl(${(h + 40) % 360} 50% 62%)`;
  const c = `hsl(${(h + 200) % 360} 40% 30%)`;
  const shape = [
    `<circle cx="150" cy="190" r="${70 + (i % 3) * 12}" fill="${b}"/><circle cx="150" cy="190" r="34" fill="${c}"/>`,
    `<path d="M0 330 Q100 200 200 300 T300 250 V440 H0z" fill="${b}"/><path d="M0 380 Q120 300 300 360 V440 H0z" fill="${c}"/>`,
    `<rect x="60" y="90" width="180" height="250" rx="${12 + (i % 4) * 14}" fill="${b}"/><rect x="100" y="130" width="100" height="170" rx="${8 + (i % 3) * 20}" fill="${c}"/>`,
    `<path d="M150 60 L250 330 H50z" fill="${b}"/><path d="M150 140 L205 330 H95z" fill="${c}"/>`,
    `<g fill="none" stroke="${c}" stroke-width="10"><circle cx="150" cy="210" r="40"/><circle cx="150" cy="210" r="80" stroke="${b}"/><circle cx="150" cy="210" r="120"/></g>`,
  ][i % 5];
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 440" preserveAspectRatio="xMidYMid slice"><rect width="300" height="440" fill="${a}"/>${shape}</svg>`)}`;
};
const DEFAULT_PAGES: BookTurnLeaf[] = Array.from({ length: 5 }, (_, i) => ({ front: art(i * 2), back: art(i * 2 + 1), alt: `Illustrated page ${i * 2 + 1}` }));

const EASES = {
  easeInOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
  easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
  circOut: 'cubic-bezier(0, 0.55, 0.45, 1)',
  backOut: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
};

const S = {
  root: 'relative flex w-full items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
  book: 'relative block [transform-style:preserve-3d] motion-reduce:!transition-none',
  leaf: 'absolute left-0 top-0 block cursor-pointer appearance-none border-0 bg-transparent p-0 outline-none [transform-origin:0_50%] [transform-style:preserve-3d] motion-reduce:!transition-none',
  face: 'absolute inset-0 block overflow-hidden [backface-visibility:hidden]',
  image: 'pointer-events-none block size-full max-w-none select-none object-cover',
};

export function BookTurn({
  pages = DEFAULT_PAGES,
  pageWidth = 220,
  pageHeight = 320,
  pageRadius = 4,
  pageColor = '#f4f4f4',
  perspective = 1200,
  spineShift = 110,
  turnAngle = 180,
  peekAngle = 10,
  duration = 0.55,
  stagger = 0.08,
  ease = 'easeInOut',
  shadow = 0.3,
  trigger = 'click',
  closeOnLeave = true,
  interactive = true,
  className,
  style,
}: BookTurnProps) {
  const n = pages.length;
  const [turned, setTurned] = useState(0);
  const [peek, setPeek] = useState(false);
  const [drag, setDrag] = useState<{ index: number; angle: number } | null>(null);
  const [closing, setClosing] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const live = useRef({ x: 0, moved: false, index: -1, dir: 1, at: -1e9 });

  const go = (next: number, closeAll = false) => {
    setClosing(closeAll);
    setTurned(Math.max(0, Math.min(n, next)));
  };
  const forward = () => go(turned + 1);
  const back = () => go(turned - 1);

  useEffect(() => {
    if (!closing) return;
    const id = window.setTimeout(() => setClosing(false), (duration + stagger * n) * 1000 + 50);
    return () => window.clearTimeout(id);
  }, [closing, duration, stagger, n]);

  const shift = turned === 0 ? 0 : turned === n ? spineShift * 2 : spineShift;
  const dur = duration;

  const onDown = (e: React.PointerEvent, i: number) => {
    if (!interactive) return;
    const L = live.current;
    L.x = e.clientX;
    L.moved = false;
    L.index = i;
    L.dir = i >= turned ? 1 : -1;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const L = live.current;
    if (L.index < 0) return;
    const dx = (e.clientX - L.x) * -L.dir;
    if (!L.moved && Math.abs(dx) < 6) return;
    L.moved = true;
    const k = Math.max(0, Math.min(1, dx / (pageWidth * 1.1)));
    const index = L.dir === 1 ? turned : turned - 1;
    setDrag({ index, angle: L.dir === 1 ? k * turnAngle : (1 - k) * turnAngle });
  };
  const onUp = (e: React.PointerEvent) => {
    const L = live.current;
    if (L.index < 0) return;
    const i = L.index;
    L.index = -1;
    if (L.moved && drag) {
      const progress = drag.angle / turnAngle;
      setDrag(null);
      const fwd = L.dir === 1;
      if (fwd) go(progress > 0.3 ? turned + 1 : turned);
      else go(progress < 0.7 ? turned - 1 : turned);
    } else if (trigger === 'click' || e.pointerType === 'touch') {
      if (i >= turned) forward();
      else back();
    }
  };
  const onEnter = (e: React.PointerEvent, i: number) => {
    if (!interactive) return;
    if (i === turned) setPeek(true);
    if (trigger !== 'hover' || e.pointerType === 'touch' || live.current.index >= 0) return;
    const L = live.current;
    if (e.timeStamp - L.at < dur * 500) return;
    if (i === turned && i < n) {
      L.at = e.timeStamp;
      forward();
    } else if (i === turned - 1) {
      L.at = e.timeStamp;
      back();
    }
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (!interactive) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') forward();
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') back();
    else if (e.key === 'Escape') go(0, true);
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={rootRef}
      data-slot="book-turn"
      role="group"
      aria-roledescription="book"
      aria-label="Book"
      tabIndex={interactive ? 0 : -1}
      className={[S.root, className].filter(Boolean).join(' ')}
      style={{ perspective, height: pageHeight + 48, ...style }}
      onKeyDown={onKey}
      onPointerLeave={() => {
        setPeek(false);
        if (interactive && closeOnLeave && turned > 0 && live.current.index < 0) go(0, true);
      }}
    >
      <div
        data-slot="book-turn-book"
        className={S.book}
        style={{ width: pageWidth, height: pageHeight, transform: `translateX(${shift}px)`, transition: `transform ${dur}s ${EASES[ease]}` }}
      >
        {pages.map((p, i) => {
          const isTurned = i < turned;
          const dragging = drag?.index === i;
          const angle = dragging ? drag.angle : isTurned ? turnAngle : !isTurned && i === turned && peek && !drag ? peekAngle : 0;
          const z = isTurned ? i : n - i;
          const delay = closing ? (turned === 0 ? stagger * (n - 1 - i) : 0) : 0;
          return (
            <button
              key={p.id ?? i}
              type="button"
              tabIndex={-1}
              data-slot="book-turn-leaf"
              data-turned={isTurned}
              aria-label={p.alt ?? `Page ${i + 1}`}
              className={S.leaf}
              style={{
                width: pageWidth,
                height: pageHeight,
                borderRadius: pageRadius,
                transform: `translateZ(${z * 0.6}px) rotateY(${-angle}deg)`,
                transition: dragging ? 'none' : `transform ${dur}s ${EASES[ease]} ${delay}s`,
                touchAction: 'pan-y',
                pointerEvents: interactive ? 'auto' : 'none',
              }}
              onPointerDown={(e) => onDown(e, i)}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={() => {
                live.current.index = -1;
                setDrag(null);
              }}
              onPointerEnter={(e) => onEnter(e, i)}
            >
              <span className={S.face} style={{ background: pageColor, borderRadius: pageRadius, boxShadow: shadow ? `0 ${6 + shadow * 10}px ${14 + shadow * 20}px rgb(0 0 0 / ${shadow})` : 'none' }}>
                <img src={p.front} alt="" draggable={false} className={S.image} />
              </span>
              <span className={S.face} style={{ background: pageColor, borderRadius: pageRadius, transform: 'rotateY(180deg)', boxShadow: shadow ? `0 ${6 + shadow * 10}px ${14 + shadow * 20}px rgb(0 0 0 / ${shadow})` : 'none' }}>
                <img src={p.back} alt="" draggable={false} className={S.image} />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
