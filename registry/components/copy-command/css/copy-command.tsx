'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ScrollArea } from '@/components/pixikit/scroll-area';
import './copy-command.css';

/** One tab: its name and the command it shows. */
export type CopyCommandTab = { label: string; command: string };

export type CopyCommandProps = {
  /** The command to show and copy, when there are no tabs. */
  command?: string;
  /** One tab per variant of the command, e.g. one per package manager. Overrides command. */
  commands?: CopyCommandTab[];
  /** The sign before the command. It is never copied. */
  prompt?: string;
  /** How long the check and the ring stay after a copy, in milliseconds. */
  resetAfter?: number;
  /** The colour of the ring that flashes on a copy. */
  accent?: string;
  /** Called with the command after it is copied. */
  onCopy?: (command: string) => void;
  /** The text size in pixels; the box, the tabs and the button grow with it. */
  fontSize?: number;
  /** The widest it gets, in pixels; it shrinks to fit a narrow container. */
  width?: number;
  className?: string;
};

/** A command line with a copy button that springs into a check, with optional tabs. */
export function CopyCommand({
  command = 'npx pixikit add aurora',
  commands,
  prompt = '$',
  resetAfter = 1500,
  accent = '#7c3aed',
  onCopy,
  fontSize = 16,
  width = 520,
  className,
}: CopyCommandProps) {
  const [tab, setTab] = useState(0);
  const [copiedAt, setCopiedAt] = useState<number | null>(null);
  const text = useRef<HTMLSpanElement>(null);
  const tabs = commands && commands.length > 0 ? commands : null;
  // An empty command counts as left out.
  const current = tabs ? (tabs[Math.min(tab, tabs.length - 1)]?.command ?? '') : command || 'npx pixikit add aurora';
  const copied = copiedAt !== null;

  useEffect(() => {
    if (copiedAt === null) return;
    const timer = setTimeout(() => setCopiedAt(null), resetAfter);
    return () => clearTimeout(timer);
  }, [copiedAt, resetAfter]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(current);
    } catch {
      // Without clipboard access, select the command so it can be copied by hand.
      if (text.current) window.getSelection()?.selectAllChildren(text.current);
    }
    setCopiedAt(Date.now());
    onCopy?.(current);
  };

  const style = {
    '--pk-copy-command-size': `${fontSize}px`,
    '--pk-copy-command-width': `${width}px`,
    ...(copied
      ? { borderColor: accent, boxShadow: `0 0 0 3px color-mix(in srgb, ${accent} 22%, transparent)` }
      : {}),
  } as CSSProperties;

  return (
    <div
      data-slot="copy-command"
      className={['pk-copy-command', className].filter(Boolean).join(' ')}
      style={style}
    >
      {tabs && (
        <ScrollArea orientation="horizontal" size={4} inset={1} className="pk-copy-command__scroll">
          <div role="group" aria-label="Variant" className="pk-copy-command__tabs">
            {tabs.map((item, i) => (
              <button
                key={item.label}
                type="button"
                aria-pressed={i === tab}
                onClick={() => setTab(i)}
                className={i === tab ? 'pk-copy-command__tab pk-copy-command__tab--active' : 'pk-copy-command__tab'}
              >
                {item.label}
              </button>
            ))}
          </div>
        </ScrollArea>
      )}
      <div className="pk-copy-command__row">
        <code className="pk-copy-command__code">
          {prompt && <span className="pk-copy-command__prompt">{prompt} </span>}
          <span ref={text}>{current}</span>
        </code>
        <button
          type="button"
          aria-label={copied ? 'Copied' : 'Copy command'}
          onClick={copy}
          className="pk-copy-command__button"
        >
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pk-copy-command__icon"
            style={{ transform: copied ? 'scale(0)' : 'none', opacity: copied ? 0 : 1 }}
          >
            <rect x="9" y="9" width="11" height="11" rx="2" />
            <path d="M5 15V6a2 2 0 0 1 2-2h9" />
          </svg>
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pk-copy-command__icon pk-copy-command__icon--check"
            style={{
              transform: copied ? 'none' : 'scale(0) rotate(-40deg)',
              opacity: copied ? 1 : 0,
            }}
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </button>
      </div>
    </div>
  );
}
