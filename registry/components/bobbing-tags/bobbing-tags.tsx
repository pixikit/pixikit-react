'use client';

import { useEffect, useRef, type CSSProperties } from 'react';

export type BobbingTag = {
  /** Text on the tag. */
  label?: string;
  /** Fill color; defaults alternate between the foreground and card colors. */
  color?: string;
  /** Text color; chosen to suit the fill when empty. */
  textColor?: string;
  /** Center across the area, in percent. */
  x: number;
  /** Center down the area, in percent. */
  y: number;
  /** Width in px; it shrinks on narrow areas. */
  width: number;
  /** Resting tilt in degrees. */
  rotate?: number;
  /** How far the tag drifts with the pointer compared with the strength, 1 is the full strength. */
  depth?: number;
};

export type BobbingTagsProps = {
  /** The labeled tags. */
  tags?: BobbingTag[];
  /** Empty tags drawn behind the labeled ones. */
  backgroundTags?: Omit<BobbingTag, 'label' | 'color'>[];
  /** Width of the area. */
  width?: string | number;
  /** Height of the area. */
  height?: string | number;
  /** Corner rounding of a tag in px. */
  pillRadius?: number;
  /** Height of a tag in px. */
  pillHeight?: number;
  /** Text size in px. */
  fontSize?: number;
  /** Text weight. */
  fontWeight?: number | string;
  /** Furthest a tag drifts with the pointer, in px. */
  parallaxStrength?: number;
  /** Stops the drift with the pointer. */
  disableParallax?: boolean;
  /** Hides the empty background tags. */
  disableEmptyPills?: boolean;
  /** Skips the entrance and shows the tags in place. */
  disableEntry?: boolean;
  /** Seconds between one tag's entrance and the next. */
  entryStagger?: number;
  /** Spring stiffness of the entrance; higher snaps faster. */
  entryStiffness?: number;
  /** Spring damping of the entrance; lower bounces more. */
  entryDamping?: number;
  /** How far above its place a tag starts, in px. */
  entryDistance?: number;
  /** Share of tags that swing in from a corner, 0 to 1. */
  hingeChance?: number;
  /** How far a swinging tag starts rotated, in degrees. */
  hingeAngle?: number;
  /** Spring stiffness of the drift. */
  parallaxStiffness?: number;
  /** Spring damping of the drift. */
  parallaxDamping?: number;
  className?: string;
  style?: CSSProperties;
};

const DEFAULT_TAGS: BobbingTag[] = [
  { label: 'Layouts', x: 29, y: 27, width: 360, rotate: -3, depth: 1 },
  { label: 'Motion', x: 72, y: 28, width: 290, rotate: 2, depth: 0.6 },
  { label: 'Surfaces', x: 49, y: 50, width: 390, rotate: 3, depth: 1.3 },
  { label: 'Typography', x: 30, y: 77, width: 320, rotate: -2, depth: 0.7 },
  { label: 'Forms + Flows', x: 71, y: 77, width: 340, rotate: 3, depth: 1.1 },
];
const DEFAULT_BACKGROUND: NonNullable<BobbingTagsProps['backgroundTags']> = [
  { x: 10, y: 14, width: 200, rotate: 8, depth: 0.4 },
  { x: 88, y: 12, width: 230, rotate: -6, depth: 0.5 },
  { x: 8, y: 52, width: 180, rotate: -5, depth: 0.3 },
  { x: 92, y: 54, width: 200, rotate: 6, depth: 0.4 },
  { x: 14, y: 90, width: 240, rotate: 4, depth: 0.5 },
  { x: 86, y: 90, width: 220, rotate: -4, depth: 0.3 },
];

const S = {
  root: 'relative w-full select-none overflow-hidden',
  tag: 'absolute left-0 top-0 flex items-center whitespace-nowrap border border-[var(--border)] px-6 shadow-[0_14px_30px_-14px_rgb(0_0_0/0.35)] will-change-transform',
  empty: 'absolute left-0 top-0 block border border-dashed border-[var(--border)] bg-[var(--muted)] opacity-50 will-change-transform',
};

const rand = (i: number) => {
  const v = Math.sin((i + 1) * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};

export function BobbingTags({
  tags = DEFAULT_TAGS,
  backgroundTags = DEFAULT_BACKGROUND,
  width = '100%',
  height = 480,
  pillRadius = 18,
  pillHeight = 64,
  fontSize = 18,
  fontWeight = 500,
  parallaxStrength = 24,
  disableParallax = false,
  disableEmptyPills = true,
  disableEntry = false,
  entryStagger = 0.08,
  entryStiffness = 140,
  entryDamping = 11,
  entryDistance = 220,
  hingeChance = 0.5,
  hingeAngle = 18,
  parallaxStiffness = 60,
  parallaxDamping = 18,
  className,
  style,
}: BobbingTagsProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const els = useRef<(HTMLElement | null)[]>([]);
  const empties = disableEmptyPills ? [] : backgroundTags;
  const all = [...empties.map((t) => ({ ...t, empty: true as const })), ...tags.map((t) => ({ ...t, empty: false as const }))];
  const cfg = { all, pillHeight, parallaxStrength, disableParallax, disableEntry, entryStagger, entryStiffness, entryDamping, entryDistance, hingeChance, hingeAngle, parallaxStiffness, parallaxDamping };
  const cfgRef = useRef(cfg);
  const kickRef = useRef(() => {});
  useEffect(() => {
    cfgRef.current = cfg;
    kickRef.current();
  });

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    type St = { e: number; ev: number; dx: number; dy: number; vx: number; vy: number };
    const st: St[] = [];
    let raf = 0;
    let prev = 0;
    let acc = 0;
    let clock = 0;
    let started = -1;
    let tx = 0;
    let ty = 0;
    let seen = false;

    const frame = (now: number) => {
      raf = 0;
      const c = cfgRef.current;
      const dt = Math.min(0.05, (now - prev) / 1000 || 0.016);
      prev = now;
      acc += dt;
      const sub = 1 / 120;
      c.all.forEach((_, i) => {
        st[i] ??= { e: 0, ev: 0, dx: 0, dy: 0, vx: 0, vy: 0 };
      });
      const W = root.clientWidth;
      let busy = false;
      while (acc >= sub) {
        acc -= sub;
        if (started >= 0) clock += sub;
        c.all.forEach((t, i) => {
          const s = (st[i] ??= { e: 0, ev: 0, dx: 0, dy: 0, vx: 0, vy: 0 });
          const entryOn = !c.disableEntry && !reduce;
          if (!entryOn) {
            s.e = 1;
            s.ev = 0;
          } else if (started >= 0 && clock >= i * c.entryStagger) {
            s.ev += (-c.entryStiffness * (s.e - 1) - c.entryDamping * s.ev) * sub;
            s.e += s.ev * sub;
          }
          const depth = c.disableParallax || reduce ? 0 : (t.depth ?? 1);
          const gx = tx * c.parallaxStrength * depth;
          const gy = ty * c.parallaxStrength * depth;
          s.vx += (-c.parallaxStiffness * (s.dx - gx) - c.parallaxDamping * s.vx) * sub;
          s.vy += (-c.parallaxStiffness * (s.dy - gy) - c.parallaxDamping * s.vy) * sub;
          s.dx += s.vx * sub;
          s.dy += s.vy * sub;
        });
      }
      c.all.forEach((t, i) => {
        const el = els.current[i];
        const s = st[i];
        if (!el || !s) return;
        const w = Math.min(t.width, W * 0.46);
        const h = c.pillHeight;
        const started_ = c.disableEntry || reduce ? true : started >= 0 && clock >= i * c.entryStagger;
        const k = s.e;
        const hinge = rand(i) < c.hingeChance;
        const side = rand(i + 50) < 0.5 ? -1 : 1;
        const ang = hinge ? c.hingeAngle * (1 - k) * side : 0;
        const py = -c.entryDistance * (1 - k);
        const pvx = (side * w) / 2;
        const pvy = -h / 2;
        el.style.width = `${w}px`;
        el.style.opacity = started_ ? String(Math.max(0, Math.min(1, k * 4)) * (t.empty ? 0.5 : 1)) : '0';
        el.style.transform = `translate(${(W * t.x) / 100 - w / 2 + s.dx}px, ${(root.clientHeight * t.y) / 100 - h / 2 + s.dy + py}px) translate(${pvx}px, ${pvy}px) rotate(${ang}deg) translate(${-pvx}px, ${-pvy}px) rotate(${t.rotate ?? 0}deg)`;
      });
      c.all.forEach((_, i) => {
        const s = st[i];
        if (!s) return;
        if (Math.abs(s.e - 1) > 0.0005 || Math.abs(s.ev) > 0.001 || Math.abs(s.vx) > 0.01 || Math.abs(s.vy) > 0.01 || Math.abs(s.dx) > 0.01) busy = true;
      });
      if (busy || (!c.disableEntry && started < 0 && seen)) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (raf) return;
      prev = performance.now();
      raf = requestAnimationFrame(frame);
    };
    kickRef.current = kick;

    const move = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2));
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2));
      kick();
    };
    const leave = () => {
      tx = 0;
      ty = 0;
      kick();
    };
    const io = new IntersectionObserver(([en]) => {
      seen = en.isIntersecting;
      if (seen && started < 0) started = 0;
      kick();
    });
    io.observe(root);
    const ro = new ResizeObserver(() => kick());
    ro.observe(root);
    root.addEventListener('pointermove', move);
    root.addEventListener('pointerleave', leave);
    root.addEventListener('pointercancel', leave);
    kick();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      root.removeEventListener('pointermove', move);
      root.removeEventListener('pointerleave', leave);
      root.removeEventListener('pointercancel', leave);
    };
  }, []);

  return (
    <div ref={rootRef} data-slot="bobbing-tags" className={[S.root, className].filter(Boolean).join(' ')} style={{ width, height, ...style }}>
      {all.map((t, i) =>
        t.empty ? (
          <span key={`e${i}`} ref={(el) => void (els.current[i] = el)} aria-hidden data-slot="bobbing-tag" data-empty="true" className={S.empty} style={{ height: pillHeight, borderRadius: pillRadius, opacity: 0 }} />
        ) : (
          <span
            key={`t${i}`}
            ref={(el) => void (els.current[i] = el)}
            data-slot="bobbing-tag"
            className={S.tag}
            style={{
              height: pillHeight,
              borderRadius: pillRadius,
              fontSize,
              fontWeight,
              opacity: 0,
              background: t.color ?? ((i - empties.length) % 2 === 0 ? 'var(--foreground)' : 'var(--card)'),
              color: t.textColor ?? (t.color ? undefined : (i - empties.length) % 2 === 0 ? 'var(--background)' : 'var(--foreground)'),
            }}
          >
            {t.label}
          </span>
        ),
      )}
    </div>
  );
}
