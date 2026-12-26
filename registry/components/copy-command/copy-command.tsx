'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/pixikit/scroll-area';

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
      className={cn(
        'flex w-full max-w-[var(--pk-copy-command-width)] flex-col rounded-[0.8em] border border-border bg-card font-mono text-[length:var(--pk-copy-command-size)] text-foreground transition-[border-color,box-shadow] duration-300',
        className,
      )}
      style={style}
    >
      {tabs && (
        <ScrollArea orientation="horizontal" size={4} inset={1} className="border-b border-border text-[0.875em]">
          <div role="group" aria-label="Variant" className="flex gap-[0.15em] px-[0.45em]">
            {tabs.map((item, i) => (
              <button
                key={item.label}
                type="button"
                aria-pressed={i === tab}
                onClick={() => setTab(i)}
                className={cn(
                  '-mb-px cursor-pointer [@media(pointer:coarse)]:min-h-11 border-b-2 px-[0.85em] pt-[0.65em] pb-[0.5em] whitespace-nowrap transition-colors focus-visible:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring',
                  i === tab
                    ? 'border-foreground text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </ScrollArea>
      )}
      <div className="flex items-center gap-[0.7em] py-[0.4em] pr-[0.4em] pl-[1em]">
        <code className="min-w-0 flex-1 overflow-x-auto py-[0.4em] whitespace-nowrap [scrollbar-width:none]">
          {prompt && <span className="text-muted-foreground select-none">{prompt} </span>}
          <span ref={text}>{current}</span>
        </code>
        <button
          type="button"
          aria-label={copied ? 'Copied' : 'Copy command'}
          onClick={copy}
          className="grid size-[2.25em] shrink-0 [@media(pointer:coarse)]:relative [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:left-1/2 [@media(pointer:coarse)]:after:top-1/2 [@media(pointer:coarse)]:after:size-11 [@media(pointer:coarse)]:after:-translate-x-1/2 [@media(pointer:coarse)]:after:-translate-y-1/2 [@media(pointer:coarse)]:after:content-[''] cursor-pointer place-items-center rounded-[0.55em] bg-muted text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="col-start-1 row-start-1 size-[1.1em] transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.3,1.6,0.5,1)] motion-reduce:transition-none"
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
            className="col-start-1 row-start-1 size-[1.1em] text-green-600 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.3,1.6,0.5,1)] motion-reduce:transition-none"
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
