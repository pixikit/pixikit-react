'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/pixikit/button';
import './copy-button.css';

const S = {
  icon: 'pk-copy-button__icon',
  copy: 'pk-copy-button__copy',
  check: 'pk-copy-button__check',
  tick: 'pk-copy-button__tick',
  text: 'pk-copy-button__text',
  word: 'pk-copy-button__word',
  hidden: 'pk-copy-button__hidden',
};

export type CopyButtonProps = {
  /** The text that is copied. */
  value: string;
  /** The label before the copy; with `showLabel` off it names the button for screen readers. */
  label?: string;
  /** The label after the copy. */
  copiedLabel?: string;
  /** Shows the label next to the icon; off, the button is icon only. */
  showLabel?: boolean;
  /** How big the button is. */
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /** The look of the button. */
  variant?: 'solid' | 'outline' | 'soft' | 'ghost' | 'danger';
  /** Milliseconds the confirmation stays before the button resets. */
  timeout?: number;
  /** Called with the value after it is copied. */
  onCopy?: (value: string) => void;
  className?: string;
};

/** Copies with the Clipboard API, or through a hidden textarea where it is missing. */
async function write(text: string) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Falls through to the textarea copy.
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
  document.body.appendChild(area);
  area.select();
  let done = false;
  try {
    done = document.execCommand('copy');
  } catch {
    done = false;
  }
  area.remove();
  return done;
}

/** A button that copies a value and confirms it: the copy icon turns into a check and back. */
export function CopyButton({
  value,
  label = 'Copy',
  copiedLabel = 'Copied',
  showLabel = false,
  size = 'md',
  variant = 'outline',
  timeout = 2000,
  onCopy,
  className,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    if (!(await write(value))) return;
    setCopied(true);
    onCopy?.(value);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), timeout);
  };

  return (
    <>
      <Button
        data-copied={copied}
        variant={variant}
        size={size}
        shape={showLabel ? 'rounded' : 'square'}
        aria-label={showLabel ? undefined : copied ? copiedLabel : label}
        onClick={copy}
        className={className}
        leading={
          <span aria-hidden="true" className={S.icon}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" data-copied={copied} className={S.copy}>
              <rect x="9" y="9" width="11" height="11" rx="2" />
              <path d="M5 15V6a2 2 0 0 1 2-2h9" />
            </svg>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" data-copied={copied} className={S.check}>
              <path d="M20 6 9 17l-5-5" pathLength={1} className={S.tick} data-copied={copied} />
            </svg>
          </span>
        }
      >
        {showLabel && (
          <span className={S.text}>
            <span className={S.word} data-on={!copied}>
              {label}
            </span>
            <span className={S.word} data-on={copied} aria-hidden="true">
              {copiedLabel}
            </span>
          </span>
        )}
      </Button>
      <span role="status" aria-live="polite" className={S.hidden}>
        {copied ? copiedLabel : ''}
      </span>
    </>
  );
}
