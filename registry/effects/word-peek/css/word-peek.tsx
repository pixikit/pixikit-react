'use client';

import './word-peek.css';
import { splitContent, usePeek, type HoverTarget } from '@/components/effects/word-peek-logic';

export type { HoverTarget };

export type WordPeekProps = {
  /** The text. Every occurrence of a target's `text` inside it becomes a hoverable word. */
  content?: string;
  /** The words that open a preview: each has `text`, `image`, an optional `alt` and an optional `linkUrl`. */
  targets?: HoverTarget[];
  /** Called when a target is clicked or activated from the keyboard. Without it, a target with a linkUrl opens it in a new tab. */
  onTargetClick?: (target: HoverTarget, index: number) => void;
  /** Which side of the word the preview opens on. */
  imagePosition?: 'above' | 'below' | 'left' | 'right';
  /** Seconds the preview takes to appear. */
  enterSpeed?: number;
  /** Seconds the preview takes to disappear. */
  exitSpeed?: number;
  /** The most the preview tilts, in degrees, following the pointer across the word. */
  maxRotation?: number;
  /** The most the preview slides toward the pointer, in pixels. */
  maxOffset?: number;
  /** Width of the preview, in pixels. */
  imageWidth?: number;
  /** Height of the preview, in pixels. */
  imageHeight?: number;
  className?: string;
  /** Extra classes for every target word. */
  targetClassName?: string;
  /** Extra hover area around each word, in pixels. */
  targetPadding?: number;
  /** Corner radius of the preview, any CSS length. */
  imageBorderRadius?: string;
  /** Casts a shadow under the preview. */
  showImageShadow?: boolean;
};

const join = (...parts: (string | undefined | false)[]) => parts.filter(Boolean).join(' ');

const PLACE = {
  above: { transform: 'translate(-50%, -100%)', origin: '50% 100%' },
  below: { transform: 'translate(-50%, 0)', origin: '50% 0' },
  left: { transform: 'translate(-100%, -50%)', origin: '100% 50%' },
  right: { transform: 'translate(0, -50%)', origin: '0 50%' },
} as const;

/** Words in a sentence that open a picture card beside them on hover or focus, tilting with the pointer. */
export function WordPeek({
  content = '',
  targets = [],
  onTargetClick,
  imagePosition = 'above',
  enterSpeed = 0.2,
  exitSpeed = 0.15,
  maxRotation = 12,
  maxOffset = 15,
  imageWidth = 200,
  imageHeight = 200,
  className = '',
  targetClassName = '',
  targetPadding = 4,
  imageBorderRadius = '0.75rem',
  showImageShadow = true,
}: WordPeekProps) {
  const { rootRef, tiltRef, peek, still, handlers } = usePeek({ targets, imagePosition, maxRotation, maxOffset, imageWidth, imageHeight, onTargetClick });
  const segments = splitContent(content, targets);
  const place = PLACE[imagePosition];

  const words = segments.map((seg, n) => {
    if (seg.target === undefined) return seg.text;
    const idx = seg.target;
    const t = targets[idx];
    const common = {
      'data-slot': 'word-peek-target',
      'data-clickable': Boolean(onTargetClick || t.linkUrl),
      'data-active': peek.open && peek.index === idx,
      className: join('pk-word-peek__target', targetClassName),
      style: { padding: targetPadding, margin: -targetPadding },
      ...handlers(idx),
    };
    if (onTargetClick) {
      return (
        <span key={n} role="button" tabIndex={0} {...common}>
          {seg.text}
        </span>
      );
    }
    if (t.linkUrl) {
      return (
        <a key={n} href={t.linkUrl} target="_blank" rel="noopener noreferrer" {...common}>
          {seg.text}
        </a>
      );
    }
    return (
      <span key={n} {...common}>
        {seg.text}
      </span>
    );
  });

  const card = (
    <div aria-hidden data-slide={peek.slide} className="pk-word-peek__anchor" style={{ left: peek.x, top: peek.y, transform: place.transform }}>
      <div className="pk-word-peek__pop" data-open={peek.open} data-still={still} style={{ transformOrigin: place.origin, transitionDuration: `${peek.open ? enterSpeed : exitSpeed}s` }}>
        <div ref={tiltRef} className="pk-word-peek__tilt">
          <div className="pk-word-peek__card" data-shadow={showImageShadow} style={{ width: imageWidth, height: imageHeight, borderRadius: imageBorderRadius }}>
            {targets.map((t, i) => (
              <img key={`${t.text}-${i}`} src={t.image} alt={t.alt ?? ''} draggable={false} data-active={peek.index === i} className="pk-word-peek__image" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div ref={rootRef} data-slot="word-peek" className={join('pk-word-peek', className)}>
      {words}
      {card}
    </div>
  );
}
