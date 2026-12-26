'use client';

import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type Ref } from 'react';
import { CopyButton } from '@/components/pixikit/copy-button';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/pixikit/scroll-area';

/** One line: a command is typed after the prompt, the others appear whole. */
export type TerminalLine = { text: string; type: 'command' | 'output' | 'success' | 'muted' };

export type TerminalTheme =
  | 'auto'
  | 'light'
  | 'dark'
  | 'amber'
  | 'green'
  | 'solarized'
  | 'dracula'
  | 'gruvbox'
  | 'nord';

export type TerminalHandle = { play: () => void; pause: () => void; restart: () => void; skip: () => void };

export type TerminalProps = {
  /** The words in the title bar, usually a folder. */
  title?: string;
  /** The lines in order. A string starting with `$ ` is a typed command, `✓ ` a success line, `# ` a muted line, anything else output. */
  lines?: (string | TerminalLine)[];
  /** How long each typed character takes, in milliseconds. */
  typingSpeed?: number;
  /** The pause before each next line, in milliseconds. */
  lineDelay?: number;
  /** Start over after the last line. */
  loop?: boolean;
  /** How long the finished window stays before it starts over, in milliseconds. */
  loopDelay?: number;
  /** Wait until the window is on screen before typing. */
  startOnView?: boolean;
  /** The colours: `auto` follows the page's light or dark surface, the rest are fixed palettes. */
  theme?: TerminalTheme;
  /** The sign before each command. */
  prompt?: string;
  /** Overrides the theme's prompt and caret colour; empty keeps the theme's own. */
  accent?: string;
  /** The window's largest width in pixels; it shrinks with a narrower container. */
  width?: number;
  /** The text size in pixels; the bar, padding and caret scale with it. */
  fontSize?: number;
  /** How the title bar looks: with window dots, only the title, or no bar at all. */
  chrome?: 'window' | 'minimal' | 'none';
  /** A solid window, or one set inside a thicker frame. */
  frame?: 'solid' | 'inset';
  /** Window dots in one muted colour or in traffic-light colours. */
  dots?: 'mono' | 'color';
  /** Background of the window; empty keeps the theme's own. */
  windowColor?: string;
  /** Text colour; empty keeps the theme's own. */
  textColor?: string;
  /** CSS font family; empty uses the monospace font. */
  fontFamily?: string;
  /** Line height as a multiple of the text size. */
  lineHeight?: number;
  /** Fixed height of the window in pixels; older lines scroll up and fade out at the top. 0 grows with the content. */
  height?: number;
  /** Corner radius of the window, in pixels. */
  radius?: number;
  /** Folder shown before the prompt of each command. */
  directory?: string;
  /** How much the typing speed varies from key to key, from 0 for steady to 1 for very uneven. */
  variance?: number;
  /** The pause before the first line, in milliseconds. */
  startDelay?: number;
  /** Plays on its own when the window is on screen; off, it waits for play() or a click. */
  autoplay?: boolean;
  /** Shape of the caret. */
  cursor?: 'block' | 'bar' | 'underline';
  /** Shows a copy button beside each finished command on hover, and always on touch screens. */
  copyable?: boolean;
  /** Clicking or pressing Enter finishes the current step, and starts the session over once it has ended. */
  interactive?: boolean;
  /** Called each time the session reaches its last line. */
  onComplete?: () => void;
  /** Handle with play, pause, restart and skip. */
  ref?: Ref<TerminalHandle>;
  className?: string;
  style?: CSSProperties;
};

type Palette = { bg: string; bar: string; border: string; dot: string; text: string; command: string; muted: string; prompt: string; success: string; cursor: string; glow?: string };

// One palette per theme, applied as CSS variables.
const THEMES: Record<TerminalTheme, Palette> = {
  auto: { bg: 'var(--card)', bar: 'color-mix(in oklab, var(--muted) 60%, var(--card))', border: 'var(--border)', dot: 'var(--border)', text: 'var(--foreground)', command: 'var(--foreground)', muted: 'var(--muted-foreground)', prompt: '#7c3aed', success: '#16a34a', cursor: '#7c3aed' },
  light: { bg: '#ffffff', bar: '#f5f5f5', border: '#e5e5e5', dot: '#d4d4d4', text: '#404040', command: '#0a0a0a', muted: '#737373', prompt: '#7c3aed', success: '#16a34a', cursor: '#7c3aed' },
  dark: { bg: '#0a0a0a', bar: '#111111', border: '#262626', dot: '#404040', text: '#d4d4d4', command: '#fafafa', muted: '#737373', prompt: '#a78bfa', success: '#4ade80', cursor: '#a78bfa' },
  amber: { bg: '#0d0800', bar: '#160e00', border: '#3a2700', dot: '#5c3e00', text: '#ffb000', command: '#ffc53d', muted: '#a87400', prompt: '#ffd166', success: '#ffd166', cursor: '#ffb000', glow: '0 0 6px rgb(255 176 0 / 0.45)' },
  green: { bg: '#020b04', bar: '#04140a', border: '#0e3a1b', dot: '#145225', text: '#33ff66', command: '#7dff9f', muted: '#1f9e45', prompt: '#a3ffbd', success: '#a3ffbd', cursor: '#33ff66', glow: '0 0 6px rgb(51 255 102 / 0.4)' },
  solarized: { bg: '#002b36', bar: '#073642', border: '#0b4351', dot: '#586e75', text: '#839496', command: '#93a1a1', muted: '#586e75', prompt: '#268bd2', success: '#859900', cursor: '#b58900' },
  dracula: { bg: '#282a36', bar: '#21222c', border: '#44475a', dot: '#44475a', text: '#f8f8f2', command: '#f8f8f2', muted: '#6272a4', prompt: '#ff79c6', success: '#50fa7b', cursor: '#bd93f9' },
  gruvbox: { bg: '#282828', bar: '#1d2021', border: '#3c3836', dot: '#504945', text: '#ebdbb2', command: '#fbf1c7', muted: '#928374', prompt: '#fe8019', success: '#b8bb26', cursor: '#fabd2f' },
  nord: { bg: '#2e3440', bar: '#3b4252', border: '#434c5e', dot: '#4c566a', text: '#d8dee9', command: '#eceff4', muted: '#7b88a1', prompt: '#88c0d0', success: '#a3be8c', cursor: '#81a1c1' },
};

const KINDS: [string, TerminalLine['type']][] = [
  ['$ ', 'command'],
  ['✓ ', 'success'],
  ['# ', 'muted'],
];

const toLine = (line: string | TerminalLine): TerminalLine => {
  if (typeof line !== 'string') return line;
  const text = line.trim();
  for (const [sign, type] of KINDS) if (text.startsWith(sign)) return { text: text.slice(sign.length), type };
  return { text, type: 'output' };
};

const S = {
  root: 'w-full max-w-[var(--tm-width)] overflow-hidden rounded-[var(--tm-radius)] border border-[var(--tm-border)] bg-[var(--tm-bg)] font-mono text-[length:var(--tm-size)] leading-[var(--tm-lh)] text-[var(--tm-text)] [text-shadow:var(--tm-glow)] outline-none focus-visible:ring-2 focus-visible:ring-ring data-[frame=inset]:bg-[var(--tm-bar)] data-[frame=inset]:p-[0.4em] data-[interactive=true]:cursor-pointer',
  panel: 'overflow-hidden data-[frame=inset]:rounded-[max(0px,calc(var(--tm-radius)-0.4em))] data-[frame=inset]:border data-[frame=inset]:border-[var(--tm-border)] data-[frame=inset]:bg-[var(--tm-bg)]',
  bar: 'flex items-center gap-[0.45em] border-b border-[var(--tm-border)] bg-[var(--tm-bar)] px-[0.9em] py-[0.75em] text-[0.88em] leading-none text-[var(--tm-muted)] data-[frame=inset]:bg-[var(--tm-bg)]',
  dot: 'size-[0.7em] shrink-0 rounded-full bg-[var(--tm-dot)]',
  title: 'truncate data-[dots=true]:ms-[0.6em]',
  body: 'px-[1.2em] pt-[0.9em] pb-[1em]',
  fixed: 'h-[var(--tm-height)] [mask-image:linear-gradient(to_bottom,transparent,#000_2.4em)]',
  line: 'group/line relative whitespace-pre transition-[opacity,transform] duration-300 motion-reduce:transition-none',
  muted: 'text-[var(--tm-muted)]',
  command: 'text-[var(--tm-command)]',
  dir: 'text-[var(--tm-muted)]',
  prompt: 'text-[var(--tm-prompt)]',
  check: 'text-[var(--tm-success)]',
  caret: 'inline-block bg-[var(--tm-cursor)]',
  rest: 'invisible',
  copy: 'absolute right-0 top-1/2 -translate-y-1/2 whitespace-normal opacity-0 transition-opacity group-hover/line:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100 [@media(pointer:coarse)]:[&_button]:min-h-6',
  sr: 'sr-only',
};

const TONE: Record<TerminalLine['type'], string> = { command: S.command, muted: S.muted, output: '', success: '' };
const DOTS = ['#ff5f57', '#febc2e', '#28c840'];
const CARET = {
  block: { width: '0.6em', height: '1.15em', verticalAlign: '-0.2em' },
  bar: { width: '0.14em', height: '1.15em', verticalAlign: '-0.2em' },
  underline: { width: '0.6em', height: '0.14em', verticalAlign: '-0.1em' },
};
const jitter = (line: number, char: number) => {
  const x = Math.sin((line + 1) * 12.9898 + (char + 1) * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}

/** A window that types a command, then prints its output line by line. */
export function Terminal({
  title = '~/my-app',
  lines: input = [
    '$ npx pixikit add split-flap',
    'Resolving split-flap',
    '✓ components/pixikit/split-flap.tsx',
    '✓ components/pixikit/split-flap.css',
    '# Added 1 component',
  ],
  typingSpeed = 45,
  lineDelay = 350,
  loop = true,
  loopDelay = 3000,
  startOnView = true,
  theme = 'dark',
  prompt = '$',
  accent = '',
  width = 600,
  fontSize = 15,
  chrome = 'window',
  frame = 'solid',
  dots = 'mono',
  windowColor = '',
  textColor = '',
  fontFamily = '',
  lineHeight = 1.8,
  height = 0,
  radius = 12,
  directory = '',
  variance = 0,
  startDelay = 0,
  autoplay = true,
  cursor = 'bar',
  copyable = false,
  interactive = false,
  onComplete,
  ref,
  className,
  style,
}: TerminalProps) {
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [seen, setSeen] = useState(false);
  const [play, setPlay] = useState({ time: 0, cycle: 0 });
  const [go, setGo] = useState(false);
  const [halted, setHalted] = useState(false);
  const done = useRef(-1);
  const finished = useRef(onComplete);
  const speed = Math.max(1, typingSpeed);
  const spread = Math.min(1, Math.max(0, variance));

  useEffect(() => {
    finished.current = onComplete;
  }, [onComplete]);

  const key = input.map((line) => (typeof line === 'string' ? line : `${line.type}:${line.text}`)).join('\n');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const lines = useMemo(() => input.filter((line) => typeof line !== 'string' || line.trim()).map(toLine), [key]);
  const { starts, ends, cum, end } = useMemo(() => {
    const at: number[] = [];
    const stop: number[] = [];
    const marks: number[][] = [];
    let t = Math.max(0, startDelay);
    lines.forEach((line, i) => {
      at.push(t);
      const steps: number[] = [];
      if (line.type === 'command') {
        let sum = 0;
        for (let j = 0; j < line.text.length; j += 1) {
          sum += Math.max(1, speed * (1 + spread * (2 * jitter(i, j) - 1)));
          steps.push(sum);
        }
        t += sum;
      }
      marks.push(steps);
      stop.push(t);
      if (i < lines.length - 1) t += lineDelay;
    });
    return { starts: at, ends: stop, cum: marks, end: t };
  }, [lines, speed, spread, lineDelay, startDelay]);

  const typedAt = useCallback(
    (i: number, time: number) => {
      const marks = cum[i] ?? [];
      const dt = time - (starts[i] ?? 0);
      let n = 0;
      while (n < marks.length && marks[n]! <= dt) n += 1;
      return n;
    },
    [cum, starts],
  );

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setSeen(true);
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Restart from the top when the script changes.
  const script = `${speed}:${spread}:${lineDelay}:${startDelay}:${key}`;
  const [lastScript, setLastScript] = useState(script);
  if (script !== lastScript) {
    setLastScript(script);
    setPlay((p) => (p.time === 0 && p.cycle === 0 ? p : { time: 0, cycle: 0 }));
  }

  const started = startOnView ? seen : true;
  const live = autoplay || go;
  // Off screen it holds still; only the first run of an autoplaying window goes on regardless.
  const running = !reduce && live && !halted && started && (inView || (!startOnView && play.cycle === 0));

  useEffect(() => {
    if (!running) return;
    const { time } = play;
    if (time >= end) {
      if (done.current !== play.cycle) {
        done.current = play.cycle;
        finished.current?.();
      }
      if (!loop) return;
      const timer = setTimeout(() => setPlay((p) => ({ time: 0, cycle: p.cycle + 1 })), loopDelay);
      return () => clearTimeout(timer);
    }
    let next = end;
    lines.forEach((line, i) => {
      const start = starts[i]!;
      if (start > time) next = Math.min(next, start);
      else if (line.type === 'command') {
        const typed = typedAt(i, time);
        if (typed < line.text.length) next = Math.min(next, start + cum[i]![typed]!);
      }
    });
    const timer = setTimeout(() => setPlay((p) => ({ ...p, time: next })), Math.max(0, next - time));
    return () => clearTimeout(timer);
  }, [running, play, end, loop, loopDelay, starts, cum, typedAt, lines]);

  const skip = useCallback(() => {
    setPlay((p) => {
      const at = ends.findIndex((stop) => p.time < stop);
      return { ...p, time: at < 0 ? end : ends[at]! };
    });
  }, [ends, end]);
  const restart = useCallback(() => {
    setGo(true);
    setHalted(false);
    setPlay((p) => ({ time: 0, cycle: p.cycle + 1 }));
  }, []);
  useImperativeHandle(
    ref,
    () => ({
      play: () => {
        setGo(true);
        setHalted(false);
      },
      pause: () => setHalted(true),
      restart,
      skip: () => setPlay((p) => ({ ...p, time: end })),
    }),
    [restart, end],
  );

  const time = reduce ? end : play.time;
  const fixed = height > 0;
  useEffect(() => {
    const el = body.current;
    if (el && fixed) el.scrollTop = el.scrollHeight;
  }, [time, fixed]);

  const palette = THEMES[theme] ?? THEMES.dark;
  const vars = {
    '--tm-bg': windowColor || palette.bg,
    '--tm-bar': palette.bar,
    '--tm-border': palette.border,
    '--tm-dot': palette.dot,
    '--tm-text': textColor || palette.text,
    '--tm-command': textColor || palette.command,
    '--tm-muted': palette.muted,
    '--tm-prompt': accent || palette.prompt,
    '--tm-success': palette.success,
    '--tm-cursor': accent || palette.cursor,
    '--tm-glow': palette.glow ?? 'none',
    '--tm-width': `${width}px`,
    '--tm-size': `${fontSize}px`,
    '--tm-lh': lineHeight,
    '--tm-radius': `${radius}px`,
    '--tm-height': `${height}px`,
    ...(fontFamily ? { fontFamily } : null),
  } as CSSProperties;

  const activate = () => {
    if (!interactive) return;
    if (!live) {
      setGo(true);
      return;
    }
    if (time >= end) restart();
    else skip();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!interactive || event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    activate();
  };

  return (
    <div
      ref={root}
      data-slot="terminal"
      data-theme={theme}
      data-frame={frame}
      data-interactive={interactive}
      tabIndex={interactive ? 0 : undefined}
      className={cn(S.root, className)}
      style={{ ...vars, ...style }}
      onClick={(event) => {
        if (!(event.target as Element).closest('[data-show]')) activate();
      }}
      onKeyDown={onKeyDown}
    >
      <div data-frame={frame} className={S.panel}>
        {chrome !== 'none' && (
          <div aria-hidden data-frame={frame} className={S.bar}>
            {chrome === 'window' &&
              [0, 1, 2].map((dot) => <span key={dot} className={S.dot} style={dots === 'color' ? { backgroundColor: DOTS[dot] } : undefined} />)}
            {title && (
              <span data-dots={chrome === 'window'} className={S.title}>
                {title}
              </span>
            )}
          </div>
        )}
        <ScrollArea orientation="horizontal" viewportRef={body} viewportClassName={cn(S.body, fixed && S.fixed)}>
          {lines.map((line, i) => {
            const start = starts[i]!;
            const shown = time >= start;
            if (fixed && !shown) return null;
            const command = line.type === 'command';
            const typed = command ? typedAt(i, time) : line.text.length;
            const typing = command && shown && typed < line.text.length && !reduce;
            return (
              <div
                key={i}
                className={cn(S.line, TONE[line.type])}
                style={{
                  opacity: shown ? 1 : 0,
                  transform: shown || command ? 'none' : 'translateY(4px)',
                }}
              >
                <span aria-hidden>
                  {command && directory && <span className={S.dir}>{directory} </span>}
                  {command && <span className={S.prompt}>{prompt} </span>}
                  {line.type === 'success' && <span className={S.check}>{'✓ '}</span>}
                  {line.text.slice(0, typed)}
                  {typing && <span className={S.caret} style={CARET[cursor]} />}
                  <span className={S.rest}>{line.text.slice(typed)}</span>
                </span>
                {copyable && command && typed >= line.text.length && (
                  <span
                    className={S.copy}
                    onClick={(event) => event.stopPropagation()}
                    onKeyDown={(event) => event.stopPropagation()}
                  >
                    <CopyButton value={line.text} label="Copy command" showLabel={false} size="xs" variant="ghost" />
                  </span>
                )}
              </div>
            );
          })}
        </ScrollArea>
      </div>
      <div className={S.sr}>
        {lines.map((line, i) => (
          <p key={i}>{line.type === 'command' ? `${prompt} ${line.text}` : line.text}</p>
        ))}
      </div>
    </div>
  );
}
