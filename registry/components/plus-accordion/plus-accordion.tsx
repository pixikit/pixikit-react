'use client';

import { useId, useState, type CSSProperties, type ReactNode } from 'react';

export type PlusAccordionItem = {
  /** The question or row title. */
  title: string;
  /** The answer shown when the row is open. */
  content: ReactNode;
};

export type PlusAccordionProps = {
  /** The rows. A short sample set shows when left out. */
  items?: PlusAccordionItem[];
  /** Lets several rows stay open together. */
  multiple?: boolean;
  /** Index of the row open at first; -1 opens none. */
  defaultOpen?: number;
  /** Called with the indexes of the open rows. */
  onOpenChange?: (open: number[]) => void;
  /** Widest the list grows, in px. */
  width?: number;
  /** Space above and below each title, in px. */
  paddingY?: number;
  /** Space left and right of each row, in px. */
  paddingX?: number;
  /** Title size, in px. */
  fontSize?: number;
  /** Title weight. */
  fontWeight?: number;
  /** Answer size, in px. */
  answerSize?: number;
  /** Space under an open answer, in px. */
  answerGap?: number;
  /** Seconds the answer takes to open and close. */
  duration?: number;
  /** Seconds the icon takes to turn. */
  iconDuration?: number;
  /** `plus` turns into a minus, `chevron` flips, `none` shows no icon. */
  icon?: 'plus' | 'chevron' | 'none';
  /** Icon size, in px. */
  iconSize?: number;
  /** Icon line thickness, in px. */
  iconStroke?: number;
  /** Which side the icon sits on. */
  iconSide?: 'right' | 'left';
  /** Opacity of a title while the pointer is over it. */
  hoverOpacity?: number;
  /** Draws a line between rows. */
  dividers?: boolean;
  /** Line colour. */
  dividerColor?: string;
  /** Title and icon colour. */
  textColor?: string;
  /** Answer colour. */
  answerColor?: string;
  className?: string;
  style?: CSSProperties;
};

const S = {
  root: 'mx-auto block w-full',
  row: 'border-0 border-solid data-[divided=true]:border-b',
  heading: 'm-0 text-[length:inherit] font-[inherit]',
  trigger: 'group/pa flex w-full cursor-pointer items-center justify-between gap-4 border-0 bg-transparent p-0 text-left font-[inherit] leading-[1.25] text-inherit outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] data-[side=left]:flex-row-reverse data-[side=left]:justify-end [@media(pointer:coarse)]:min-h-11',
  title: 'min-w-0 transition-opacity duration-200 group-hover/pa:opacity-[var(--pk-pa-hover)] motion-reduce:transition-none',
  icon: 'relative shrink-0 transition-transform ease-out motion-reduce:transition-none',
  bar: 'absolute left-0 top-1/2 w-full rounded-full bg-current transition-[transform,opacity] ease-out motion-reduce:transition-none',
  panel: 'grid transition-[grid-template-rows] ease-out motion-reduce:transition-none',
  clip: 'min-h-0 overflow-hidden',
  answer: 'm-0 leading-relaxed transition-opacity ease-out motion-reduce:transition-none',
};

const SAMPLE: PlusAccordionItem[] = [
  { title: 'Can I use the set in client work?', content: 'Yes. One licence covers every project you ship, for yourself or for a client.' },
  { title: 'Which formats are included?', content: 'Vector files for design tools, plus ready-made packages for the common front-end frameworks.' },
  { title: 'How do updates reach me?', content: 'New releases appear in your account. Install them when it suits you; nothing changes under you.' },
  { title: 'Is there a team plan?', content: 'Teams share one library and one bill. Add or remove seats from the account page at any time.' },
];

/** A list of questions that open in place, with a plus that turns into a minus. */
export function PlusAccordion({
  items = SAMPLE,
  multiple = true,
  defaultOpen = -1,
  onOpenChange,
  width = 600,
  paddingY = 20,
  paddingX = 20,
  fontSize = 16,
  fontWeight = 400,
  answerSize = 15,
  answerGap = 18,
  duration = 0.4,
  iconDuration = 0.3,
  icon = 'plus',
  iconSize = 14,
  iconStroke = 2,
  iconSide = 'right',
  hoverOpacity = 0.6,
  dividers = true,
  dividerColor = 'var(--border)',
  textColor = 'var(--foreground)',
  answerColor = 'var(--muted-foreground)',
  className = '',
  style,
}: PlusAccordionProps) {
  const id = useId();
  const [open, setOpen] = useState<number[]>(defaultOpen >= 0 ? [defaultOpen] : []);

  const toggle = (index: number) => {
    const next = open.includes(index) ? open.filter((i) => i !== index) : multiple ? [...open, index] : [index];
    setOpen(next);
    onOpenChange?.(next);
  };

  return (
    <div className={[S.root, className].filter(Boolean).join(' ')} style={{ maxWidth: width, color: textColor, ['--pk-pa-hover' as string]: hoverOpacity, ...style }}>
      {items.map((item, index) => {
        const isOpen = open.includes(index);
        return (
          <div key={index} className={S.row} data-divided={dividers && index < items.length - 1} style={{ borderColor: dividerColor, padding: `0 ${paddingX}px` }}>
            <h3 className={S.heading}>
              <button
                type="button"
                id={`${id}-t${index}`}
                aria-expanded={isOpen}
                aria-controls={`${id}-p${index}`}
                data-side={iconSide}
                onClick={() => toggle(index)}
                className={S.trigger}
                style={{ padding: `${paddingY}px 0`, fontSize, fontWeight }}
              >
                <span className={S.title}>{item.title}</span>
                {icon !== 'none' && (
                  <span
                    aria-hidden="true"
                    className={S.icon}
                    style={{ width: iconSize, height: iconSize, transitionDuration: `${iconDuration}s`, transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
                  >
                    {icon === 'plus' ? (
                      <>
                        <span className={S.bar} style={{ height: iconStroke, transitionDuration: `${iconDuration}s`, transform: 'translateY(-50%)' }} />
                        <span
                          className={S.bar}
                          style={{ height: iconStroke, transitionDuration: `${iconDuration}s`, transform: isOpen ? 'translateY(-50%) rotate(0deg)' : 'translateY(-50%) rotate(90deg)', opacity: isOpen ? 0 : 1 }}
                        />
                      </>
                    ) : (
                      <svg viewBox="0 0 16 16" width={iconSize} height={iconSize} fill="none" stroke="currentColor" strokeWidth={iconStroke} strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 6l5 5 5-5" />
                      </svg>
                    )}
                  </span>
                )}
              </button>
            </h3>
            <div
              id={`${id}-p${index}`}
              role="region"
              aria-labelledby={`${id}-t${index}`}
              aria-hidden={!isOpen}
              className={S.panel}
              style={{ gridTemplateRows: isOpen ? '1fr' : '0fr', transitionDuration: `${duration}s` }}
            >
              <div className={S.clip} style={{ visibility: isOpen ? 'visible' : 'hidden', transition: `visibility 0s linear ${isOpen ? 0 : duration}s` }}>
                <div className={S.answer} style={{ fontSize: answerSize, color: answerColor, paddingBottom: answerGap, opacity: isOpen ? 1 : 0, transitionDuration: `${duration}s` }}>
                  {item.content}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
