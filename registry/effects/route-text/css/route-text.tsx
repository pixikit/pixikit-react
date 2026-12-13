'use client';

import './route-text.css';
import { useEffect, useId, useRef, type CSSProperties } from 'react';
const cx = (...v: (string | undefined | false)[]) => v.filter(Boolean).join(' ');

export type RouteTextProps = {
  /** A ready-made path used when `path` is empty. */
  preset?: 'ellipse' | 'circle' | 'wave';
  /** The text content to animate along the path. */
  text?: string;
  /** SVG path data string (the `d` attribute value). The text will animate along this path. */
  path?: string;
  /** Animation duration in seconds for one complete loop around the path. */
  duration?: number;
  /** Reverse the animation direction. When true, text moves counterclockwise. */
  reversed?: boolean;
  /** Font size for the text. Accepts any valid CSS font-size value; a number is pixels. */
  fontSize?: string | number;
  /** Letter spacing for the text. Accepts any valid CSS letter-spacing value; a number is pixels. */
  letterSpacing?: string | number;
  /** SVG viewBox attribute. Adjust to match your path dimensions for proper rendering. */
  viewBox?: string;
  /** Scale factor for the entire path. Values above 1 make it larger, below 1 make it smaller. */
  pathScale?: number;
  className?: string;
  style?: CSSProperties;
};

const PRESETS = {
  circle: { d: 'M120,120 m-90,0 a90,90 0 1,1 180,0 a90,90 0 1,1 -180,0', viewBox: '0 0 240 240' },
  ellipse: { d: 'M120,120 m-108,0 a108,62 0 1,1 216,0 a108,62 0 1,1 -216,0', viewBox: '0 0 240 240' },
  wave: { d: 'M-160,200 Q0,150 160,200 T480,200 T800,200 T1120,200 T1440,200', viewBox: '0 0 1168 400' },
};

const K = {
  root: 'pk-route-text',
  svg: 'pk-route-text__svg',
  probe: 'pk-route-text__probe',
};

const unit = (value: string | number) => (typeof value === 'number' ? `${value}px` : value);

export function RouteText({
  preset = 'wave',
  text = 'Your text goes here',
  path = '',
  duration = 21,
  reversed = false,
  fontSize = '17px',
  letterSpacing = 'normal',
  viewBox = '0 0 240 240',
  pathScale = 1,
  className,
  style,
}: RouteTextProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const probe = useRef<SVGTextElement>(null);
  const run = useRef<SVGTextPathElement>(null);
  const line = useRef<SVGPathElement>(null);
  const shape = PRESETS[preset] ?? PRESETS.wave;
  const d = path || shape.d;
  const box = viewBox === '0 0 240 240' && !path ? shape.viewBox : viewBox;
  const [x, y, bw, bh] = box.split(/[\s,]+/).map(Number);
  const mx = (x || 0) + (bw || 240) / 2;
  const my = (y || 0) + (bh || 240) / 2;
  const size = unit(fontSize);
  const spacing = unit(letterSpacing);

  useEffect(() => {
    const pr = probe.current;
    const tp = run.current;
    const ln = line.current;
    if (!pr || !tp || !ln) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let len = 1;
    let period = 1;
    let visible = true;
    let clock = 0;
    let last = performance.now();

    const measure = () => {
      len = ln.getTotalLength() || 1;
      period = pr.getComputedTextLength() || 1;
      const copies = Math.ceil(len / period) + 2;
      tp.textContent = Array.from({ length: copies }, () => `${text} `).join('');
    };
    const place = () => {
      const travelled = (clock / Math.max(0.1, duration)) * len;
      const shift = travelled % period;
      tp.setAttribute('startOffset', String(reversed ? -shift : shift - period));
    };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible) return;
      clock += dt;
      place();
    };
    measure();
    place();
    void document.fonts?.ready.then(() => {
      measure();
      place();
    });
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      last = performance.now();
    });
    io.observe(ln.ownerSVGElement ?? ln);
    if (!still) frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
    };
  }, [text, d, duration, reversed, size, spacing, box, pathScale]);

  return (
    <div data-slot="route-text" className={cx(K.root, className)} style={style}>
      <svg role="img" aria-label={text} viewBox={box} preserveAspectRatio="xMidYMid meet" className={K.svg}>
        <g transform={`translate(${mx} ${my}) scale(${pathScale}) translate(${-mx} ${-my})`}>
          <path id={`${uid}-path`} ref={line} d={d} fill="none" stroke="none" />
          <text ref={probe} aria-hidden="true" fontSize={size} letterSpacing={spacing} className={K.probe}>
            {text}
            {' '}
          </text>
          <text fontSize={size} letterSpacing={spacing} fill="currentColor" aria-hidden="true">
            <textPath ref={run} href={`#${uid}-path`} startOffset="0" />
          </text>
        </g>
      </svg>
    </div>
  );
}
