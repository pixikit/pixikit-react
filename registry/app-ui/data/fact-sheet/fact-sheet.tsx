'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Skeleton } from '@/components/pixikit/skeleton';

export type FactType = 'text' | 'long' | 'date' | 'number' | 'money' | 'badge' | 'link' | 'files';
export type FactValue = string | number | Date | string[] | null;
export type FactTone = 'neutral' | 'success' | 'info' | 'warning' | 'danger';

export type FactFile = {
  id: string;
  name: string;
  /** Size in bytes. */
  size: number;
};

export type FactItem = {
  id: string;
  label: string;
  value: FactValue;
  /** How the value is read and written. Default: from the value, else `text`. */
  type?: FactType;
  /** `Intl.DateTimeFormat` options for a date, `Intl.NumberFormat` options for a number or money. */
  format?: Intl.DateTimeFormatOptions | Intl.NumberFormatOptions;
  /** Where a `link` goes. Default: the value. */
  href?: string;
  /** The colour of a `badge`. */
  tone?: FactTone;
  /** A second line under the value, such as a note or a unit. A long one goes under the whole row. */
  description?: string;
  /** A short text at the far end of the row, such as a result. */
  aside?: string;
  /** A small badge after the label, such as "New". */
  badge?: string | { label: string; tone?: FactTone };
  /** Sets the row in bold, for a total. */
  emphasis?: boolean;
  /** Lets the value be edited in place when the sheet has `onChange`. */
  editable?: boolean;
  /** Shows a copy button on hover and focus. */
  copyable?: boolean;
  /** The files of a `files` row. */
  files?: FactFile[];
};

export type FactSheetProps = {
  /** The heading above the rows. */
  title?: string;
  /** A line under the title. */
  description?: string;
  /** The rows, in order. */
  items?: FactItem[];
  /** `rows` puts the label left and the value right, `columns` a grid of stacked pairs, `compact` tight single lines. */
  layout?: 'rows' | 'columns' | 'compact';
  /** `end` sets the values against the end edge, for amounts and totals. Has no effect on `columns`. */
  align?: 'start' | 'end';
  /** Tints every other row. */
  striped?: boolean;
  /** `card` frames the sheet, `plain` leaves it open. */
  surface?: 'plain' | 'card';
  /** The language dates and numbers are written in, as for `Intl`. */
  locale?: string;
  /** Shown instead of the dash for a value that is not set. */
  emptyText?: string;
  /** Called with the new value when an editable row is saved. Turns inline editing on. */
  onChange?: (id: string, value: string | number | Date | string[] | null) => void;
  /** Called with the file id when a file's button is pressed. */
  onFileAction?: (fileId: string) => void;
  /** Shows placeholders while the record loads. */
  loading?: boolean;
  className?: string;
};

const S = {
  root: 'relative flex min-w-0 flex-col gap-1 data-[surface=card]:rounded-xl data-[surface=card]:border data-[surface=card]:border-solid data-[surface=card]:border-[var(--border)] data-[surface=card]:bg-[var(--card)] data-[surface=card]:[--field:var(--background)] data-[surface=card]:p-2',
  head: 'flex flex-col gap-0.5 pb-1 data-[inset=true]:px-3 data-[inset=true]:pt-2',
  title: 'm-0 text-sm font-semibold text-[color:var(--foreground)]',
  description: 'm-0 text-sm text-[color:var(--muted-foreground)]',
  list: 'm-0 grid p-0',
  row: 'group relative grid min-w-0 grid-cols-[minmax(0,1fr)] items-baseline rounded-lg py-3 data-[inset=true]:px-3 data-[layout=rows]:gap-x-6 data-[layout=rows]:gap-y-1 data-[split=true]:grid-cols-[minmax(7rem,11rem)_minmax(0,1fr)] data-[line=true]:rounded-none data-[line=true]:border-b data-[line=true]:border-solid data-[line=true]:border-[var(--border)] data-[line=true]:last:border-b-0 data-[layout=columns]:content-start data-[layout=columns]:gap-1 data-[layout=compact]:grid-cols-[minmax(5.5rem,9rem)_minmax(0,1fr)] data-[layout=compact]:gap-x-3 data-[layout=compact]:py-1.5 data-[striped=true]:even:bg-[color-mix(in_oklab,var(--muted)_55%,transparent)] data-[align=end]:!grid-cols-[fit-content(60%)_minmax(0,1fr)]',
  label: 'm-0 min-w-0 text-sm [overflow-wrap:anywhere] text-[color:var(--muted-foreground)] group-data-[emphasis=true]:font-semibold group-data-[emphasis=true]:text-[color:var(--foreground)]',
  under: 'col-span-full m-0 w-0 min-w-full text-xs leading-5 text-[color:var(--muted-foreground)]',
  sub: 'm-0 mt-0.5 text-xs leading-4 text-[color:var(--muted-foreground)]',
  value: 'm-0 flex min-w-0 items-start gap-2 text-sm text-[color:var(--foreground)] group-data-[emphasis=true]:font-semibold',
  body: 'min-w-0 flex-1 [overflow-wrap:anywhere] group-data-[align=end]:text-end',
  aside: 'shrink-0 text-end text-sm font-normal text-[color:var(--muted-foreground)]',
  actions:
    'flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 data-[copied=true]:opacity-100 [@media(hover:none)]:opacity-100 motion-reduce:transition-none',
  tool: 'inline-grid size-6 shrink-0 cursor-pointer place-items-center rounded-md border-0 bg-transparent p-0 text-[color:var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[color:var(--foreground)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--ring)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11',
  icon: 'size-4 overflow-visible',
  mini: 'size-3 shrink-0',
  glyph: 'transition-opacity duration-150 data-[copied=true]:opacity-0 motion-reduce:transition-none',
  tick: 'opacity-0 [stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] data-[copied=true]:opacity-100 data-[copied=true]:[stroke-dashoffset:0] motion-reduce:transition-none',
  input: 'h-8 w-full min-w-0 rounded-md border border-solid border-[var(--border)] bg-[var(--field,var(--card))] px-2 text-sm text-[color:var(--foreground)] outline-none transition-[border-color,box-shadow] focus-visible:border-[var(--ring)] focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--ring)_30%,transparent)] data-[multiline=true]:h-auto data-[multiline=true]:min-h-20 data-[multiline=true]:resize-none data-[multiline=true]:[field-sizing:content] data-[multiline=true]:py-1.5 data-[multiline=true]:leading-5 motion-reduce:transition-none',
  badges: 'flex flex-wrap gap-1.5',
  badge:
    'inline-flex items-center rounded-full bg-[var(--muted)] px-2 py-0.5 text-xs font-medium text-[color:var(--muted-foreground)] data-[inline=true]:ml-2 data-[inline=true]:align-middle data-[tone=success]:bg-[color-mix(in_oklab,var(--pk-fs-success)_14%,transparent)] data-[tone=success]:text-[color:color-mix(in_oklab,var(--pk-fs-success)_75%,var(--foreground))] data-[tone=info]:bg-[color-mix(in_oklab,var(--pk-fs-info)_14%,transparent)] data-[tone=info]:text-[color:color-mix(in_oklab,var(--pk-fs-info)_75%,var(--foreground))] data-[tone=warning]:bg-[color-mix(in_oklab,var(--pk-fs-warning)_16%,transparent)] data-[tone=warning]:text-[color:color-mix(in_oklab,var(--pk-fs-warning)_60%,var(--foreground))] data-[tone=danger]:bg-[color-mix(in_oklab,var(--pk-fs-danger)_14%,transparent)] data-[tone=danger]:text-[color:color-mix(in_oklab,var(--pk-fs-danger)_80%,var(--foreground))]',
  link: 'inline-flex items-center gap-1 rounded-sm text-[color:var(--foreground)] underline decoration-[var(--border)] underline-offset-4 transition-colors hover:decoration-[var(--foreground)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] motion-reduce:transition-none',
  clip: 'overflow-hidden transition-[height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
  text: 'm-0 whitespace-pre-line leading-5',
  more: 'mt-1 inline-flex cursor-pointer items-center rounded-sm border-0 bg-transparent p-0 text-xs font-medium text-[color:var(--muted-foreground)] transition-colors hover:text-[color:var(--foreground)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] motion-reduce:transition-none [@media(pointer:coarse)]:min-h-11 min-h-6',
  files: 'm-0 grid list-none gap-1.5 p-0',
  file: 'flex min-w-0 items-center gap-2 rounded-md border border-solid border-[var(--border)] py-1 pr-1 pl-2',
  fname: 'min-w-0 flex-1 truncate',
  fsize: 'shrink-0 text-xs tabular-nums text-[color:var(--muted-foreground)]',
  empty: 'text-[color:var(--muted-foreground)]',
  bone: 'my-[3px]',
  hidden: 'sr-only',
};

const DEFAULT_ITEMS: FactItem[] = [
  { id: 'name', label: 'Name', value: 'Maple Street Bakery' },
  { id: 'plan', label: 'Plan', value: 'Studio', type: 'badge', tone: 'info' },
  { id: 'since', label: 'Customer since', value: new Date(2024, 2, 14) },
];

const LONG_NOTE = 48;

const calm = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const kindOf = (item: FactItem): FactType =>
  item.type ?? (item.value instanceof Date ? 'date' : typeof item.value === 'number' ? 'number' : 'text');

const asDate = (value: unknown) => {
  const date = value instanceof Date ? value : new Date(value as string | number);
  return Number.isNaN(date.getTime()) ? null : date;
};

const isEmpty = (value: FactValue) => value === null || value === '' || (Array.isArray(value) && value.length === 0);

const pad = (n: number) => String(n).padStart(2, '0');

function fileSize(bytes: number, locale: string) {
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  if (bytes < 1024) return `${number.format(bytes)} B`;
  if (bytes < 1024 * 1024) return `${number.format(bytes / 1024)} KB`;
  return `${number.format(bytes / (1024 * 1024))} MB`;
}

/** The value as text, or null when it is not set. */
function plain(item: FactItem, locale: string): string | null {
  const kind = kindOf(item);
  if (kind === 'files') return item.files && item.files.length > 0 ? item.files.map((f) => f.name).join(', ') : null;
  const value = item.value;
  if (isEmpty(value)) return null;
  if (Array.isArray(value)) return value.join(', ');
  if (kind === 'date' || value instanceof Date) {
    const date = asDate(value);
    if (!date) return String(value);
    return new Intl.DateTimeFormat(locale, (item.format as Intl.DateTimeFormatOptions) ?? { dateStyle: 'medium' }).format(date);
  }
  if (kind === 'number' || kind === 'money') {
    const number = Number(value);
    if (Number.isNaN(number)) return String(value);
    const options: Intl.NumberFormatOptions = kind === 'money' ? { style: 'currency', currency: 'USD', ...(item.format as Intl.NumberFormatOptions) } : (item.format as Intl.NumberFormatOptions);
    return new Intl.NumberFormat(locale, options).format(number);
  }
  return String(value);
}

/** The text an editor starts with. */
function draftOf(item: FactItem): string {
  const value = item.value;
  if (isEmpty(value)) return '';
  if (Array.isArray(value)) return value.join(', ');
  if (kindOf(item) === 'date') {
    const date = asDate(value);
    return date ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` : '';
  }
  return String(value instanceof Date ? value.toISOString() : value);
}

/** The typed text as a value, or undefined when it cannot be read. */
function parseDraft(item: FactItem, draft: string): FactValue | undefined {
  const text = draft.trim();
  if (text === '') return null;
  const kind = kindOf(item);
  if (kind === 'number' || kind === 'money') {
    const number = Number(text);
    return Number.isNaN(number) ? undefined : number;
  }
  if (kind === 'date') {
    const [y, m, d] = text.split('-').map(Number);
    const date = new Date(y, (m || 1) - 1, d || 1);
    return Number.isNaN(date.getTime()) ? undefined : date;
  }
  if (Array.isArray(item.value)) return text.split(',').map((part) => part.trim()).filter(Boolean);
  return draft;
}

function Icon({ name, copied }: { name: 'edit' | 'copy' | 'download' | 'external'; copied?: boolean }) {
  const common = { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, className: S.icon } as const;
  if (name === 'edit')
    return (
      <svg {...common}>
        <path d="M9.5 3.5 12.5 6.5M3 13l.6-2.9L10.6 3.1a1.06 1.06 0 0 1 1.5 0l.8.8a1.06 1.06 0 0 1 0 1.5L5.9 12.4 3 13Z" />
      </svg>
    );
  if (name === 'download')
    return (
      <svg {...common}>
        <path d="M8 2.5v8M4.75 7.5 8 10.75l3.25-3.25M3 13.25h10" />
      </svg>
    );
  if (name === 'external')
    return (
      <svg {...common} className={S.mini}>
        <path d="M6.5 3.5h-2a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1v-2M9 2.5h4.5V7M13.25 2.75 7.5 8.5" />
      </svg>
    );
  return (
    <svg {...common}>
      <g data-copied={copied} className={S.glyph}>
        <rect x="5.5" y="5.5" width="8" height="8" rx="1.75" />
        <path d="M10.5 5.5V4A1.5 1.5 0 0 0 9 2.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5" />
      </g>
      <path data-copied={copied} className={S.tick} pathLength={1} d="M4 8.5 6.8 11.3 12 5.5" />
    </svg>
  );
}

function LongText({ text }: { text: string }) {
  const paragraph = useRef<HTMLParagraphElement>(null);
  const controls = useId();
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState({ full: 0, limit: 60 });

  useEffect(() => {
    const node = paragraph.current;
    if (!node) return;
    const measure = () => {
      const line = parseFloat(getComputedStyle(node).lineHeight) || 20;
      setSize({ full: node.offsetHeight, limit: line * 3 });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [text]);

  const clamped = size.full > size.limit + 1;
  return (
    <>
      <div id={controls} className={S.clip} style={{ height: clamped ? (open ? size.full : size.limit) : undefined }}>
        <p ref={paragraph} className={S.text}>
          {text}
        </p>
      </div>
      {clamped && (
        <button type="button" aria-expanded={open} aria-controls={controls} onClick={() => setOpen((v) => !v)} className={S.more}>
          {open ? 'Show less' : 'Show more'}
        </button>
      )}
    </>
  );
}

function Row({
  item,
  layout,
  striped,
  align,
  inset,
  wide,
  locale,
  emptyText,
  onChange,
  onFileAction,
  announce,
}: {
  item: FactItem;
  layout: string;
  striped: boolean;
  align: 'start' | 'end';
  inset: boolean;
  wide: boolean;
  locale: string;
  emptyText?: string;
  onChange?: FactSheetProps['onChange'];
  onFileAction?: (fileId: string) => void;
  announce: (message: string) => void;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const closing = useRef(false);
  const timer = useRef(0);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [copied, setCopied] = useState(false);
  const [flash, setFlash] = useState(0);

  const kind = kindOf(item);
  const text = plain(item, locale);
  const canEdit = !!item.editable && !!onChange && kind !== 'files';
  const canCopy = !!item.copyable && text !== null && kind !== 'files';
  const multiline = kind === 'long';
  const under = (item.description?.length ?? 0) > LONG_NOTE;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  useEffect(() => {
    if (flash === 0 || calm()) return;
    rowRef.current?.animate(
      [{ backgroundColor: 'color-mix(in oklab, var(--primary) 16%, transparent)' }, { backgroundColor: 'transparent' }],
      { duration: 1100, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
  }, [flash]);

  const finish = (refocus = true) => {
    closing.current = true;
    setEditing(false);
    if (refocus) requestAnimationFrame(() => editRef.current?.focus());
  };

  const begin = () => {
    closing.current = false;
    setDraft(draftOf(item));
    setEditing(true);
  };

  const save = () => {
    const next = parseDraft(item, draft);
    if (next === undefined) return;
    finish();
    onChange?.(item.id, next);
    setFlash((n) => n + 1);
    announce(`Saved ${item.label}`);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !(multiline && event.shiftKey)) {
      event.preventDefault();
      save();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      finish();
    }
  };

  const copy = async () => {
    if (text === null) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    setCopied(true);
    announce(`Copied ${item.label}`);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  };

  let body;
  if (text === null) {
    body = emptyText ? (
      <span className={S.empty}>{emptyText}</span>
    ) : (
      <span className={S.empty}>
        <span aria-hidden="true">&ndash;</span>
        <span className={S.hidden}>Not set</span>
      </span>
    );
  } else if (kind === 'files') {
    body = (
      <ul className={S.files}>
        {item.files?.map((file) => (
          <li key={file.id} className={S.file}>
            <span className={S.fname}>{file.name}</span>
            <span className={S.fsize}>{fileSize(file.size, locale)}</span>
            {onFileAction && (
              <button type="button" onClick={() => onFileAction(file.id)} className={S.tool}>
                <Icon name="download" />
                <span className={S.hidden}>Download {file.name}</span>
              </button>
            )}
          </li>
        ))}
      </ul>
    );
  } else if (kind === 'long') {
    body = <LongText text={text} />;
  } else if (kind === 'badge') {
    const labels = Array.isArray(item.value) ? item.value : [text];
    body = (
      <span className={S.badges}>
        {labels.map((label) => (
          <span key={label} data-tone={item.tone ?? 'neutral'} className={S.badge}>
            {label}
          </span>
        ))}
      </span>
    );
  } else if (kind === 'link') {
    body = (
      <a href={item.href ?? text} className={S.link}>
        {text}
        <Icon name="external" />
      </a>
    );
  } else if (kind === 'date') {
    const date = asDate(item.value);
    body = date ? <time dateTime={date.toISOString()}>{text}</time> : text;
  } else {
    body = text;
  }

  const editor = multiline ? (
    <textarea ref={inputRef} aria-label={item.label} value={draft} data-multiline="true" onChange={(e) => setDraft(e.target.value)} onKeyDown={onKeyDown} onBlur={() => !closing.current && finish(false)} className={S.input} />
  ) : (
    <input
      ref={inputRef}
      aria-label={item.label}
      type={kind === 'number' || kind === 'money' ? 'number' : kind === 'date' ? 'date' : 'text'}
      step={kind === 'number' || kind === 'money' ? 'any' : undefined}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onKeyDown={onKeyDown}
      onBlur={() => !closing.current && finish(false)}
      className={S.input}
    />
  );

  return (
    <div
      ref={rowRef}
      data-layout={layout}
      data-split={layout === 'rows' && wide}
      data-line={layout === 'rows' && !striped}
      data-striped={striped}
      data-align={layout === 'columns' ? 'start' : align}
      data-inset={inset}
      data-emphasis={item.emphasis || undefined}
      className={S.row}
    >
      <dt className={S.label}>
        {item.label}
        {item.badge && (
          <span data-tone={typeof item.badge === 'string' ? 'neutral' : (item.badge.tone ?? 'neutral')} data-inline="true" className={S.badge}>
            {typeof item.badge === 'string' ? item.badge : item.badge.label}
          </span>
        )}
      </dt>
      <dd className={S.value}>
        {editing ? (
          <div className={S.body}>{editor}</div>
        ) : (
          <>
            <div className={S.body}>
              {body}
              {item.description && !under && <p className={S.sub}>{item.description}</p>}
            </div>
            {item.aside && <span className={S.aside}>{item.aside}</span>}
            {(canEdit || canCopy) && (
              <div data-copied={copied} className={S.actions}>
                {canCopy && (
                  <button type="button" onClick={copy} className={S.tool}>
                    <Icon name="copy" copied={copied} />
                    <span className={S.hidden}>Copy {item.label}</span>
                  </button>
                )}
                {canEdit && (
                  <button ref={editRef} type="button" onClick={begin} className={S.tool}>
                    <Icon name="edit" />
                    <span className={S.hidden}>Edit {item.label}</span>
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </dd>
      {item.description && under && <dd className={S.under}>{item.description}</dd>}
    </div>
  );
}

/** The details of one record as label and value rows, with inline editing, copy buttons and files. */
export function FactSheet({
  title,
  description,
  items = DEFAULT_ITEMS,
  layout = 'rows',
  striped = false,
  align = 'start',
  surface = 'plain',
  locale = 'en-US',
  emptyText,
  onChange,
  onFileAction,
  loading = false,
  className,
}: FactSheetProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [wide, setWide] = useState(false);
  const [message, setMessage] = useState('');
  const clear = useRef(0);

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWide(entry.contentRect.width >= 440));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => window.clearTimeout(clear.current), []);

  const announce = (next: string) => {
    setMessage('');
    requestAnimationFrame(() => setMessage(next));
    window.clearTimeout(clear.current);
    clear.current = window.setTimeout(() => setMessage(''), 3000);
  };

  const inset = surface === 'card' || striped;
  const ghosts = items.length > 0 ? items : DEFAULT_ITEMS;

  return (
    <div
      ref={rootRef}
      data-slot="fact-sheet"
      data-surface={surface}
      data-layout={layout}
      aria-busy={loading || undefined}
      role={title ? 'group' : undefined}
      aria-labelledby={title ? titleId : undefined}
      className={[S.root, className].filter(Boolean).join(' ')}
      style={{
        ['--pk-fs-success' as string]: 'var(--success, oklch(0.6 0.15 155))',
        ['--pk-fs-info' as string]: 'var(--info, oklch(0.6 0.15 250))',
        ['--pk-fs-warning' as string]: 'var(--warning, oklch(0.72 0.16 70))',
        ['--pk-fs-danger' as string]: 'var(--destructive, oklch(0.58 0.2 27))',
      }}
    >
      {(title || description) && (
        <div data-inset={inset} className={S.head}>
          {title && (
            <p id={titleId} className={S.title}>
              {title}
            </p>
          )}
          {description && <p className={S.description}>{description}</p>}
        </div>
      )}
      <dl
        className={S.list}
        style={layout === 'columns' ? { gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 15rem), 1fr))', columnGap: '1.5rem' } : undefined}
      >
        {loading
          ? ghosts.map((item, index) => (
              <div key={item.id} data-layout={layout} data-split={layout === 'rows' && wide} data-line={layout === 'rows' && !striped} data-striped={striped} data-align={layout === 'columns' ? 'start' : align} data-inset={inset} className={S.row}>
                <dt className={S.label}>
                  <Skeleton width="40%" height={14} className={S.bone} />
                </dt>
                <dd className={S.value}>
                  <Skeleton width={`${70 - (index % 3) * 15}%`} height={14} className={S.bone} />
                </dd>
              </div>
            ))
          : items.map((item) => (
              <Row
                key={item.id}
                item={item}
                layout={layout}
                striped={striped}
                align={align}
                inset={inset}
                wide={wide}
                locale={locale}
                emptyText={emptyText}
                onChange={onChange}
                onFileAction={onFileAction}
                announce={announce}
              />
            ))}
      </dl>
      <span role="status" aria-live="polite" className={S.hidden}>
        {message}
      </span>
    </div>
  );
}
