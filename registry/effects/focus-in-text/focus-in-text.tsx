'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

export type FocusInTextProps = {
  /** The text to animate. */
  text?: string;
  /** How each piece comes in: blur slides in from a side, zoom shrinks down from large, tilt swings in on a 3D angle, focus sharpens in place, drift glides in sideways with a lean. */
  effect?: 'blur' | 'zoom' | 'tilt' | 'focus' | 'drift';
  /** Whether each word or each letter comes in on its own. */
  animateBy?: 'words' | 'letters';
  /** The side the pieces move in from. */
  direction?: 'top' | 'bottom' | 'left' | 'right';
  /** Where the stagger starts. */
  staggerFrom?: 'start' | 'center' | 'end' | 'random';
  /** When the text comes in; hover and click show it and replay it each time. */
  trigger?: 'view' | 'load' | 'hover' | 'click';
  /** Milliseconds between one piece and the next. */
  delay?: number;
  /** Seconds each of the two steps takes. */
  stepDuration?: number;
  /** Keep replaying: the text holds, blurs back out and comes in again. */
  loop?: boolean;
  /** Seconds the text stays sharp before it blurs out again when looping. */
  loopDelay?: number;
  /** How blurred each piece starts, in pixels. */
  blur?: number;
  /** How far each piece travels into place, in pixels. */
  distance?: number;
  /** The text colour; follows the surrounding text by default. */
  color?: string;
  /** A colour each piece starts in before it settles on the text colour. */
  fromColor?: string;
  /** Hovering a word keeps it sharp while the other words soften and dim. */
  focusOnHover?: boolean;
  /** How much of the text must be visible before it plays, 0 to 1. */
  threshold?: number;
  /** The margin around the viewport for the visibility check. */
  rootMargin?: string;
  /** A custom starting keyframe; replaces the effect, blur, distance and direction. */
  animationFrom?: Keyframe;
  /** Custom keyframes to animate through after animationFrom. */
  animationTo?: Keyframe[];
  /** A CSS easing for every step; empty uses the effect's own. */
  easing?: string;
  /** Called each time the text finishes coming in. */
  onAnimationComplete?: () => void;
  className?: string;
};

const cls = {
  root: 'm-0 flex flex-wrap',
  sr: 'absolute size-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)]',
  word: 'inline-block whitespace-pre transition-[filter,opacity] duration-300 ease-out',
  piece: 'inline-block opacity-0 will-change-[transform,filter,opacity]',
};

const QUERY = '(prefers-reduced-motion: reduce)';

type Segmenter = new (locale?: string, options?: { granularity: 'grapheme' }) => {
  segment: (text: string) => Iterable<{ segment: string }>;
};

function graphemes(text: string) {
  const Seg = (Intl as unknown as { Segmenter?: Segmenter }).Segmenter;
  return Seg ? Array.from(new Seg(undefined, { granularity: 'grapheme' }).segment(text), (s) => s.segment) : Array.from(text);
}

function ranks(count: number, from: string) {
  const mid = (count - 1) / 2;
  const list = Array.from({ length: count }, (_, i) => i);
  if (from === 'end') return list.map((i) => count - 1 - i);
  if (from === 'center') return list.map((i) => Math.abs(i - mid));
  if (from === 'random') {
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
  }
  return list;
}

/** The three keyframes of an effect: start, a soft overshoot, rest. */
function keyframes(effect: string, direction: string, blur: number, distance: number): Keyframe[] {
  const axis = direction === 'left' || direction === 'right' ? 'X' : 'Y';
  const side = direction === 'top' || direction === 'left' ? -1 : 1;
  const rest: Keyframe = { filter: 'blur(0px)', opacity: 1, transform: 'none' };
  const soft = `blur(${blur / 2}px)`;
  if (effect === 'zoom') {
    return [
      { filter: `blur(${blur}px)`, opacity: 0, transform: 'scale(1.9)' },
      { filter: soft, opacity: 0.6, transform: 'scale(0.97)' },
      rest,
    ];
  }
  if (effect === 'tilt') {
    const turn = axis === 'Y' ? `rotateX(${side * 60}deg)` : `rotateY(${-side * 60}deg)`;
    const back = axis === 'Y' ? `rotateX(${-side * 8}deg)` : `rotateY(${side * 8}deg)`;
    return [
      { filter: `blur(${blur}px)`, opacity: 0, transform: `perspective(500px) translate${axis}(${side * distance}px) ${turn}` },
      { filter: soft, opacity: 0.6, transform: `perspective(500px) translate${axis}(${-side * 4}px) ${back}` },
      rest,
    ];
  }
  if (effect === 'focus') {
    return [
      { filter: `blur(${blur * 1.6}px)`, opacity: 0, transform: 'none' },
      { filter: `blur(${blur * 0.5}px)`, opacity: 0.7, transform: 'none' },
      rest,
    ];
  }
  if (effect === 'drift') {
    const way = direction === 'right' ? 1 : -1;
    return [
      { filter: `blur(${blur}px)`, opacity: 0, transform: `translateX(${way * distance}px) skewX(${-way * 16}deg)` },
      { filter: soft, opacity: 0.6, transform: `translateX(${-way * 4}px) skewX(${way * 3}deg)` },
      rest,
    ];
  }
  return [
    { filter: `blur(${blur}px)`, opacity: 0, transform: `translate${axis}(${side * distance}px)` },
    { filter: soft, opacity: 0.5, transform: `translate${axis}(${-side * 5}px)` },
    rest,
  ];
}

/** Words or letters come into focus one after another. */
export function FocusInText({
  text = '',
  effect = 'blur',
  animateBy = 'words',
  direction = 'top',
  staggerFrom = 'start',
  trigger = 'view',
  delay = 200,
  stepDuration = 0.35,
  loop = false,
  loopDelay = 2,
  blur = 10,
  distance = 50,
  color = 'currentColor',
  fromColor = '',
  focusOnHover = false,
  threshold = 0.1,
  rootMargin = '0px',
  animationFrom,
  animationTo,
  easing = '',
  onAnimationComplete,
  className,
}: FocusInTextProps) {
  const root = useRef<HTMLParagraphElement>(null);
  const done = useRef(onAnimationComplete);
  useEffect(() => {
    done.current = onAnimationComplete;
  });

  useEffect(() => {
    const box = root.current;
    if (!box) return;
    const pieces = Array.from(box.querySelectorAll<HTMLElement>('[data-piece]'));
    if (!pieces.length) return;
    const show = (value: string) => pieces.forEach((piece) => (piece.style.opacity = value));
    if (window.matchMedia(QUERY).matches) {
      show('1');
      return () => show('');
    }

    const rank = ranks(pieces.length, staggerFrom);
    const frames: Keyframe[] = animationFrom
      ? [animationFrom, ...(animationTo?.length ? animationTo : [{ filter: 'blur(0px)', opacity: 1, transform: 'none' }])]
      : keyframes(effect, direction, blur, distance);
    if (fromColor) {
      frames[0] = { ...frames[0], color: fromColor };
      frames[frames.length - 1] = { ...frames[frames.length - 1], color: getComputedStyle(box).color };
    }
    const span = stepDuration * 1000 * (frames.length - 1);
    const longest = Math.max(...rank) * delay + span;
    const curve = easing || (effect === 'focus' ? 'ease-out' : 'cubic-bezier(0.25, 0.6, 0.3, 1)');

    let anims: Animation[] = [];
    const timers = new Set<number>();
    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
    };
    let busy = false;
    let shown = false;

    const play = (reverse: boolean) => {
      anims.forEach((anim) => anim.cancel());
      busy = true;
      anims = pieces.map((piece, i) =>
        piece.animate(frames, {
          duration: span,
          delay: rank[i] * delay,
          easing: curve,
          fill: 'both',
          direction: reverse ? 'reverse' : 'normal',
        }),
      );
      later(() => {
        show(reverse ? '' : '1');
        anims.forEach((anim) => anim.cancel());
        anims = [];
        busy = false;
        shown = !reverse;
        if (!reverse) done.current?.();
        if (reverse) play(false);
        else if (loop) later(() => play(true), loopDelay * 1000);
      }, longest + 30);
    };

    let io: IntersectionObserver | null = null;
    if (trigger === 'load') play(false);
    else {
      io = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          io?.disconnect();
          play(false);
        },
        { threshold, rootMargin },
      );
      io.observe(box);
    }
    const replay = () => {
      if (busy || !shown) return;
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
      show('');
      play(false);
    };

    const words = Array.from(box.querySelectorAll<HTMLElement>('[data-word]'));
    const dim = (keep: HTMLElement | null) =>
      words.forEach((word) => {
        const soft = keep !== null && word !== keep;
        word.style.filter = soft ? 'blur(2.5px)' : '';
        word.style.opacity = soft ? '0.45' : '';
      });
    const onOver = (event: PointerEvent) => {
      if (!focusOnHover || !shown) return;
      dim((event.target as HTMLElement).closest<HTMLElement>('[data-word]'));
    };
    const onEnter = () => {
      if (trigger === 'hover') replay();
    };
    const onLeave = () => dim(null);
    const onClick = () => {
      if (trigger === 'click') replay();
    };
    box.addEventListener('pointerover', onOver);
    box.addEventListener('pointerenter', onEnter);
    box.addEventListener('pointerleave', onLeave);
    box.addEventListener('click', onClick);

    return () => {
      io?.disconnect();
      timers.forEach((id) => window.clearTimeout(id));
      anims.forEach((anim) => anim.cancel());
      show('');
      dim(null);
      box.removeEventListener('pointerover', onOver);
      box.removeEventListener('pointerenter', onEnter);
      box.removeEventListener('pointerleave', onLeave);
      box.removeEventListener('click', onClick);
    };
  }, [text, effect, animateBy, direction, staggerFrom, trigger, delay, stepDuration, loop, loopDelay, blur, distance, color, fromColor, focusOnHover, threshold, rootMargin, animationFrom, animationTo, easing]);

  const tokens = text.split(' ');

  return (
    <p
      ref={root}
      data-slot="focus-in-text"
      className={cn(cls.root, className)}
      style={{ color, cursor: trigger === 'click' ? 'pointer' : undefined }}
    >
      <span className={cls.sr}>{text}</span>
      {tokens.map((token, i) => {
        const gap = i < tokens.length - 1 ? ' ' : '';
        return (
          <span key={i} aria-hidden="true" data-word="" className={cls.word}>
            {animateBy === 'letters' ? (
              <>
                {graphemes(token).map((char, j) => (
                  <span key={j} data-piece="" className={cls.piece}>
                    {char}
                  </span>
                ))}
                {gap}
              </>
            ) : (
              <span data-piece="" className={cls.piece}>
                {token}
                {gap}
              </span>
            )}
          </span>
        );
      })}
    </p>
  );
}
