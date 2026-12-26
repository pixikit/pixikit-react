'use client';

import { Children, isValidElement, useEffect, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactElement, type ReactNode } from 'react';

export type StepProps = {
  /** Label shown beside the indicator. */
  title?: ReactNode;
  /** Second line shown beside the indicator in the vertical layout. */
  description?: ReactNode;
  /** Icon shown inside the indicator instead of the number. */
  icon?: ReactNode;
  children?: ReactNode;
};

export function Step({ children }: StepProps) {
  return <>{children}</>;
}

export type StepFlowProps = {
  /** The steps. Wrap each one in Step, which can also take a title, description and icon. */
  children?: ReactNode;
  /** Controls the current step yourself. Use it with onStepChange. */
  step?: number;
  /** The step shown first. */
  initialStep?: number;
  /** Called when the step changes. */
  onStepChange?: (step: number) => void;
  /** Called when the last step is completed. */
  onFinalStepCompleted?: () => void;
  /** Style of the step indicators in the horizontal layout. */
  indicator?: 'numbers' | 'dots' | 'bars';
  /** Indicators across the top, or a rail of numbered steps beside the content. */
  orientation?: 'horizontal' | 'vertical';
  /** How the content changes between steps. The height always animates. */
  transition?: 'slide' | 'fade' | 'none';
  /** Only lets the indicators jump back to steps that have been reached. */
  linear?: boolean;
  /** Stops the indicators from changing the step when clicked. */
  disableStepIndicators?: boolean;
  /** Renders your own numbered indicator. */
  renderStepIndicator?: (state: { step: number; currentStep: number; onStepClick: (step: number) => void }) => ReactNode;
  /** Shows the Back and Continue buttons. */
  showFooter?: boolean;
  /** Text of the Back button. */
  backButtonText?: string;
  /** Text of the Continue button. */
  nextButtonText?: string;
  /** Text of the Continue button on the last step. */
  completeButtonText?: string;
  /** Extra props for the Back button. */
  backButtonProps?: ButtonHTMLAttributes<HTMLButtonElement>;
  /** Extra props for the Continue button, such as disabled while a step is incomplete. */
  nextButtonProps?: ButtonHTMLAttributes<HTMLButtonElement>;
  /** Shown in place of the steps once the last one is completed. */
  completedContent?: ReactNode;
  /** Color theme of the panel and controls. */
  theme?: 'dark' | 'light';
  /** Color of completed steps, the progress lines and the Continue button. */
  accentColor?: string;
  /** Shows the frosted panel around the stepper. */
  frame?: boolean;
  /** Corner radius of the panel, in px. */
  radius?: number;
  /** Maximum width of the stepper. */
  width?: number | string;
  className?: string;
  /** Extra class names for the indicator row. */
  stepContainerClassName?: string;
  /** Extra class names for the content area. */
  contentClassName?: string;
  /** Extra class names for the footer. */
  footerClassName?: string;
  style?: CSSProperties;
};

const THEMES = {
  dark: { fg: '#f4f4f5', muted: 'rgba(244, 244, 245, 0.55)', dim: 'rgba(255, 255, 255, 0.16)', soft: 'rgba(255, 255, 255, 0.07)', raise: 'rgba(255, 255, 255, 0.1)', line: 'rgba(255, 255, 255, 0.1)', panel: 'rgba(24, 22, 31, 0.94)', on: '#18181b' },
  light: { fg: '#27272a', muted: 'rgba(39, 39, 42, 0.55)', dim: 'rgba(24, 24, 27, 0.16)', soft: 'rgba(24, 24, 27, 0.05)', raise: '#ffffff', line: 'rgba(24, 24, 27, 0.1)', panel: 'rgba(240, 240, 243, 0.8)', on: '#ffffff' },
};

// Text color that stays readable on a hex accent; other formats keep the theme's choice.
function readable(color: string, fallback: string) {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim())?.[1];
  if (!hex) return fallback;
  const full = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#18181b' : '#ffffff';
}

const S = {
  root: 'relative box-border w-full p-2 text-left',
  rail: 'relative flex items-center justify-between gap-1 rounded-2xl p-1',
  pill: 'pointer-events-none absolute rounded-xl transition-[left,top,width,height,opacity] duration-300 ease-out',
  step: 'relative flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border-0 bg-transparent px-3.5 text-[13px] font-semibold leading-4 outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-current disabled:cursor-default [@media(pointer:coarse)]:min-h-11',
  badge: 'flex size-[22px] shrink-0 items-center justify-center rounded-full text-[12px] font-semibold leading-none transition-colors duration-200',
  dots: 'flex items-center justify-center gap-0.5 px-3 pb-0 pt-[9px]',
  dot: 'grid size-[22px] cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-current disabled:cursor-default',
  dotMark: 'block size-2 rounded-full transition-[scale,background-color] duration-300',
  bars: 'flex items-center gap-1.5 p-3',
  bar: 'h-1 flex-1 cursor-pointer rounded-full border-0 p-0 outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-current disabled:cursor-default [@media(pointer:coarse)]:relative [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:-inset-y-[20px] [@media(pointer:coarse)]:after:inset-x-0 [@media(pointer:coarse)]:after:content-[""]',
  side: 'relative m-0 flex w-[212px] shrink-0 list-none flex-col gap-1 rounded-2xl p-1',
  sideItem: 'relative',
  sideStep: 'relative flex min-h-[42px] w-full cursor-pointer items-center gap-2.5 rounded-xl border-0 bg-transparent px-2.5 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-current disabled:cursor-default',
  title: 'Step Flow',
  note: 'mt-0.5 block text-xs font-normal leading-4',
  main: 'min-w-0 flex-1',
  sizer: 'relative overflow-hidden transition-[height] duration-300 ease-out',
  ghost: 'pointer-events-none absolute inset-x-0 top-0',
  pane: 'px-3 pt-5',
  heading: 'm-0 text-[17px] font-semibold leading-[22px]',
  text: 'mb-0 mt-1.5 text-[13.5px] leading-[21px]',
  footer: 'flex items-center justify-between gap-2 px-3 pb-3 pt-5',
  back: 'inline-flex h-[38px] cursor-pointer items-center gap-1 rounded-xl border border-solid py-0 pl-2.5 pr-3.5 text-[13.5px] font-semibold outline-none transition-opacity duration-200 hover:opacity-80 focus-visible:ring-2 focus-visible:ring-current disabled:cursor-not-allowed disabled:opacity-50 [@media(pointer:coarse)]:min-h-11',
  next: 'ml-auto inline-flex h-[38px] cursor-pointer items-center gap-1 rounded-xl border-0 py-0 pl-3.5 pr-2.5 text-[13.5px] font-semibold outline-none transition-opacity duration-200 hover:opacity-90 focus-visible:ring-2 focus-visible:ring-current disabled:cursor-not-allowed disabled:opacity-50 [@media(pointer:coarse)]:min-h-11',
};

const body = (heading: string, text: string) => (
  <>
    <h3 className={S.heading}>{heading}</h3>
    <p className={S.text} style={{ color: 'var(--stepper-muted)' }}>
      {text}
    </p>
  </>
);

const DEFAULT_STEPS = [
  <Step key="welcome" title="Welcome">
    {body('Welcome aboard', 'Set up your workspace in a few quick steps. It only takes a minute.')}
  </Step>,
  <Step key="plan" title="Plan">
    {body('Choose a plan', 'Start on the free plan. You can change this at any time.')}
  </Step>,
  <Step key="profile" title="Profile">
    {body('Tell us about you', 'A name and a photo help your team recognize you.')}
  </Step>,
  <Step key="review" title="Review">
    {body('Ready to go', 'Check the details, then finish the setup.')}
  </Step>,
];

const DEFAULT_DONE = body('Workspace ready', 'Everything is set up. You can change any of this later.');

const arrow = (d: string) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const CHECK = (
  <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

export function StepFlow({
  children,
  step,
  initialStep = 1,
  onStepChange,
  onFinalStepCompleted,
  indicator = 'numbers',
  orientation = 'horizontal',
  transition = 'slide',
  linear = false,
  disableStepIndicators = false,
  renderStepIndicator,
  showFooter = true,
  backButtonText = 'Back',
  nextButtonText = 'Continue',
  completeButtonText = 'Complete',
  backButtonProps = {},
  nextButtonProps = {},
  completedContent,
  theme = 'dark',
  accentColor,
  frame = true,
  radius = 24,
  width = 440,
  className = '',
  stepContainerClassName = '',
  contentClassName = '',
  footerClassName = '',
  style,
}: StepFlowProps) {
  const given = Children.toArray(children).filter((child): child is ReactElement<StepProps> => isValidElement(child));
  const steps = given.length ? given : (DEFAULT_STEPS as ReactElement<StepProps>[]);
  const total = steps.length;
  const [inner, setInner] = useState(initialStep);
  const current = Math.min(total + 1, Math.max(1, step ?? inner));
  const finished = current > total;
  const shown = Math.min(current, total);
  const [peak, setPeak] = useState(current);
  if (current > peak) setPeak(current);
  const reached = Math.max(peak, current);
  const rail = useRef<HTMLElement | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const pane = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const [height, setHeight] = useState<number | null>(null);

  const palette = THEMES[theme] ?? THEMES.dark;
  const accent = accentColor || palette.fg;
  const onAccent = accentColor ? readable(accentColor, palette.on) : palette.on;
  const vertical = orientation === 'vertical';
  const closing = completedContent ?? (given.length ? null : DEFAULT_DONE);
  const swapped = finished && closing != null;
  const view = swapped ? 0 : shown;
  const [prior, setPrior] = useState(view);
  const [leaving, setLeaving] = useState<{ view: number; turn: number } | null>(null);
  if (prior !== view) {
    setLeaving({ view: prior, turn: view === 0 || view > prior ? 1 : -1 });
    setPrior(view);
  }

  const go = (next: number) => {
    const target = Math.min(total + 1, Math.max(1, next));
    if (target === current) return;
    if (step === undefined) setInner(target);
    if (target > total) onFinalStepCompleted?.();
    else onStepChange?.(target);
  };

  const canJump = (index: number) => !disableStepIndicators && (!linear || index <= reached);

  // The raised pill follows the active step button.
  useLayoutEffect(() => {
    const el = rail.current;
    if (!el || (!vertical && indicator !== 'numbers') || renderStepIndicator) return;
    const place = () => {
      const button = finished ? null : buttons.current[shown - 1];
      const row = vertical ? (button?.parentElement ?? null) : button;
      setPill(row && button ? { left: row.offsetLeft, top: row.offsetTop, width: button.offsetWidth, height: button.offsetHeight } : null);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(el);
    return () => observer.disconnect();
  }, [shown, finished, vertical, indicator, renderStepIndicator, total]);

  useLayoutEffect(() => {
    const el = pane.current;
    if (!el) return;
    const read = () => setHeight(el.offsetHeight);
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // The step that left plays out on top while the new one plays in underneath.
  useEffect(() => {
    if (!leaving) return;
    const still = transition === 'none' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const incoming = pane.current;
    const outgoing = ghost.current;
    if (still || !incoming || !outgoing) {
      setLeaving(null);
      return;
    }
    const shift = (px: number) => (transition === 'slide' ? `translateX(${px * leaving.turn}px)` : 'none');
    const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';
    incoming.animate([{ opacity: 0, transform: shift(16) }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 100, easing, fill: 'backwards' });
    const out = outgoing.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: shift(-32) }], { duration: 220, easing: 'ease-out', fill: 'forwards' });
    out.onfinish = () => setLeaving(null);
    return () => out.cancel();
  }, [leaving, transition]);

  const badge = (index: number) => {
    const done = index < current;
    const active = index === shown && !finished;
    return (
      <span
        className={S.badge}
        style={{
          background: done ? accent : 'transparent',
          color: done ? onAccent : active ? palette.fg : palette.muted,
          boxShadow: done ? 'none' : `inset 0 0 0 1.5px ${active ? palette.fg : palette.muted}`,
        }}
      >
        {done ? CHECK : (steps[index - 1].props.icon ?? index)}
      </span>
    );
  };

  const label = (index: number) => {
    const title = steps[index - 1].props.title;
    return typeof title === 'string' ? `Step ${index}: ${title}` : `Step ${index}`;
  };

  const numbers = steps.map((item, i) => {
    const index = i + 1;
    if (renderStepIndicator) return <span key={index}>{renderStepIndicator({ step: index, currentStep: current, onStepClick: (to) => canJump(to) && go(to) })}</span>;
    const lit = index < current || index === shown;
    return (
      <button
        key={index}
        ref={(node) => {
          buttons.current[i] = node;
        }}
        type="button"
        className={S.step}
        aria-label={label(index)}
        aria-current={index === shown && !finished ? 'step' : undefined}
        disabled={!canJump(index)}
        style={{ color: lit ? palette.fg : palette.muted }}
        onClick={() => go(index)}
      >
        {badge(index)}
        {item.props.title != null ? <span>{item.props.title}</span> : null}
      </button>
    );
  });

  const marks = (kind: 'dot' | 'bar') =>
    steps.map((_, i) => {
      const index = i + 1;
      const active = index === shown && !finished;
      const done = index < current;
      const shared = { type: 'button' as const, 'aria-label': label(index), 'aria-current': active ? ('step' as const) : undefined, disabled: !canJump(index), onClick: () => go(index) };
      return kind === 'dot' ? (
        <button key={index} {...shared} className={S.dot}>
          <span className={S.dotMark} style={{ background: active ? accent : done ? `color-mix(in srgb, ${accent} 55%, transparent)` : palette.dim, scale: active ? '1.3' : '1' }} />
        </button>
      ) : (
        <button key={index} {...shared} className={S.bar} style={{ background: done || active ? accent : palette.dim }} />
      );
    });

  const top = vertical ? null : indicator === 'dots' ? (
    <div className={`${S.dots} ${stepContainerClassName}`}>{marks('dot')}</div>
  ) : indicator === 'bars' ? (
    <div className={`${S.bars} ${stepContainerClassName}`}>{marks('bar')}</div>
  ) : (
    <div
      ref={(node) => {
        rail.current = node;
      }}
      className={`${S.rail} ${stepContainerClassName}`}
      style={{ background: palette.soft }}
    >
      <span className={S.pill} style={{ left: pill?.left ?? 4, top: pill?.top ?? 4, width: pill?.width ?? 0, height: pill?.height ?? 40, opacity: pill ? 1 : 0, background: palette.raise, boxShadow: `inset 0 0 0 1px ${palette.line}` }} />
      {numbers}
    </div>
  );

  const side = vertical ? (
    <ol
      ref={(node) => {
        rail.current = node;
      }}
      className={`${S.side} ${stepContainerClassName}`}
      style={{ background: palette.soft }}
    >
      {renderStepIndicator ? null : (
        <span
          aria-hidden="true"
          className={S.pill}
          style={{ left: pill?.left ?? 4, top: pill?.top ?? 4, width: pill?.width ?? 0, height: pill?.height ?? 42, opacity: pill ? 1 : 0, background: palette.raise, boxShadow: `inset 0 0 0 1px ${palette.line}` }}
        />
      )}
      {steps.map((item, i) => {
        const index = i + 1;
        const lit = index < current || index === shown;
        return (
          <li key={index} className={S.sideItem}>
            {renderStepIndicator ? (
              renderStepIndicator({ step: index, currentStep: current, onStepClick: (to) => canJump(to) && go(to) })
            ) : (
              <button
                ref={(node) => {
                  buttons.current[i] = node;
                }}
                type="button"
                className={S.sideStep}
                aria-label={label(index)}
                aria-current={index === shown && !finished ? 'step' : undefined}
                disabled={!canJump(index)}
                style={{ color: lit ? palette.fg : palette.muted }}
                onClick={() => go(index)}
              >
                {badge(index)}
                <span>
                  {item.props.title != null ? <span className={S.title}>{item.props.title}</span> : null}
                  {item.props.description != null ? (
                    <span className={S.note} style={{ color: palette.muted }}>
                      {item.props.description}
                    </span>
                  ) : null}
                </span>
              </button>
            )}
          </li>
        );
      })}
    </ol>
  ) : null;

  const { onClick: onBack, className: backClass = '', style: backStyle, ...backRest } = backButtonProps;
  const { onClick: onNext, className: nextClass = '', style: nextStyle, ...nextRest } = nextButtonProps;

  const main = (
    <div className={S.main}>
      <div className={S.sizer} style={{ height: height ?? undefined }}>
        <div ref={pane} className={`${S.pane} ${contentClassName}`}>
          {swapped ? closing : steps[shown - 1]}
        </div>
        {leaving ? (
          <div ref={ghost} aria-hidden="true" className={`${S.ghost} ${S.pane} ${contentClassName}`}>
            {leaving.view === 0 ? closing : steps[leaving.view - 1]}
          </div>
        ) : null}
      </div>
      {showFooter && !swapped ? (
        <div className={`${S.footer} ${footerClassName}`}>
          {shown > 1 ? (
            <button
              type="button"
              {...backRest}
              className={`${S.back} ${backClass}`}
              style={{ background: palette.soft, borderColor: palette.line, color: palette.fg, ...backStyle }}
              onClick={(event) => {
                onBack?.(event);
                if (!event.defaultPrevented) go(shown - 1);
              }}
            >
              {arrow('m10 3.5-4.5 4.5 4.5 4.5')}
              {backButtonText}
            </button>
          ) : null}
          <button
            type="button"
            {...nextRest}
            className={`${S.next} ${nextClass}`}
            style={{ background: accent, color: onAccent, ...nextStyle }}
            onClick={(event) => {
              onNext?.(event);
              if (!event.defaultPrevented) go(current + 1);
            }}
          >
            {shown === total ? completeButtonText : nextButtonText}
            {arrow('m6 3.5 4.5 4.5-4.5 4.5')}
          </button>
        </div>
      ) : null}
    </div>
  );

  return (
    <div
      className={`${S.root} ${className}`}
      style={
        {
          '--stepper-muted': palette.muted,
          maxWidth: width,
          borderRadius: radius,
          color: palette.fg,
          ...(frame ? { background: palette.panel, boxShadow: `inset 0 0 0 1px ${palette.line}`, backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' } : null),
          ...(vertical ? { display: 'flex', alignItems: 'flex-start', gap: 4 } : null),
          ...style,
        } as CSSProperties
      }
    >
      {top}
      {side}
      {main}
    </div>
  );
}
