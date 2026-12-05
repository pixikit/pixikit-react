'use client';

import { Children, useEffect, useRef, type ReactNode } from 'react';
import './static-text.css';

export type StaticTextProps = {
  /** The text to draw. */
  children?: ReactNode;
  /** The font size as any CSS size, or a number in pixels. */
  fontSize?: number | string;
  /** The font weight. */
  fontWeight?: string | number;
  /** The font family; inherit uses the surrounding font. */
  fontFamily?: string;
  /** The text colour; follows the surrounding text by default, theme switches included. */
  color?: string;
  /** Split the text into offset colour copies that tear apart with the fuzz, 0 to 1. */
  colorSplit?: number;
  /** What raises the fuzz: hover reacts to the pointer, always holds the hover intensity, click fires a burst that eases back. */
  trigger?: 'hover' | 'always' | 'click';
  /** Raise the fuzz to the hover intensity while the pointer is over the text, when trigger is hover. */
  enableHover?: boolean;
  /** How strong the fuzz is at rest. */
  baseIntensity?: number;
  /** How strong the fuzz is while hovered, held with always, or hit with each click. */
  hoverIntensity?: number;
  /** The furthest the strips can shift, in pixels. */
  fuzzRange?: number;
  /** The thickness of each shifted strip, in pixels. */
  sliceSize?: number;
  /** The frame rate cap. */
  fps?: number;
  /** Which way the strips shift. */
  direction?: 'horizontal' | 'vertical' | 'both';
  /** How many frames the fuzz takes to ease between intensities; 0 switches at once. */
  transitionDuration?: number;
  /** Fade the text in as heavy, coarse static that resolves into clean letters the first time it is seen. */
  intro?: boolean;
  /** Milliseconds the intro takes to resolve. */
  introDuration?: number;
  /** A short burst of full intensity on click, when trigger is hover or always. */
  clickEffect?: boolean;
  /** Add bursts of full intensity at a regular interval. */
  glitchMode?: boolean;
  /** Milliseconds between glitch bursts. */
  glitchInterval?: number;
  /** Milliseconds each glitch burst lasts. */
  glitchDuration?: number;
  /** Two or more colours to fill the text with a left to right gradient. */
  gradient?: string[] | null;
  /** Extra space between letters, in pixels. */
  letterSpacing?: number;
  className?: string;
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const cls = {
  root: 'pk-static-text',
};

const QUERY = '(prefers-reduced-motion: reduce)';

/** Text drawn on a canvas in thin strips that shake apart, harder on hover. */
export function StaticText({
  children,
  fontSize = 'clamp(2rem, 8vw, 8rem)',
  fontWeight = 900,
  fontFamily = 'inherit',
  color = 'currentColor',
  colorSplit = 0,
  trigger = 'hover',
  enableHover = true,
  baseIntensity = 0.18,
  hoverIntensity = 0.5,
  fuzzRange = 30,
  sliceSize = 1,
  fps = 60,
  direction = 'horizontal',
  transitionDuration = 0,
  intro = false,
  introDuration = 1400,
  clickEffect = false,
  glitchMode = false,
  glitchInterval = 2000,
  glitchDuration = 200,
  gradient = null,
  letterSpacing = 0,
  className,
}: StaticTextProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const text = Children.toArray(children)
    .filter((child) => typeof child === 'string' || typeof child === 'number')
    .join('');
  const fill = gradient?.join('|') ?? '';

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !text) return;
    const still = window.matchMedia(QUERY).matches;
    const stops = fill ? fill.split('|') : [];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sideways = direction !== 'vertical';
    const upDown = direction !== 'horizontal';
    const padX = sideways ? fuzzRange + 20 : 10;
    const padY = upDown ? fuzzRange + 20 : 4;

    let sources: HTMLCanvasElement[] = [];
    let mode: GlobalCompositeOperation = 'source-over';
    let textW = 0;
    let textH = 0;
    let ink = '';
    const stage = document.createElement('canvas');
    const stageCtx = stage.getContext('2d');

    // Draws the text once, off screen; the strips are cut from it every frame.
    const build = () => {
      canvas.style.fontSize = typeof fontSize === 'number' ? `${fontSize}px` : fontSize;
      canvas.style.color = color;
      const style = getComputedStyle(canvas);
      const px = parseFloat(style.fontSize) || 16;
      const family = fontFamily === 'inherit' ? style.fontFamily : fontFamily;
      const font = `${fontWeight} ${px}px ${family}`;
      ink = style.color;
      ctx.font = font;
      const chars = Array.from(text);
      const widths = chars.map((char) => ctx.measureText(char).width);
      const whole = ctx.measureText(text);
      const width = letterSpacing ? widths.reduce((sum, w) => sum + w + letterSpacing, -letterSpacing) : whole.width;
      const ascent = whole.actualBoundingBoxAscent || px * 0.8;
      const descent = whole.actualBoundingBoxDescent || px * 0.2;
      const bleed = Math.ceil(px * 0.08);
      textW = Math.ceil(width) + bleed * 2;
      textH = Math.ceil(ascent + descent) + bleed * 2;

      const draw = (tint: string | null, blend: GlobalCompositeOperation) => {
        const off = document.createElement('canvas');
        off.width = Math.ceil(textW * dpr);
        off.height = Math.ceil(textH * dpr);
        const c = off.getContext('2d');
        if (!c) return off;
        c.scale(dpr, dpr);
        c.font = font;
        c.textBaseline = 'alphabetic';
        const letters = () => {
          if (!letterSpacing) c.fillText(text, bleed, bleed + ascent);
          else {
            let x = bleed;
            chars.forEach((char, i) => {
              c.fillText(char, x, bleed + ascent);
              x += widths[i] + letterSpacing;
            });
          }
        };
        if (stops.length > 1) {
          const paint = c.createLinearGradient(bleed, 0, bleed + width, 0);
          stops.forEach((stop, i) => paint.addColorStop(i / (stops.length - 1), stop));
          c.fillStyle = paint;
        } else c.fillStyle = stops[0] ?? ink;
        letters();
        if (tint) {
          // The letters are kept as one image so spaced-out glyphs clip the tint in a single pass.
          const shape = document.createElement('canvas');
          shape.width = off.width;
          shape.height = off.height;
          shape.getContext('2d')?.drawImage(off, 0, 0);
          c.globalCompositeOperation = blend;
          c.fillStyle = tint;
          c.fillRect(0, 0, textW, textH);
          c.globalCompositeOperation = 'destination-in';
          c.drawImage(shape, 0, 0, textW, textH);
        }
        return off;
      };

      if (colorSplit > 0) {
        const [r, g, b] = (ink.match(/[\d.]+/g) ?? ['0', '0', '0']).map(Number);
        const dark = 0.299 * r + 0.587 * g + 0.114 * b < 128 && stops.length < 2;
        // Light text splits into red, green and blue that add back up; dark text into cyan, magenta and yellow that multiply.
        sources = dark
          ? [draw('#00ffff', 'lighter'), draw('#ff00ff', 'lighter'), draw('#ffff00', 'lighter')]
          : [draw('#ff0000', 'multiply'), draw('#00ff00', 'multiply'), draw('#0000ff', 'multiply')];
        mode = dark ? 'multiply' : 'lighter';
      } else {
        sources = [draw(null, 'source-over')];
        mode = 'source-over';
      }

      const cssW = textW + padX * 2;
      const cssH = textH + padY * 2;
      canvas.width = Math.ceil(cssW * dpr);
      canvas.height = Math.ceil(cssH * dpr);
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
      stage.width = canvas.width;
      stage.height = canvas.height;
    };

    const strips = (target: CanvasRenderingContext2D, level: number, slice: number, alpha: number) => {
      target.setTransform(dpr, 0, 0, dpr, 0, 0);
      target.clearRect(0, 0, textW + padX * 2, textH + padY * 2);
      target.globalAlpha = alpha;
      target.globalCompositeOperation = mode;
      const split = colorSplit * fuzzRange * 0.25;
      sources.forEach((source, n) => {
        const lean = sources.length > 1 ? (n - 1) * split * (0.4 + level) : 0;
        if (!sideways) {
          target.drawImage(source, 0, 0, source.width, source.height, padX + lean, padY, textW, textH);
          return;
        }
        for (let y = 0; y < textH; y += slice) {
          const dx = level * (Math.random() - 0.5) * fuzzRange + lean;
          target.drawImage(source, 0, y * dpr, source.width, slice * dpr, padX + dx, padY + y, textW, slice);
        }
      });
      target.globalAlpha = 1;
      target.globalCompositeOperation = 'source-over';
    };

    const render = (level: number, slice: number, alpha: number) => {
      if (!upDown || !stageCtx) {
        strips(ctx, level, slice, alpha);
        return;
      }
      strips(stageCtx, level, slice, alpha);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const step = Math.max(1, Math.round(slice * dpr));
      for (let x = 0; x < canvas.width; x += step) {
        const dy = level * (Math.random() - 0.5) * fuzzRange * dpr;
        ctx.drawImage(stage, x, 0, step, stage.height, x, dy, step, stage.height);
      }
    };

    build();
    if (still) {
      render(0, textH, 1);
      return;
    }

    let frame = 0;
    let last = 0;
    let visible = false;
    let hovering = false;
    let level = baseIntensity;
    let burst = 0;
    let burstUntil = 0;
    let glitchAt = performance.now() + glitchInterval;
    let born = 0;
    let checked = 0;
    const slice = Math.max(1, sliceSize);

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < 1000 / Math.max(1, fps) - 1) return;
      last = now;
      if (now - checked > 600) {
        checked = now;
        if (getComputedStyle(canvas).color !== ink) build();
      }
      let goal = baseIntensity;
      if (trigger === 'always') goal = hoverIntensity;
      else if (trigger === 'hover' && enableHover && hovering) goal = hoverIntensity;
      level = transitionDuration > 0 ? level + (goal - level) / transitionDuration : goal;
      burst *= 0.9;
      let shown = Math.max(level, burst);
      if (now < burstUntil) shown = 1;
      if (glitchMode) {
        if (now >= glitchAt + glitchDuration) glitchAt = now + glitchInterval;
        else if (now >= glitchAt) shown = 1;
      }
      if (intro && born) {
        const t = Math.min(1, (now - born) / Math.max(1, introDuration));
        if (t < 1) {
          render(Math.max(shown, 1.4 * (1 - t)), Math.max(slice, Math.round(1 + 7 * (1 - t))), t);
          return;
        }
      }
      render(shown, slice, 1);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (visible) frame = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !born) born = performance.now();
      run();
    });
    io.observe(canvas);

    const onMove = (event: PointerEvent) => {
      hovering =
        event.offsetX >= padX && event.offsetX <= padX + textW && event.offsetY >= padY && event.offsetY <= padY + textH;
    };
    const onLeave = () => {
      hovering = false;
    };
    const onDown = () => {
      if (trigger === 'click') burst = Math.max(burst, hoverIntensity);
      else if (clickEffect) burstUntil = performance.now() + 150;
    };
    const onResize = () => build();
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('resize', onResize);
    document.fonts?.ready.then(() => frame && build());
    return () => {
      cancelAnimationFrame(frame);
      frame = 0;
      io.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('resize', onResize);
    };
  }, [text, fontSize, fontWeight, fontFamily, color, colorSplit, trigger, enableHover, baseIntensity, hoverIntensity, fuzzRange, sliceSize, fps, direction, transitionDuration, intro, introDuration, clickEffect, glitchMode, glitchInterval, glitchDuration, fill, letterSpacing]);

  return (
    <canvas
      ref={ref}
      data-slot="static-text"
      role="img"
      aria-label={text}
      className={cn(cls.root, className)}
      style={{ cursor: trigger === 'click' || clickEffect ? 'pointer' : undefined }}
    />
  );
}
