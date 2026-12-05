'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { cn } from '@/lib/utils';

export type FocusFrameProps = {
  /** The words; only one is sharp at a time. */
  sentence?: string;
  /** The string the sentence is split on. */
  separator?: string;
  /** How the focused word is marked: corner brackets, a full outline, a bar underneath, or a soft block behind it. */
  focusStyle?: 'brackets' | 'box' | 'underline' | 'highlight';
  /** The colour of the brackets, box or underline. */
  borderColor?: string;
  /** The colour of the block in the highlight style; empty uses the border colour. */
  highlightColor?: string;
  /** The colour of a soft glow around the frame; transparent for none. */
  glowColor?: string;
  /** How much the focused word grows; the frame grows with it. */
  focusScale?: number;
  /** The blur on the words out of focus, in pixels. */
  blurAmount?: number;
  /** The opacity of the words out of focus, 0 to 1. */
  unfocusedOpacity?: number;
  /** How the frame travels: a smooth glide, or a spring that overshoots and settles. */
  easing?: 'smooth' | 'spring';
  /** The next word in reading order, or a random other word. */
  order?: 'sequential' | 'random';
  /** Move the focus to the hovered word instead of cycling on its own. */
  manualMode?: boolean;
  /** The seconds the frame takes to move to the next word. */
  animationDuration?: number;
  /** The seconds the focus rests on a word before moving on. */
  pauseBetweenAnimations?: number;
  /** The length of each corner bracket, in pixels. */
  cornerSize?: number;
  /** The thickness of the brackets, box or underline, in pixels. */
  borderWidth?: number;
  className?: string;
};

const cls = {
  root: 'relative isolate flex flex-wrap items-center justify-center gap-x-[1em] gap-y-[0.5em]',
  word: 'relative z-[1] inline-block cursor-pointer outline-none transition-[filter,opacity,transform]',
  frame: 'pointer-events-none absolute left-0 top-0 box-border transition-[transform,width,height,opacity]',
  mark: 'absolute box-border border-solid',
};

const QUERY = '(prefers-reduced-motion: reduce)';
const PAD_X = 12;
const PAD_Y = 16;
const EASE = { smooth: 'cubic-bezier(0.4, 0, 0.2, 1)', spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)' };

function useStill() {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(QUERY);
      query.addEventListener('change', notify);
      return () => query.removeEventListener('change', notify);
    },
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}

/** A focus frame moves from word to word while the other words stay blurred. */
export function FocusFrame({
  sentence = 'True Focus',
  separator = ' ',
  focusStyle = 'brackets',
  borderColor = 'var(--primary)',
  highlightColor = '',
  glowColor = 'transparent',
  focusScale = 1,
  blurAmount = 5,
  unfocusedOpacity = 1,
  easing = 'smooth',
  order = 'sequential',
  manualMode = false,
  animationDuration = 0.5,
  pauseBetweenAnimations = 1,
  cornerSize = 16,
  borderWidth = 3,
  className,
}: FocusFrameProps) {
  const words = sentence.split(separator || ' ').filter(Boolean);
  const count = words.length;
  const still = useStill();
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);
  const [active, setActive] = useState(0);
  const index = Math.min(active, Math.max(0, count - 1));
  const seconds = still ? 0 : animationDuration;
  const timing = EASE[easing] ?? EASE.smooth;

  useEffect(() => {
    const box = root.current;
    if (!box || manualMode || still || count < 2) return;
    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(box);
    const timer = window.setInterval(
      () => {
        if (!visible) return;
        setActive((i) => {
          if (order !== 'random') return (i + 1) % count;
          const next = Math.floor(Math.random() * (count - 1));
          return next >= i ? next + 1 : next;
        });
      },
      Math.max(0.1, animationDuration + pauseBetweenAnimations) * 1000,
    );
    return () => {
      io.disconnect();
      window.clearInterval(timer);
    };
  }, [manualMode, still, count, order, animationDuration, pauseBetweenAnimations]);

  // The frame rides a transform to the active word's box, in layout units so an ancestor scale cannot skew it.
  useEffect(() => {
    const box = root.current;
    const el = frame.current;
    if (!box || !el || !count) return;
    let live = true;
    const place = (instant: boolean) => {
      const word = box.querySelectorAll<HTMLElement>('[data-word]')[index];
      if (!word) return;
      const w = word.offsetWidth * focusScale;
      const h = word.offsetHeight * focusScale;
      const x = word.offsetLeft - (w - word.offsetWidth) / 2;
      const y = word.offsetTop - (h - word.offsetHeight) / 2;
      if (instant) el.style.transitionProperty = 'none';
      el.style.transform = `translate(${x - PAD_X}px, ${y - PAD_Y}px)`;
      el.style.width = `${w + PAD_X * 2}px`;
      el.style.height = `${h + PAD_Y * 2}px`;
      el.style.opacity = '1';
      if (instant) {
        void el.offsetWidth;
        el.style.transitionProperty = '';
      }
    };
    place(!placed.current);
    placed.current = true;
    const refit = () => live && place(true);
    document.fonts?.ready.then(refit);
    const ro = new ResizeObserver(refit);
    ro.observe(box);
    return () => {
      live = false;
      ro.disconnect();
    };
  }, [index, sentence, separator, count, focusScale]);

  const glow = glowColor && glowColor !== 'transparent' ? `drop-shadow(0 0 6px ${glowColor})` : undefined;
  const corner = (v: 'top' | 'bottom', h: 'left' | 'right') => (
    <span
      className={cls.mark}
      style={{
        [v]: 0,
        [h]: 0,
        width: cornerSize,
        height: cornerSize,
        borderColor,
        borderWidth: 0,
        [v === 'top' ? 'borderTopWidth' : 'borderBottomWidth']: borderWidth,
        [h === 'left' ? 'borderLeftWidth' : 'borderRightWidth']: borderWidth,
        borderRadius: 3,
      }}
    />
  );

  return (
    <div ref={root} data-slot="focus-frame" className={cn(cls.root, className)}>
      {words.map((word, i) => (
        <span
          key={`${i}:${word}`}
          data-word=""
          tabIndex={manualMode ? 0 : undefined}
          className={cls.word}
          style={{
            filter: `blur(${i === index ? 0 : blurAmount}px)`,
            opacity: i === index ? 1 : unfocusedOpacity,
            transform: `scale(${i === index ? focusScale : 1})`,
            transitionDuration: `${seconds}s`,
            transitionTimingFunction: timing,
          }}
          onPointerEnter={manualMode ? () => setActive(i) : undefined}
          onFocus={manualMode ? () => setActive(i) : undefined}
        >
          {word}
        </span>
      ))}
      <span
        ref={frame}
        aria-hidden="true"
        className={cls.frame}
        style={{
          opacity: 0,
          zIndex: focusStyle === 'highlight' ? 0 : 2,
          transitionDuration: `${seconds}s`,
          transitionTimingFunction: timing,
          filter: focusStyle === 'highlight' ? undefined : glow,
        }}
      >
        {focusStyle === 'brackets' && (
          <>
            {corner('top', 'left')}
            {corner('top', 'right')}
            {corner('bottom', 'left')}
            {corner('bottom', 'right')}
          </>
        )}
        {focusStyle === 'box' && (
          <span className={cls.mark} style={{ inset: 0, borderColor, borderWidth, borderRadius: 6 }} />
        )}
        {focusStyle === 'underline' && (
          <span
            className={cls.mark}
            style={{ left: PAD_X, right: PAD_X, bottom: 0, height: borderWidth, borderWidth: 0, borderRadius: borderWidth, background: borderColor }}
          />
        )}
        {focusStyle === 'highlight' && (
          <span
            className={cls.mark}
            style={{
              inset: 0,
              borderWidth: 0,
              borderRadius: 8,
              background: `color-mix(in srgb, ${highlightColor || borderColor} 28%, transparent)`,
            }}
          />
        )}
      </span>
    </div>
  );
}
