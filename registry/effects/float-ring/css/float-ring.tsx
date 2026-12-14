'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import './float-ring.css';

const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

export type FloatRingItem = {
  /** The short text that pops up above the node. */
  label: string;
  /** The icon inside the node. */
  icon?: ReactNode;
};

export type FloatRingProps = {
  /** The nodes around the ring, each with a label and an icon. */
  items?: FloatRingItem[];
  /** The content of the chip in the middle. */
  children?: ReactNode;
  /** Which nodes are circles and which are hexagons: left half circles and right half hexagons, or all one shape. */
  shapeSplit?: 'split' | 'circles' | 'hexagons';
  /** Half the width of the ring, as a percentage of the box. */
  radiusX?: number;
  /** Half the height of the ring, as a percentage of the box. */
  radiusY?: number;
  /** Width of a node, in pixels. It shrinks with the box below 520 pixels. */
  nodeSize?: number;
  /** How far each node drifts up and down, in pixels. */
  bob?: number;
  /** How fast the nodes drift. */
  speed?: number;
  /** Now and then a label pops up above a random node. */
  labels?: boolean;
  /** Seconds between labels. */
  labelEvery?: number;
  /** A click on the middle chip makes every node pulse outward and settle back. */
  pulseOnClick?: boolean;
  /** Change this number to send a pulse from outside, such as from a parent button. */
  pulseKey?: number;
  /** The nodes fly in along the ring the first time it scrolls into view. */
  intro?: boolean;
  /** The colour of the chip's brackets, the label outline and the pulse. */
  accent?: string;
  /** The colour behind the ring. Dark by default, so it looks the same on light pages; use transparent to show what is behind. */
  backgroundColor?: string;
  /** Freezes the drift and the labels. */
  paused?: boolean;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'pk-float-ring',
  node: 'pk-float-ring-node',
  pulse: 'pk-float-ring-pulse',
  bob: 'pk-float-ring-bob',
  shape: 'pk-float-ring-shape',
  fill: 'pk-float-ring-fill',
  label: 'pk-float-ring-label',
  center: 'pk-float-ring-center',
  chip: 'pk-float-ring-chip',
  bracket: 'pk-float-ring-bracket',
};

const KEYFRAMES =
  "@property --pk-float-ring-a{syntax:'<angle>';inherits:false;initial-value:0deg}" +
  '@keyframes pk-float-ring-in{from{opacity:0;--pk-float-ring-a:calc(var(--pk-float-ring-base) - 150deg)}to{opacity:1;--pk-float-ring-a:var(--pk-float-ring-base)}}' +
  '@keyframes pk-float-ring-bob{0%,100%{transform:translate(0,0)}33%{transform:translate(calc(var(--pk-float-ring-bob)*.6),calc(var(--pk-float-ring-bob)*-1))}66%{transform:translate(calc(var(--pk-float-ring-bob)*-.7),calc(var(--pk-float-ring-bob)*.5))}}' +
  '@keyframes pk-float-ring-pulse{0%,100%{transform:translate(0,0) scale(1)}35%{transform:translate(calc(var(--pk-float-ring-dx)*16px),calc(var(--pk-float-ring-dy)*16px)) scale(1.18)}}';

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

const DEFAULT_ITEMS: FloatRingItem[] = [
  {
    label: 'Solar array',
    icon: (
      <Icon>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </Icon>
    ),
  },
  {
    label: 'Wind turbine',
    icon: (
      <Icon>
        <path d="M12 12v10M9 22h6M12 12V3M12 12l7.8 4.5M12 12l-7.8 4.5" />
        <circle cx="12" cy="12" r="1.2" />
      </Icon>
    ),
  },
  {
    label: 'Home battery',
    icon: (
      <Icon>
        <rect x="3" y="8" width="16" height="9" rx="2" />
        <path d="M21 11v3M7 11v3M11 11v3" />
      </Icon>
    ),
  },
  {
    label: 'Smart plug',
    icon: (
      <Icon>
        <path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4" />
      </Icon>
    ),
  },
  {
    label: 'Your home',
    icon: (
      <Icon>
        <path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6" />
      </Icon>
    ),
  },
  {
    label: 'Smart meter',
    icon: (
      <Icon>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 12l4-4M12 5v1M7.5 7.5l.7.7M16.5 7.5l-.7.7" />
      </Icon>
    ),
  },
  {
    label: 'Green tariff',
    icon: (
      <Icon>
        <path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15M5 19l8-8" />
      </Icon>
    ),
  },
  {
    label: 'Peak shaving',
    icon: (
      <Icon>
        <path d="M13 2L5 14h6l-1 8 8-12h-6z" />
      </Icon>
    ),
  },
  {
    label: 'Local grid',
    icon: (
      <Icon>
        <path d="M12 2L7 22M12 2l5 20M8.5 9h7M7.5 14h9M8.5 9l7 5M15.5 9l-7 5M5 6h14" />
      </Icon>
    ),
  },
  {
    label: 'EV charger',
    icon: (
      <Icon>
        <path d="M4 17V13l2-6h12l2 6v4zM4 13h16" />
        <circle cx="7.5" cy="17" r="1.5" />
        <circle cx="16.5" cy="17" r="1.5" />
      </Icon>
    ),
  },
  {
    label: 'Heat pump',
    icon: (
      <Icon>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="12" cy="12" r="4" />
        <path d="M12 12l2-3M12 12l-2 3" />
      </Icon>
    ),
  },
];

/** Small nodes drift around an ellipse with a chip in the middle. Left-hand nodes are circles and right-hand nodes hexagons, each with an icon. Labels pop up now and then, a click on the chip makes every node pulse outward, and on first view the nodes fly in along the ring. */
export function FloatRing({
  items = DEFAULT_ITEMS,
  children,
  shapeSplit = 'split',
  radiusX = 40,
  radiusY = 34,
  nodeSize = 56,
  bob = 6,
  speed = 1,
  labels = true,
  labelEvery = 2.4,
  pulseOnClick = true,
  pulseKey = 0,
  intro = true,
  accent = '#5eead4',
  backgroundColor = '#0a0a0b',
  paused = false,
  className,
  style,
}: FloatRingProps) {
  const root = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [seen, setSeen] = useState(false);
  const [scale, setScale] = useState(1);
  const [clicks, setClicks] = useState(0);
  const [tip, setTip] = useState(-1);
  const count = items.length;
  const still = paused || !visible;

  useEffect(() => {
    const host = root.current;
    if (!host) return;
    const sizeWatch = new ResizeObserver(([entry]) => setScale(Math.min(1, Math.max(0.62, entry.contentRect.width / 520))));
    sizeWatch.observe(host);
    const viewWatch = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting) setSeen(true);
    });
    viewWatch.observe(host);
    return () => {
      sizeWatch.disconnect();
      viewWatch.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!labels || still || count === 0) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let hide = 0;
    const id = window.setInterval(() => {
      setTip(Math.floor(Math.random() * count));
      window.clearTimeout(hide);
      hide = window.setTimeout(() => setTip(-1), Math.min(1800, labelEvery * 700));
    }, Math.max(0.8, labelEvery) * 1000);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(hide);
    };
  }, [labels, still, count, labelEvery]);

  const pulses = clicks + pulseKey;
  const vars = {
    backgroundColor,
    '--pk-float-ring-rx': `${radiusX}%`,
    '--pk-float-ring-ry': `${radiusY}%`,
    '--pk-float-ring-size': `${nodeSize}px`,
    '--pk-float-ring-k': scale,
    '--pk-float-ring-bob': `${bob * scale}px`,
    '--pk-float-ring-accent': accent,
    ...style,
  } as CSSProperties;

  const chip = children ?? (
    <>
      balance<span className={S.bracket}>()</span>
    </>
  );

  return (
    <div ref={root} data-slot="float-ring" className={cn(S.root, className)} style={vars}>
      <style>{KEYFRAMES}</style>
      {items.map((item, index) => {
        const angle = ((index + 0.5) / count) * 360 - 90;
        const rad = (angle * Math.PI) / 180;
        const left = Math.cos(rad) < 0;
        const shape = shapeSplit === 'circles' ? 'circle' : shapeSplit === 'hexagons' ? 'hexagon' : left ? 'circle' : 'hexagon';
        const state = !intro ? 'idle' : seen ? 'in' : 'hidden';
        const nodeStyle = {
          '--pk-float-ring-base': `${angle}deg`,
          '--pk-float-ring-dx': Math.cos(rad).toFixed(3),
          '--pk-float-ring-dy': Math.sin(rad).toFixed(3),
          animationDelay: `${index * 70}ms`,
        } as CSSProperties;
        const driftStyle = {
          '--pk-float-ring-dur': `${(2 + ((index * 7) % 5) / 2) / Math.max(0.1, speed)}s`,
          '--pk-float-ring-delay': `${-index * 0.9}s`,
        } as CSSProperties;
        return (
          <div key={item.label + index} className={S.node} data-state={state} style={nodeStyle}>
            <div key={pulses} className={S.pulse} data-pulse={pulses > 0}>
              <div className={S.bob} data-paused={still} style={driftStyle}>
                <span className={S.shape} data-shape={shape}>
                  <span className={S.fill} data-shape={shape}>
                    {item.icon}
                  </span>
                </span>
                <span className={S.label} data-show={tip === index} aria-hidden={tip !== index}>
                  {item.label}
                </span>
              </div>
            </div>
          </div>
        );
      })}
      <div className={S.center}>
        {pulseOnClick ? (
          <button type="button" className={S.chip} data-button="true" onClick={() => setClicks((n) => n + 1)}>
            {chip}
          </button>
        ) : (
          <div className={S.chip}>{chip}</div>
        )}
      </div>
    </div>
  );
}
