import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type ShotFrameProps = {
  /** The real UI to show as a picture. */
  children: ReactNode;
  /** How much the content is scaled. Below 1 it shows more of the page, above 1 a closer part. */
  zoom?: number;
  /** How far the content is moved left, in px of the content, to choose the part that shows. */
  offsetX?: number;
  /** How far the content is moved up, in px of the content, to choose the part that shows. */
  offsetY?: number;
  /** The height of the frame: a number in px or any CSS length. */
  height?: number | string;
  /** Corner radius in px. */
  radius?: number;
  /** Lets people click and tab into the content. By default it is a picture: inert and hidden from assistive technology. */
  interactive?: boolean;
  /** The accessible name of the picture, or of the group when `interactive`. */
  label?: string;
  className?: string;
};

/** Real UI shown as a scaled picture: pick the part with zoom and offset; it stays inside its box and never adds page width. */
export function ShotFrame({
  children,
  zoom = 1,
  offsetX = 0,
  offsetY = 0,
  height = 360,
  radius = 12,
  interactive = false,
  label,
  className,
}: ShotFrameProps) {
  const scale = zoom > 0 ? zoom : 1;
  const picture = !interactive;
  return (
    <div
      data-slot="shot-frame"
      data-interactive={interactive}
      role={picture ? (label ? 'img' : undefined) : label ? 'group' : undefined}
      aria-label={label}
      aria-hidden={picture && !label ? true : undefined}
      className={cn('relative isolate block w-full min-w-0 max-w-full overflow-hidden [contain:paint]', className)}
      style={{ height, borderRadius: radius }}
    >
      <div
        inert={picture}
        aria-hidden={picture ? true : undefined}
        data-picture={picture}
        className="absolute left-0 top-0 origin-top-left data-[picture=true]:pointer-events-none data-[picture=true]:select-none"
        style={
          {
            width: `calc(100% / ${scale})`,
            transform: `scale(${scale}) translate(${-offsetX}px, ${-offsetY}px)`,
          } as CSSProperties
        }
      >
        {children}
      </div>
    </div>
  );
}
