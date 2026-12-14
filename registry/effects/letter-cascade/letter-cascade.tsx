'use client';

import { Fragment, useEffect, useRef, type CSSProperties, type RefObject } from 'react';
import { cn } from '@/lib/utils';

export type LetterCascadeProps = {
  /** The text to animate. */
  text?: string;
  /** The HTML tag to render. */
  tag?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'span';
  /** The reveal: rise slides up, fade dissolves, blur pulls into focus, flip swings up in 3D, pop scales in with an overshoot, skew slides in leaning, wave lets a crest travel across. */
  effect?: 'rise' | 'fade' | 'blur' | 'flip' | 'pop' | 'skew' | 'wave';
  /** What a piece is: a character, a word or a line. */
  splitType?: 'chars' | 'words' | 'lines' | 'words, chars';
  /** When the reveal plays; hover and click play it in view and replay it on every hover or click. */
  trigger?: 'view' | 'load' | 'hover' | 'click';
  /** Animate the pieces out and back in, over and over. */
  loop?: boolean;
  /** Seconds between the end of a reveal and the next loop. */
  loopDelay?: number;
  /** After the reveal: lift raises the pieces near the cursor, wave sends a ripple from where the cursor enters. */
  hoverEffect?: 'none' | 'lift' | 'wave';
  /** The text colour; empty follows the surrounding text. */
  color?: string;
  /** A colour each piece passes through while it reveals. */
  accentColor?: string;
  /** Milliseconds between one piece and the next. */
  delay?: number;
  /** Seconds each piece takes. */
  duration?: number;
  /** A CSS easing for the reveal; empty uses the effect's own. */
  ease?: string;
  /** Where the stagger starts. */
  staggerFrom?: 'start' | 'center' | 'end' | 'edges' | 'random';
  /** Clip each piece to its own box, so it slides out from behind an edge. */
  mask?: boolean;
  /** A custom starting keyframe for each piece; replaces the effect. */
  from?: Keyframe;
  /** A custom final keyframe for each piece; replaces the effect. */
  to?: Keyframe;
  /** How much of the text must be visible before it plays, 0 to 1. */
  threshold?: number;
  /** The margin around the viewport for the visibility check. */
  rootMargin?: string;
  /** The text alignment. */
  textAlign?: CSSProperties['textAlign'];
  /** Called when the first reveal completes. */
  onLetterAnimationComplete?: () => void;
  className?: string;
  /** Split the text at this string instead of at spaces; each part is one piece. Empty splits at spaces. */
  separator?: string;
  /** The side pieces slide in from; auto uses the effect's own motion. */
  direction?: 'auto' | 'top' | 'bottom' | 'left' | 'right';
  /** Pieces also pull into focus from a blur, on top of the effect. */
  blur?: boolean;
  /** Show the text at once when the visitor prefers reduced motion. */
  respectReducedMotion?: boolean;
  /** Animate the pieces out when the text scrolls out of view, and back in when it returns. */
  exitOnScrollOut?: boolean;
  /** Called each time the exit animation completes. */
  onExitComplete?: () => void;
};

const cls = {
  root: 'm-0 block whitespace-normal [overflow-wrap:break-word]',
  sr: 'absolute size-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)]',
  word: 'inline-block whitespace-nowrap',
  clip: 'inline-block overflow-hidden py-[0.12em] align-bottom -my-[0.12em]',
  piece: 'inline-block opacity-0 will-change-transform',
};

const QUERY = '(prefers-reduced-motion: reduce)';
const OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
const EFFECTS: Record<string, { from: Keyframe; mid?: Keyframe; ease: string; origin?: string }> = {
  rise: { from: { opacity: 0, transform: 'translateY(40px)' }, ease: OUT },
  fade: { from: { opacity: 0 }, ease: 'ease-out' },
  blur: { from: { opacity: 0, filter: 'blur(12px)', transform: 'translateY(8px)' }, ease: OUT },
  flip: { from: { opacity: 0, transform: 'perspective(400px) rotateX(-90deg)' }, ease: OUT, origin: '50% 100%' },
  pop: { from: { opacity: 0, transform: 'scale(0.3)' }, ease: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
  skew: { from: { opacity: 0, transform: 'translateX(-0.6em) skewX(-24deg)' }, ease: OUT },
  wave: {
    from: { opacity: 0, transform: 'translateY(0.7em)' },
    mid: { opacity: 1, transform: 'translateY(-0.28em)', offset: 0.55 },
    ease: 'ease-out',
  },
};

type Segmenter = new (locale?: string, options?: { granularity: 'grapheme' }) => {
  segment: (text: string) => Iterable<{ segment: string }>;
};

function graphemes(text: string) {
  const Seg = (Intl as unknown as { Segmenter?: Segmenter }).Segmenter;
  return Seg ? Array.from(new Seg(undefined, { granularity: 'grapheme' }).segment(text), (s) => s.segment) : Array.from(text);
}

/** The rank of each piece in the stagger, 0 first. */
function ranks(count: number, from: string) {
  const mid = (count - 1) / 2;
  const list = Array.from({ length: count }, (_, i) => i);
  if (from === 'end') return list.map((i) => count - 1 - i);
  if (from === 'center') return list.map((i) => Math.abs(i - mid));
  if (from === 'edges') return list.map((i) => mid - Math.abs(i - mid));
  if (from === 'random') {
    for (let i = count - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
  }
  return list;
}

/** Text split into characters, words or lines that reveal one after another. */
export function LetterCascade({
  text = '',
  tag = 'p',
  effect = 'rise',
  splitType = 'chars',
  trigger = 'view',
  loop = false,
  loopDelay = 1.5,
  hoverEffect = 'none',
  color = '',
  accentColor = '',
  delay = 50,
  duration = 1.25,
  ease = '',
  staggerFrom = 'start',
  mask = false,
  from,
  to,
  threshold = 0.1,
  rootMargin = '-100px',
  textAlign = 'center',
  onLetterAnimationComplete,
  className,
  separator = '',
  direction = 'auto',
  blur = false,
  respectReducedMotion = true,
  exitOnScrollOut = false,
  onExitComplete,
}: LetterCascadeProps) {
  const root = useRef<HTMLElement>(null);
  const done = useRef(onLetterAnimationComplete);
  const exited = useRef(onExitComplete);
  useEffect(() => {
    done.current = onLetterAnimationComplete;
    exited.current = onExitComplete;
  });
  const byChar = splitType === 'chars' || splitType === 'words, chars';

  useEffect(() => {
    const box = root.current;
    if (!box) return;
    const pieces = Array.from(box.querySelectorAll<HTMLElement>('[data-piece]'));
    if (!pieces.length) return;
    const show = (value: string) => pieces.forEach((piece) => (piece.style.opacity = value));
    if (respectReducedMotion && window.matchMedia(QUERY).matches) {
      show('1');
      return () => show('');
    }

    let groups = pieces.map((piece) => [piece]);
    if (splitType === 'lines') {
      const lines = new Map<number, HTMLElement[]>();
      for (const piece of pieces) {
        const top = piece.offsetTop;
        lines.set(top, [...(lines.get(top) ?? []), piece]);
      }
      groups = Array.from(lines.values());
    }
    const rank = ranks(groups.length, staggerFrom);
    const longest = Math.max(...rank) * delay + duration * 1000;
    const preset = EFFECTS[effect] ?? EFFECTS.rise;
    const shift = { top: 'translateY(-40px)', bottom: 'translateY(40px)', left: 'translateX(-40px)', right: 'translateX(40px)' }[direction as string];
    const steered: Keyframe = shift && !['flip', 'pop', 'skew'].includes(effect) ? { ...preset.from, transform: shift } : preset.from;
    const start: Keyframe = from ?? (blur && !('filter' in steered) ? { ...steered, filter: 'blur(12px)' } : steered);
    const end: Keyframe = to ?? {
      ...('opacity' in start ? { opacity: 1 } : {}),
      ...('transform' in start ? { transform: 'none' } : {}),
      ...('filter' in start ? { filter: 'blur(0px)' } : {}),
    };
    const base = getComputedStyle(box).color;
    const frames: Keyframe[] = [
      accentColor ? { ...start, color: accentColor } : start,
      ...(!from && !to && preset.mid ? [preset.mid] : []),
      accentColor ? { ...end, color: base } : end,
    ];
    const easing = ease || preset.ease;
    pieces.forEach((piece) => (piece.style.transformOrigin = !from && preset.origin ? preset.origin : ''));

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
    let first = true;
    let returning = false;
    const exit = exitOnScrollOut && trigger !== 'load';

    const play = (reverse: boolean, again = true) => {
      anims.forEach((anim) => anim.cancel());
      anims = [];
      busy = true;
      groups.forEach((group, i) =>
        group.forEach((piece) =>
          anims.push(
            piece.animate(frames, {
              duration: duration * 1000,
              delay: rank[i] * delay,
              easing,
              fill: 'both',
              direction: reverse ? 'reverse' : 'normal',
            }),
          ),
        ),
      );
      later(() => {
        show(reverse ? '' : '1');
        anims.forEach((anim) => anim.cancel());
        anims = [];
        busy = false;
        shown = !reverse;
        if (!reverse && first) {
          first = false;
          done.current?.();
        }
        if (reverse && !again) {
          exited.current?.();
          if (returning) {
            returning = false;
            play(false);
          }
        } else if (reverse) play(false);
        else if (loop) later(() => play(true), loopDelay * 1000);
      }, longest + 30);
    };

    let io: IntersectionObserver | null = null;
    if (trigger === 'load') play(false);
    else {
      io = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) {
            if (exit && shown && !busy) play(true, false);
            return;
          }
          if (!exit) io?.disconnect();
          if (busy) returning = exit && !shown;
          else if (!shown) play(false);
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

    // Rects are in screen pixels, so reaches are scaled by the same ratio an ancestor transform applies.
    const ratio = () => box.getBoundingClientRect().width / Math.max(1, box.offsetWidth);
    const lifts = pieces.map(() => 0);
    const goals = pieces.map(() => 0);
    let frame = 0;
    const settle = () => {
      let moving = false;
      pieces.forEach((piece, i) => {
        lifts[i] += (goals[i] - lifts[i]) * 0.18;
        if (Math.abs(goals[i] - lifts[i]) > 0.002) moving = true;
        else lifts[i] = goals[i];
        piece.style.translate = lifts[i] ? `0 ${(-0.32 * lifts[i]).toFixed(3)}em` : '';
      });
      frame = moving ? requestAnimationFrame(settle) : 0;
    };
    const onMove = (event: PointerEvent) => {
      if (hoverEffect !== 'lift' || !shown) return;
      const size = parseFloat(getComputedStyle(box).fontSize) * ratio();
      const reach = size * 1.6;
      pieces.forEach((piece, i) => {
        const rect = piece.getBoundingClientRect();
        const d = Math.hypot(event.clientX - (rect.left + rect.width / 2), event.clientY - (rect.top + rect.height / 2));
        const near = Math.max(0, 1 - d / reach);
        goals[i] = near * near * (3 - 2 * near);
      });
      if (!frame) frame = requestAnimationFrame(settle);
    };
    const onEnter = (event: PointerEvent) => {
      if (trigger === 'hover') replay();
      if (hoverEffect !== 'wave' || !shown || busy) return;
      const scale = ratio();
      pieces.forEach((piece) => {
        const rect = piece.getBoundingClientRect();
        const d = Math.abs(event.clientX - (rect.left + rect.width / 2)) / scale;
        piece.animate([{ translate: '0 0' }, { translate: '0 -0.3em' }, { translate: '0 0' }], {
          duration: 520,
          delay: d * 0.9,
          easing: 'ease-in-out',
        });
      });
    };
    const onLeave = () => {
      goals.fill(0);
      if (!frame) frame = requestAnimationFrame(settle);
    };
    const onClick = () => {
      if (trigger === 'click') replay();
    };
    box.addEventListener('pointermove', onMove);
    box.addEventListener('pointerenter', onEnter);
    box.addEventListener('pointerleave', onLeave);
    box.addEventListener('click', onClick);

    return () => {
      io?.disconnect();
      timers.forEach((id) => window.clearTimeout(id));
      cancelAnimationFrame(frame);
      anims.forEach((anim) => anim.cancel());
      pieces.forEach((piece) => {
        piece.style.opacity = '';
        piece.style.translate = '';
        piece.getAnimations().forEach((anim) => anim.cancel());
      });
      box.removeEventListener('pointermove', onMove);
      box.removeEventListener('pointerenter', onEnter);
      box.removeEventListener('pointerleave', onLeave);
      box.removeEventListener('click', onClick);
    };
  }, [text, effect, splitType, trigger, loop, loopDelay, hoverEffect, accentColor, delay, duration, ease, staggerFrom, mask, from, to, threshold, rootMargin, color, separator, direction, blur, respectReducedMotion, exitOnScrollOut]);

  const Tag = tag as 'p';
  const wrap = (key: string, content: string) => {
    const piece = (
      <span key={key} data-piece="" className={cls.piece}>
        {content}
      </span>
    );
    return mask ? (
      <span key={key} className={cls.clip}>
        {piece}
      </span>
    ) : (
      piece
    );
  };

  return (
    <Tag
      ref={root as RefObject<HTMLParagraphElement>}
      data-slot="letter-cascade"
      className={cn(cls.root, className)}
      style={{ textAlign, color: color || undefined, cursor: trigger === 'click' ? 'pointer' : undefined }}
    >
      <span className={cls.sr}>{text}</span>
      <span aria-hidden="true">
        {(separator ? text.split(separator) : text.split(/(\s+)/)).map((token, i) => (
          <Fragment key={i}>
            {separator && i > 0 ? separator : null}
            {!separator && /^\s*$/.test(token) ? (
              token && ' '
            ) : byChar ? (
              <span className={cls.word}>{graphemes(token).map((char, j) => wrap(`${i}:${j}`, char))}</span>
            ) : (
              wrap(String(i), token)
            )}
          </Fragment>
        ))}
      </span>
    </Tag>
  );
}
