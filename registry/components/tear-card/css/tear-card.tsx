'use client';

import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from 'react';
import './tear-card.css';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

export type TearCardProps = {
  /** Image URL. It fills the card like a cover. */
  image?: string;
  /** Content shown over the bottom of the image. */
  children?: ReactNode;
  /** Card width in pixels. */
  width?: number;
  /** Card height in pixels. */
  height?: number;
  /** How far the image tears apart at full decay, from 0 to 2. The edges tear the most so the photo stays readable. */
  intensity?: number;
  /** How little pointer movement it takes to reach full decay, from 0 to 1. */
  sensitivity?: number;
  /** Decay that stays while the pointer rests on the card, from 0 to 1. */
  hoverDecay?: number;
  /** Seconds the image takes to pull itself back together once the pointer slows down. */
  recovery?: number;
  /** Keeps the edges slowly fraying and soft patches drifting while nobody interacts, from 0 to 1. */
  idle?: number;
  /** Size of the tears, from broad melting shapes at 0 to fine shards at 1. */
  grain?: number;
  /** Layers of noise in the tears, from 1 to 8. More layers give rougher edges. */
  detail?: number;
  /** Picks a different tear pattern. */
  pattern?: number;
  /** Lets the tears churn while the card is decaying. 0 keeps them still. */
  flow?: number;
  /** Splits the color channels apart inside the tears. */
  chroma?: number;
  /** How far in pixels the card drifts toward the pointer before it slows down. */
  travel?: number;
  /** How far in degrees the card rotates as the pointer moves sideways. */
  tilt?: number;
  /** Window follows the pointer anywhere on the page. Card only reacts while it is hovered. */
  scope?: 'window' | 'card';
  /** Corner radius of the image in pixels. */
  radius?: number;
  /** Shows the image in grayscale. */
  grayscale?: boolean;
  /** Extra class names for the root. */
  className?: string;
  /** Inline styles for the root. */
  style?: CSSProperties;
};

const S = {
  root: 'pk-tear-card__root',
  art: 'pk-tear-card__art',
  body: 'pk-tear-card__body',
};

const AFTERGLOW = `data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 400' preserveAspectRatio='xMidYMid slice'><defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop stop-color='#7d8fd6'/><stop offset='.35' stop-color='#b89ad0'/><stop offset='.7' stop-color='#f0a9a4'/><stop offset='1' stop-color='#d9705f'/></linearGradient><filter id='b' x='-30%' y='-30%' width='160%' height='160%'><feGaussianBlur stdDeviation='11'/></filter></defs><rect width='300' height='400' fill='url(#g)'/><g filter='url(#b)'><ellipse cx='90' cy='40' rx='110' ry='34' fill='#e58d86' opacity='.8'/><ellipse cx='210' cy='95' rx='80' ry='26' fill='#6f95e6' opacity='.75'/><ellipse cx='170' cy='190' rx='120' ry='62' fill='#ffd0cb'/><ellipse cx='70' cy='250' rx='90' ry='46' fill='#f7b3b0'/><ellipse cx='240' cy='270' rx='90' ry='40' fill='#ffc4b8'/><ellipse cx='150' cy='345' rx='190' ry='40' fill='#c8626a' opacity='.85'/><ellipse cx='60' cy='140' rx='60' ry='24' fill='#8f86c9' opacity='.7'/></g></svg>",
)}`;

const SAMPLE = (
  <div style={{ padding: '0 0 26px 30px', color: '#fff', textShadow: '0 1px 8px rgba(0,0,0,0.25)' }}>
    <div style={{ fontSize: 11, opacity: 0.85 }}>No. 01</div>
    <div style={{ marginTop: 4, fontSize: 22, fontWeight: 600 }}>Afterglow</div>
  </div>
);

/** An image card whose edges fray and tear as the pointer moves, while it drifts and tilts after it. */
export function TearCard({
  image,
  children,
  width = 300,
  height = 400,
  intensity = 0.5,
  sensitivity = 0.5,
  hoverDecay = 0.05,
  recovery = 0.6,
  idle = 0.35,
  grain = 0.25,
  detail = 5,
  pattern = 4,
  flow = 0,
  chroma = 0,
  travel = 50,
  tilt = 10,
  scope = 'window',
  radius = 0,
  grayscale = false,
  className = '',
  style,
}: TearCardProps) {
  const root = useRef<HTMLDivElement>(null);
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const pad = 70;
  const picture = image || AFTERGLOW;
  const freq = 0.015 * 30 ** Math.min(1, Math.max(0, grain));

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const noise = el.querySelector('feTurbulence');
    const maps = [...el.querySelectorAll<SVGElement>('[data-scale]')];
    const mover = el.firstElementChild as HTMLElement | null;
    if (!noise || !mover) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t0 = performance.now();
    let frame = 0;
    let last = t0;
    let decay = 0;
    let energy = 0;
    let over = false;
    let visible = true;
    let lx = 0;
    let ly = 0;
    let seen = false;
    let gx = 0;
    let gy = 0;
    let x = 0;
    let y = 0;
    let spin = 0;
    let gs = 0;
    let churn = 0;

    const tick = (now: number) => {
      const dt = Math.min(now - last, 50) / 1000;
      last = now;
      energy *= Math.exp(-dt / Math.max(0.05, recovery * 0.9));
      const want = Math.max(Math.min(1, energy), over ? hoverDecay : 0);
      decay += (want - decay) * Math.min(1, dt * (want > decay ? 14 : 1.6 / Math.max(0.1, recovery)));
      const k = 1 - Math.exp(-dt * 5);
      x += (gx - x) * k;
      y += (gy - y) * k;
      spin += (gs - spin) * k;
      const t = (now - t0) / 1000;
      churn += dt * flow * decay;
      const wobble = still ? 0 : Math.sin(t * 0.45) * 0.07 * idle + churn * 0.12;
      noise.setAttribute('baseFrequency', (freq * (1 + wobble)).toFixed(5));
      const edge = idle * 26 + decay * intensity * 220;
      const inner = idle * 3 + decay * intensity * 46;
      for (const map of maps) {
        const kind = map.dataset.scale;
        const base = kind === 'edge' ? edge : inner;
        const split = kind === 'r' ? 1 + chroma * 0.5 : kind === 'b' ? 1 - chroma * 0.5 : 1;
        map.setAttribute('scale', (base * split).toFixed(2));
      }
      mover.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${spin.toFixed(2)}deg)`;
      const settled = Math.abs(gx - x) + Math.abs(gy - y) < 0.05 && energy < 0.002 && Math.abs(want - decay) < 0.002 && Math.abs(gs - spin) < 0.02;
      const alive = !still && visible && (idle > 0 || !settled);
      frame = alive ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      const r = box.width / (el.offsetWidth || 1) || 1;
      over = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
      if (scope === 'card' && !over) {
        gx = 0;
        gy = 0;
        gs = 0;
        seen = false;
        wake();
        return;
      }
      const dx = seen ? event.clientX - lx : 0;
      const dy = seen ? event.clientY - ly : 0;
      lx = event.clientX;
      ly = event.clientY;
      seen = true;
      energy = Math.min(1.6, energy + (Math.hypot(dx, dy) / r) * (0.0015 + sensitivity * 0.012));
      // drift and lean follow the pointer's distance from the card and level off
      const px = Math.tanh((event.clientX - (box.left + box.width / 2)) / r / 200);
      const py = Math.tanh((event.clientY - (box.top + box.height / 2)) / r / 200);
      gx = px * travel;
      gy = py * travel;
      gs = px * tilt;
      wake();
    };
    const away = () => {
      over = false;
      gx = 0;
      gy = 0;
      gs = 0;
      seen = false;
      wake();
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    });
    io.observe(el);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', away);
    wake();
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', away);
    };
  }, [intensity, sensitivity, hoverDecay, recovery, idle, freq, flow, chroma, travel, tilt, scope]);

  const start = idle * 26;
  return (
    <div ref={root} data-slot="tear-card" className={cn(S.root, className)} style={{ width, height, maxWidth: '100%', ...style }}>
      <div style={{ position: 'absolute', inset: 0, willChange: 'transform' }}>
        <svg aria-hidden={!children && !image} role="img" className={S.art} style={{ left: -pad, top: -pad }} width={width + pad * 2} height={height + pad * 2} viewBox={`${-pad} ${-pad} ${width + pad * 2} ${height + pad * 2}`}>
          <defs>
            <filter id={id} x={-pad} y={-pad} width={width + pad * 2} height={height + pad * 2} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency={freq} numOctaves={Math.max(1, Math.min(8, Math.round(detail)))} seed={pattern} result="n" />
              <feDisplacementMap data-scale="edge" in="SourceAlpha" in2="n" scale={start} xChannelSelector="R" yChannelSelector="G" result="shape" />
              {chroma > 0 ? (
                <>
                  <feDisplacementMap data-scale="r" in="SourceGraphic" in2="n" scale={0} xChannelSelector="R" yChannelSelector="G" result="dr" />
                  <feColorMatrix in="dr" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
                  <feDisplacementMap data-scale="g" in="SourceGraphic" in2="n" scale={0} xChannelSelector="R" yChannelSelector="G" result="dg" />
                  <feColorMatrix in="dg" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
                  <feDisplacementMap data-scale="b" in="SourceGraphic" in2="n" scale={0} xChannelSelector="R" yChannelSelector="G" result="db" />
                  <feColorMatrix in="db" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
                  <feComposite in="r" in2="g" operator="arithmetic" k2="1" k3="1" result="rg" />
                  <feComposite in="rg" in2="b" operator="arithmetic" k2="1" k3="1" result="pic" />
                </>
              ) : (
                <feDisplacementMap data-scale="g" in="SourceGraphic" in2="n" scale={0} xChannelSelector="R" yChannelSelector="G" result="pic" />
              )}
              <feComposite in="pic" in2="shape" operator="in" />
            </filter>
            <clipPath id={`${id}c`}>
              <rect width={width} height={height} rx={radius} />
            </clipPath>
          </defs>
          <g filter={`url(#${id})`}>
            <image href={picture} width={width} height={height} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}c)`} style={grayscale ? { filter: 'grayscale(1)' } : undefined} />
          </g>
        </svg>
        <div className={S.body}>{children ?? (image ? null : SAMPLE)}</div>
      </div>
    </div>
  );
}
