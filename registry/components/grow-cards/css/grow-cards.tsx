'use client';

import './grow-cards.css';
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { ScrollArea } from '@/components/pixikit/scroll-area';
import { useScrollLock } from '@/lib/pixikit/layer';

export type GrowCardData = { id: string; imageUrl: string; title: string; description: string; gradientColor?: string };

export type GrowCardsProps = {
  /** The cards: id, imageUrl, title, description and an optional gradientColor for its backdrop. */
  cards?: GrowCardData[];
  className?: string;
  /** Default backdrop color for every card; a card can override it. */
  gradientColor?: string;
  /** Speed of every animation: slow, normal, fast or none. */
  animationSpeed?: 'slow' | 'normal' | 'fast' | 'none';
  /** Overrides the spring stiffness of the speed (more snap). */
  springStiffness?: number;
  /** Overrides the spring damping of the speed (more smoothing). */
  springDamping?: number;
  /** How the modal enters: scale grows it out of its card, fade and slide do not move from the card. */
  animationVariant?: 'scale' | 'fade' | 'slide';
  /** Close the modal when the backdrop is clicked. */
  closeOnBackdropClick?: boolean;
  /** Close the modal when Escape is pressed. */
  closeOnEscape?: boolean;
  /** Shows the close button on the modal. */
  showCloseButton?: boolean;
  /** Label announced for the modal. */
  ariaLabel?: string;
  /** Where the backdrop gradient is centred. */
  backdropGradientPosition?: string;
  /** Class names for the modal card. */
  modalClassName?: string;
  /** Class names for the backdrop. */
  backdropClassName?: string;
};

const art = (i: number) => {
  const h = (i * 61 + 30) % 360;
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h} 40% 84%)"/><stop offset="1" stop-color="hsl(${(h + 30) % 360} 34% 62%)"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><path d="M0 300V190l110-70 100 60 190-90v210z" fill="hsl(${h} 24% 38%)" opacity=".8"/><circle cx="300" cy="70" r="30" fill="#fff" opacity=".6"/></svg>`,
  )}`;
};
const DEFAULT_CARDS: GrowCardData[] = [
  { id: 'arcade', imageUrl: art(0), title: 'Arcade', description: 'A row of arches throws long shadows across a quiet stone walkway at the end of the day.' },
  { id: 'stairwell', imageUrl: art(1), title: 'Stairwell', description: 'A plain stair turns once under a skylight, and the light settles on each step in turn.' },
  { id: 'ripples', imageUrl: art(2), title: 'Ripples', description: 'Thin lines run across a pale surface and bend where the wall curves away from view.' },
];

const SPEEDS = { slow: [150, 24], normal: [280, 30], fast: [480, 38], none: [0, 0] } as const;

const spring = (k: number, c: number) => {
  let x = 0;
  let v = 0;
  const dt = 1 / 240;
  const pts: number[] = [0];
  let t = 0;
  while (t < 3) {
    v += (-k * (x - 1) - c * v) * dt;
    x += v * dt;
    t += dt;
    if (Math.round(t / dt) % 6 === 0) pts.push(x);
    if (Math.abs(x - 1) < 0.0008 && Math.abs(v) < 0.01) break;
  }
  pts.push(1);
  const ok = typeof CSS !== 'undefined' && CSS.supports('animation-timing-function', 'linear(0, 1)');
  return { ms: Math.max(160, Math.round(t * 1000)), easing: ok ? `linear(${pts.map((p) => p.toFixed(4)).join(', ')})` : 'cubic-bezier(0.2, 0.8, 0.2, 1)' };
};

const S = {
  root: 'pk-grow-cards',
  card: 'pk-grow-cards__card',
  cardImage: 'pk-grow-cards__card-image',
  cardShade: 'pk-grow-cards__card-shade',
  cardTitle: 'pk-grow-cards__card-title',
  plus: 'pk-grow-cards__plus',
  backdrop: 'pk-grow-cards__backdrop',
  scroll: 'pk-grow-cards__scroll',
  place: 'pk-grow-cards__place',
  modal: 'pk-grow-cards__modal',
  hero: 'pk-grow-cards__hero',
  heroImage: 'pk-grow-cards__hero-image',
  heroTitle: 'pk-grow-cards__hero-title',
  close: 'pk-grow-cards__close',
  body: 'pk-grow-cards__body',
};

const Icon = ({ plus }: { plus: boolean }) => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d={plus ? 'M8 3v10M3 8h10' : 'M4 4l8 8M12 4l-8 8'} />
  </svg>
);

export function GrowCards({
  cards = DEFAULT_CARDS,
  className,
  gradientColor = '#6366f1',
  animationSpeed = 'normal',
  springStiffness,
  springDamping,
  animationVariant = 'scale',
  closeOnBackdropClick = true,
  closeOnEscape = true,
  showCloseButton = true,
  ariaLabel = 'Card details modal',
  backdropGradientPosition = '50% 10%',
  modalClassName,
  backdropClassName,
}: GrowCardsProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const cardEls = useRef<Record<string, HTMLButtonElement | null>>({});
  const backdropRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLSpanElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const busy = useRef(false);
  const [base, damp] = SPEEDS[animationSpeed];
  const none = animationSpeed === 'none';
  const sp = spring(springStiffness ?? base, springDamping ?? damp);
  const card = cards.find((c) => c.id === openId) ?? null;

  const frames = (from: DOMRect | null, to: DOMRect): Keyframe[] => {
    if (animationVariant === 'scale' && from) {
      const dx = from.left - to.left;
      const dy = from.top - to.top;
      return [{ transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width}, ${from.height / to.height})`, opacity: 0.4 }, { transform: 'none', opacity: 1 }];
    }
    if (animationVariant === 'slide') return [{ transform: 'translateY(56px)', opacity: 0 }, { transform: 'none', opacity: 1 }];
    return [{ transform: 'scale(0.94)', opacity: 0 }, { transform: 'none', opacity: 1 }];
  };

  useLayoutEffect(() => {
    const modal = modalRef.current;
    const backdrop = backdropRef.current;
    if (!openId || !modal || !backdrop) return;
    modal.focus();
    if (none || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const from = cardEls.current[openId]?.getBoundingClientRect() ?? null;
    modal.style.transformOrigin = '0 0';
    modal.animate(frames(from, modal.getBoundingClientRect()), { duration: sp.ms, easing: sp.easing, fill: 'backwards' });
    backdrop.animate([{ opacity: 0 }, { opacity: 1 }], { duration: Math.min(420, sp.ms), easing: 'ease-out', fill: 'backwards' });
    if (animationVariant === 'scale') bodyRef.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: sp.ms * 0.5, delay: sp.ms * 0.3, easing: 'ease-out', fill: 'backwards' });
  }, [openId]);

  const open = (id: string) => {
    returnTo.current = cardEls.current[id];
    busy.current = false;
    setOpenId(id);
  };
  const close = () => {
    const modal = modalRef.current;
    const backdrop = backdropRef.current;
    if (!openId || busy.current) return;
    busy.current = true;
    const done = () => {
      setOpenId(null);
      busy.current = false;
      returnTo.current?.focus();
    };
    if (none || !modal || !backdrop || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
    const to = cardEls.current[openId]?.getBoundingClientRect() ?? null;
    const ms = Math.min(sp.ms, 420);
    const back = frames(to, modal.getBoundingClientRect()).reverse();
    const a = modal.animate(back, { duration: ms, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' });
    backdrop.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-in', fill: 'forwards' });
    bodyRef.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms * 0.4, fill: 'forwards' });
    a.onfinish = done;
  };

  useScrollLock(openId !== null);

  useEffect(() => {
    if (!openId) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && closeOnEscape) {
        e.preventDefault();
        close();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
    };
  });

  const trap = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab') return;
    const items = Array.from(modalRef.current?.querySelectorAll<HTMLElement>('button, a[href]') ?? []);
    const first = items[0];
    const last = items[items.length - 1];
    if (!first) return e.preventDefault();
    if (e.shiftKey && document.activeElement === modalRef.current) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const tint = card?.gradientColor ?? gradientColor;
  return (
    <>
      <div data-slot="grow-cards" className={[S.root, className].filter(Boolean).join(' ')}>
        {cards.map((c) => (
          <button key={c.id} ref={(el) => void (cardEls.current[c.id] = el)} type="button" data-slot="grow-card" data-open={openId === c.id ? 'true' : 'false'} aria-haspopup="dialog" aria-label={c.title} className={S.card} onClick={() => open(c.id)}>
            <img src={c.imageUrl} alt="" draggable={false} className={S.cardImage} />
            <span className={S.cardShade} />
            <span className={S.cardTitle}>{c.title}</span>
            <span className={S.plus}>
              <Icon plus />
            </span>
          </button>
        ))}
      </div>
      {card
        ? createPortal(
            <div
              ref={backdropRef}
              data-slot="grow-cards-backdrop"
              className={[S.backdrop, backdropClassName].filter(Boolean).join(' ')}
              style={{ background: `radial-gradient(125% 125% at ${backdropGradientPosition}, var(--background) 40%, color-mix(in srgb, ${tint} 40%, var(--background)) 100%)` }}
            >
              <ScrollArea className={S.scroll}>
                <div className={S.place} onClick={(e) => closeOnBackdropClick && e.target === e.currentTarget && close()}>
                  <div ref={modalRef} role="dialog" aria-modal="true" aria-label={ariaLabel} tabIndex={-1} data-slot="grow-cards-modal" data-variant={animationVariant} className={[S.modal, modalClassName].filter(Boolean).join(' ')} onKeyDown={trap}>
                    <span className={S.hero}>
                      <img src={card.imageUrl} alt="" draggable={false} className={S.heroImage} />
                      <span className={S.cardShade} />
                      <span className={S.heroTitle}>{card.title}</span>
                      {showCloseButton ? (
                        <button type="button" aria-label="Close" className={S.close} onClick={close}>
                          <Icon plus={false} />
                        </button>
                      ) : null}
                    </span>
                    <span ref={bodyRef} className={S.body}>
                      {card.description}
                    </span>
                  </div>
                </div>
              </ScrollArea>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
