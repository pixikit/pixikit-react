'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export type DocConverterDocument = {
  /** Drawing used when no content is given. */
  variant?: 'text' | 'form' | 'scan' | 'table';
  /** Your own page content, drawn inside the document card. */
  content?: ReactNode;
};

export type DocConverterResult = {
  /** Text of the colored tag. */
  label: string;
  /** Color of the tag and of the particles it throws. */
  color: string;
  /** Your own card content, shown under the tag. */
  content?: ReactNode;
};

export type DocConverterClassNames = {
  root?: string;
  document?: string;
  result?: string;
  axis?: string;
  center?: string;
  particle?: string;
};

export type DocConverterProps = {
  /** The documents that scroll toward the axis, repeated in order. */
  documents?: DocConverterDocument[];
  /** What comes out on the other side, one per document that crosses. */
  results?: DocConverterResult[];
  /** Height of the stage, in px or any CSS length. */
  height?: number | string;
  /** Width of the stage. */
  width?: number | string;
  /** Seconds one document takes to step to the next place. */
  documentDuration?: number;
  /** Width of a document, in px. */
  documentWidth?: number;
  /** Height of a document, in px. */
  documentHeight?: number;
  /** Space between two documents, in px. */
  documentGap?: number;
  /** Particles thrown when a document crosses. */
  particleCount?: number;
  /** Width and height of the square in the middle, in px. */
  centerSize?: number;
  /** Color of the axis and its glow. */
  axisColor?: string;
  /** Color behind the stage. */
  backgroundColor?: string;
  /** Content of the square in the middle; a spark mark when empty. */
  centerContent?: ReactNode;
  /** Freezes the stage. */
  paused?: boolean;
  /** Extra class names for the parts. */
  classNames?: DocConverterClassNames;
  className?: string;
  style?: CSSProperties;
};

const DEFAULT_DOCUMENTS: DocConverterDocument[] = [{ variant: 'text' }, { variant: 'form' }, { variant: 'scan' }, { variant: 'table' }];
const DEFAULT_RESULTS: DocConverterResult[] = [
  { label: 'Invoice', color: '#6b7a2c' },
  { label: 'Contract', color: '#a3286f' },
  { label: 'Receipt', color: '#2b6395' },
  { label: 'Report', color: '#b5651d' },
  { label: 'Summary', color: '#2d1b4e' },
];

const S = {
  root: 'relative w-full overflow-hidden',
  clip: 'absolute left-0 overflow-hidden',
  doc: 'absolute left-0 top-0 box-border overflow-hidden rounded-2xl border border-solid border-[var(--border)] bg-[var(--card)] p-4 text-[var(--foreground)] shadow-[0_10px_30px_-14px_rgba(0,0,0,0.25)] will-change-transform',
  glow: 'pointer-events-none absolute',
  axis: 'pointer-events-none absolute w-0.5 -translate-x-1/2',
  center: 'absolute z-[3] grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl border border-solid border-[var(--border)] bg-[var(--card)] text-[var(--foreground)]',
  result: 'absolute left-0 top-0 w-[210px] will-change-transform',
  tag: 'mb-1.5 inline-block rounded-full px-3 py-1 text-xs font-semibold leading-none text-white',
  card: 'rounded-xl border border-solid border-[var(--border)] bg-[var(--card)] p-2.5 shadow-[0_10px_26px_-14px_rgba(0,0,0,0.3)]',
  row: 'mb-1.5 flex gap-1.5 last:mb-0',
  cell: 'block h-2 rounded-sm bg-[var(--muted)]',
  particle: 'pointer-events-none absolute left-0 top-0 block size-2.5 rounded-[3px] opacity-0 will-change-transform',
  sketch: 'block w-full',
};

const SPARK = (
  <svg viewBox="0 0 24 24" width="55%" height="55%" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7Z" />
    <path d="M19 15c.3 1.7 1.1 2.5 2.8 2.8-1.7.3-2.5 1.1-2.8 2.8-.3-1.7-1.1-2.5-2.8-2.8 1.7-.3 2.5-1.1 2.8-2.8Z" />
  </svg>
);

const wave = (width: number) => {
  const steps = Math.max(2, Math.floor(width / 4));
  return `M0 3 q2 -3 4 0${' t4 0'.repeat(steps - 1)}`;
};
const Lines = ({ widths, width }: { widths: number[]; width: number }) => (
  <svg className={S.sketch} viewBox={`0 0 ${width} ${widths.length * 11}`} fill="none" stroke="currentColor" strokeWidth="1" opacity="0.7" aria-hidden="true">
    {widths.map((w, i) => (
      <path key={i} d={wave(w * width)} transform={`translate(0 ${i * 11})`} />
    ))}
  </svg>
);
const Bar = ({ w, h = 6, dim = 0.12 }: { w: number | string; h?: number; dim?: number }) => <span style={{ display: 'block', borderRadius: 3, background: 'currentColor', width: w, height: h, opacity: dim }} />;
const stack: CSSProperties = { display: 'grid', gap: 10 };
const split: CSSProperties = { display: 'flex', gap: 8 };
const field = (w: number | string, fill = false): CSSProperties => ({ display: 'block', height: 20, borderRadius: 4, width: w, flex: w === 'auto' ? 1 : undefined, opacity: fill ? 0.1 : 0.3, ...(fill ? { background: 'currentColor' } : { border: '1px solid currentColor' }) });

function Sketch({ variant, width }: { variant: NonNullable<DocConverterDocument['variant']>; width: number }) {
  const inner = width - 32;
  if (variant === 'form')
    return (
      <div style={stack}>
        <Bar w="38%" h={7} />
        <Lines width={inner} widths={[1, 0.9, 0.96, 0.7]} />
        <div style={split}>
          <span style={field('auto')} />
          <span style={field(48)} />
        </div>
        <Lines width={inner} widths={[1, 0.94, 0.8]} />
        <div style={split}>
          <span style={field(64)} />
          <span style={field(80, true)} />
        </div>
        <Lines width={inner} widths={[0.92, 1, 0.86]} />
      </div>
    );
  if (variant === 'scan')
    return (
      <div style={stack}>
        <Bar w="30%" h={7} />
        <span style={{ display: 'block', height: 96, borderRadius: 4, backgroundImage: 'radial-gradient(currentColor 1.2px, transparent 1.4px)', backgroundSize: '7px 7px', opacity: 0.35 }} />
        <Lines width={inner} widths={[0.9, 1, 0.76, 0.98, 0.84]} />
      </div>
    );
  if (variant === 'table')
    return (
      <div style={stack}>
        <Bar w="44%" h={7} />
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} style={split}>
            <Bar w="34%" h={8} dim={i === 0 ? 0.28 : 0.12} />
            <Bar w="20%" h={8} dim={i === 0 ? 0.28 : 0.12} />
            <Bar w="30%" h={8} dim={i === 0 ? 0.28 : 0.12} />
          </div>
        ))}
        <Lines width={inner} widths={[1, 0.9, 0.7]} />
      </div>
    );
  return (
    <div style={stack}>
      <Bar w="42%" h={7} />
      <Lines width={inner} widths={[1, 0.95, 0.88, 0.97, 0.8, 0.92, 0.6]} />
      <Lines width={inner} widths={[0.96, 1, 0.9, 0.84]} />
    </div>
  );
}

const ease = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const mod = (a: number, n: number) => ((a % n) + n) % n;

type Spark = { born: number; x: number; y: number; vx: number; vy: number; spin: number; color: string };

export function DocConverter({
  documents = DEFAULT_DOCUMENTS,
  results = DEFAULT_RESULTS,
  height = 560,
  width = '100%',
  documentDuration = 4,
  documentWidth = 220,
  documentHeight = 320,
  documentGap = 60,
  particleCount = 18,
  centerSize = 56,
  axisColor = '#7C3AED',
  backgroundColor = 'transparent',
  centerContent,
  paused = false,
  classNames = {},
  className = '',
  style,
}: DocConverterProps) {
  const box = useRef<HTMLDivElement>(null);
  const docEls = useRef<(HTMLDivElement | null)[]>([]);
  const resultEls = useRef<(HTMLDivElement | null)[]>([]);
  const sparkEls = useRef<(HTMLSpanElement | null)[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const pitch = documentWidth + documentGap;
  const axisX = size.w / 2;
  const R = Math.max(results.length, 1);
  const D = Math.max(documents.length, 1);
  const pool = D * Math.ceil((axisX / pitch + 2) / D);
  const poolSize = particleCount * 2;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!size.w) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cx = size.w / 2;
    const cy = size.h / 2;
    const v = pitch / documentDuration;
    const length = pool * pitch;
    const xMax = cx + documentWidth;
    const xMin = xMax - length;
    const cross = cx - xMin - documentWidth / 2;
    const phase = cross / v;
    let clock = documentDuration * 2.6;
    let last = performance.now();
    let lastC = Math.floor((clock - phase) / documentDuration);
    let next = 0;
    const sparks: (Spark | null)[] = new Array(poolSize).fill(null);
    let frame = 0;

    const draw = () => {
      docEls.current.forEach((el, e) => {
        if (!el) return;
        const left = xMin + mod(clock * v + e * pitch, length);
        el.style.transform = `translate3d(${left}px, ${cy - documentHeight / 2}px, 0)`;
      });
      const cNow = Math.floor((clock - phase) / documentDuration);
      resultEls.current.forEach((el, r) => {
        if (!el) return;
        const c = cNow - mod(cNow - r, R);
        const age = (clock - (phase + c * documentDuration)) / documentDuration;
        const enter = ease(age / 0.4);
        const rank = age;
        const rx = cx + centerSize / 2 + 70 + rank * 16;
        const ry = cy + (rank - (R - 1) / 2) * 52 - 44;
        const px = cx + (rx - cx) * enter;
        const py = cy - 44 + (ry - cy + 44) * enter;
        const fade = age > R - 1 ? clamp(R - age) : 1;
        el.style.transform = `translate3d(${px}px, ${py}px, 0) rotate(${(rank - (R - 1) / 2) * -2.4 * enter}deg) scale(${0.55 + 0.45 * enter})`;
        el.style.opacity = String(enter * fade);
        el.style.zIndex = String(Math.floor(age) + 1);
      });
      sparkEls.current.forEach((el, i) => {
        const p = sparks[i];
        if (!el) return;
        if (!p) {
          el.style.opacity = '0';
          return;
        }
        const a = clock - p.born;
        if (a > 1.8 || a < 0) {
          sparks[i] = null;
          el.style.opacity = '0';
          return;
        }
        const k = ease(a / 1.8);
        el.style.opacity = String(1 - Math.pow(a / 1.8, 2));
        el.style.transform = `translate3d(${p.x + p.vx * k}px, ${p.y + p.vy * k + a * a * 24}px, 0) rotate(${p.spin * k}deg)`;
        el.style.background = p.color;
      });
    };

    const emit = () => {
      for (let n = 0; n < particleCount; n++) {
        const i = next++ % poolSize;
        sparks[i] = { born: clock, x: cx, y: cy + (Math.random() - 0.5) * documentHeight * 0.7, vx: 50 + Math.random() * 190, vy: (Math.random() - 0.5) * 200, spin: (Math.random() - 0.5) * 540, color: results[Math.floor(Math.random() * R)]?.color ?? axisColor };
      }
    };

    if (still) {
      draw();
      return;
    }
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!paused) clock += dt;
      const c = Math.floor((clock - phase) / documentDuration);
      if (c !== lastC) {
        lastC = c;
        emit();
      }
      draw();
      frame = requestAnimationFrame(tick);
    };
    draw();
    if (paused) return;
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [size, pitch, pool, poolSize, documentDuration, documentWidth, documentHeight, particleCount, centerSize, axisColor, paused, results, R]);

  const cy = size.h / 2;
  return (
    <div ref={box} data-slot="doc-converter" className={`${S.root} ${classNames.root ?? ''} ${className}`} style={{ width, height, background: backgroundColor, ...style }}>
      <div className={S.clip} style={{ top: 0, width: axisX, height: size.h }}>
        {Array.from({ length: pool }, (_, e) => {
          const doc = documents[e % D];
          return (
            <div
              key={e}
              ref={(el) => {
                docEls.current[e] = el;
              }}
              className={`${S.doc} ${classNames.document ?? ''}`}
              style={{ width: documentWidth, height: documentHeight, transform: 'translate3d(-9999px,0,0)' }}
            >
              {doc.content ?? <Sketch variant={doc.variant ?? 'text'} width={documentWidth} />}
            </div>
          );
        })}
      </div>
      <span className={S.glow} style={{ left: axisX - 150, top: cy - documentHeight / 2, width: 150, height: documentHeight, background: `linear-gradient(to left, color-mix(in srgb, ${axisColor} 30%, transparent), transparent)` }} />
      <span className={`${S.axis} ${classNames.axis ?? ''}`} style={{ left: axisX, top: cy - documentHeight / 2, height: documentHeight, background: `linear-gradient(to bottom, transparent, ${axisColor} 12%, ${axisColor} 88%, transparent)` }} />
      <div className={`${S.center} ${classNames.center ?? ''}`} style={{ left: axisX, top: cy, width: centerSize, height: centerSize, boxShadow: `0 0 36px color-mix(in srgb, ${axisColor} 45%, transparent)` }}>
        {centerContent ?? SPARK}
      </div>
      {Array.from({ length: poolSize }, (_, i) => (
        <span
          key={i}
          ref={(el) => {
            sparkEls.current[i] = el;
          }}
          className={`${S.particle} ${classNames.particle ?? ''}`}
        />
      ))}
      {results.map((result, r) => (
        <div
          key={r}
          ref={(el) => {
            resultEls.current[r] = el;
          }}
          className={`${S.result} ${classNames.result ?? ''}`}
          style={{ opacity: 0 }}
        >
          <span className={S.tag} style={{ background: result.color }}>
            {result.label}
          </span>
          {result.content ?? (
            <div className={S.card}>
              {[0, 1, 2].map((row) => (
                <div key={row} className={S.row}>
                  <span className={S.cell} style={{ width: '34%' }} />
                  <span className={S.cell} style={{ flex: 1 }} />
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
