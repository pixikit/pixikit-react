'use client';

import { useEffect, useRef, useState, type ElementType, type ReactNode, type RefObject } from 'react';
import { cn } from '@/lib/utils';

export type TypedLineProps = {
  /** A sentence, or a list of sentences typed one after another. */
  text?: string | string[];
  /** The element to render, such as h1 or span. */
  as?: ElementType;
  /** Static text shown before the typed part. */
  prefix?: string;
  /** The colour of the prefix. */
  prefixColor?: string;
  /** Milliseconds between typed characters. */
  typingSpeed?: number;
  /** Milliseconds before a sentence starts typing. */
  initialDelay?: number;
  /** Milliseconds a finished sentence stays before it is cleared. */
  pauseDuration?: number;
  /** Milliseconds between deleted characters; in select mode, how fast the highlight grows. */
  deletingSpeed?: number;
  /** How a sentence is cleared: erased one character at a time, or highlighted like a selection and removed at once. */
  deleteMode?: 'backspace' | 'select';
  /** How each character appears: instantly, fading in, sharpening from a blur, or rising into place. */
  typeEffect?: 'none' | 'fade' | 'blur' | 'rise';
  /** 0 to 1: how often a wrong key is hit, noticed after a beat, erased and corrected. */
  mistakes?: number;
  /** Type each character after a random delay between the two bounds. */
  variableSpeed?: boolean;
  /** The shortest delay with variableSpeed, in milliseconds. */
  variableSpeedMin?: number;
  /** The longest delay with variableSpeed, in milliseconds. */
  variableSpeedMax?: number;
  /** Start over after the last sentence; when off, the last sentence stays. */
  loop?: boolean;
  /** Show a blinking cursor at the typing position. */
  showCursor?: boolean;
  /** The shape of the cursor; character uses cursorCharacter. */
  cursorStyle?: 'character' | 'bar' | 'block' | 'underscore';
  /** The character or node used as the cursor in the character style. */
  cursorCharacter?: ReactNode;
  /** The colour of the cursor. */
  cursorColor?: string;
  /** Half the length of one blink, in seconds; the cursor stays solid while typing. */
  cursorBlinkDuration?: number;
  /** Glide the cursor to each new position instead of jumping. */
  cursorGlide?: boolean;
  /** Fade the cursor out while characters are typed or cleared. */
  hideCursorWhileTyping?: boolean;
  /** Extra class names for the cursor. */
  cursorClassName?: string;
  /** Colours for the sentences, used in turn. */
  textColors?: string[];
  /** Called with the sentence and its index each time a sentence is cleared. */
  onSentenceComplete?: (sentence: string, index: number) => void;
  /** Wait until the text scrolls into view before typing. */
  startOnVisible?: boolean;
  /** Reveal each sentence from its last character back to its first. */
  reverseMode?: boolean;
  className?: string;
};

const cls = {
  root: 'relative block whitespace-pre-wrap [overflow-wrap:break-word]',
  sr: 'absolute size-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)]',
  word: 'inline-block whitespace-pre',
  char: 'inline-block whitespace-pre',
  picked: 'bg-[Highlight] text-[HighlightText]',
  anchor: 'inline-block h-[1em] w-0 align-baseline',
  cursor: 'pointer-events-none absolute left-0 top-0 inline-block select-none transition-opacity duration-200',
  shape: 'absolute left-[0.08em] block',
};

const QUERY = '(prefers-reduced-motion: reduce)';
const KEYS = 'abcdefghijklmnopqrstuvwxyz';
const ENTER: Record<string, Keyframe[]> = {
  fade: [{ opacity: 0 }, { opacity: 1 }],
  blur: [{ opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0px)' }],
  rise: [{ opacity: 0, transform: 'translateY(0.45em)' }, { opacity: 1, transform: 'none' }],
};

type Segmenter = new (locale?: string, options?: { granularity: 'grapheme' }) => {
  segment: (text: string) => Iterable<{ segment: string }>;
};

function graphemes(text: string) {
  const Seg = (Intl as unknown as { Segmenter?: Segmenter }).Segmenter;
  return Seg ? Array.from(new Seg(undefined, { granularity: 'grapheme' }).segment(text), (s) => s.segment) : Array.from(text);
}

type View = { chars: string[]; picked: number; index: number; busy: boolean };

/** Sentences type themselves out, pause, clear and move on, with a cursor that follows. */
export function TypedLine({
  text = '',
  as,
  prefix = '',
  prefixColor = 'currentColor',
  typingSpeed = 50,
  initialDelay = 0,
  pauseDuration = 2000,
  deletingSpeed = 30,
  deleteMode = 'backspace',
  typeEffect = 'none',
  mistakes = 0,
  variableSpeed = false,
  variableSpeedMin = 60,
  variableSpeedMax = 120,
  loop = true,
  showCursor = true,
  cursorStyle = 'character',
  cursorCharacter = '|',
  cursorColor = 'currentColor',
  cursorBlinkDuration = 0.5,
  cursorGlide = true,
  hideCursorWhileTyping = false,
  cursorClassName,
  textColors,
  onSentenceComplete,
  startOnVisible = false,
  reverseMode = false,
  className,
}: TypedLineProps) {
  const root = useRef<HTMLElement>(null);
  const typed = useRef<HTMLSpanElement>(null);
  const anchor = useRef<HTMLSpanElement>(null);
  const cursor = useRef<HTMLSpanElement>(null);
  const done = useRef(onSentenceComplete);
  const [view, setView] = useState<View>({ chars: [], picked: 0, index: 0, busy: false });
  const sentences = Array.isArray(text) ? text : [text];
  const key = sentences.join('\u0001');
  useEffect(() => {
    done.current = onSentenceComplete;
  });

  useEffect(() => {
    const box = root.current;
    const list = key.split('\u0001');
    if (!box || !list.some(Boolean)) return;
    if (window.matchMedia(QUERY).matches) {
      queueMicrotask(() => setView({ chars: graphemes(list[0]), picked: 0, index: 0, busy: false }));
      return;
    }
    let live = true;
    let timer = 0;
    const wait = (ms: number) => new Promise<void>((resolve) => (timer = window.setTimeout(resolve, Math.max(0, ms))));
    const pace = () =>
      variableSpeed ? variableSpeedMin + Math.random() * Math.max(0, variableSpeedMax - variableSpeedMin) : typingSpeed;
    let chars: string[] = [];
    let index = 0;
    const draw = (busy: boolean, picked = 0) => live && setView({ chars: [...chars], picked, index, busy });
    const put = (char: string) => (reverseMode ? chars.unshift(char) : chars.push(char));
    const take = () => (reverseMode ? chars.shift() : chars.pop());

    const run = async () => {
      while (live) {
        const sentence = graphemes(list[index]);
        const order = reverseMode ? [...sentence].reverse() : sentence;
        chars = [];
        draw(false);
        await wait(initialDelay);
        for (const char of order) {
          if (!live) return;
          if (mistakes > 0 && /[a-z]/i.test(char) && Math.random() < mistakes * 0.2) {
            const wrong = KEYS[Math.floor(Math.random() * KEYS.length)];
            put(char === char.toUpperCase() ? wrong.toUpperCase() : wrong);
            draw(true);
            await wait(pace() + 260);
            take();
            draw(true);
            await wait(Math.max(60, deletingSpeed * 2));
          }
          put(char);
          draw(true);
          await wait(pace());
        }
        draw(false);
        if (!loop && index === list.length - 1) return;
        await wait(pauseDuration);
        if (deleteMode === 'select') {
          for (let n = 1; n <= chars.length && live; n++) {
            draw(true, n);
            await wait(deletingSpeed);
          }
          await wait(220);
          chars = [];
          draw(true);
        } else {
          while (chars.length && live) {
            take();
            draw(true);
            await wait(deletingSpeed);
          }
        }
        if (!live) return;
        done.current?.(list[index], index);
        index = (index + 1) % list.length;
      }
    };

    let io: IntersectionObserver | null = null;
    if (startOnVisible) {
      io = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        io?.disconnect();
        run();
      });
      io.observe(box);
    } else run();
    return () => {
      live = false;
      window.clearTimeout(timer);
      io?.disconnect();
    };
  }, [key, typingSpeed, initialDelay, pauseDuration, deletingSpeed, deleteMode, mistakes, variableSpeed, variableSpeedMin, variableSpeedMax, loop, startOnVisible, reverseMode]);

  // New characters arrive with the type effect.
  const seen = useRef(0);
  useEffect(() => {
    const grew = view.chars.length > seen.current;
    seen.current = view.chars.length;
    const frames = ENTER[typeEffect];
    if (!grew || !frames || !typed.current) return;
    const spans = typed.current.querySelectorAll<HTMLElement>('[data-char]');
    const fresh = reverseMode ? spans[0] : spans[spans.length - 1];
    fresh?.animate(frames, { duration: 320, easing: 'ease-out' });
  }, [view.chars.length, typeEffect, reverseMode]);

  // The cursor rides a transform to the end of the text.
  useEffect(() => {
    const mark = anchor.current;
    const el = cursor.current;
    if (!mark || !el) return;
    el.style.transform = `translate(${mark.offsetLeft}px, ${mark.offsetTop}px)`;
    el.style.height = `${mark.offsetHeight}px`;
  });

  // It blinks at rest and stays solid while typing.
  useEffect(() => {
    const el = cursor.current;
    if (!el || view.busy || !showCursor || window.matchMedia(QUERY).matches) return;
    const blink = el.animate([{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], {
      duration: Math.max(0.1, cursorBlinkDuration) * 1000,
      iterations: Infinity,
      direction: 'alternate',
      easing: 'ease-in-out',
    });
    return () => blink.cancel();
  }, [view.busy, showCursor, cursorBlinkDuration, cursorStyle]);

  const Tag = (as ?? 'div') as 'div';
  const color = textColors?.length ? textColors[view.index % textColors.length] : undefined;
  const from = view.chars.length - view.picked;
  // Characters are grouped into words so a line never breaks inside one.
  const words: { char: string; i: number }[][] = [];
  view.chars.forEach((char, i) => {
    const space = /\s/.test(char);
    const last = words[words.length - 1];
    if (!last || space || /\s/.test(last[0].char)) words.push([{ char, i }]);
    else last.push({ char, i });
  });

  return (
    <Tag ref={root as RefObject<HTMLDivElement>} data-slot="typed-line" className={cn(cls.root, className)}>
      <span className={cls.sr}>
        {prefix}
        {sentences[view.index % sentences.length]}
      </span>
      <span aria-hidden="true">
        {prefix && <span style={{ color: prefixColor }}>{prefix}</span>}
        <span ref={typed} style={{ color }}>
          {words.map((word, w) => (
            <span key={w} className={cls.word}>
              {word.map(({ char, i }) => (
                <span key={reverseMode ? view.chars.length - i : i} data-char="" className={cn(cls.char, i >= from && cls.picked)}>
                  {char}
                </span>
              ))}
            </span>
          ))}
        </span>
        <span ref={anchor} className={cls.anchor} />
        {showCursor && (
          <span
            ref={cursor}
            className={cn(cls.cursor, cursorClassName)}
            style={{
              color: cursorColor,
              opacity: hideCursorWhileTyping && view.busy ? 0 : 1,
              transition: cursorGlide ? 'transform 90ms ease-out, opacity 200ms' : 'opacity 200ms',
            }}
          >
            {cursorStyle === 'character' && (
              <span className={cls.shape} style={{ bottom: '-0.22em', lineHeight: 1.2 }}>
                {cursorCharacter}
              </span>
            )}
            {cursorStyle === 'bar' && (
              <span className={cls.shape} style={{ top: '-0.1em', bottom: '-0.12em', width: '0.08em', background: 'currentColor' }} />
            )}
            {cursorStyle === 'block' && (
              <span
                className={cls.shape}
                style={{ top: '-0.1em', bottom: '-0.12em', width: '0.55em', background: 'currentColor', opacity: 0.85 }}
              />
            )}
            {cursorStyle === 'underscore' && (
              <span className={cls.shape} style={{ bottom: '-0.08em', width: '0.6em', height: '0.09em', background: 'currentColor' }} />
            )}
          </span>
        )}
      </span>
    </Tag>
  );
}
