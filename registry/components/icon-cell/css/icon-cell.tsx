'use client';

import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import './icon-cell.css';

export type IconCellProps = {
  /** The icon or thumbnail shown in the middle. A sample glyph shows when left out. */
  icon?: ReactNode;
  /** Name of the item, read by screen readers and shown as the caption. */
  label?: string;
  /** Shows the name under the icon. */
  showLabel?: boolean;
  /** Small text in the top corner on hover, such as a plan or type. */
  tag?: string;
  /** Shows the round add button in the bottom corner on hover. */
  showAdd?: boolean;
  /** Screen reader text of the add button. */
  addLabel?: string;
  /** Marks the cell as picked: the hover look stays on. */
  selected?: boolean;
  /** Cell width and height, in px. */
  size?: number;
  /** Icon size, in px. */
  iconSize?: number;
  /** How much the icon grows on hover; 1 keeps it still. */
  hoverScale?: number;
  /** Corner radius, in px. */
  radius?: number;
  /** Draws a hairline around the cell. */
  bordered?: boolean;
  /** Hairline colour. */
  borderColor?: string;
  /** Cell fill at rest. */
  backgroundColor?: string;
  /** Cell fill on hover. */
  hoverColor?: string;
  /** Icon colour. */
  iconColor?: string;
  /** Shows the four corner marks on hover. */
  corners?: boolean;
  /** `dot` is a round dot on each corner, `bracket` an L-shaped mark inside it. */
  cornerStyle?: 'dot' | 'bracket';
  /** Size of each corner mark, in px. */
  cornerSize?: number;
  /** Distance of bracket marks from the cell edge, in px. */
  cornerInset?: number;
  /** Bracket thickness, in px. */
  cornerWidth?: number;
  /** Colour of the corner marks, tag and add button. */
  accentColor?: string;
  /** Seconds the hover takes. */
  duration?: number;
  disabled?: boolean;
  /** Set to false for a plain tile: no button, no hover look, no tag, add button or corner marks, and no dimming. */
  interactive?: boolean;
  /** Called when the cell is clicked. */
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  /** Called when the add button is clicked. */
  onAdd?: (event: MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'pk-icon-cell',
  main: 'pk-icon-cell__main',
  still: 'pk-icon-cell__still',
  glyph: 'pk-icon-cell__glyph',
  caption: 'pk-icon-cell__caption',
  corner: 'pk-icon-cell__corner',
  tag: 'pk-icon-cell__tag',
  add: 'pk-icon-cell__add',
};

const CORNERS = [
  { top: 1, left: 1, x: 1, y: 1 },
  { top: 1, left: 0, x: -1, y: 1 },
  { top: 0, left: 1, x: 1, y: -1 },
  { top: 0, left: 0, x: -1, y: -1 },
];

const SampleGlyph = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3l2.4 5.2 5.6.7-4.1 3.9 1 5.6L12 15.7 7.1 18.4l1-5.6L4 8.9l5.6-.7L12 3z" />
  </svg>
);

/** A grid cell for an icon or asset: hover lights it, marks its corners and offers a tag and an add button. */
export function IconCell({
  icon,
  label = 'Star',
  showLabel = false,
  tag = 'Free',
  showAdd = true,
  addLabel = 'Add to collection',
  selected = false,
  size = 118,
  iconSize = 36,
  hoverScale = 1.1,
  radius = 0,
  bordered = true,
  borderColor = 'var(--border)',
  backgroundColor = 'transparent',
  hoverColor = 'var(--muted)',
  iconColor = 'var(--foreground)',
  corners = true,
  cornerStyle = 'dot',
  cornerSize = 5,
  cornerInset = 6,
  cornerWidth = 1.5,
  accentColor = 'var(--foreground)',
  duration = 0.2,
  disabled = false,
  interactive = true,
  onClick,
  onAdd,
  className = '',
  style,
}: IconCellProps) {
  const time = { transitionDuration: `${duration}s` };
  const still = !interactive;
  return (
    <div
      data-on={selected}
      data-static={still}
      data-disabled={disabled}
      className={[S.root, className].filter(Boolean).join(' ')}
      style={
        {
          width: size,
          height: size,
          borderRadius: radius,
          borderWidth: bordered ? 1 : 0,
          borderColor,
          color: iconColor,
          '--pk-ic-bg': backgroundColor,
          '--pk-ic-hover': hoverColor,
          '--pk-ic-scale': still ? 1 : hoverScale,
          '--pk-ic-accent': accentColor,
          ...time,
          ...style,
        } as CSSProperties
      }
    >
      {still ? (
        <div role="group" aria-label={label} className={S.still}>
          <span className={S.glyph} style={{ width: iconSize, height: iconSize, ...time }}>
            {icon ?? <SampleGlyph />}
          </span>
          {showLabel && <span className={S.caption}>{label}</span>}
        </div>
      ) : (
        <button type="button" aria-label={label} aria-pressed={selected} disabled={disabled} onClick={onClick} className={S.main} style={{ borderRadius: radius }}>
          <span className={S.glyph} style={{ width: iconSize, height: iconSize, ...time }}>
            {icon ?? <SampleGlyph />}
          </span>
          {showLabel && <span className={S.caption}>{label}</span>}
        </button>
      )}
      {corners && !still &&
        CORNERS.filter((corner) => !(cornerStyle === 'bracket' && showAdd && !corner.top && !corner.left)).map((corner, index) => (
          <span
            key={index}
            aria-hidden="true"
            className={S.corner}
            style={
              cornerStyle === 'dot'
                ? {
                    width: cornerSize,
                    height: cornerSize,
                    borderWidth: 0,
                    borderRadius: '50%',
                    backgroundColor: accentColor,
                    [corner.top ? 'top' : 'bottom']: -(cornerSize + 1) / 2,
                    [corner.left ? 'left' : 'right']: -(cornerSize + 1) / 2,
                    ['--pk-ic-shift' as string]: 'scale(0)',
                    ...time,
                  }
                : {
                    width: cornerSize,
                    height: cornerSize,
                    borderColor: accentColor,
                    borderWidth: 0,
                    [corner.top ? 'top' : 'bottom']: cornerInset,
                    [corner.left ? 'left' : 'right']: cornerInset,
                    [corner.top ? 'borderTopWidth' : 'borderBottomWidth']: cornerWidth,
                    [corner.left ? 'borderLeftWidth' : 'borderRightWidth']: cornerWidth,
                    ['--pk-ic-shift' as string]: `translate(${corner.x * 4}px, ${corner.y * 4}px)`,
                    ...time,
                  }
            }
          />
        ))}
      {tag && !still && (
        <span className={S.tag} style={{ color: accentColor, transitionDuration: `${duration * 2}s`, margin: cornerStyle === 'bracket' && corners ? cornerInset : 0 }}>
          {tag}
        </span>
      )}
      {showAdd && !still && (
        <button
          type="button"
          aria-label={addLabel}
          disabled={disabled}
          onClick={onAdd}
          className={S.add}
          style={time}
        >
          <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
            <path d="M6 2v8M2 6h8" />
          </svg>
        </button>
      )}
    </div>
  );
}
