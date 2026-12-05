import { Tooltip } from '@/components/pixikit/tooltip';

const TOOLS = [
  { label: 'Bold', shortcut: 'Ctrl B', d: 'M5 3.5h3.5a2 2 0 010 4H5zM5 7.5h4a2 2 0 010 4H5z' },
  { label: 'Italic', shortcut: 'Ctrl I', d: 'M6.5 3.5h4M5.5 12.5h4M9 3.5l-2 9' },
  { label: 'Link', shortcut: 'Ctrl K', d: 'M6.5 9.5l3-3M7 4.5l1-1a2.1 2.1 0 013 3l-1 1M9 11.5l-1 1a2.1 2.1 0 01-3-3l1-1' },
  { label: 'Code', shortcut: 'Ctrl E', d: 'M5.5 5l-3 3 3 3M10.5 5l3 3-3 3' },
  { label: 'More options', shortcut: undefined, d: 'M4 8h.01M8 8h.01M12 8h.01' },
];

export default function Demo() {
  return (
    <div className="flex items-center justify-center p-16">
      <div role="toolbar" aria-label="Text formatting" className="inline-flex items-center gap-1 rounded-xl border border-border bg-background p-1">
        {TOOLS.map((tool) => (
          <Tooltip key={tool.label} content={tool.label} shortcut={tool.shortcut} placement="top" delay={400} offset={8}>
            <button
              type="button"
              aria-label={tool.label}
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            >
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" width="16" height="16" aria-hidden="true">
                <path d={tool.d} />
              </svg>
            </button>
          </Tooltip>
        ))}
      </div>
    </div>
  );
}
