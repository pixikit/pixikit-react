'use client';

import { Children, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type ScrambleHoverProps = {
  /** The text to scramble. */
  children?: ReactNode;
  /** What happens to letters near the pointer: they scramble, rise, blur, or swell like a lens. */
  effect?: 'scramble' | 'lift' | 'blur' | 'magnify';
  /** The distance from the pointer, in pixels, within which letters react. */
  radius?: number;
  /** How far letters lift, how much they blur, or how much they magnify. */
  strength?: number;
  /** Seconds lifted, blurred or magnified letters take to settle after the pointer moves on. */
  trail?: number;
  /** Seconds a letter right under the pointer keeps scrambling; also the pace of the intro and the click burst. */
  duration?: number;
  /** How often a scrambling letter swaps to a new character; higher flickers faster. */
  speed?: number;
  /** Clicking sends a wave outward from the click point, carrying the current effect. */
  clickBurst?: boolean;
  /** The characters shown while a letter is scrambled. */
  scrambleChars?: string;
  /** The colour of letters while they are scrambled; empty keeps the text colour. */
  scrambleColor?: string;
  /** The text colour; empty follows the surrounding text. */
  color?: string;
  /** The font; empty keeps the default monospace. */
  fontFamily?: string;
  /** Decode the whole text from scrambled characters the first time it scrolls into view. */
  intro?: boolean;
  className?: string;
  style?: CSSProperties;
};

const cls = {
  root: 'relative m-0 block max-w-[800px] font-mono text-[clamp(14px,4vw,32px)] whitespace-pre-wrap',
  sr: 'absolute size-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)]',
  word: 'inline-block whitespace-pre',
  char: 'inline-block will-change-transform',
};

const QUERY = '(prefers-reduced-motion: reduce)';

/** Changes a letter in place, keeping the text node React rendered. */
function write(span: HTMLElement, value: string) {
  if (span.firstChild) span.firstChild.nodeValue = value;
}
const WAVE = 900;

/** Letters near the pointer scramble, lift, blur or swell, with a click wave and a decoding intro. */
export function ScrambleHover({
  children,
  effect = 'scramble',
  radius = 100,
  strength = 1,
  trail = 0.6,
  duration = 1.2,
  speed = 0.5,
  clickBurst = true,
  scrambleChars = '.:',
  scrambleColor = '',
  color = '',
  fontFamily = '',
  intro = true,
  className,
  style,
}: ScrambleHoverProps) {
  const root = useRef<HTMLParagraphElement>(null);
  const text = Children.toArray(children)
    .filter((child) => typeof child === 'string' || typeof child === 'number')
    .join('');

  useEffect(() => {
    const box = root.current;
    if (!box || window.matchMedia(QUERY).matches) return;
    const spans = Array.from(box.querySelectorAll<HTMLElement>('[data-char]'));
    if (!spans.length) return;
    const real = spans.map((span) => span.dataset.char ?? '');
    const pool = Array.from(scrambleChars || '.:');
    const count = spans.length;
    const until = new Float64Array(count);
    const swapAt = new Float64Array(count);
    const burst = new Float64Array(count);
    const level = new Float32Array(count);
    const goal = new Float32Array(count);
    const coded = new Uint8Array(count);
    let frame = 0;
    let last = 0;
    let visible = false;

    const centre = (i: number) => [spans[i].offsetLeft + spans[i].offsetWidth / 2, spans[i].offsetTop + spans[i].offsetHeight / 2];
    // Pointer position in the paragraph's own layout pixels, whatever scale an ancestor applies.
    const local = (event: PointerEvent) => {
      const rect = box.getBoundingClientRect();
      const scale = rect.width / Math.max(1, box.offsetWidth);
      return [(event.clientX - rect.left) / scale, (event.clientY - rect.top) / scale];
    };

    const paint = (i: number) => {
      const span = spans[i];
      const v = level[i];
      if (effect === 'lift') span.style.transform = v ? `translateY(${(-0.55 * strength * v).toFixed(3)}em)` : '';
      else if (effect === 'blur') span.style.filter = v ? `blur(${(4 * strength * v).toFixed(2)}px)` : '';
      else if (effect === 'magnify') {
        span.style.transform = v ? `scale(${(1 + 0.6 * strength * v).toFixed(3)})` : '';
        span.style.zIndex = v > 0.05 ? '1' : '';
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      let active = false;
      const swap = 30 / Math.max(0.05, speed);
      for (let i = 0; i < count; i++) {
        if (burst[i] && now >= burst[i]) {
          burst[i] = 0;
          if (effect === 'scramble') until[i] = Math.max(until[i], now + duration * 450);
          else level[i] = 1;
        }
        if (burst[i]) active = true;
        if (until[i] > now) {
          active = true;
          if (now >= swapAt[i]) {
            swapAt[i] = now + swap;
            write(spans[i], pool[Math.floor(Math.random() * pool.length)]);
            if (!coded[i]) {
              coded[i] = 1;
              spans[i].style.color = scrambleColor;
            }
          }
        } else if (coded[i]) {
          coded[i] = 0;
          write(spans[i], real[i]);
          spans[i].style.color = '';
        }
        if (effect !== 'scramble') {
          const before = level[i];
          if (goal[i] > level[i]) level[i] += (goal[i] - level[i]) * Math.min(1, dt * 14);
          else level[i] = Math.max(goal[i], level[i] - dt / Math.max(0.05, trail));
          if (level[i] < 0.004 && goal[i] === 0) level[i] = 0;
          if (level[i] !== before) paint(i);
          if (level[i] > 0 || goal[i] > 0) active = true;
        }
      }
      frame = active && visible ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (frame || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      const [x, y] = local(event);
      const now = performance.now();
      let hit = false;
      for (let i = 0; i < count; i++) {
        const [cx, cy] = centre(i);
        const d = Math.hypot(x - cx, y - cy);
        const near = d < radius ? 1 - d / radius : 0;
        if (effect === 'scramble') {
          if (near > 0) {
            until[i] = Math.max(until[i], now + duration * 1000 * near);
            hit = true;
          }
        } else {
          goal[i] = near * near * (3 - 2 * near);
          if (near > 0 || level[i] > 0) hit = true;
        }
      }
      if (hit) wake();
    };
    const onLeave = () => {
      goal.fill(0);
      wake();
    };
    const onDown = (event: PointerEvent) => {
      if (!clickBurst) return;
      const [x, y] = local(event);
      const now = performance.now();
      for (let i = 0; i < count; i++) {
        const [cx, cy] = centre(i);
        burst[i] = now + (Math.hypot(x - cx, y - cy) / WAVE) * 1000 + 1;
      }
      wake();
    };

    let played = !intro;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !played) {
        played = true;
        const now = performance.now();
        for (let i = 0; i < count; i++) until[i] = now + duration * 1000 * (0.25 + 0.75 * ((i / count) * 0.6 + Math.random() * 0.4));
      }
      if (visible) wake();
    });
    io.observe(box);
    box.addEventListener('pointermove', onMove);
    box.addEventListener('pointerleave', onLeave);
    box.addEventListener('pointerdown', onDown);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      box.removeEventListener('pointermove', onMove);
      box.removeEventListener('pointerleave', onLeave);
      box.removeEventListener('pointerdown', onDown);
      spans.forEach((span, i) => {
        write(span, real[i]);
        span.style.color = '';
        span.style.transform = '';
        span.style.filter = '';
        span.style.zIndex = '';
      });
    };
  }, [text, effect, radius, strength, trail, duration, speed, clickBurst, scrambleChars, scrambleColor, intro]);

  return (
    <p
      ref={root}
      data-slot="scramble-hover"
      className={cn(cls.root, className)}
      style={{ color: color || undefined, fontFamily: fontFamily || undefined, ...style }}
    >
      <span className={cls.sr}>{text}</span>
      <span aria-hidden="true">
        {text.split(/(\s+)/).map((token, i) =>
          /^\s+$/.test(token) ? (
            token
          ) : (
            <span key={i} className={cls.word}>
              {Array.from(token).map((char, j) => (
                <span key={j} data-char={char} className={cls.char}>
                  {char}
                </span>
              ))}
            </span>
          ),
        )}
      </span>
    </p>
  );
}
