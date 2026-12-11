'use client';

import type { CSSProperties, ReactNode } from 'react';
import './before-after.css';
import { useComparison } from '@/components/effects/before-after-motion';

export type BeforeAfterProps = {
  /** The image shown on the left (or top). */
  beforeImage?: string;
  /** The image shown on the right (or bottom). */
  afterImage?: string;
  /** Alt text of the before image. */
  beforeAlt?: string;
  /** Alt text of the after image. */
  afterAlt?: string;
  /** Where the divider rests, 0 to 100. */
  initialPosition?: number;
  /** Divider runs up and down, or across. */
  orientation?: 'horizontal' | 'vertical';
  /** The divider keeps sliding for a moment after you let go. */
  enableInertia?: boolean;
  /** The divider follows the pointer without pressing, and eases back on leave. */
  dragOnHover?: boolean;
  /** The divider sweeps gently around its resting position while idle. */
  autoAnimate?: boolean;
  /** Thickness of the divider line, in pixels. */
  dividerWidth?: number;
  /** Shows the round grip on the divider. */
  showHandle?: boolean;
  /** Size of the grip, in pixels. */
  handleSize?: number;
  /** Replaces the dots on the grip. */
  handleIcon?: ReactNode;
  /** Colour of the divider line. */
  dividerColor?: string;
  /** Colour of the grip. */
  handleColor?: string;
  /** Called with the divider position, 0 to 100, as it moves. */
  onPositionChange?: (position: number) => void;
  className?: string;
  /** Extra classes for both images. */
  imageClassName?: string;
  /** Shows a label on each image. */
  showLabels?: boolean;
  /** The words on the two labels. */
  labelText?: { before: string; after: string };
  /** Corner of the before label; the after label takes the opposite one. */
  labelPosition?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  /** Extra classes for both labels. */
  labelClassName?: string;
  /** Extra classes for the before label. */
  beforeLabelClassName?: string;
  /** Extra classes for the after label. */
  afterLabelClassName?: string;
  /** Shows the divider position as a percentage that travels with it. */
  showPercentage?: boolean;
  /** Which edge the percentage sits on; in vertical mode, left or right. */
  percentagePosition?: 'top' | 'bottom';
  /** Called when a drag starts. */
  onDragStart?: () => void;
  /** Called when a drag ends. */
  onDragEnd?: () => void;
  /** Accessible name of the divider. */
  ariaLabel?: string;
  /** Turns off inertia, easing and the idle sweep, whatever the system setting says. */
  reducedMotion?: boolean;
  style?: CSSProperties;
};

const MIRROR_X = { 'top-left': 'top-right', 'top-right': 'top-left', 'bottom-left': 'bottom-right', 'bottom-right': 'bottom-left' } as const;
const MIRROR_Y = { 'top-left': 'bottom-left', 'top-right': 'bottom-right', 'bottom-left': 'top-left', 'bottom-right': 'top-right' } as const;

const join = (...parts: (string | undefined | false)[]) => parts.filter(Boolean).join(' ');

function Grip() {
  return (
    <svg aria-hidden width="14" height="20" viewBox="0 0 14 20" fill="currentColor">
      {[3, 10, 17].flatMap((y) => [3.5, 10.5].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />))}
    </svg>
  );
}

/** Two photos split by a draggable divider, with inertia, hover follow, an idle sweep and full keyboard control. */
export function BeforeAfter({
  beforeImage = '',
  afterImage = '',
  beforeAlt = 'Before',
  afterAlt = 'After',
  initialPosition = 50,
  orientation = 'horizontal',
  enableInertia = true,
  dragOnHover = false,
  autoAnimate = false,
  dividerWidth = 3,
  showHandle = true,
  handleSize = 48,
  handleIcon,
  dividerColor = 'white',
  handleColor = 'white',
  onPositionChange,
  className,
  imageClassName = '',
  showLabels = false,
  labelText = { before: 'Before', after: 'After' },
  labelPosition = 'top-left',
  labelClassName = '',
  beforeLabelClassName = '',
  afterLabelClassName = '',
  showPercentage = false,
  percentagePosition = 'top',
  onDragStart,
  onDragEnd,
  ariaLabel = 'Image comparison slider',
  reducedMotion = false,
  style,
}: BeforeAfterProps) {
  const { rootRef, position, dragging, rootHandlers, sliderHandlers } = useComparison({
    initialPosition,
    orientation,
    enableInertia,
    dragOnHover,
    autoAnimate,
    reducedMotion,
    onPositionChange,
    onDragStart,
    onDragEnd,
  });
  const horizontal = orientation === 'horizontal';
  const rounded = Math.round(position);
  const hit = Math.max(handleSize, 32);
  const glow = `0 0 10px 1px color-mix(in oklab, ${dividerColor} 60%, transparent)`;
  const afterCorner = horizontal ? MIRROR_X[labelPosition] : MIRROR_Y[labelPosition];

  const sliderStyle: CSSProperties = horizontal
    ? { left: `${position}%`, top: 0, bottom: 0, width: hit, transform: 'translateX(-50%)' }
    : { top: `${position}%`, left: 0, right: 0, height: hit, transform: 'translateY(-50%)' };
  const lineStyle: CSSProperties = horizontal
    ? { left: '50%', top: 0, bottom: 0, width: dividerWidth, transform: 'translateX(-50%)', background: dividerColor, boxShadow: glow }
    : { top: '50%', left: 0, right: 0, height: dividerWidth, transform: 'translateY(-50%)', background: dividerColor, boxShadow: glow };
  const percentStyle: CSSProperties = horizontal
    ? { left: `clamp(28px, ${position}%, calc(100% - 28px))`, transform: 'translateX(-50%)', ...(percentagePosition === 'top' ? { top: 12 } : { bottom: 12 }) }
    : { top: `clamp(14px, ${position}%, calc(100% - 14px))`, transform: 'translateY(-50%)', ...(percentagePosition === 'top' ? { left: 12 } : { right: 12 }) };

  return (
    <div
      ref={rootRef}
      data-slot="before-after"
      data-orientation={orientation}
      data-dragging={dragging}
      className={join('pk-before-after', className)}
      style={style}
      {...rootHandlers}
    >
      {afterImage && <img src={afterImage} alt={afterAlt} draggable={false} className={join('pk-before-after__image', imageClassName)} />}
      {beforeImage && (
        <img
          src={beforeImage}
          alt={beforeAlt}
          draggable={false}
          className={join('pk-before-after__image', imageClassName)}
          style={{ clipPath: horizontal ? `inset(0 ${100 - position}% 0 0)` : `inset(0 0 ${100 - position}% 0)` }}
        />
      )}
      {showLabels && (
        <>
          <span aria-hidden data-corner={labelPosition} className={join('pk-before-after__label', labelClassName, beforeLabelClassName)}>
            {labelText.before}
          </span>
          <span aria-hidden data-corner={afterCorner} className={join('pk-before-after__label', labelClassName, afterLabelClassName)}>
            {labelText.after}
          </span>
        </>
      )}
      {showPercentage && (
        <span aria-hidden className="pk-before-after__percent" style={percentStyle}>
          {rounded}%
        </span>
      )}
      <div
        role="slider"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-orientation={orientation}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={rounded}
        data-orientation={orientation}
        data-dragging={dragging}
        className="pk-before-after__slider"
        style={sliderStyle}
        {...sliderHandlers}
      >
        <span aria-hidden className="pk-before-after__line" style={lineStyle} />
        {showHandle && (
          <span aria-hidden className="pk-before-after__handle" style={{ width: handleSize, height: handleSize, background: handleColor }}>
            {handleIcon ?? <Grip />}
          </span>
        )}
      </div>
    </div>
  );
}
