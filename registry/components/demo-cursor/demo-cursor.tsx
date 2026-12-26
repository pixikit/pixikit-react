'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { cn } from '@/lib/utils';

/** A cancellable schedule: timers, typing and count-ups that all stop together. */
export type Timeline = {
  /** Runs `fn` at `ms` from the start. */
  at: (ms: number, fn: () => void) => void;
  /** Types `text` from `ms` at `cps` letters a second; returns how long it takes. */
  type: (ms: number, text: string, cps: number, set: (text: string) => void) => number;
  /** Counts up to `to` over `duration` ms, easing out. */
  count: (ms: number, to: number, duration: number, set: (value: number) => void) => void;
};

export type Story = {
  /** Puts the scene in its opening frame. */
  reset: () => void;
  /** Schedules the story on the timeline and returns how long it runs, in ms. */
  play: (timeline: Timeline) => number;
  /** Puts the scene in its finished frame. */
  finish: () => void;
};

export type StoryOptions = {
  /** How much of the element must be visible before it plays. */
  threshold?: number;
  /** A mouse over the element plays it again, at most once every `cooldown` ms. */
  hoverReplay?: boolean;
  cooldown?: number;
  /** Play again after each run while on screen. */
  loop?: boolean;
  /** The pause between runs when looping, in ms. */
  loopDelay?: number;
};

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function graphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    return Array.from(new Intl.Segmenter().segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

/**
 * Plays a story once its element scrolls into view. Render the finished frame first, so the server,
 * reduced motion and a story scrolled away mid-play all end on it.
 */
export function useStory(
  ref: RefObject<HTMLElement | null>,
  story: Story,
  { threshold = 0.35, hoverReplay = false, cooldown = 6000, loop = false, loopDelay = 800 }: StoryOptions = {},
) {
  const latest = useRef(story);
  useEffect(() => {
    latest.current = story;
  });
  const timers = useRef<number[]>([]);
  const frames = useRef<number[]>([]);
  const running = useRef(false);
  const played = useRef(false);
  const lastStart = useRef(0);

  const clear = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    frames.current.forEach((id) => window.cancelAnimationFrame(id));
    timers.current = [];
    frames.current = [];
  }, []);

  const stop = useCallback(() => {
    const pending = !played.current;
    played.current = true;
    if (!running.current && !pending) return;
    clear();
    running.current = false;
    latest.current.finish();
  }, [clear]);

  // The opening frame goes in without transitions, so a replay snaps back instead of animating backwards.
  const snapReset = useCallback(() => {
    const el = ref.current;
    el?.setAttribute('data-story-reset', '');
    latest.current.reset();
    return () => el?.removeAttribute('data-story-reset');
  }, [ref]);

  const start = useCallback(() => {
    const run = () => {
      clear();
      played.current = true;
      running.current = true;
      lastStart.current = Date.now();
      const release = snapReset();
      const at = (ms: number, fn: () => void) => {
        timers.current.push(window.setTimeout(fn, ms));
      };
      const timeline: Timeline = {
        at,
        type: (ms, text, cps, set) => {
          const parts = graphemes(text);
          const step = 1000 / cps;
          parts.forEach((_, i) => at(ms + i * step, () => set(parts.slice(0, i + 1).join(''))));
          return parts.length * step;
        },
        count: (ms, to, duration, set) =>
          at(ms, () => {
            const t0 = performance.now();
            const tick = (now: number) => {
              const p = Math.min(1, (now - t0) / duration);
              set(to * (1 - Math.pow(1 - p, 3)));
              if (p < 1) frames.current.push(window.requestAnimationFrame(tick));
            };
            frames.current.push(window.requestAnimationFrame(tick));
          }),
      };
      // Two frames, so the opening frame paints before its transitions begin.
      frames.current.push(
        window.requestAnimationFrame(() =>
          frames.current.push(
            window.requestAnimationFrame(() => {
              release();
              const length = latest.current.play(timeline);
              at(length, () => {
                running.current = false;
                if (loop) at(loopDelay, run);
              });
            }),
          ),
        ),
      );
    };
    run();
  }, [clear, snapReset, loop, loopDelay]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reducedMotion()) {
      latest.current.finish();
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && (!played.current || (loop && !running.current))) start();
        else if (!entry.isIntersecting && running.current) stop();
      },
      { threshold },
    );
    io.observe(el);
    const onEnter = () => {
      if (!played.current || running.current || Date.now() - lastStart.current < cooldown) return;
      start();
    };
    const hover = hoverReplay && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (hover) el.addEventListener('mouseenter', onEnter);
    return () => {
      io.disconnect();
      if (hover) el.removeEventListener('mouseenter', onEnter);
      clear();
      running.current = false;
    };
  }, [ref, threshold, hoverReplay, cooldown, loop, start, stop, clear]);

  return {
    /** Plays the story again from its opening frame. */
    replay: () => {
      if (reducedMotion()) {
        clear();
        latest.current.finish();
        return;
      }
      start();
    },
    /** Jumps to the finished frame and stays there. */
    stop,
    isRunning: () => running.current,
  };
}

export type DemoCursorStep = {
  /** What to point at: a selector inside the scene, or a ref. */
  target: string | RefObject<HTMLElement | null>;
  /** Glide to the target, or glide there and press. */
  action?: 'move' | 'click';
  /** Also click the target for real when the pointer presses it. */
  click?: boolean;
  /** The pause before this step, in ms. */
  delay?: number;
};

export type DemoCursorProps = {
  /** Where the pointer goes, in order. Without steps it walks the built-in scene. */
  steps?: DemoCursorStep[];
  /** Play again after each run while on screen; off, it plays once and a mouse over it replays it. */
  loop?: boolean;
  /** How fast the pointer glides; 2 is twice as fast. */
  speed?: number;
  /** The pointer's fill. `currentColor` follows the text colour. */
  color?: string;
  /** The pointer's shape: an arrow, a pointing hand or a dot. */
  cursor?: 'arrow' | 'hand' | 'dot';
  /** The pointer's size in pixels. */
  cursorSize?: number;
  /** The largest width in pixels; it shrinks with a narrower container. */
  width?: number;
  /** The built-in scene's height in pixels; it grows when its content needs more. */
  height?: number;
  /** The question at the top of the built-in scene. */
  heading?: string;
  /** The switches in the built-in scene, pressed in turn. */
  options?: string[];
  /** The button the built-in scene ends on. */
  action?: string;
  /** Called with each step's index as it lands, and with -1 when a run starts over. */
  onStep?: (index: number) => void;
  className?: string;
  /** The scene the pointer moves over. Replaces the built-in scene. */
  children?: ReactNode;
};

type Pose = { x: number; y: number; ms: number; shown: boolean; pressed: boolean };
type SceneState = { on: boolean[]; done: boolean };

// Each shape on a 24 grid, with the point that lands on the target.
const CURSORS = {
  arrow: { d: 'M5 3l14 8-6 2-2 6z', tip: [5, 3] },
  hand: {
    d: 'M9 3.5a1.5 1.5 0 0 1 3 0V10l5.2 1a2.5 2.5 0 0 1 2 2.9l-.7 4.1a3.5 3.5 0 0 1-3.4 3H11a3.5 3.5 0 0 1-2.9-1.5l-3.6-5.3a1.5 1.5 0 0 1 2.3-1.9L9 14.5z',
    tip: [10.5, 2.5],
  },
  dot: { d: 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z', tip: [12, 12] },
};

const OPEN: SceneState = { on: [], done: false };

/** A pretend pointer that glides between targets in a scene and dips when it presses. */
export function DemoCursor({
  steps,
  loop = true,
  speed = 1,
  color = 'currentColor',
  cursor = 'arrow',
  cursorSize = 24,
  width = 520,
  height = 300,
  heading = 'Ship the March release notes?',
  options = ['Notify the team', 'Post to the changelog'],
  action = 'Approve',
  onStep,
  className,
  children,
}: DemoCursorProps) {
  const root = useRef<HTMLDivElement>(null);
  const [pose, setPose] = useState<Pose>({ x: 0, y: 0, ms: 0, shown: false, pressed: false });
  const labels = options.map((option) => option.trim()).filter(Boolean);
  // The finished frame first, so the server and reduced motion show the end state.
  const [scene, setScene] = useState<SceneState>({ on: labels.map(() => true), done: true });
  const notify = useRef(onStep);
  useEffect(() => {
    notify.current = onStep;
  });

  const builtIn = children === undefined;
  const path: DemoCursorStep[] = steps ?? [
    { target: '[data-demo-cursor-heading]', delay: 500 },
    ...labels.map((_, i) => ({ target: `[data-demo-cursor-option="${i}"]`, action: 'click' as const, click: true, delay: 250 })),
    { target: '[data-demo-cursor-action]', action: 'click', click: true, delay: 300 },
  ];

  const home = () => {
    const box = root.current?.getBoundingClientRect();
    return { x: (box?.width ?? 0) * 0.9, y: (box?.height ?? 0) * 0.92 };
  };
  const find = (target: DemoCursorStep['target']) =>
    typeof target === 'string' ? root.current?.querySelector<HTMLElement>(target) : target.current;
  const pointAt = (target: DemoCursorStep['target']) => {
    const scene = root.current;
    const el = find(target);
    if (!scene || !el) return null;
    const box = scene.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
  };

  useStory(
    root,
    {
      reset: () => {
        setPose({ ...home(), ms: 0, shown: false, pressed: false });
        setScene(OPEN);
        notify.current?.(-1);
      },
      play: (tl) => {
        let t = 0;
        let from = home();
        tl.at(0, () => setPose((p) => ({ ...p, shown: true })));
        path.forEach((step, i) => {
          t += step.delay ?? 400;
          const to = pointAt(step.target);
          if (to) {
            const ms = Math.max(240, Math.hypot(to.x - from.x, to.y - from.y) * 2.4) / Math.max(speed, 0.1);
            tl.at(t, () => setPose({ ...to, ms, shown: true, pressed: false }));
            t += ms;
            from = to;
          }
          if (step.action === 'click') {
            tl.at(t, () => {
              setPose((p) => ({ ...p, ms: 120, pressed: true }));
              if (step.click) find(step.target)?.click();
            });
            t += 160;
            tl.at(t, () => setPose((p) => ({ ...p, ms: 160, pressed: false })));
          }
          tl.at(t, () => notify.current?.(i));
        });
        t += 900;
        tl.at(t, () => setPose((p) => ({ ...p, ms: 0, shown: false })));
        return t + 250;
      },
      finish: () => {
        setPose((p) => ({ ...p, ms: 0, shown: false, pressed: false }));
        setScene({ on: labels.map(() => true), done: true });
        if (path.length) notify.current?.(path.length - 1);
      },
    },
    { hoverReplay: !loop, loop },
  );

  const toggle = (i: number) =>
    setScene((s) => ({ ...s, on: labels.map((_, j) => (j === i ? !s.on[j] : Boolean(s.on[j]))) }));

  const shape = CURSORS[cursor] ?? CURSORS.arrow;
  return (
    <div
      ref={root}
      data-slot="demo-cursor"
      className={cn('group/demo-cursor relative w-full max-w-[var(--dc-width)]', className)}
      style={{ '--dc-width': `${width}px`, '--dc-height': `${height}px` } as CSSProperties}
    >
      {builtIn ? (
        <div className="flex min-h-[var(--dc-height)] flex-col gap-4 rounded-2xl border border-border bg-card p-5 text-[15px] text-foreground">
          {heading.trim() && (
            <p data-demo-cursor-heading className="self-start text-lg leading-snug font-semibold">
              {heading}
            </p>
          )}
          {labels.length > 0 && (
            <div className="grid gap-2">
              {labels.map((label, i) => {
                const on = Boolean(scene.on[i]);
                return (
                  <div key={i} className="flex items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-2.5">
                    <span className="min-w-0 truncate text-muted-foreground">{label}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={on}
                      aria-label={label}
                      data-demo-cursor-option={i}
                      onClick={() => toggle(i)}
                      className={cn(
                        'relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors duration-200 group-data-[story-reset]/demo-cursor:transition-none',
                        on ? 'bg-foreground' : 'bg-muted-foreground/30',
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          'absolute start-0.5 top-0.5 size-4 rounded-full bg-background transition-transform duration-200 group-data-[story-reset]/demo-cursor:transition-none',
                          on && 'translate-x-4 rtl:-translate-x-4',
                        )}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          {action.trim() && (
            <button
              type="button"
              data-demo-cursor-action
              onClick={() => setScene((s) => ({ ...s, done: !s.done }))}
              className={cn(
                'mt-auto inline-flex h-9 max-w-full cursor-pointer items-center gap-1.5 self-end rounded-lg px-4 text-sm font-medium transition-colors duration-300 group-data-[story-reset]/demo-cursor:transition-none',
                scene.done ? 'bg-[#15803d] text-white' : 'bg-foreground text-background',
              )}
            >
              {scene.done && (
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-4 shrink-0">
                  <path d="m3.5 8.5 3 3 6-7" />
                </svg>
              )}
              <span className="truncate">{action}</span>
            </button>
          )}
        </div>
      ) : (
        children
      )}
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        width={cursorSize}
        height={cursorSize}
        className="pointer-events-none absolute top-0 left-0 z-10 origin-top-left transition-[transform,opacity] ease-[cubic-bezier(.4,0,.2,1)] group-data-[story-reset]/demo-cursor:transition-none"
        style={{
          opacity: pose.shown ? 1 : 0,
          transform: `translate(${pose.x - (shape.tip[0] * cursorSize) / 24}px, ${pose.y - (shape.tip[1] * cursorSize) / 24}px) scale(${pose.pressed ? 0.86 : 1})`,
          transitionDuration: `${pose.ms}ms, 200ms`,
        }}
      >
        <path d={shape.d} fill={color} stroke="var(--background)" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
