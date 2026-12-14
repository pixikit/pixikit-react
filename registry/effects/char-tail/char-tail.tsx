'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { clamp, createLoop, fitCanvas, reducedMotion, trackPointer, watchVisible } from '@/lib/pixikit/pointer-field';

export type CharTailProps = {
  /** Size of the grid cells, in pixels. */
  size?: number;
  /** Colour of the characters. */
  color?: string;
  /** Colour of the active cells. */
  backgroundColor?: string;
  /** Fades the cells out one by one; off keeps them solid until they vanish. */
  enableFade?: boolean;
  /** Brush size: how far from the pointer cells light up. */
  spread?: number;
  /** Seconds a cell stays lit. */
  persistence?: number;
  /** Opacity of the whole trail. */
  opacity?: number;
  /** Adds a soft glow around the lit cells. */
  enableBloom?: boolean;
  /** How strong the glow is. */
  bloomStrength?: number;
  /** How far the glow spreads, 0 to 1 of a cell. */
  bloomRadius?: number;
  /** Splits the colours apart at the edges. */
  enableChromaticAberration?: boolean;
  /** How far the colours split, as a share of the width. */
  chromaticAberrationOffset?: number;
  /** The characters a cell can show; each cell picks one at random. */
  characters?: string;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'relative isolate overflow-hidden',
  canvas: 'pointer-events-none absolute inset-0 z-10 block size-full',
};

/** A trail of characters on a grid that lights up cell by cell behind the pointer. */
export function CharTail({
  size = 40,
  color = '#00ff00',
  backgroundColor = '#ffffff',
  enableFade = false,
  spread = 20,
  persistence = 2,
  opacity = 1,
  enableBloom = false,
  bloomStrength = 2,
  bloomRadius = 0.4,
  enableChromaticAberration = false,
  chromaticAberrationOffset = 0.005,
  characters = '✶✷$☺✦☉∗ϟ▵.;.',
  children,
  className,
  style,
}: CharTailProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ size, color, backgroundColor, enableFade, spread, persistence, opacity, enableBloom, bloomStrength, bloomRadius, enableChromaticAberration, chromaticAberrationOffset, characters });
  const wake = useRef(() => {});
  useEffect(() => {
    latest.current = { size, color, backgroundColor, enableFade, spread, persistence, opacity, enableBloom, bloomStrength, bloomRadius, enableChromaticAberration, chromaticAberrationOffset, characters };
    wake.current();
  });

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const layer = document.createElement('canvas');
    const lctx = layer.getContext('2d');
    const tint = document.createElement('canvas');
    const tctx = tint.getContext('2d');
    if (!lctx || !tctx) return;
    const still = reducedMotion();
    let w = 1;
    let h = 1;
    let dpr = 1;
    let cell = 40;
    let cols = 1;
    let rows = 1;
    let heat = new Float32Array(1);
    let glyph = new Uint16Array(1);
    let last: { x: number; y: number } | null = null;

    const sizeGrid = () => {
      ({ w, h, dpr } = fitCanvas(el, 'container', 2));
      layer.width = tint.width = el.width;
      layer.height = tint.height = el.height;
      cell = Math.max(4, latest.current.size);
      cols = Math.ceil(w / cell);
      rows = Math.ceil(h / cell);
      heat = new Float32Array(cols * rows);
      glyph = new Uint16Array(cols * rows);
    };

    const stamp = (x: number, y: number) => {
      const p = latest.current;
      const R = Math.max(1, p.spread) * 4;
      const c0 = Math.max(0, Math.floor((x - R) / cell));
      const c1 = Math.min(cols - 1, Math.floor((x + R) / cell));
      const r0 = Math.max(0, Math.floor((y - R) / cell));
      const r1 = Math.min(rows - 1, Math.floor((y + R) / cell));
      const count = Math.max(1, Array.from(p.characters).length);
      const under = Math.floor(y / cell) * cols + Math.floor(x / cell);
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const i = r * cols + c;
          const d = Math.hypot((c + 0.5) * cell - x, (r + 0.5) * cell - y);
          if (d > R && i !== under) continue;
          if (heat[i] <= 0) glyph[i] = Math.floor(Math.random() * count);
          heat[i] = Math.max(heat[i], 1 - Math.min(1, d / Math.max(R, cell)) * 0.5);
        }
      }
    };

    const composite = (p: typeof latest.current) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.globalCompositeOperation = 'source-over';
      if (p.enableChromaticAberration && !still) {
        const o = p.chromaticAberrationOffset * w * dpr;
        const split: [string, number, number][] = [['#f00', -o, o], ['#0f0', 0, 0], ['#00f', o, -o]];
        for (const [tone, ox, oy] of split) {
          tctx.globalCompositeOperation = 'source-over';
          tctx.clearRect(0, 0, tint.width, tint.height);
          tctx.drawImage(layer, 0, 0);
          tctx.globalCompositeOperation = 'multiply';
          tctx.fillStyle = tone;
          tctx.fillRect(0, 0, tint.width, tint.height);
          tctx.globalCompositeOperation = 'destination-in';
          tctx.drawImage(layer, 0, 0);
          ctx.globalCompositeOperation = 'lighter';
          ctx.drawImage(tint, ox, oy);
        }
      } else ctx.drawImage(layer, 0, 0);
      if (p.enableBloom && p.bloomStrength > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.filter = `blur(${Math.max(0.5, p.bloomRadius * cell * 1.2 * dpr)}px)`;
        const passes = Math.ceil(p.bloomStrength / 2);
        ctx.globalAlpha = clamp((p.bloomStrength / passes) * 0.22);
        for (let i = 0; i < passes; i++) ctx.drawImage(layer, 0, 0);
        ctx.filter = 'none';
        ctx.globalAlpha = 1;
      }
      ctx.globalCompositeOperation = 'source-over';
    };

    const loop = createLoop((dt) => {
      const p = latest.current;
      if (Math.max(4, p.size) !== cell) sizeGrid();
      const life = still ? Math.min(p.persistence, 0.3) : Math.max(0.05, p.persistence);
      const chars = Array.from(p.characters);
      lctx.setTransform(1, 0, 0, 1, 0, 0);
      lctx.clearRect(0, 0, layer.width, layer.height);
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lctx.font = `700 ${cell * 0.7}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      lctx.textAlign = 'center';
      lctx.textBaseline = 'middle';
      const a = clamp(p.opacity);
      let live = false;
      for (let i = 0; i < heat.length; i++) {
        if (heat[i] <= 0) continue;
        heat[i] = Math.max(0, heat[i] - dt / life);
        if (heat[i] <= 0) continue;
        live = true;
        const c = i % cols;
        const r = (i - c) / cols;
        const alpha = (p.enableFade ? heat[i] : 1) * a;
        lctx.globalAlpha = alpha;
        lctx.fillStyle = p.backgroundColor;
        lctx.fillRect(c * cell, r * cell, cell, cell);
        const ch = chars[glyph[i] % Math.max(1, chars.length)];
        if (ch && ch !== ' ') {
          lctx.fillStyle = p.color;
          lctx.fillText(ch, c * cell + cell / 2, r * cell + cell / 2 + cell * 0.04);
        }
      }
      lctx.globalAlpha = 1;
      composite(p);
      return live;
    });

    wake.current = loop.wake;
    sizeGrid();
    const ro = new ResizeObserver(() => {
      sizeGrid();
      loop.wake();
    });
    ro.observe(el);
    const unwatch = watchVisible(el, 'container', loop.setVisible);
    const stop = trackPointer(el, 'container', {
      enter: (p) => {
        last = { x: p.x, y: p.y };
      },
      move: (p) => {
        const from = last ?? p;
        const n = Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / (cell * 0.5)));
        for (let s = 1; s <= n; s++) stamp(from.x + ((p.x - from.x) * s) / n, from.y + ((p.y - from.y) * s) / n);
        last = { x: p.x, y: p.y };
        loop.wake();
      },
      leave: () => {
        last = null;
      },
    });
    return () => {
      loop.stop();
      ro.disconnect();
      unwatch();
      stop();
    };
  }, []);

  return (
    <div ref={root} data-slot="char-tail" className={cn(S.root, className)} style={style}>
      {children}
      <canvas ref={canvas} aria-hidden className={S.canvas} />
    </div>
  );
}
