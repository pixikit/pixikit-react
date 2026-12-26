'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';

/** A point on the line flagged with a marker and a label. */
export type IncidentChartEvent = { at: number; label: string; tone: 'alert' | 'ok' };

/** A message that arrives in the panel after an event (its index in `events`). */
export type IncidentChartMessage = { text: string; afterEvent: number };

export type IncidentChartProps = {
  /** The heading above the chart. Leave empty for none. */
  title?: string;
  /** The line under the heading. Leave empty for none. */
  description?: string;
  /** The values the line draws, left to right. */
  data?: number[];
  /** Labels spread evenly under the chart. */
  xLabels?: string[];
  /** Points to flag, by their index in `data`. A plain string is a label: alert and resolved take turns, placed where the line crosses its midpoint. */
  events?: (string | IncidentChartEvent)[];
  /** Messages that arrive in the panel in step with the events. A plain string follows the event of the same index, or the last one. */
  messages?: (string | IncidentChartMessage)[];
  /** The small label above the chart. */
  chartLabel?: string;
  /** The small label at the top of the panel. */
  panelLabel?: string;
  /** The top of the scale. Defaults to a little above the largest value. */
  max?: number;
  /** The chart's height in pixels. */
  height?: number;
  /** The line. `currentColor` follows the text colour. */
  lineColor?: string;
  /** Alert markers and labels. */
  alertColor?: string;
  /** Markers and labels for an event that is resolved. */
  okColor?: string;
  /** One run of the drawing, in seconds; the line takes the first 60%. */
  duration?: number;
  /** Play again after each run. */
  loop?: boolean;
  /** When it plays: once on screen, while pointed at (on screen on touch screens), or always. It pauses off screen. */
  playOn?: 'view' | 'hover' | 'always';
  className?: string;
};

const KF = 'pk-diagrams-incident-chart';

const DEFAULT_DATA = [14, 16, 13, 17, 15, 18, 14, 16, 15, 17, 88, 96, 94, 97, 93, 21, 16, 14, 17, 15, 16, 14];

/** Places string events where the line rises above, then falls below, its midpoint; else spreads them evenly. */
function toEvents(input: (string | IncidentChartEvent)[], data: number[]): IncidentChartEvent[] {
  const mid = data.length ? (Math.min(...data) + Math.max(...data)) / 2 : 0;
  let from = 0;
  return input.map((event, k) => {
    if (typeof event !== 'string') return event;
    const tone = k % 2 ? 'ok' : 'alert';
    let at = data.findIndex((v, i) => i >= from && (tone === 'alert' ? v > mid : v < mid));
    if (at < 0) at = Math.round(((k + 1) * Math.max(data.length - 1, 1)) / (input.length + 1));
    else from = at + 1;
    return { at, label: event, tone };
  });
}

const REDUCE = '(prefers-reduced-motion: reduce)';
const HOVER = '(hover: hover)';

const onMedia = (query: string) => (onChange: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};
const subscribeReduce = onMedia(REDUCE);
const subscribeHover = onMedia(HOVER);
const subscribeNothing = () => () => {};

/** A line chart that draws itself, flags a spike, and sends the alert to a phone in step. */
export function IncidentChart({
  title = 'Know the moment something changes',
  description = 'The line draws itself, the spike is flagged, and the alert lands on a phone in step with it.',
  data = DEFAULT_DATA,
  xLabels = ['02:00', '02:30', '03:00', '03:30', '04:00'],
  events: eventsInput = ['03:12 flagged', '03:14 back to normal'],
  messages: messagesInput = [
    'CPU on web-2 jumped to 96% at 03:12.',
    'An unknown process started at 03:11. It has been stopped.',
    'All clear. Usage is back to normal.',
  ],
  chartLabel = 'web-2 · CPU',
  panelLabel = 'Alerts',
  max,
  height = 220,
  lineColor = 'currentColor',
  alertColor = '#dc2626',
  okColor = '#16a34a',
  duration = 8,
  loop = true,
  playOn = 'view',
  className,
}: IncidentChartProps) {
  const root = useRef<HTMLDivElement>(null);
  const clip = `${KF}-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const env = {
    ready: useSyncExternalStore(subscribeNothing, () => true, () => false),
    reduce: useSyncExternalStore(subscribeReduce, () => window.matchMedia(REDUCE).matches, () => false),
    hover: useSyncExternalStore(subscribeHover, () => window.matchMedia(HOVER).matches, () => true),
  };
  const [visible, setVisible] = useState(false);
  const [pointed, setPointed] = useState(false);
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(Boolean(entry?.isIntersecting)), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const hoverMode = playOn === 'hover' && env.hover;
  const playing = env.ready && !env.reduce && visible && (!hoverMode || pointed);
  // Waiting to be scrolled to: an empty chart, so the drawing starts from nothing.
  const armed = env.ready && !env.reduce && !hoverMode && !playing;

  // A new play, or new timing while playing, restarts the drawing.
  const run = playing ? `${loop}:${duration}` : null;
  const [lastRun, setLastRun] = useState(run);
  if (run !== lastRun) {
    setLastRun(run);
    if (run) setCycle((c) => c + 1);
  }

  useEffect(() => {
    if (!playing || !loop) return;
    const timer = window.setInterval(() => setCycle((c) => c + 1), Math.max(duration, 1) * 1000);
    return () => window.clearInterval(timer);
  }, [playing, loop, duration]);

  const events = toEvents(eventsInput, data);
  const messages = messagesInput.map((m, i) =>
    typeof m === 'string' ? { text: m, afterEvent: Math.max(0, Math.min(i, events.length - 1)) } : m,
  );
  const n = Math.max(data.length, 2);
  const top = max ?? Math.max(1, ...data) * 1.08;
  const px = (i: number) => (i / (n - 1)) * 100;
  const py = (i: number) => 96 - (Math.min(Math.max(data[i] ?? 0, 0), top) / top) * 90;
  const line = data.map((_, i) => `${i ? 'L' : 'M'}${px(i).toFixed(2)} ${py(i).toFixed(2)}`).join(' ');
  const draw = duration * 0.6;
  const eventTime = (k: number) => (events[k] ? (Math.min(Math.max(events[k].at, 0), n - 1) / (n - 1)) * draw : 0);
  const firstAlert = events.findIndex((e) => e.tone === 'alert');

  const appear = (delay: number, name = 'pop'): CSSProperties | undefined =>
    armed ? { opacity: 0 } : playing ? { animation: `${KF}-${name} 0.45s ease-out ${delay.toFixed(2)}s both` } : undefined;

  const seen = new Map<number, number>();
  const timed = messages.map((m) => {
    const order = seen.get(m.afterEvent) ?? 0;
    seen.set(m.afterEvent, order + 1);
    const ok = events[m.afterEvent]?.tone === 'ok';
    return { ...m, ok, delay: eventTime(m.afterEvent) + 0.45 + order * 0.8 };
  });

  return (
    <section data-slot="incident-chart" className={cn('w-full py-16 text-foreground sm:py-24', className)}>
      <style>{`@keyframes ${KF}-draw{from{transform:scaleX(0)}to{transform:scaleX(1)}}@keyframes ${KF}-pop{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}@keyframes ${KF}-ping{0%{transform:scale(.6);opacity:.9}100%{transform:scale(2.2);opacity:0}}`}</style>
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        {(title || description) && (
          <div className="mx-auto mb-10 max-w-2xl text-center sm:mb-12">
            {title && <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>}
            {description && (
              <p className="mt-4 text-pretty text-base leading-relaxed text-muted-foreground">{description}</p>
            )}
          </div>
        )}
        <div
          ref={root}
          onPointerEnter={() => setPointed(true)}
          onPointerLeave={() => setPointed(false)}
          className="@container"
        >
          <div key={cycle} className="grid gap-4 @2xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <figure className="m-0 min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-5">
              <figcaption className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted-foreground">
                <span>{chartLabel}</span>
                {firstAlert >= 0 && (
                  <span style={{ color: alertColor, ...appear(eventTime(firstAlert)) }}>● {events[firstAlert].label}</span>
                )}
              </figcaption>
              <div className="relative" style={{ height, color: lineColor }}>
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  role="img"
                  aria-label={`${chartLabel}: ${events.map((e) => e.label).join(', ')}`}
                  className="absolute inset-0 size-full overflow-visible"
                >
                  <defs>
                    <clipPath id={clip}>
                      <rect
                        width="100"
                        height="100"
                        style={
                          armed
                            ? { transform: 'scaleX(0)' }
                            : playing
                              ? { animation: `${KF}-draw ${draw.toFixed(2)}s linear both` }
                              : undefined
                        }
                      />
                    </clipPath>
                  </defs>
                  <path
                    d="M0 25H100M0 50H100M0 75H100"
                    vectorEffect="non-scaling-stroke"
                    className="fill-none stroke-border"
                  />
                  <g clipPath={`url(#${clip})`}>
                    <path d={`${line} L100 100 L0 100 Z`} fill="currentColor" fillOpacity={0.07} />
                    <path
                      d={line}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                </svg>
                {events.map((event, k) => {
                  const i = Math.min(Math.max(event.at, 0), n - 1);
                  const x = px(i);
                  const flip = x > 62;
                  const color = event.tone === 'alert' ? alertColor : okColor;
                  const style = appear(eventTime(k));
                  return (
                    <div key={`${event.at}-${k}`} aria-hidden>
                      {event.tone === 'alert' && (
                        <span
                          className="absolute inset-y-0 border-l border-dashed"
                          style={{ left: `${x}%`, borderColor: `color-mix(in srgb, ${color} 65%, transparent)`, ...style }}
                        />
                      )}
                      <span
                        className="absolute -translate-x-1/2 -translate-y-1/2"
                        style={{ left: `${x}%`, top: `${py(i)}%` }}
                      >
                        <span className="relative block size-2.5" style={style}>
                          {event.tone === 'alert' && (
                            <span
                              className="absolute inset-0 rounded-full"
                              style={{
                                background: color,
                                animation: playing ? `${KF}-ping 1.6s ease-out infinite` : undefined,
                                opacity: playing ? undefined : 0.25,
                                transform: playing ? undefined : 'scale(2)',
                              }}
                            />
                          )}
                          <span
                            className="absolute inset-0 rounded-full ring-2 ring-card"
                            style={{ background: color }}
                          />
                        </span>
                      </span>
                      <span
                        className={cn('absolute -translate-y-1/2', flip && '-translate-x-full')}
                        style={{ left: flip ? `calc(${x}% - 14px)` : `calc(${x}% + 14px)`, top: `${py(i)}%` }}
                      >
                        <span
                          className="block whitespace-nowrap rounded-md bg-card px-1.5 py-0.5 font-mono text-[12px]"
                          style={{ color, ...style }}
                        >
                          {event.label}
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
              {xLabels.length > 0 && (
                <div className="mt-3 flex justify-between gap-2 overflow-hidden font-mono text-[12px] text-muted-foreground" aria-hidden>
                  {xLabels.map((label, i) => (
                    <span key={`${label}-${i}`} className="min-w-0 truncate">
                      {label}
                    </span>
                  ))}
                </div>
              )}
            </figure>
            <div className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-3">
              <div className="mx-auto mb-3 h-1.5 w-14 rounded-full bg-muted" aria-hidden />
              <p className="m-0 px-2 font-mono text-[12px] text-muted-foreground">{panelLabel}</p>
              <ol
                className="m-0 mt-3 flex min-h-44 flex-1 list-none flex-col justify-end gap-2 rounded-xl bg-background p-3"
              >
                {timed.map((m, i) => (
                  <li
                    key={`${m.afterEvent}-${i}`}
                    className={cn(
                      'max-w-[92%] rounded-2xl px-3 py-2 text-[13px] leading-snug',
                      m.ok ? 'self-end bg-foreground text-background' : 'self-start bg-muted text-foreground',
                    )}
                    style={appear(m.delay)}
                  >
                    {m.text}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
