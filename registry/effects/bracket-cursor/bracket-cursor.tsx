'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { cn } from '@/lib/utils';

export type BracketCursorProps = {
  /** Where the cursor works: the nearest positioned parent, or the whole page. */
  scope?: 'container' | 'page';
  /** CSS selector of the elements the brackets lock onto. */
  targetSelector?: string;
  /** Colour of the brackets and dot. */
  cursorColor?: string;
  /** Colour the cursor blends to while locked onto a target. */
  cursorColorOnTarget?: string;
  /** Seconds per turn while the cursor roams; 0 stops the spin. */
  spinDuration?: number;
  /** How long the brackets take to snap onto a target, in seconds. */
  hoverDuration?: number;
  /** Lets the locked brackets lean slightly toward the pointer. */
  parallaxOn?: boolean;
  /** Hides the system cursor while this cursor is shown. */
  hideDefaultCursor?: boolean;
  /** Size of the reticle while roaming, in pixels. */
  size?: number;
  /** Length of each bracket arm, in pixels. */
  cornerSize?: number;
  /** Stroke width of the brackets, in pixels. */
  thickness?: number;
  /** Gap between a locked target and the brackets, in pixels. */
  padding?: number;
  /** Rounds the brackets to follow the target's corner radius. */
  matchRadius?: boolean;
  /** Size of the centre dot in pixels; 0 hides it. */
  dotSize?: number;
  /** CSS blend mode of the cursor; `difference` keeps it visible on any background. */
  blendMode?: string;
  /** Shows the `data-cursor-label` text of a locked target above the brackets. */
  showLabel?: boolean;
  /** Squeezes the brackets and dot while the pointer button is held. */
  clickEffect?: boolean;
  /** Limits the cursor to one element; by default it works across its scope. */
  container?: RefObject<HTMLElement | null> | HTMLElement;
  className?: string;
};

const QUARTER = Math.PI / 2;

/** A reticle of four corner brackets that spins while it roams and snaps around the element it hovers. */
export function BracketCursor({
  scope = 'container',
  targetSelector = '.cursor-target',
  cursorColor = '#ffffff',
  cursorColorOnTarget,
  spinDuration = 2,
  hoverDuration = 0.2,
  parallaxOn = true,
  hideDefaultCursor = true,
  size = 36,
  cornerSize = 12,
  thickness = 3,
  padding = 6,
  matchRadius = true,
  dotSize = 4,
  blendMode = 'difference',
  showLabel = true,
  clickEffect = true,
  container,
  className,
}: BracketCursorProps) {
  const root = useRef<HTMLDivElement>(null);
  const corners = useRef<(HTMLSpanElement | null)[]>([]);
  const dot = useRef<HTMLSpanElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const latest = useRef({ targetSelector, cursorColor, cursorColorOnTarget, spinDuration, hoverDuration, parallaxOn, size, cornerSize, thickness, padding, matchRadius, dotSize, showLabel, clickEffect });
  useEffect(() => {
    latest.current = { targetSelector, cursorColor, cursorColorOnTarget, spinDuration, hoverDuration, parallaxOn, size, cornerSize, thickness, padding, matchRadius, dotSize, showLabel, clickEffect };
  });

  useEffect(() => {
    const el = root.current;
    const tip = dot.current;
    const tag = label.current;
    if (!el || !tip || !tag) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const area = () => (container ? ('current' in container ? container.current : container) : null) ?? (scope === 'page' ? null : el);
    const aim = { x: 0, y: 0 };
    // centre, half extents, turn, corner radius and squeeze of the bracket box
    const box = { x: 0, y: 0, hw: 18, hh: 18, turn: 0, radius: 0, squeeze: 0, lock: 0 };
    let target: Element | null = null;
    let inside = false;
    let pressed = false;
    let raf = 0;
    let last = 0;
    let k = 1;
    let origin = { left: 0, top: 0 };

    const measure = () => {
      const zone = area();
      if (scope === 'page' && !zone) {
        k = 1;
        origin = { left: 0, top: 0 };
        return { w: window.innerWidth, h: window.innerHeight, left: 0, top: 0 };
      }
      const frame = el.getBoundingClientRect();
      k = frame.width / (el.offsetWidth || 1) || 1;
      origin = { left: frame.left, top: frame.top };
      const r = (zone ?? el).getBoundingClientRect();
      return { w: r.width, h: r.height, left: r.left, top: r.top };
    };

    const paint = () => {
      const p = latest.current;
      const tint = box.lock > 0.5 && p.cursorColorOnTarget ? p.cursorColorOnTarget : p.cursorColor;
      el.style.color = tint;
      el.style.opacity = inside ? '1' : '0';
      const cos = Math.cos(box.turn);
      const sin = Math.sin(box.turn);
      const hw = Math.max(p.cornerSize * 0.6, box.hw - box.squeeze);
      const hh = Math.max(p.cornerSize * 0.6, box.hh - box.squeeze);
      const arm = Math.min(p.cornerSize, hw, hh);
      [
        [-hw, -hh],
        [hw, -hh],
        [hw, hh],
        [-hw, hh],
      ].forEach(([dx, dy], i) => {
        const node = corners.current[i];
        if (!node) return;
        const x = box.x + dx * cos - dy * sin;
        const y = box.y + dx * sin + dy * cos;
        node.style.width = node.style.height = `${arm}px`;
        node.style.borderWidth = `${p.thickness}px 0 0 ${p.thickness}px`;
        node.style.borderTopLeftRadius = `${Math.min(box.radius, arm).toFixed(1)}px`;
        node.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${(box.turn + i * QUARTER).toFixed(4)}rad)`;
      });
      const dotScale = p.dotSize * (1 - 0.45 * Math.min(1, box.squeeze / 5));
      tip.style.width = tip.style.height = `${dotScale.toFixed(2)}px`;
      tip.style.transform = `translate3d(${(aim.x - dotScale / 2).toFixed(2)}px, ${(aim.y - dotScale / 2).toFixed(2)}px, 0)`;
      tag.style.opacity = p.showLabel && tag.textContent ? box.lock.toFixed(3) : '0';
      tag.style.transform = `translate3d(${(box.x - box.hw).toFixed(1)}px, ${(box.y - box.hh - 20).toFixed(1)}px, 0)`;
    };

    const tick = (now: number) => {
      raf = 0;
      const p = latest.current;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      let goal = { x: aim.x, y: aim.y, hw: p.size / 2, hh: p.size / 2, radius: 0 };
      const locked = target !== null && target.isConnected;
      if (locked && target) {
        const r = target.getBoundingClientRect();
        const cx = (r.left + r.width / 2 - origin.left) / k;
        const cy = (r.top + r.height / 2 - origin.top) / k;
        const lean = p.parallaxOn ? 0.07 : 0;
        const rounded = p.matchRadius ? parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0 : 0;
        goal = {
          x: cx + (aim.x - cx) * lean,
          y: cy + (aim.y - cy) * lean,
          hw: r.width / k / 2 + p.padding,
          hh: r.height / k / 2 + p.padding,
          radius: rounded ? rounded + p.padding : 0,
        };
      }
      const snap = still ? 1 : 1 - Math.exp((-dt * 4.6) / Math.max(0.02, p.hoverDuration));
      const follow = locked ? snap : still ? 1 : 1 - Math.exp(-dt * 38);
      box.x += (goal.x - box.x) * follow;
      box.y += (goal.y - box.y) * follow;
      box.hw += (goal.hw - box.hw) * snap;
      box.hh += (goal.hh - box.hh) * snap;
      box.radius += (goal.radius - box.radius) * snap;
      box.lock += ((locked ? 1 : 0) - box.lock) * snap;
      box.squeeze += ((pressed && p.clickEffect ? (locked ? 5 : p.size * 0.14) : 0) - box.squeeze) * (still ? 1 : 1 - Math.exp(-dt * 26));
      if (locked) {
        const rest = Math.round(box.turn / QUARTER) * QUARTER;
        box.turn += (rest - box.turn) * snap;
      } else if (p.spinDuration > 0 && !still) box.turn += (dt * Math.PI * 2) / p.spinDuration;
      if (box.turn > Math.PI * 64) box.turn -= Math.PI * 64;
      paint();
      const settled = Math.abs(goal.x - box.x) + Math.abs(goal.y - box.y) + Math.abs(goal.hw - box.hw) + Math.abs(goal.hh - box.hh) < 0.05 && Math.abs((locked ? 1 : 0) - box.lock) < 0.004;
      const spinning = !locked && p.spinDuration > 0 && !still;
      if (inside && (spinning || !settled || pressed || box.squeeze > 0.02)) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const out = () => {
      if (!inside) return;
      inside = false;
      target = null;
      pressed = false;
      paint();
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const zone = measure();
      if (event.clientX < zone.left || event.clientY < zone.top || event.clientX > zone.left + zone.w || event.clientY > zone.top + zone.h) return out();
      aim.x = (event.clientX - origin.left) / k;
      aim.y = (event.clientY - origin.top) / k;
      if (!inside) {
        inside = true;
        box.x = aim.x;
        box.y = aim.y;
      }
      let hit: Element | null = null;
      try {
        hit = event.target instanceof Element ? event.target.closest(latest.current.targetSelector) : null;
      } catch {
        hit = null;
      }
      if (hit !== target) {
        target = hit;
        if (hit) tag.textContent = hit.getAttribute('data-cursor-label') ?? '';
      }
      wake();
    };
    const onDown = () => {
      pressed = true;
      wake();
    };
    const onUp = () => {
      pressed = false;
      wake();
    };

    const html = document.documentElement;
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('scroll', wake, { passive: true, capture: true });
    window.addEventListener('blur', out);
    html.addEventListener('pointerleave', out);
    paint();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('scroll', wake, { capture: true });
      window.removeEventListener('blur', out);
      html.removeEventListener('pointerleave', out);
    };
  }, [scope, container]);

  useEffect(() => {
    const zone = (container ? ('current' in container ? container.current : container) : null) ?? (scope === 'page' ? document.documentElement : root.current?.parentElement);
    if (!hideDefaultCursor || !zone || window.matchMedia('(pointer: coarse)').matches) return;
    const mark = `pk-tc-${Math.random().toString(36).slice(2, 8)}`;
    const style = document.createElement('style');
    zone.setAttribute('data-target-cursor-area', mark);
    style.textContent = `[data-target-cursor-area="${mark}"], [data-target-cursor-area="${mark}"] * { cursor: none !important; }`;
    document.head.appendChild(style);
    return () => {
      style.remove();
      zone.removeAttribute('data-target-cursor-area');
    };
  }, [hideDefaultCursor, scope, container]);

  return (
    <div
      ref={root}
      aria-hidden
      data-slot="bracket-cursor"
      className={cn('pointer-events-none absolute inset-0 z-10 overflow-hidden', className)}
      style={{ mixBlendMode: blendMode as never, color: cursorColor, opacity: 0, transition: 'opacity 0.15s ease, color 0.2s ease', ...(scope === 'page' ? { position: 'fixed', zIndex: 9999 } : null) }}
    >
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          ref={(node) => {
            corners.current[i] = node;
          }}
          style={{ position: 'absolute', left: 0, top: 0, boxSizing: 'border-box', borderStyle: 'solid', borderColor: 'currentColor', transformOrigin: '0 0', willChange: 'transform' }}
        />
      ))}
      <span ref={dot} style={{ position: 'absolute', left: 0, top: 0, borderRadius: '50%', background: 'currentColor', willChange: 'transform' }} />
      <span ref={label} style={{ position: 'absolute', left: 0, top: 0, font: '500 11px/1 ui-sans-serif, system-ui, sans-serif', whiteSpace: 'nowrap', opacity: 0, willChange: 'transform' }} />
    </div>
  );
}
