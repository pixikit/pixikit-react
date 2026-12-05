'use client';

import { useEffect, useRef } from 'react';
import './scramble-decode.css';

export type ScrambleDecodeProps = {
  /** The text to decrypt. */
  text?: string;
  /** How letters decode: scramble swaps glyphs in place, flip rolls each glyph in vertically and lands with a soft bounce, fade keeps scrambled glyphs faint and brightens them as they resolve. */
  effect?: 'scramble' | 'flip' | 'fade';
  /** The colour of letters while they are scrambled; empty keeps the text colour. */
  scrambleColor?: string;
  /** Milliseconds between steps. */
  speed?: number;
  /** How many steps the letters scramble before settling when not sequential; with hoverRadius, how long letters keep scrambling after the cursor passes. */
  maxIterations?: number;
  /** Reveal one letter per step instead of all at once. */
  sequential?: boolean;
  /** Where the sequential reveal starts; random uncovers the letters in a shuffled order. */
  revealDirection?: 'start' | 'end' | 'center' | 'random';
  /** Scramble using only the letters already in the text. */
  useOriginalCharsOnly?: boolean;
  /** The pool of characters used while scrambling. */
  characters?: string;
  /** What starts the decryption; view and click start scrambled, so the real text never flashes first. */
  animateOn?: 'view' | 'hover' | 'inViewHover' | 'click';
  /** With click: decrypt once, or toggle back and forth. */
  clickMode?: 'once' | 'toggle';
  /** With hover: only letters within this many pixels of the cursor scramble, and settle once it passes. 0 decrypts the whole text. */
  hoverRadius?: number;
  /** After decrypting, hold, scramble again and repeat. */
  loop?: boolean;
  /** Milliseconds the decrypted text holds before scrambling again when looping. */
  loopDelay?: number;
  /** Class names for revealed letters. */
  className?: string;
  /** Class names for the wrapper around all letters. */
  parentClassName?: string;
  /** Class names for letters that are still scrambled. */
  encryptedClassName?: string;
};

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const cls = {
  root: 'pk-scramble-decode',
  sr: 'pk-scramble-decode__sr',
  word: 'pk-scramble-decode__word',
  char: 'pk-scramble-decode__char',
};

const QUERY = '(prefers-reduced-motion: reduce)';

/** Changes a letter in place, keeping the text node React rendered. */
function write(span: HTMLElement, value: string) {
  if (span.firstChild) span.firstChild.nodeValue = value;
}
const POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!@#$%^&*()_+';

/** The order letters are revealed in. */
function sequence(count: number, from: string) {
  const list = Array.from({ length: count }, (_, i) => i);
  if (from === 'end') return list.reverse();
  if (from === 'center') {
    const mid = (count - 1) / 2;
    return list.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
  }
  if (from === 'random') {
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
  }
  return list;
}

/** Text that decodes from scrambled glyphs into the real letters. */
export function ScrambleDecode({
  text = '',
  effect = 'scramble',
  scrambleColor = '',
  speed = 50,
  maxIterations = 10,
  sequential = false,
  revealDirection = 'start',
  useOriginalCharsOnly = false,
  characters = POOL,
  animateOn = 'hover',
  clickMode = 'once',
  hoverRadius = 0,
  loop = false,
  loopDelay = 2000,
  className,
  parentClassName,
  encryptedClassName,
}: ScrambleDecodeProps) {
  const root = useRef<HTMLSpanElement>(null);
  const body = useRef<HTMLSpanElement>(null);
  const startsHidden = animateOn !== 'hover';

  useEffect(() => {
    const box = root.current;
    const wrap = body.current;
    if (!box || !wrap) return;
    const spans = Array.from(wrap.querySelectorAll<HTMLElement>('[data-char]'));
    const real = spans.map((span) => span.dataset.char ?? '');
    const letters = spans.map((_, i) => i).filter((i) => real[i].trim() !== '');
    const open = spans.map(() => true);
    const base = cn(cls.char, className);
    const coded = cn(cls.char, encryptedClassName ?? className);
    const pool = useOriginalCharsOnly ? Array.from(new Set(real.filter((char) => char.trim() !== ''))) : Array.from(characters || POOL);
    const pick = () => pool[Math.floor(Math.random() * pool.length)] ?? '';

    const roll = (span: HTMLElement, landing: boolean) => {
      if (effect !== 'flip') return;
      span.animate(
        landing
          ? [{ transform: 'translateY(-70%)', opacity: 0.3 }, { transform: 'translateY(14%)', opacity: 1, offset: 0.65 }, { transform: 'none' }]
          : [{ transform: 'translateY(-60%)', opacity: 0.2 }, { transform: 'none', opacity: 1 }],
        { duration: landing ? 320 : Math.max(80, speed * 1.4), easing: 'ease-out' },
      );
    };
    const reveal = (i: number) => {
      if (open[i]) return;
      open[i] = true;
      const span = spans[i];
      write(span, real[i]);
      span.className = base;
      span.style.color = '';
      span.style.opacity = '';
      roll(span, true);
    };
    const scramble = (i: number) => {
      const span = spans[i];
      open[i] = false;
      write(span, pick());
      span.className = coded;
      span.style.color = scrambleColor;
      span.style.opacity = effect === 'fade' ? '0.35' : '';
      roll(span, false);
    };
    const showAll = () => letters.forEach(reveal);
    spans.forEach((span) => {
      span.className = base;
      span.style.display = effect === 'flip' ? 'inline-block' : '';
    });
    wrap.style.visibility = '';

    if (window.matchMedia(QUERY).matches) return;

    let timer = 0;
    let hold = 0;
    let visible = true;
    let done = false;
    const stop = () => {
      window.clearInterval(timer);
      window.clearTimeout(hold);
      timer = 0;
    };
    const encrypt = () => letters.forEach(scramble);
    const decrypt = () => {
      stop();
      encrypt();
      const order = sequence(letters.length, revealDirection).map((n) => letters[n]);
      let step = 0;
      timer = window.setInterval(() => {
        if (!visible) return;
        step += 1;
        if (sequential) {
          reveal(order[step - 1]);
          letters.forEach((i) => !open[i] && scramble(i));
        } else if (step >= maxIterations) showAll();
        else letters.forEach(scramble);
        if (sequential ? step < order.length : step < maxIterations) return;
        window.clearInterval(timer);
        timer = 0;
        done = true;
        if (loop) hold = window.setTimeout(decrypt, loopDelay);
      }, Math.max(10, speed));
    };

    // With a hover radius, only the letters near the cursor scramble, for a few steps each.
    const heat = spans.map(() => 0);
    const near = (event: PointerEvent) => {
      const scale = box.getBoundingClientRect().width / Math.max(1, box.offsetWidth);
      const reach = hoverRadius * scale;
      letters.forEach((i) => {
        const rect = spans[i].getBoundingClientRect();
        const d = Math.hypot(event.clientX - (rect.left + rect.width / 2), event.clientY - (rect.top + rect.height / 2));
        if (d < reach) heat[i] = Math.max(heat[i], Math.ceil(maxIterations * (1 - d / reach)));
      });
      if (timer) return;
      timer = window.setInterval(() => {
        let hot = false;
        letters.forEach((i) => {
          if (heat[i] > 0) {
            heat[i] -= 1;
            if (heat[i] > 0) {
              scramble(i);
              hot = true;
            } else reveal(i);
          }
        });
        if (!hot) {
          window.clearInterval(timer);
          timer = 0;
        }
      }, Math.max(10, speed));
    };

    const local = hoverRadius > 0 && (animateOn === 'hover' || animateOn === 'inViewHover');
    const onEnter = () => {
      if (local) return;
      if (animateOn === 'hover' || (animateOn === 'inViewHover' && done)) decrypt();
    };
    const onLeave = () => {
      if (local || animateOn !== 'hover') return;
      stop();
      showAll();
    };
    const onMove = (event: PointerEvent) => {
      if (local && (animateOn === 'hover' || done)) near(event);
    };
    let flipped = false;
    const onClick = () => {
      if (animateOn !== 'click') return;
      if (clickMode === 'toggle' && flipped) {
        stop();
        encrypt();
        flipped = false;
        return;
      }
      if (clickMode === 'once' && flipped) return;
      flipped = true;
      decrypt();
    };

    let seen = false;
    if (animateOn !== 'hover') encrypt();
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible || seen || (animateOn !== 'view' && animateOn !== 'inViewHover')) return;
      seen = true;
      decrypt();
    });
    io.observe(box);
    box.addEventListener('pointerenter', onEnter);
    box.addEventListener('pointerleave', onLeave);
    box.addEventListener('pointermove', onMove);
    box.addEventListener('click', onClick);
    return () => {
      stop();
      io.disconnect();
      box.removeEventListener('pointerenter', onEnter);
      box.removeEventListener('pointerleave', onLeave);
      box.removeEventListener('pointermove', onMove);
      box.removeEventListener('click', onClick);
      spans.forEach((span, i) => {
        write(span, real[i]);
        span.style.color = '';
        span.style.opacity = '';
        span.getAnimations().forEach((anim) => anim.cancel());
      });
    };
  }, [text, effect, scrambleColor, speed, maxIterations, sequential, revealDirection, useOriginalCharsOnly, characters, animateOn, clickMode, hoverRadius, loop, loopDelay, className, encryptedClassName]);

  return (
    <span
      ref={root}
      data-slot="scramble-decode"
      className={cn(cls.root, parentClassName)}
      style={{ cursor: animateOn === 'click' ? 'pointer' : undefined }}
    >
      <span className={cls.sr}>{text}</span>
      <span ref={body} aria-hidden="true" style={{ visibility: startsHidden ? 'hidden' : undefined }}>
        {text.split(/(\s+)/).map((token, i) =>
          /^\s+$/.test(token) ? (
            token
          ) : (
            <span key={i} className={cls.word}>
              {Array.from(token).map((char, j) => (
                <span key={j} data-char={char} className={cn(cls.char, className)}>
                  {char}
                </span>
              ))}
            </span>
          ),
        )}
      </span>
    </span>
  );
}
