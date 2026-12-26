'use client';

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { cn } from '@/lib/utils';

export type BankCardProps = {
  /** Card number, formatted into groups of four. Sample values only: the card never reads or sends real data. */
  cardNumber?: string;
  /** Name printed under the holder label. */
  cardholderName?: string;
  /** Expiry as printed on the front. */
  expirationDate?: string;
  /** Security code shown on the back. */
  cvv?: string;
  /** Image shown in the top right of the front. */
  cardLogo?: string;
  /** Image shown as the chip on the front. */
  chipImage?: string;
  /** Any CSS background for the card body. */
  background?: string;
  /** Colour of the printed text. */
  textColor?: string;
  /** Adds a soft shadow behind the printed text. */
  hasTextShadow?: boolean;
  /** Size of the card, as a multiple of 320 by 202 px. */
  scale?: number;
  /** How far the card tilts toward the pointer. */
  rotationIntensity?: number;
  /** How far the printed text floats above the card as it tilts. */
  parallaxIntensity?: number;
  /** Scale factor applied when hovering over the card. */
  scaleOnHover?: number;
  /** Draws a highlight that follows the pointer across the card. */
  showShine?: boolean;
  /** Draws a drop shadow under the card. */
  showShadow?: boolean;
  /** Corner radius of the card in pixels. */
  borderRadius?: number;
  /** Shows the hide-details and copy buttons under the card. */
  showActionButtons?: boolean;
  className?: string;
  cardClassName?: string;
  buttonsClassName?: string;
};

const SILVER = 'linear-gradient(45deg, #ffffff 0%, #c4c4c4 100%)';

const S = {
  root: 'inline-flex flex-col items-center gap-4',
  stage: 'relative [perspective:1000px]',
  card: 'absolute left-0 top-0 h-[202px] w-[320px] origin-top-left cursor-pointer select-none outline-none [transform-style:preserve-3d] focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] motion-reduce:!transition-none',
  shadow: 'pointer-events-none absolute inset-0 transition-opacity duration-300 motion-reduce:!transition-none',
  face: 'absolute inset-0 [backface-visibility:hidden] [transform-style:preserve-3d]',
  back: '[transform:rotateY(180deg)]',
  shine: 'pointer-events-none absolute inset-0 transition-opacity duration-300 motion-reduce:transition-none',
  chip: 'absolute left-6 top-6 h-8 w-11 object-contain',
  logo: 'absolute right-6 top-5 h-8 max-w-24 object-contain',
  number: 'absolute inset-x-6 top-[40%] whitespace-nowrap font-mono text-[22px] font-medium tracking-[0.08em]',
  row: 'absolute inset-x-6 bottom-5 flex items-end justify-between',
  right: 'text-right',
  label: 'block text-[9px] uppercase tracking-[0.1em] opacity-60',
  value: 'block text-[13px] font-medium uppercase tracking-wide',
  stripe: 'absolute inset-x-0 top-6 h-11 bg-black',
  cvvBox: 'absolute left-5 top-[96px] w-[100px] rounded-md bg-white px-3 py-1.5 text-neutral-900',
  cvvLabel: 'block text-[8px] uppercase tracking-[0.1em] text-neutral-500',
  cvvValue: 'block text-[13px] font-medium',
  buttons: 'flex items-center gap-2',
  button: 'grid size-8 cursor-pointer place-items-center rounded-full border-0 bg-[var(--card)] text-[var(--card-foreground)] shadow-[0_2px_8px_rgb(0_0_0/0.15)] outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-[var(--ring)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11',
};

const group = (value: string) => {
  const digits = value.replace(/\s+/g, '');
  return digits.replace(/(.{4})/g, '$1 ').trim();
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const Icon = ({ d }: { d: string[] }) => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d.map((p) => (
      <path key={p} d={p} />
    ))}
  </svg>
);
const EYE = ['M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'];
const EYE_OFF = ['M3 3l18 18', 'M10.6 6.1A9.6 9.6 0 0 1 12 6c6.4 0 10 6 10 6a17 17 0 0 1-3.2 3.9', 'M6.6 7.6A16.6 16.6 0 0 0 2 12s3.6 7 10 7a9.5 9.5 0 0 0 4.2-1', 'M9.9 9.9a3 3 0 0 0 4.2 4.2'];
const CHECK = ['M5 12.5l4.5 4.5L19 7.5'];
const COPY = ['M9 9h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1z', 'M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1'];

export function BankCard({
  cardNumber = '4242 4242 4242 4242',
  cardholderName = 'JANE SAMPLE',
  expirationDate = '12/30',
  cvv = '123',
  cardLogo,
  chipImage,
  background = SILVER,
  textColor = '#000000',
  hasTextShadow = true,
  scale = 1.2,
  rotationIntensity = 1,
  parallaxIntensity = 1,
  scaleOnHover = 1.05,
  showShine = true,
  showShadow = true,
  borderRadius = 16,
  showActionButtons = false,
  className,
  cardClassName,
  buttonsClassName,
}: BankCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0, mx: 50, my: 50, over: false });
  const [flipped, setFlipped] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(t);
  }, [copied]);

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = clamp((event.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
    const py = clamp((event.clientY - rect.top) / Math.max(1, rect.height), 0, 1);
    setTilt({ x: -(py - 0.5) * 2 * 14 * rotationIntensity, y: (px - 0.5) * 2 * 14 * rotationIntensity, mx: px * 100, my: py * 100, over: true });
  };
  const onLeave = () => setTilt({ x: 0, y: 0, mx: 50, my: 50, over: false });
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setFlipped((v) => !v);
    }
  };

  const shown = group(cardNumber);
  const maskedNumber = hidden ? `${shown.split(' ')[0] ?? ''} **** **** ****` : shown;
  const maskedExpiry = hidden ? '**/**' : expirationDate;
  const maskedCvv = hidden ? '*'.repeat(Math.max(1, cvv.length)) : cvv;
  const lift = parallaxIntensity * 22;
  const ink: CSSProperties = { color: textColor, textShadow: hasTextShadow ? '1px 2px 3px rgb(0 0 0 / 0.35)' : 'none' };
  const factor = scale * (tilt.over ? scaleOnHover : 1);
  const w = 320 * scale;
  const h = 202 * scale;

  return (
    <div data-slot="bank-card" className={cn(S.root, className)}>
      <div className={S.stage} style={{ width: w, height: h }}>
        {showShadow ? (
          <div
            aria-hidden="true"
            className={S.shadow}
            style={{
              borderRadius,
              transform: `translate(${-tilt.y * 0.9}px, ${18 + tilt.x * 0.9}px) scale(${factor * 0.94})`,
              transformOrigin: 'center',
              left: (w - 320) / 2,
              top: (h - 202) / 2,
              width: 320,
              height: 202,
              boxShadow: '0 26px 40px -14px rgb(0 0 0 / 0.38)',
              opacity: tilt.over ? 1 : 0.8,
              transition: 'transform 200ms ease-out, opacity 300ms',
            }}
          />
        ) : null}
        <div
          ref={cardRef}
          role="button"
          tabIndex={0}
          aria-pressed={flipped}
          aria-label="Bank card, press to flip"
          className={cn(S.card, cardClassName)}
          style={{
            borderRadius,
            left: (w - 320) / 2,
            top: (h - 202) / 2,
            transformOrigin: 'center',
            transform: `scale(${factor}) rotateX(${tilt.x}deg) rotateY(${tilt.y + (flipped ? 180 : 0)}deg)`,
            transition: tilt.over ? 'transform 140ms ease-out' : 'transform 600ms cubic-bezier(0.2, 0.8, 0.2, 1)',
          }}
          onPointerMove={onMove}
          onPointerEnter={onMove}
          onPointerLeave={onLeave}
          onClick={() => setFlipped((v) => !v)}
          onKeyDown={onKey}
        >
          <div className={S.face} style={{ borderRadius, background, ...ink }}>
            {chipImage ? <img className={S.chip} src={chipImage} alt="" style={{ transform: `translateZ(${lift * 0.6}px)` }} /> : null}
            {cardLogo ? <img className={S.logo} src={cardLogo} alt="" style={{ transform: `translateZ(${lift * 0.6}px)` }} /> : null}
            <div className={S.number} style={{ transform: `translateZ(${lift}px)` }}>
              {maskedNumber}
            </div>
            <div className={S.row} style={{ transform: `translateZ(${lift * 0.7}px)` }}>
              <div>
                <span className={S.label}>Cardholder</span>
                <span className={S.value}>{cardholderName}</span>
              </div>
              <div className={S.right}>
                <span className={S.label}>Expires</span>
                <span className={S.value}>{maskedExpiry}</span>
              </div>
            </div>
            {showShine ? (
              <span
                aria-hidden="true"
                className={S.shine}
                style={{ opacity: tilt.over ? 1 : 0, background: `radial-gradient(circle at ${tilt.mx}% ${tilt.my}%, rgb(255 255 255 / 0.55), transparent 55%)`, mixBlendMode: 'soft-light', borderRadius: 'inherit' }}
              />
            ) : null}
          </div>
          <div className={cn(S.face, S.back)} style={{ borderRadius, background }}>
            <span className={S.stripe} />
            <div className={S.cvvBox} style={{ transform: `translateZ(${lift * 0.5}px)` }}>
              <span className={S.cvvLabel}>CVV</span>
              <span className={S.cvvValue}>{maskedCvv}</span>
            </div>
            {showShine ? (
              <span
                aria-hidden="true"
                className={S.shine}
                style={{ opacity: tilt.over ? 1 : 0, background: `radial-gradient(circle at ${100 - tilt.mx}% ${tilt.my}%, rgb(255 255 255 / 0.55), transparent 55%)`, mixBlendMode: 'soft-light', borderRadius: 'inherit' }}
              />
            ) : null}
          </div>
        </div>
      </div>
      {showActionButtons ? (
        <div className={cn(S.buttons, buttonsClassName)}>
          <button type="button" className={S.button} aria-pressed={hidden} aria-label={hidden ? 'Show card details' : 'Hide card details'} onClick={() => setHidden((v) => !v)}>
            <Icon d={hidden ? EYE_OFF : EYE} />
          </button>
          <button type="button" className={S.button} aria-label={copied ? 'Copied' : 'Copy card number'} onClick={() => void navigator.clipboard?.writeText(cardNumber.replace(/\s+/g, '')).then(() => setCopied(true))}>
            <span style={copied ? { color: '#16a34a' } : undefined} className="grid place-items-center">
              <Icon d={copied ? CHECK : COPY} />
            </span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
