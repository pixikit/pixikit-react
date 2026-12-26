'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

export type SignalTone = 'neutral' | 'success' | 'info' | 'warning' | 'danger';

export type SignalAction = {
  label: string;
  onClick: () => void;
  /** `primary` is a solid button, `quiet` a plain one. */
  kind?: 'primary' | 'quiet';
};

export type SignalAlertProps = {
  /** The mood: it sets the colour and the shape of the icon. */
  tone?: SignalTone;
  /** The first line, in medium weight. */
  title?: string;
  /** The body text. */
  children?: ReactNode;
  /** A short list under the text, such as several errors. */
  items?: string[];
  /** Buttons under the text. */
  actions?: SignalAction[];
  /** A link at the far end on wide containers, under the text on narrow ones. */
  link?: { label: string; href: string };
  /** `soft` tints the box, `outline` draws a coloured edge, `accent` puts the icon on a solid tile in the tone. */
  variant?: 'soft' | 'outline' | 'accent';
  /** Shows the icon. */
  icon?: boolean;
  /** Shows a close button. */
  dismissible?: boolean;
  /** Called after the alert has collapsed. */
  onDismiss?: () => void;
  /** Whether it is showing, when you hold the state. */
  open?: boolean;
  /** Whether it shows at first, when the alert holds the state. */
  defaultOpen?: boolean;
  /** A storage key; a dismissal is kept under it and the alert stays hidden next time. */
  rememberKey?: string;
  /** Milliseconds before it closes itself; 0 keeps it. A line runs out, and stops under the pointer or focus. */
  autoHide?: number;
  className?: string;
};

const S = {
  root: 'grid grid-rows-[1fr] transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[open=false]:grid-rows-[0fr] data-[open=false]:opacity-0 motion-reduce:transition-none',
  clip: 'min-h-0 overflow-hidden',
  box: 'relative box-border flex w-full min-w-0 items-start gap-3 overflow-hidden rounded-xl border border-solid p-3.5 text-[color:var(--foreground)] data-[tone=success]:[--pk-sa-tone:var(--success,oklch(0.6_0.15_155))] data-[tone=info]:[--pk-sa-tone:var(--info,oklch(0.6_0.15_250))] data-[tone=warning]:[--pk-sa-tone:var(--warning,oklch(0.72_0.16_70))] data-[tone=danger]:[--pk-sa-tone:var(--destructive,oklch(0.58_0.2_27))] data-[variant=soft]:border-[color-mix(in_oklab,var(--pk-sa-tone,var(--foreground))_26%,var(--background))] data-[variant=soft]:bg-[color-mix(in_oklab,var(--pk-sa-tone,var(--foreground))_8%,var(--background))] data-[variant=outline]:border-[color-mix(in_oklab,var(--pk-sa-tone,var(--foreground))_55%,var(--background))] data-[variant=outline]:bg-[var(--background)] data-[variant=accent]:border-[var(--border)] data-[variant=accent]:bg-[var(--card)]',
  icon: 'mt-px inline-flex size-5 shrink-0 text-[color:color-mix(in_oklab,var(--pk-sa-tone,var(--foreground))_62%,var(--foreground))] data-[variant=accent]:-my-1 data-[variant=accent]:size-7 data-[variant=accent]:items-center data-[variant=accent]:justify-center data-[variant=accent]:rounded-lg data-[variant=accent]:bg-[var(--pk-sa-tone,var(--foreground))] data-[variant=accent]:text-[color:var(--background)] data-[variant=accent]:[&>svg]:size-4',
  glyph: 'size-5',
  trace:
    '[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] delay-100 duration-500 data-[drawn=true]:[stroke-dashoffset:0] motion-reduce:transition-none',
  main: 'flex min-w-0 flex-1 flex-col gap-1',
  title: 'm-0 text-sm font-medium leading-5',
  text: 'm-0 text-sm leading-5 text-[color:var(--muted-foreground)]',
  list: 'm-0 flex list-disc flex-col gap-0.5 pl-4 text-sm leading-5 text-[color:var(--muted-foreground)]',
  buttons: 'mt-1.5 flex flex-wrap items-center gap-2',
  button:
    'inline-flex h-7 cursor-pointer items-center rounded-md border-0 px-2.5 font-[inherit] text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 data-[kind=primary]:bg-[var(--foreground)] data-[kind=primary]:text-[color:var(--background)] data-[kind=primary]:hover:opacity-85 data-[kind=quiet]:bg-transparent data-[kind=quiet]:text-[color:var(--foreground)] data-[kind=quiet]:hover:bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)] [@media(pointer:coarse)]:min-h-11',
  link: 'inline-flex shrink-0 items-center gap-1 rounded-sm text-sm font-medium leading-5 text-[color:var(--foreground)] underline decoration-[color-mix(in_oklab,var(--foreground)_30%,transparent)] underline-offset-4 outline-none hover:decoration-[var(--foreground)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[wide=true]:self-center [@media(pointer:coarse)]:min-h-11 min-h-6',
  close:
    '-mr-1 -mt-1 inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-[color:var(--muted-foreground)] outline-none transition-colors hover:bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)] hover:text-[color:var(--foreground)] focus-visible:ring-2 focus-visible:ring-[var(--ring)] [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11',
  bar: 'absolute inset-x-0 bottom-0 h-0.5 origin-left bg-[var(--pk-sa-tone,var(--muted-foreground))] opacity-60',
  hidden: 'sr-only',
};

const SHAPES: Record<SignalTone, string[]> = {
  neutral: ['M4 5.5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9.5L6 16.5v-3H6a2 2 0 0 1-2-2z'],
  success: ['M10 2.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15z', 'M6.6 10.2l2.4 2.4 4.5-5'],
  info: ['M10 2.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15z', 'M10 9.2v4.3', 'M10 6.6v.01'],
  warning: ['M10 3L2.5 16h15z', 'M10 8v3.6', 'M10 13.6v.01'],
  danger: ['M7 2.5h6L17.5 7v6L13 17.5H7L2.5 13V7z', 'M7.7 7.7l4.6 4.6', 'M12.3 7.7l-4.6 4.6'],
};

const FADE = 300;
const NARROW = 440;

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Glyph({ tone }: { tone: SignalTone }) {
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className={S.glyph}>
      {SHAPES[tone].map((d) => (
        <path key={d} d={d} pathLength={1} data-drawn={drawn} className={S.trace} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}

/** An inline message with a tone, an icon that draws itself, a list, actions, a link and a close button; it collapses when dismissed and can close itself on a timer. */
export function SignalAlert({
  tone = 'info',
  title,
  children,
  items,
  actions,
  link,
  variant = 'soft',
  icon = true,
  dismissible = false,
  onDismiss,
  open,
  defaultOpen = true,
  rememberKey,
  autoHide = 0,
  className,
}: SignalAlertProps) {
  const box = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const clock = useRef<Animation | null>(null);
  const latest = useRef<() => void>(() => {});
  const [inner, setInner] = useState(defaultOpen);
  const [remembered, setRemembered] = useState(false);
  const [checked, setChecked] = useState(!rememberKey);
  const [mounted, setMounted] = useState((open ?? defaultOpen) && !rememberKey);
  const [visible, setVisible] = useState((open ?? defaultOpen) && !rememberKey);
  const [narrow, setNarrow] = useState(false);
  const [held, setHeld] = useState(false);

  const shown = (open ?? inner) && !remembered && checked;

  useEffect(() => {
    if (!rememberKey) return;
    const frame = requestAnimationFrame(() => {
      try {
        setRemembered(window.localStorage.getItem(rememberKey) === '1');
      } catch {
        setRemembered(false);
      }
      setChecked(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [rememberKey]);

  useEffect(() => {
    let frame = 0;
    let timer = 0;
    if (shown) {
      frame = requestAnimationFrame(() => {
        setMounted(true);
        frame = requestAnimationFrame(() => setVisible(true));
      });
    } else {
      frame = requestAnimationFrame(() => setVisible(false));
      timer = window.setTimeout(() => setMounted(false), calm() ? 0 : FADE);
    }
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [shown]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setNarrow(el.clientWidth < NARROW));
    observer.observe(el);
    return () => observer.disconnect();
  }, [mounted]);

  const dismiss = () => {
    setVisible(false);
    window.setTimeout(
      () => {
        if (open === undefined) setInner(false);
        setMounted(false);
        if (rememberKey) {
          try {
            window.localStorage.setItem(rememberKey, '1');
          } catch {
            // Storage can be blocked; the alert still closes.
          }
        }
        onDismiss?.();
      },
      calm() ? 0 : FADE,
    );
  };

  useEffect(() => {
    latest.current = dismiss;
  });

  const running = mounted && visible && autoHide > 0;
  useEffect(() => {
    if (!running || !bar.current) return;
    const run = bar.current.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: autoHide, fill: 'forwards', easing: 'linear' });
    run.pause();
    run.onfinish = () => latest.current();
    clock.current = run;
    return () => {
      run.onfinish = null;
      run.cancel();
      clock.current = null;
    };
  }, [running, autoHide]);

  useEffect(() => {
    const run = clock.current;
    if (!run || run.playState === 'finished') return;
    if (held) run.pause();
    else run.play();
  }, [held, running, autoHide]);

  if (!mounted) return null;

  const live = tone === 'danger' || tone === 'warning';
  const wide = !narrow;
  const anchor = link && (
    <a href={link.href} data-wide={wide} className={S.link}>
      {link.label}
      <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" width="14" height="14">
        <path d="M3.5 8h9M9 4.5L12.5 8 9 11.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </a>
  );

  return (
    <div data-slot="signal-alert" data-open={visible} className={[S.root, className].filter(Boolean).join(' ')}>
      <div className={S.clip}>
        <div
          ref={box}
          role={live ? 'alert' : 'status'}
          data-tone={tone}
          data-variant={variant}
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={() => setHeld(false)}
          className={S.box}
        >
          {icon && (
            <span data-variant={variant} className={S.icon}>
              <Glyph tone={tone} />
            </span>
          )}
          <div className={S.main}>
            {title && <p className={S.title}>{title}</p>}
            {children && <div className={S.text}>{children}</div>}
            {items && items.length > 0 && (
              <ul className={S.list}>
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
            {actions && actions.length > 0 && (
              <div className={S.buttons}>
                {actions.map((action) => (
                  <button key={action.label} type="button" data-kind={action.kind ?? 'quiet'} onClick={action.onClick} className={S.button}>
                    {action.label}
                  </button>
                ))}
              </div>
            )}
            {narrow && anchor}
          </div>
          {wide && anchor}
          {dismissible && (
            <button type="button" onClick={dismiss} className={S.close}>
              <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" width="14" height="14">
                <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <span className={S.hidden}>Dismiss</span>
            </button>
          )}
          {running && <span ref={bar} aria-hidden="true" className={S.bar} />}
        </div>
      </div>
    </div>
  );
}
