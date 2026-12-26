'use client';

import { useEffect, useRef, type CSSProperties, type RefObject } from 'react';
import { cn } from '@/lib/utils';

export type AxisCursorProps = {
  /** Where the lines run: the nearest positioned parent, or the whole page. */
  scope?: 'container' | 'page';
  /** Colour of the lines, labels and brackets; any CSS colour. */
  color?: string;
  /** Keeps the crosshair inside this element, which needs a position other than static; without it the lines fill the nearest positioned parent. */
  containerRef?: RefObject<HTMLElement | null>;
  /** Line thickness in pixels. */
  thickness?: number;
  /** Opacity of everything the crosshair draws. */
  opacity?: number;
  /** Stroke style of the two lines. */
  lineStyle?: 'solid' | 'dashed' | 'dotted';
  /** Empty space in pixels left around the pointer where the lines would cross. */
  gap?: number;
  /** How much the lines fade out toward the edges, 0 to 1. */
  fade?: number;
  /** How far the lines trail behind the pointer; 0 sticks to it. */
  smoothing?: number;
  /** Shows the pointer position where the lines meet the edges, and the size of a locked target. */
  showCoordinates?: boolean;
  /** What happens over a target: `lock` frames it with corner brackets and measures it, `glitch` shakes the lines like a bad signal. */
  targetEffect?: 'lock' | 'glitch' | 'none';
  /** CSS selector of the elements the crosshair reacts to. */
  targetSelector?: string;
  /** Sends a ring out from the pointer on every click or tap. */
  clickPulse?: boolean;
  /** Hides the system cursor inside the area and marks the pointer with a dot instead. */
  hideCursor?: boolean;
  /** `difference` inverts whatever is under the lines, so they stay visible on any background. */
  blendMode?: 'normal' | 'difference';
  className?: string;
  style?: CSSProperties;
};

type Box = { x: number; y: number; w: number; h: number };

/** Two full-length hairlines that cross at the pointer, read out its position and frame the targets it hovers. */
export function AxisCursor({
  scope = 'container',
  color = '#ffffff',
  containerRef,
  thickness = 1,
  opacity = 0.85,
  lineStyle = 'solid',
  gap = 0,
  fade = 0,
  smoothing = 0.35,
  showCoordinates = true,
  targetEffect = 'lock',
  targetSelector = 'a, button, [data-crosshair-target]',
  clickPulse = true,
  hideCursor = false,
  blendMode = 'normal',
  className,
  style,
}: AxisCursorProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ color, thickness, opacity, lineStyle, gap, fade, smoothing, showCoordinates, targetEffect, targetSelector, clickPulse, hideCursor });
  useEffect(() => {
    latest.current = { color, thickness, opacity, lineStyle, gap, fade, smoothing, showCoordinates, targetEffect, targetSelector, clickPulse, hideCursor };
  });

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const aim = { x: 0, y: 0 };
    const at = { x: 0, y: 0 };
    const frameBox: Box = { x: 0, y: 0, w: 0, h: 0 };
    const pulses: { x: number; y: number; age: number }[] = [];
    let target: Box | null = null;
    let lock = 0;
    let shown = 0;
    let inside = false;
    let w = 1;
    let h = 1;
    let dpr = 1;
    let raf = 0;
    let last = 0;
    let visible = true;
    let ink = '#888';
    let paper = '#fff';
    let edge = 'transparent';
    let seen = '';

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = scope === 'page' ? window.innerWidth : el.offsetWidth || 1;
      h = scope === 'page' ? window.innerHeight : el.offsetHeight || 1;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
    };

    const readColor = () => {
      el.style.color = latest.current.color;
      ink = getComputedStyle(el).color;
      const [r = 0, g = 0, b = 0] = (ink.match(/[\d.]+/g) ?? []).map(Number);
      edge = `rgba(${r}, ${g}, ${b}, ${(1 - Math.min(1, Math.max(0, latest.current.fade))).toFixed(3)})`;
      paper = r * 0.299 + g * 0.587 + b * 0.114 > 140 ? '#111' : '#fff';
    };

    const line = (x1: number, y1: number, x2: number, y2: number, alpha: number, shake: number) => {
      const p = latest.current;
      const horizontal = y1 === y2;
      const len = horizontal ? w : h;
      if (p.fade > 0) {
        const g = horizontal ? ctx.createLinearGradient(0, 0, w, 0) : ctx.createLinearGradient(0, 0, 0, h);
        const mid = Math.min(0.98, Math.max(0.02, (horizontal ? at.x : at.y) / len));
        g.addColorStop(0, edge);
        g.addColorStop(mid, ink);
        g.addColorStop(1, edge);
        ctx.strokeStyle = g;
      } else ctx.strokeStyle = ink;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      if (shake > 0) {
        const parts = 16;
        for (let i = 0; i < parts; i++) {
          const off = Math.random() < 0.55 ? (Math.random() - 0.5) * 2 * shake : 0;
          const a = i / parts;
          const b = (i + 1) / parts;
          if (horizontal) {
            ctx.moveTo(x1 + (x2 - x1) * a, y1 + off);
            ctx.lineTo(x1 + (x2 - x1) * b, y1 + off);
          } else {
            ctx.moveTo(x1 + off, y1 + (y2 - y1) * a);
            ctx.lineTo(x1 + off, y1 + (y2 - y1) * b);
          }
        }
      } else {
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();
    };

    const label = (text: string, cx: number, cy: number, alpha: number) => {
      ctx.font = '500 12px ui-monospace, SFMono-Regular, Menlo, monospace';
      const tw = ctx.measureText(text).width + 10;
      const x = Math.min(w - tw - 2, Math.max(2, cx - tw / 2));
      const y = Math.min(h - 18, Math.max(2, cy - 8));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.roundRect(x, y, tw, 16, 3);
      ctx.fill();
      ctx.fillStyle = paper;
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x + 5, y + 8.5);
    };

    const draw = () => {
      const p = latest.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (shown < 0.004 && !pulses.length) return;
      const base = p.opacity * shown;
      const snap = (v: number) => Math.round(v) + (p.thickness % 2 ? 0.5 : 0);
      const x = snap(at.x);
      const y = snap(at.y);
      const dim = p.targetEffect === 'lock' ? 1 - 0.62 * lock : 1;
      const shake = p.targetEffect === 'glitch' && !still ? 5 * lock : 0;
      ctx.lineWidth = p.thickness;
      ctx.setLineDash(p.lineStyle === 'dashed' ? [6, 5] : p.lineStyle === 'dotted' ? [p.thickness, p.thickness * 3] : []);
      const hole = p.gap;
      if (hole > 0) {
        line(0, y, x - hole, y, base * dim, shake);
        line(x + hole, y, w, y, base * dim, shake);
        line(x, 0, x, y - hole, base * dim, shake);
        line(x, y + hole, x, h, base * dim, shake);
      } else {
        line(0, y, w, y, base * dim, shake);
        line(x, 0, x, h, base * dim, shake);
      }
      ctx.setLineDash([]);
      if (p.hideCursor) {
        ctx.globalAlpha = base;
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(aim.x, aim.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (p.showCoordinates && lock < 0.98) {
        label(String(Math.round(at.x)), x, 9, base * (1 - lock));
        label(String(Math.round(at.y)), 16, y, base * (1 - lock));
      }
      if (p.targetEffect === 'lock' && lock > 0.01) {
        const b = frameBox;
        const arm = Math.min(14, b.w / 3, b.h / 3);
        ctx.globalAlpha = base * lock;
        ctx.strokeStyle = ink;
        ctx.lineWidth = Math.max(1, p.thickness);
        ctx.beginPath();
        for (const [cx, cy, sx, sy] of [
          [b.x, b.y, 1, 1],
          [b.x + b.w, b.y, -1, 1],
          [b.x + b.w, b.y + b.h, -1, -1],
          [b.x, b.y + b.h, 1, -1],
        ]) {
          ctx.moveTo(cx + sx * arm, cy);
          ctx.lineTo(cx, cy);
          ctx.lineTo(cx, cy + sy * arm);
        }
        ctx.stroke();
        if (p.showCoordinates && target) label(`${Math.round(target.w)} × ${Math.round(target.h)}`, b.x + b.w / 2, b.y + b.h + 15, base * lock);
      }
      for (const pulse of pulses) {
        const k = pulse.age / 0.55;
        ctx.globalAlpha = p.opacity * (1 - k) ** 1.5;
        ctx.strokeStyle = ink;
        ctx.lineWidth = Math.max(1, p.thickness);
        ctx.beginPath();
        ctx.arc(pulse.x, pulse.y, 6 + 44 * (1 - (1 - k) ** 3), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      raf = 0;
      const p = latest.current;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (seen !== p.color + p.fade) {
        seen = p.color + p.fade;
        readColor();
      }
      const locked = target && p.targetEffect !== 'none';
      const goal = locked && p.targetEffect === 'lock' && target ? { x: target.x + target.w / 2, y: target.y + target.h / 2 } : aim;
      const follow = still || p.smoothing <= 0 ? 1 : 1 - Math.exp(-dt * (5.5 / p.smoothing ** 1.3));
      at.x += (goal.x - at.x) * follow;
      at.y += (goal.y - at.y) * follow;
      const ease = still ? 1 : 1 - Math.exp(-dt * 16);
      lock += ((locked ? 1 : 0) - lock) * ease;
      shown += ((inside ? 1 : 0) - shown) * (still ? 1 : 1 - Math.exp(-dt * 14));
      if (target) {
        const pad = 7;
        const to = { x: target.x - pad, y: target.y - pad, w: target.w + pad * 2, h: target.h + pad * 2 };
        if (lock < 0.05) Object.assign(frameBox, { x: aim.x - 10, y: aim.y - 10, w: 20, h: 20 });
        frameBox.x += (to.x - frameBox.x) * ease;
        frameBox.y += (to.y - frameBox.y) * ease;
        frameBox.w += (to.w - frameBox.w) * ease;
        frameBox.h += (to.h - frameBox.h) * ease;
      }
      for (let i = pulses.length - 1; i >= 0; i--) if ((pulses[i].age += dt) > 0.55) pulses.splice(i, 1);
      draw();
      const busy =
        pulses.length > 0 || Math.abs(goal.x - at.x) + Math.abs(goal.y - at.y) > 0.05 || Math.abs((locked ? 1 : 0) - lock) > 0.004 || Math.abs((inside ? 1 : 0) - shown) > 0.004 || (lock > 0.5 && p.targetEffect === 'glitch' && !still);
      if (busy && visible) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (raf || !visible) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const local = (event: PointerEvent) => {
      if (scope === 'page') return { x: event.clientX, y: event.clientY, k: 1, left: 0, top: 0 };
      const box = el.getBoundingClientRect();
      const k = box.width / (el.offsetWidth || 1) || 1;
      return { x: (event.clientX - box.left) / k, y: (event.clientY - box.top) / k, k, left: box.left, top: box.top };
    };
    const out = () => {
      if (!inside) return;
      inside = false;
      target = null;
      wake();
    };
    const onMove = (event: PointerEvent) => {
      const { x, y, k, left, top } = local(event);
      if (x < 0 || y < 0 || x > w || y > h) return out();
      aim.x = x;
      aim.y = y;
      if (!inside) {
        inside = true;
        at.x = x;
        at.y = y;
        readColor();
      }
      let hit: Element | null = null;
      try {
        hit = event.target instanceof Element ? event.target.closest(latest.current.targetSelector) : null;
      } catch {
        hit = null;
      }
      const root = scope === 'page' ? document.body : (containerRef?.current ?? el.parentElement);
      if (hit && root?.contains(hit)) {
        const r = hit.getBoundingClientRect();
        target = { x: (r.left - left) / k, y: (r.top - top) / k, w: r.width / k, h: r.height / k };
      } else target = null;
      wake();
    };
    const onDown = (event: PointerEvent) => {
      const { x, y } = local(event);
      if (!latest.current.clickPulse || still || x < 0 || y < 0 || x > w || y > h) return;
      pulses.push({ x, y, age: 0 });
      wake();
    };

    resize();
    readColor();
    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });
    ro.observe(el);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(el);
    const html = document.documentElement;
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('resize', resize);
    window.addEventListener('blur', out);
    html.addEventListener('pointerleave', out);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('resize', resize);
      window.removeEventListener('blur', out);
      html.removeEventListener('pointerleave', out);
    };
  }, [scope, containerRef]);

  useEffect(() => {
    const host = scope === 'page' ? document.documentElement : (containerRef?.current ?? canvas.current?.parentElement);
    if (!hideCursor || !host) return;
    const style = document.createElement('style');
    const mark = `pk-ch-${Math.random().toString(36).slice(2, 8)}`;
    host.setAttribute('data-crosshair-area', mark);
    style.textContent = `[data-crosshair-area="${mark}"], [data-crosshair-area="${mark}"] * { cursor: none !important; }`;
    document.head.appendChild(style);
    return () => {
      style.remove();
      host.removeAttribute('data-crosshair-area');
    };
  }, [hideCursor, scope, containerRef]);

  return (
    <canvas
      ref={canvas}
      aria-hidden
      data-slot="axis-cursor"
      className={cn('pointer-events-none absolute inset-0 z-10 block size-full', className)}
      style={{ mixBlendMode: blendMode, ...style, ...(scope === 'page' ? { position: 'fixed', zIndex: 50 } : null) }}
    />
  );
}
