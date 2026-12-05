'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FocusEvent,
  type KeyboardEvent,
} from 'react';

export type DocScanField = {
  /** The name of the field, such as Vendor. */
  label: string;
  /** The text printed on the sheet and typed into the panel. */
  value: string;
};

export type DocScanProps = {
  /** The fields found on the sheet; the last one sits in the total row. Up to nine are drawn. */
  fields?: DocScanField[];
  /** The heading printed at the top of the sheet. */
  title?: string;
  /** The line shown in the panel header when every field is read. */
  doneLabel?: string;
  /** Starts when the scene scrolls into view; when off it waits for the replay button. */
  autoplay?: boolean;
  /** Starts over after a short hold. */
  loop?: boolean;
  /** A multiplier for the pace of the scene. */
  speed?: number;
  /** The height of the scene in px. */
  height?: number;
  /** The widest the scene grows, in px. */
  width?: number;
  /** What screen readers call the replay button. */
  replayLabel?: string;
  className?: string;
};

const S = {
  root: 'mx-auto block w-full @container',
  card: 'relative grid w-full grid-rows-[minmax(0,1.3fr)_minmax(0,1fr)] overflow-hidden rounded-xl border border-solid border-[var(--border)] bg-[var(--card)] text-[color:var(--foreground)] shadow-[0_1px_2px_color-mix(in_oklab,var(--foreground)_6%,transparent),0_14px_32px_-14px_color-mix(in_oklab,var(--foreground)_16%,transparent)] @min-[420px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @min-[420px]:grid-rows-[minmax(0,1fr)]',
  scene: 'relative flex min-h-0 items-center justify-center overflow-hidden border-0 border-b border-solid border-[var(--border)] bg-[color-mix(in_oklab,var(--muted)_45%,transparent)] [container-type:size] @min-[420px]:border-b-0 @min-[420px]:border-r',
  sheet: 'relative shrink-0 aspect-[100/128] w-[min(92cqw,70cqh)] overflow-hidden rounded-[0.5em] border border-solid border-[var(--border)] bg-[var(--background)] text-[length:calc(min(92cqw,70cqh)/19)] shadow-[0_0.2em_0.8em_-0.3em_color-mix(in_oklab,var(--foreground)_24%,transparent)]',
  head: 'absolute left-[6%] top-[4.5%] m-0 max-w-[62%] truncate text-[length:1.05em] font-semibold leading-none',
  mark: 'absolute right-[6%] top-[3.5%] size-[1.6em] rounded-[0.4em] bg-[color-mix(in_oklab,var(--primary)_22%,transparent)]',
  rule: 'absolute left-[6%] top-[11.5%] h-[0.12em] w-[88%] bg-[var(--border)]',
  field: 'absolute flex flex-col justify-center gap-[0.12em] data-[total=true]:flex-row data-[total=true]:items-center data-[total=true]:justify-between',
  label: 'whitespace-nowrap text-[length:0.52em] font-medium uppercase leading-none tracking-wide text-[color:var(--muted-foreground)]',
  value: 'truncate text-[length:0.8em] font-semibold leading-tight data-[total=true]:text-[length:1.05em]',
  table: 'absolute left-[6%] top-[55%] flex w-[88%] flex-col gap-[0.4em]',
  trow: 'flex items-center justify-between gap-[0.6em] border-0 border-b border-solid border-[var(--border)] pb-[0.35em] text-[length:0.7em] leading-none data-[head=true]:text-[length:0.5em] data-[head=true]:font-medium data-[head=true]:uppercase data-[head=true]:tracking-wide data-[head=true]:text-[color:var(--muted-foreground)]',
  item: 'min-w-0 truncate',
  amount: 'shrink-0 tabular-nums',
  box: 'absolute inset-[-0.3em] m-0 cursor-pointer appearance-none rounded-[0.3em] border-0 bg-[color-mix(in_oklab,var(--primary)_9%,transparent)] p-0 opacity-0 transition-[opacity,background-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ring)] data-[drawn=true]:opacity-100 data-[state=fresh]:bg-[color-mix(in_oklab,var(--primary)_24%,transparent)] data-[state=link]:bg-[color-mix(in_oklab,var(--primary)_22%,transparent)] data-[state=link]:shadow-[0_0_0_0.1em_color-mix(in_oklab,var(--primary)_50%,transparent)] motion-reduce:transition-none',
  corner: 'pointer-events-none absolute size-[0.55em] border-solid border-[var(--primary)] opacity-0 [transform:scale(1.7)] transition-[transform,opacity] duration-[320ms] ease-[cubic-bezier(0.34,1.4,0.5,1)] data-[c=tl]:left-0 data-[c=tl]:top-0 data-[c=tl]:[border-width:0.14em_0_0_0.14em] data-[c=tr]:right-0 data-[c=tr]:top-0 data-[c=tr]:[border-width:0.14em_0.14em_0_0] data-[c=bl]:bottom-0 data-[c=bl]:left-0 data-[c=bl]:[border-width:0_0_0.14em_0.14em] data-[c=br]:bottom-0 data-[c=br]:right-0 data-[c=br]:[border-width:0_0.14em_0.14em_0] data-[drawn=true]:opacity-100 data-[drawn=true]:[transform:none] motion-reduce:transition-none',
  scan: 'pointer-events-none absolute inset-x-0 z-[2] h-[0.14em] bg-[var(--primary)] opacity-0 shadow-[0_0_0.9em_0.1em_color-mix(in_oklab,var(--primary)_55%,transparent)] transition-opacity duration-200 data-[on=true]:opacity-100 motion-reduce:transition-none',
  glow: 'absolute inset-x-0 bottom-full h-[5em] [background-image:linear-gradient(to_top,color-mix(in_oklab,var(--primary)_22%,transparent),transparent)]',
  panel: 'flex min-h-0 min-w-0 flex-col',
  top: 'flex shrink-0 items-center gap-2 border-0 border-b border-solid border-[var(--border)] px-3 py-2 @min-[420px]:pr-11',
  name: 'm-0 min-w-0 flex-1 truncate text-sm font-medium',
  count: 'shrink-0 text-[11px] font-medium tabular-nums text-[color:var(--muted-foreground)] data-[done=true]:hidden',
  status: 'inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[color:var(--pk-ds-ok)]',
  rows: 'grid min-h-0 flex-1 grid-cols-2 content-start gap-1 overflow-hidden p-2 [grid-auto-rows:minmax(0,1.75rem)] @min-[420px]:grid-cols-1 @min-[420px]:[grid-auto-rows:minmax(0,2.25rem)]',
  row: 'relative grid min-h-0 w-full cursor-pointer grid-cols-[minmax(0,34%)_minmax(0,1fr)_auto] items-center gap-2 overflow-hidden rounded-lg border border-solid border-transparent bg-transparent px-2 py-0 text-left text-xs opacity-0 [transform:translateY(0.375rem)] transition-[opacity,transform,background-color,border-color] duration-[360ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[var(--muted)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--ring)] data-[drawn=true]:opacity-100 data-[drawn=true]:[transform:none] data-[link=true]:border-[color-mix(in_oklab,var(--primary)_45%,transparent)] data-[link=true]:bg-[color-mix(in_oklab,var(--primary)_9%,transparent)] motion-reduce:transition-none',
  slot: 'min-h-0 rounded-lg border border-dashed border-[var(--border)] bg-transparent opacity-70',
  rlabel: 'truncate text-[11px] font-medium text-[color:var(--muted-foreground)]',
  rvalue: 'min-w-0 truncate text-[13px] font-medium',
  caret: 'ml-px inline-block h-3 w-px translate-y-0.5 animate-pulse bg-[var(--primary)] motion-reduce:animate-none',
  check: 'grid size-4 place-items-center rounded-full bg-[color-mix(in_oklab,var(--primary)_14%,transparent)] text-[color:var(--primary)] opacity-0 transition-[opacity] duration-200 data-[on=true]:opacity-100 motion-reduce:transition-none',
  tick: 'size-3',
  stroke: '[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] data-[drawn=true]:[stroke-dashoffset:0] motion-reduce:transition-none',
  foot: 'flex shrink-0 items-center gap-2 border-0 border-t border-solid border-[var(--border)] px-3 py-2 text-[11px] font-medium text-[color:var(--muted-foreground)]',
  track: 'relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[var(--muted)]',
  fill: 'absolute inset-y-0 left-0 w-full origin-left rounded-full bg-[var(--primary)]',
  pct: 'w-8 shrink-0 text-right tabular-nums text-[color:var(--foreground)]',
  replay: 'absolute right-2 top-2 z-[3] grid size-7 cursor-pointer place-items-center rounded-full border border-solid border-[var(--border)] bg-[var(--card)] p-0 text-[color:var(--muted-foreground)] transition-colors duration-200 hover:bg-[var(--muted)] hover:text-[color:var(--foreground)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] motion-reduce:transition-none',
  icon: 'size-3.5',
  hidden: 'sr-only',
};

const DEFAULT_FIELDS: DocScanField[] = [
  { label: 'Vendor', value: 'Pine & Pixel Ltd' },
  { label: 'Invoice no.', value: 'INV-2048' },
  { label: 'Date', value: '14 Mar 2026' },
  { label: 'Due date', value: '13 Apr 2026' },
  { label: 'Tax', value: '$44.00' },
  { label: 'Total', value: '$1,284.00' },
];

const LINES = [
  { item: 'Design review', amount: '$600.00' },
  { item: 'Hosting', amount: '$520.00' },
  { item: 'Support', amount: '$120.00' },
];

const MAX_FIELDS = 9;
const SLIDE_MS = 700;
const SCAN_AT = 900;
const SCAN_MS = 3000;
const ROW_LAG = 160;
const TYPE_LAG = 220;
const CHAR_MS = 34;
const CHECK_MS = 320;
const METER_MS = 900;
const HOLD_MS = 2800;
const CONFIDENCE = 98;
const QUERY = '(prefers-reduced-motion: reduce)';

const subscribeCalm = (notify: () => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
};
const readCalm = () => window.matchMedia(QUERY).matches;
const serverCalm = () => false;

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const ease = (value: number) => 1 - Math.pow(1 - clamp(value), 3);

type Slot = { x: number; y: number; w: number; h: number; total: boolean; found: number; row: number; type: number; typed: number; checked: number };

function makePlan(fields: DocScanField[]) {
  const count = fields.length;
  const slots: Slot[] = fields.map((field, i) => {
    const total = count > 1 && i === count - 1;
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = total ? 50 : 6 + col * 47;
    const y = total ? 83.5 : 16 + row * 9.5;
    const w = total ? 44 : 41;
    const h = total ? 9 : 8;
    const found = SCAN_AT + ((y + h / 2) / 100) * SCAN_MS + (total ? 0 : col * 140);
    const rowAt = found + ROW_LAG;
    const type = rowAt + TYPE_LAG;
    const typed = type + field.value.length * CHAR_MS;
    return { x, y, w, h, total, found, row: rowAt, type, typed, checked: typed + CHECK_MS };
  });
  const doneAt = slots.length ? Math.max(...slots.map((slot) => slot.checked)) + 150 : SCAN_AT + SCAN_MS;
  const end = doneAt + METER_MS;
  const scanEnd = SCAN_AT + SCAN_MS;
  const typedEnd = slots.length ? Math.max(...slots.map((slot) => slot.typed)) : scanEnd;
  const bounds = [SCAN_AT, scanEnd, typedEnd, doneAt, end, end + HOLD_MS];
  return { slots, doneAt, end, scanEnd, bounds };
}

/** Flips to true one frame after mounting, so a transition has something to run from. */
function useDrawn(instant: boolean) {
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    if (instant) return;
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setDrawn(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [instant]);
  return drawn || instant;
}

type BoxProps = {
  label: string;
  value: string;
  state: 'fresh' | 'idle' | 'link';
  instant: boolean;
  onLink: (on: boolean) => void;
  onPick: () => void;
};

function Box({ label, value, state, instant, onLink, onPick }: BoxProps) {
  const drawn = useDrawn(instant);
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={`${label}: ${value}`}
      data-drawn={drawn}
      data-state={state}
      className={S.box}
      onPointerEnter={() => onLink(true)}
      onPointerLeave={() => onLink(false)}
      onFocus={() => onLink(true)}
      onBlur={() => onLink(false)}
      onClick={onPick}
    >
      {(['tl', 'tr', 'bl', 'br'] as const).map((c) => (
        <span key={c} aria-hidden="true" data-c={c} data-drawn={drawn} className={S.corner} />
      ))}
    </button>
  );
}

type RowProps = {
  label: string;
  typed: string;
  typing: boolean;
  checked: boolean;
  instant: boolean;
  linked: boolean;
  tab: boolean;
  setRef: (node: HTMLButtonElement | null) => void;
  onLink: (on: boolean) => void;
  onPick: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
};

function Row({ label, typed, typing, checked, instant, linked, tab, setRef, onLink, onPick, onKeyDown }: RowProps) {
  const drawn = useDrawn(instant);
  return (
    <button
      type="button"
      ref={setRef}
      tabIndex={tab ? 0 : -1}
      data-drawn={drawn}
      data-link={linked}
      className={S.row}
      onPointerEnter={() => onLink(true)}
      onPointerLeave={() => onLink(false)}
      onFocus={() => onLink(true)}
      onBlur={() => onLink(false)}
      onClick={onPick}
      onKeyDown={onKeyDown}
    >
      <span className={S.rlabel}>{label}</span>
      <span className={S.rvalue}>
        {typed}
        {typing && <span aria-hidden="true" className={S.caret} />}
      </span>
      <span aria-hidden="true" data-on={checked} className={S.check}>
        <svg viewBox="0 0 16 16" fill="none" className={S.tick}>
          <path
            d="M3.75 8.5 6.75 11.5 12.25 5"
            pathLength={1}
            data-drawn={checked}
            className={S.stroke}
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </button>
  );
}

/** A small self-playing scene of a sheet being scanned while its fields are read into a panel, with linked highlights and replay. */
export function DocScan({
  fields = DEFAULT_FIELDS,
  title = 'Tax invoice',
  doneLabel = 'All fields read',
  autoplay = true,
  loop = true,
  speed = 1,
  height = 360,
  width = 560,
  replayLabel = 'Replay',
  className,
}: DocScanProps) {
  const list = useMemo(() => fields.slice(0, MAX_FIELDS), [fields]);
  const plan = useMemo(() => makePlan(list), [list]);
  const total = list.length;

  const [clock, setClock] = useState(0);
  const [active, setActive] = useState(false);
  const [run, setRun] = useState(0);
  const [seen, setSeen] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const [link, setLink] = useState<number | null>(null);
  const [tab, setTab] = useState(0);

  const reduced = useSyncExternalStore(subscribeCalm, readCalm, serverCalm);

  const rootRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const manual = useRef(false);
  const latest = useRef({ away: true, engaged: false, loop: true, speed: 1, active: false, bounds: plan.bounds, length: plan.end + HOLD_MS });

  const live = active && !reduced;
  const t = live ? clock : plan.end;
  const away = !seen || tabHidden;

  const phase = !live ? 'idle' : t < SCAN_AT ? 'slide' : t < plan.scanEnd ? 'scan' : t < plan.doneAt ? 'read' : 'done';
  const shown = plan.slots.filter((slot) => t >= slot.row).length;
  const done = total > 0 && t >= plan.doneAt;
  const meter = ease((t - plan.doneAt) / METER_MS);
  const scanY = clamp((t - SCAN_AT) / SCAN_MS) * 100;
  const scanOn = live && t >= SCAN_AT && t < plan.scanEnd + 250;
  const slide = ease(t / SLIDE_MS);
  const tilt = ease((t - 250) / 850);
  const stop = tab < shown ? tab : 0;

  const restart = () => {
    manual.current = true;
    setClock(0);
    setRun((value) => value + 1);
    setActive(true);
  };

  useEffect(() => {
    latest.current = { away, engaged, loop, speed, active, bounds: plan.bounds, length: plan.end + HOLD_MS };
  });

  useEffect(() => {
    const onChange = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onChange);
    const frame = requestAnimationFrame(onChange);
    return () => {
      document.removeEventListener('visibilitychange', onChange);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        setSeen(entry.isIntersecting);
        if (entry.isIntersecting && autoplay && !latest.current.active && !readCalm()) {
          setClock(0);
          setRun((value) => value + 1);
          setActive(true);
        }
      },
      { threshold: 0.35 },
    );
    watcher.observe(node);
    return () => watcher.disconnect();
  }, [autoplay]);

  useEffect(() => {
    if (!active || reduced) return;
    let local = 0;
    let last: number | null = null;
    let holdAt = -1;
    let frame = 0;

    function tick(now: number) {
      const f = latest.current;
      const dt = last === null ? 0 : Math.min(now - last, 64);
      last = now;
      if (!f.away) {
        const holding = f.engaged && !manual.current;
        if (holding) {
          if (holdAt < 0) holdAt = f.bounds.find((bound) => bound >= local) ?? local;
        } else holdAt = -1;
        let next = local + dt * f.speed;
        if (holdAt >= 0) next = Math.min(next, Math.max(holdAt, local));
        if (next >= f.length) next = f.loop && !holding ? 0 : f.length;
        if (next !== local) {
          local = next;
          setClock(next);
        }
      }
      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, reduced, run]);

  const onFocus = (event: FocusEvent<HTMLElement>) => {
    if (event.target.matches(':focus-visible')) setEngaged(true);
  };
  const onBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setEngaged(false);
      manual.current = false;
    }
  };
  const onLeave = () => {
    setEngaged(false);
    manual.current = false;
  };

  const onRowKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const keys: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    let next = -1;
    if (event.key in keys) next = Math.max(0, Math.min(shown - 1, index + keys[event.key]));
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = shown - 1;
    if (next < 0) return;
    event.preventDefault();
    rowRefs.current[next]?.focus();
  };

  const pick = (index: number) => {
    setTab(index);
    rowRefs.current[index]?.focus();
  };

  return (
    <div
      ref={rootRef}
      data-slot="illustrations-doc-scan"
      data-phase={phase}
      className={[S.root, className].filter(Boolean).join(' ')}
      style={{ maxWidth: width, ['--pk-ds-ok' as string]: 'var(--success, oklch(0.6 0.15 155))' }}
    >
      <div
        className={S.card}
        style={{ height }}
        onPointerEnter={() => setEngaged(true)}
        onPointerLeave={onLeave}
        onFocus={onFocus}
        onBlur={onBlur}
      >
        <div className={S.scene}>
          <div
            role="group"
            aria-label={title}
            className={S.sheet}
            style={{ opacity: clamp(t / 350), transform: `translateY(${(1 - slide) * -14}%) rotate(${(1 - tilt) * 3}deg)` }}
          >
            <p className={S.head}>{title}</p>
            <span aria-hidden="true" className={S.mark} />
            <span aria-hidden="true" className={S.rule} />
            {list.map((field, i) => {
              const slot = plan.slots[i];
              const found = t >= slot.found;
              const state = link === i ? 'link' : t - slot.found < 700 && live ? 'fresh' : 'idle';
              return (
                <div
                  key={i}
                  data-total={slot.total}
                  className={S.field}
                  style={{ left: `${slot.x}%`, top: `${slot.y}%`, width: `${slot.w}%`, height: `${slot.h}%` }}
                >
                  <span data-total={slot.total} className={S.label}>
                    {field.label}
                  </span>
                  <span data-total={slot.total} className={S.value}>
                    {field.value}
                  </span>
                  {found && (
                    <Box
                      label={field.label}
                      value={field.value}
                      state={state}
                      instant={!live}
                      onLink={(on) => setLink(on ? i : null)}
                      onPick={() => pick(i)}
                    />
                  )}
                </div>
              );
            })}
            <div aria-hidden="true" className={S.table}>
              <div data-head="true" className={S.trow}>
                <span className={S.item}>Item</span>
                <span className={S.amount}>Amount</span>
              </div>
              {LINES.map((line) => (
                <div key={line.item} className={S.trow}>
                  <span className={S.item}>{line.item}</span>
                  <span className={S.amount}>{line.amount}</span>
                </div>
              ))}
            </div>
            <div aria-hidden="true" data-on={scanOn} className={S.scan} style={{ top: `${scanY}%` }}>
              <span className={S.glow} />
            </div>
          </div>
        </div>

        <div className={S.panel}>
          <div className={S.top}>
            <p className={S.name}>Extracted</p>
            <span aria-hidden="true" data-done={done} className={S.count}>
              {`${shown} of ${total}`}
            </span>
            {done && (
              <span aria-hidden="true" className={S.status}>
                <svg viewBox="0 0 16 16" fill="none" className={S.tick}>
                  <path d="M3.75 8.5 6.75 11.5 12.25 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {doneLabel}
              </span>
            )}
            <span role="status" className={S.hidden}>
              {done ? doneLabel : ''}
            </span>
          </div>

          <div role="group" aria-label="Extracted fields" className={S.rows}>
            {list.map((field, i) => {
              const slot = plan.slots[i];
              if (t < slot.row) return <span key={i} aria-hidden="true" className={S.slot} />;
              const count = Math.max(0, Math.min(field.value.length, Math.floor((t - slot.type) / CHAR_MS)));
              return (
                <Row
                  key={i}
                  label={field.label}
                  typed={field.value.slice(0, count)}
                  typing={count < field.value.length}
                  checked={t >= slot.typed}
                  instant={!live}
                  linked={link === i}
                  tab={i === stop}
                  setRef={(node) => {
                    rowRefs.current[i] = node;
                  }}
                  onLink={(on) => {
                    setLink(on ? i : null);
                    if (on) setTab(i);
                  }}
                  onPick={() => setTab(i)}
                  onKeyDown={(event) => onRowKey(event, i)}
                />
              );
            })}
          </div>

          <div className={S.foot}>
            <span>Confidence</span>
            <div
              role="meter"
              aria-label="Confidence"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(meter * CONFIDENCE)}
              className={S.track}
            >
              <span className={S.fill} style={{ transform: `scaleX(${(meter * CONFIDENCE) / 100})` }} />
            </div>
            <span aria-hidden="true" className={S.pct}>{`${Math.round(meter * CONFIDENCE)}%`}</span>
          </div>
        </div>

        <button type="button" className={S.replay} onClick={restart}>
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className={S.icon}>
            <path d="M3 8a5 5 0 1 0 1.6-3.7M3 2.5v3h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className={S.hidden}>{replayLabel}</span>
        </button>
      </div>
    </div>
  );
}
