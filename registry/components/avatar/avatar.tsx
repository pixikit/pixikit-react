'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';

export type AvatarProps = {
  /** The picture's address. */
  src?: string;
  /** The person's name: the picture's alt text, and the initials shown when there is no picture. */
  name?: string;
  /** The width and height in px. */
  size?: number;
  /** `circle` or a `rounded` square. */
  shape?: 'circle' | 'rounded';
  /** A small dot for presence. */
  status?: 'none' | 'online' | 'away' | 'busy' | 'offline';
  /** Which corner the dot sits in. */
  statusPosition?: 'top' | 'bottom';
  /** Makes the online dot breathe. */
  pulse?: boolean;
  className?: string;
};

const S = {
  root: 'relative inline-flex shrink-0 align-middle',
  face: 'relative inline-flex size-full select-none items-center justify-center overflow-hidden bg-[color-mix(in_oklab,oklch(0.68_0.13_var(--pk-hue))_24%,var(--background))] font-medium leading-none text-[color:color-mix(in_oklab,oklch(0.5_0.15_var(--pk-hue))_70%,var(--foreground))] data-[shape=circle]:rounded-full data-[shape=rounded]:rounded-[28%]',
  initials: 'tracking-wide',
  photo: 'absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[loaded=true]:opacity-100 motion-reduce:transition-none',
  dot: 'absolute right-0 box-content rounded-full border-solid border-[var(--background)] data-[position=top]:top-0 data-[position=bottom]:bottom-0 data-[status=online]:bg-[var(--success,oklch(0.6_0.15_155))] data-[status=away]:bg-[var(--warning,oklch(0.72_0.16_70))] data-[status=busy]:bg-[var(--destructive,oklch(0.58_0.2_27))] data-[status=offline]:bg-[var(--muted-foreground)]',
  ping: 'absolute inset-0 animate-ping rounded-full bg-[var(--success,oklch(0.6_0.15_155))] opacity-60 motion-reduce:animate-none',
  hidden: 'sr-only',
};

const STATUS_WORDS = { online: 'Online', away: 'Away', busy: 'Busy', offline: 'Offline' } as const;

function hueOf(text: string) {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.codePointAt(0)!) % 360;
  return hash;
}

function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const first = Array.from(words[0])[0];
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : '';
  return (first + last).toUpperCase();
}

/** A person's picture, or their initials on a tint picked from their name. */
export function Avatar({
  src,
  name = '',
  size = 40,
  shape = 'circle',
  status = 'none',
  statusPosition = 'bottom',
  pulse = false,
  className,
}: AvatarProps) {
  const [loaded, setLoaded] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const img = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const el = img.current;
    if (!el || !src) return;
    const frame = requestAnimationFrame(() => {
      if (el.complete && el.naturalWidth > 0) setLoaded(src);
    });
    return () => cancelAnimationFrame(frame);
  }, [src]);

  const photo = Boolean(src) && failed !== src;
  const ready = photo && loaded === src;
  const dot = Math.max(8, Math.round(size * 0.26));
  const ring = Math.max(2, Math.round(size * 0.05));
  const inset = Math.round(size * (shape === 'circle' ? 0.02 : -0.02));

  return (
    <span
      data-slot="avatar"
      data-shape={shape}
      className={[S.root, className].filter(Boolean).join(' ')}
      style={{ width: size, height: size }}
    >
      <span
        data-shape={shape}
        role={ready ? undefined : 'img'}
        aria-label={ready ? undefined : name || 'Avatar'}
        className={S.face}
        style={{ '--pk-hue': hueOf(name || '?'), fontSize: Math.max(10, Math.round(size * 0.38)) } as CSSProperties}
      >
        <span aria-hidden="true" className={S.initials}>
          {initialsOf(name)}
        </span>
        {photo && (
          <img
            ref={img}
            src={src}
            alt={name}
            data-loaded={ready}
            onLoad={() => setLoaded(src ?? null)}
            onError={() => setFailed(src ?? null)}
            className={S.photo}
          />
        )}
      </span>
      {status !== 'none' && (
        <span
          data-status={status}
          data-position={statusPosition}
          className={S.dot}
          style={{ width: dot, height: dot, borderWidth: ring, right: inset, [statusPosition]: inset }}
        >
          {pulse && status === 'online' && <span aria-hidden="true" className={S.ping} />}
          <span className={S.hidden}>{STATUS_WORDS[status]}</span>
        </span>
      )}
    </span>
  );
}
