'use client';

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ChangeEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { createPortal } from 'react-dom';
import {
  $createNodeSelection,
  $createParagraphNode,
  $getNearestNodeFromDOMNode,
  $getRoot,
  $getSelection,
  $isNodeSelection,
  $isRangeSelection,
  $setSelection,
  CLICK_COMMAND,
  COMMAND_PRIORITY_LOW,
  FORMAT_TEXT_COMMAND,
  KEY_BACKSPACE_COMMAND,
  KEY_DELETE_COMMAND,
  SELECTION_CHANGE_COMMAND,
  createCommand,
  type BaseSelection,
  type LexicalEditor,
} from 'lexical';
import { $createCodeNode } from '@lexical/code';
import { $isLinkNode, TOGGLE_LINK_COMMAND } from '@lexical/link';
import { INSERT_CHECK_LIST_COMMAND, INSERT_ORDERED_LIST_COMMAND, INSERT_UNORDERED_LIST_COMMAND } from '@lexical/list';
import { AutoFocusPlugin } from '@lexical/react/LexicalAutoFocusPlugin';
import { CheckListPlugin } from '@lexical/react/LexicalCheckListPlugin';
import { ClickableLinkPlugin } from '@lexical/react/LexicalClickableLinkPlugin';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { DraggableBlockPlugin_EXPERIMENTAL } from '@lexical/react/LexicalDraggableBlockPlugin';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { INSERT_HORIZONTAL_RULE_COMMAND } from '@lexical/react/LexicalHorizontalRuleNode';
import { HorizontalRulePlugin } from '@lexical/react/LexicalHorizontalRulePlugin';
import { LinkPlugin } from '@lexical/react/LexicalLinkPlugin';
import { ListPlugin } from '@lexical/react/LexicalListPlugin';
import { MarkdownShortcutPlugin } from '@lexical/react/LexicalMarkdownShortcutPlugin';
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import { TabIndentationPlugin } from '@lexical/react/LexicalTabIndentationPlugin';
import { TablePlugin } from '@lexical/react/LexicalTablePlugin';
import { LexicalTypeaheadMenuPlugin, MenuOption, useBasicTypeaheadTriggerMatch } from '@lexical/react/LexicalTypeaheadMenuPlugin';
import { $createHeadingNode, $createQuoteNode, type HeadingTagType } from '@lexical/rich-text';
import { $setBlocksType } from '@lexical/selection';
import {
  $deleteTableColumnAtSelection,
  $deleteTableRowAtSelection,
  $insertTableColumnAtSelection,
  $insertTableRowAtSelection,
  $isTableNode,
  INSERT_TABLE_COMMAND,
} from '@lexical/table';
import { $findMatchingParent, $insertNodeToNearestRoot, mergeRegister } from '@lexical/utils';
import { Button } from '@/components/pixikit/button';
import { ScrollArea } from '@/components/pixikit/scroll-area';
import { Tooltip } from '@/components/pixikit/tooltip';
import { usePortal, usePresence } from '@/lib/pixikit/layer';
import {
  $createImageNode,
  $importHTML,
  $importMarkdown,
  $isImageNode,
  RICH_TEXT_NODES,
  RICH_TEXT_TRANSFORMERS,
  richTextToHTML,
  richTextToMarkdown,
  type RichTextValue,
} from '@/components/pixikit/rich-text-editor-core';

export { htmlToRichText, markdownToRichText, richTextToHTML, richTextToMarkdown, type RichTextValue } from '@/components/pixikit/rich-text-editor-core';

export type RichTextEditorHandle = {
  /** Puts the cursor in the editor. */
  focus: () => void;
  /** Empties the editor. */
  clear: () => void;
  /** The content as JSON. */
  getValue: () => RichTextValue;
  /** The content as Markdown. */
  getMarkdown: () => string;
  /** The content as HTML. */
  getHTML: () => string;
  /** Replaces the content with JSON. */
  setValue: (value: RichTextValue) => void;
  /** Replaces the content with Markdown. */
  setMarkdown: (markdown: string) => void;
  /** Replaces the content with HTML. */
  setHTML: (html: string) => void;
};

export type RichTextEditorProps = {
  /** The content as JSON, when you hold the state. Pair it with `onChange`. */
  value?: RichTextValue;
  /** The content as JSON at first, when the editor holds the state. */
  defaultValue?: RichTextValue;
  /** The content as Markdown at first; used when there is no `value` or `defaultValue`. */
  defaultMarkdown?: string;
  /** The content as HTML at first; used when there is no JSON or Markdown. */
  defaultHTML?: string;
  /** Called with the JSON content after every edit. */
  onChange?: (value: RichTextValue) => void;
  /** Gives access to focus, clear and the import and export methods. */
  editorRef?: Ref<RichTextEditorHandle>;
  /** The hint shown while the editor is empty. */
  placeholder?: string;
  /** The name screen readers announce for the editor. */
  label?: string;
  /** Shows the content without letting anyone edit it. */
  readOnly?: boolean;
  /** Puts the cursor in the editor on mount. */
  autoFocus?: boolean;
  /** Shows the floating toolbar over selected text, and table tools inside a table. */
  toolbar?: boolean;
  /** Opens the block menu when you type `/`. */
  slashMenu?: boolean;
  /** Shows a handle beside a block to drag it to a new place. */
  dragHandle?: boolean;
  /** The shortest the editor gets, in px. */
  minHeight?: number;
  /** Turns a chosen picture file into the address the image block shows; without it the picture is embedded in the content. */
  onImageUpload?: (file: File) => Promise<string>;
  /** Extra classes for the editor. */
  className?: string;
};

type Marks = { bold: boolean; italic: boolean; underline: boolean; strikethrough: boolean; code: boolean; link: string | null; table: boolean; text: boolean };

const INSERT_IMAGE_COMMAND = createCommand<{ src: string; alt: string }>('PIXIKIT_INSERT_IMAGE');

const S = {
  root: 'relative box-border w-full rounded-xl border border-solid border-[var(--border)] bg-[var(--field,var(--card))] text-[color:var(--foreground)] transition-shadow duration-150 focus-within:ring-2 focus-within:ring-[var(--ring)] data-[readonly=true]:focus-within:ring-0 motion-reduce:transition-none',
  frame: 'relative',
  content:
    'relative box-border block w-full min-w-0 py-3 ps-10 pe-4 text-[15px] leading-7 outline-none [&_[data-slot=rich-text-image]]:my-3 [&_[data-slot=rich-text-image]_img]:block [&_[data-slot=rich-text-image]_img]:max-w-full [&_[data-slot=rich-text-image]_img]:rounded-lg [&_[data-slot=rich-text-image][data-selected]_img]:ring-2 [&_[data-slot=rich-text-image][data-selected]_img]:ring-[var(--ring)]',
  placeholder: 'pointer-events-none absolute start-10 top-3 select-none text-[15px] leading-7 text-[color:var(--muted-foreground)]',
  paragraph: 'm-0 mb-2 last:mb-0',
  h1: 'm-0 mb-3 mt-6 text-3xl font-bold leading-tight tracking-tight first:mt-0',
  h2: 'm-0 mb-2 mt-5 text-2xl font-semibold leading-tight tracking-tight first:mt-0',
  h3: 'm-0 mb-2 mt-4 text-xl font-semibold leading-snug first:mt-0',
  quote: 'm-0 my-3 border-0 border-s border-solid border-[var(--border)] ps-4 text-[color:var(--muted-foreground)]',
  code: 'my-3 block overflow-x-auto [scrollbar-width:thin] [scrollbar-color:color-mix(in_oklab,var(--muted-foreground)_45%,transparent)_transparent] whitespace-pre-wrap rounded-lg bg-[var(--muted)] px-4 py-3 font-mono text-[13px] leading-6',
  ul: 'm-0 my-2 list-disc ps-6',
  ol: 'm-0 my-2 list-decimal ps-6',
  li: 'my-0.5',
  nested: 'list-none',
  unchecked:
    "relative my-0.5 list-none ps-7 outline-none before:absolute before:start-0 before:top-1.5 before:block before:size-4 before:cursor-pointer before:rounded-[4px] before:border before:border-solid before:border-[var(--border)] before:bg-[var(--background)] before:content-[''] before:transition-colors hover:before:border-[var(--muted-foreground)]",
  checked:
    "relative my-0.5 list-none ps-7 text-[color:var(--muted-foreground)] line-through outline-none before:absolute before:start-0 before:top-1.5 before:block before:size-4 before:cursor-pointer before:rounded-[4px] before:border before:border-solid before:border-[var(--primary)] before:bg-[var(--primary)] before:content-[''] after:absolute after:start-[6px] after:top-[9px] after:block after:h-[7px] after:w-[4px] after:rotate-45 after:border-0 after:border-b-2 after:border-e-2 after:border-solid after:border-[var(--primary-foreground,#fff)] after:content-['']",
  link: 'cursor-pointer text-[color:var(--primary)] underline underline-offset-2',
  bold: 'font-bold',
  italic: 'italic',
  underline: 'underline underline-offset-2',
  strike: 'line-through',
  both: '[text-decoration-line:underline_line-through]',
  mark: 'rounded bg-[var(--muted)] px-1 py-0.5 font-mono text-[0.9em]',
  wrap: 'my-3 w-full overflow-x-auto [scrollbar-width:thin] [scrollbar-color:color-mix(in_oklab,var(--muted-foreground)_45%,transparent)_transparent]',
  table: 'm-0 w-max min-w-full border-collapse',
  row: '',
  cell: 'relative min-w-[6.5rem] max-w-[22rem] border border-solid border-[var(--border)] px-3 py-1.5 align-top [&>*]:m-0',
  head: 'bg-[var(--muted)] font-semibold',
  picked: 'bg-[color-mix(in_srgb,var(--ring)_16%,transparent)]',
  rule: 'my-6 h-0 cursor-pointer border-0 border-t border-solid border-[var(--border)]',
  ruleOn: 'border-[var(--ring)]',
  bar: 'z-[60] box-border max-w-[calc(100vw-1rem)] overflow-hidden rounded-xl border border-solid border-[var(--border)] bg-[var(--popover,var(--card))] [--field:var(--background)] p-1 text-[color:var(--popover-foreground,var(--foreground))] shadow-[0_12px_32px_-8px_rgb(0_0_0/0.18),0_2px_6px_-2px_rgb(0_0_0/0.08)] transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=open]:duration-[180ms] data-[state=closed]:pointer-events-none data-[state=closed]:opacity-0 data-[state=closed]:duration-[120ms] data-[state=closed]:[transform:translateY(4px)] motion-reduce:transition-none',
  barScroll: 'min-w-0',
  barView: 'flex items-center gap-0.5',
  split: 'mx-1 h-5 w-px shrink-0 bg-[var(--border)]',
  field: 'm-0 h-8 w-56 min-w-0 flex-1 rounded-lg border border-solid border-[var(--border)] bg-[var(--field,var(--card))] px-2.5 text-sm text-[color:var(--foreground)] outline-none placeholder:text-[color:var(--muted-foreground)] focus:border-[var(--ring)] [@media(pointer:coarse)]:text-[16px] [@media(pointer:coarse)]:min-h-11',
  anchor: 'z-[60]',
  menu: 'box-border max-h-80 w-72 max-w-[calc(100vw-1rem)] overflow-hidden rounded-xl border border-solid border-[var(--border)] bg-[var(--popover,var(--card))] [--field:var(--background)] text-[color:var(--popover-foreground,var(--foreground))] shadow-[0_12px_32px_-8px_rgb(0_0_0/0.18),0_2px_6px_-2px_rgb(0_0_0/0.08)]',
  menuView: 'overscroll-contain p-1',
  group: 'px-2 pb-1 pt-2 text-xs font-medium text-[color:var(--muted-foreground)]',
  item: 'm-0 flex w-full cursor-pointer select-none items-center gap-3 rounded-lg border-0 bg-transparent p-1.5 text-start font-[inherit] text-sm text-[color:var(--foreground)] outline-none data-[selected=true]:bg-[var(--muted)]',
  tile: 'inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-solid border-[var(--border)] bg-[var(--background)] text-[color:var(--muted-foreground)] [&_svg]:size-4',
  text: 'grid min-w-0 flex-1',
  title: 'min-w-0 break-words font-medium',
  hint: 'min-w-0 break-words text-xs text-[color:var(--muted-foreground)]',
  handle:
    'absolute start-0 top-0 z-[1] flex h-6 w-6 cursor-grab items-center justify-center rounded-md text-[color:var(--muted-foreground)] opacity-0 will-change-transform hover:bg-[var(--muted)] active:cursor-grabbing [&_svg]:size-4',
  line: 'pointer-events-none absolute start-0 top-0 h-0.5 rounded-full bg-[var(--ring)] opacity-0 will-change-transform',
  file: 'hidden',
};

const theme = {
  paragraph: S.paragraph,
  heading: { h1: S.h1, h2: S.h2, h3: S.h3 },
  quote: S.quote,
  code: S.code,
  link: S.link,
  list: { ul: S.ul, ol: S.ol, listitem: S.li, nested: { listitem: S.nested }, listitemChecked: S.checked, listitemUnchecked: S.unchecked },
  table: S.table,
  tableScrollableWrapper: S.wrap,
  tableRow: S.row,
  tableCell: S.cell,
  tableCellHeader: S.head,
  tableCellSelected: S.picked,
  hr: S.rule,
  hrSelected: S.ruleOn,
  text: { bold: S.bold, italic: S.italic, underline: S.underline, strikethrough: S.strike, underlineStrikethrough: S.both, code: S.mark },
};

const Glyph = ({ children }: { children: ReactNode }) => (
  <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);

const Letters = ({ children }: { children: string }) => (
  <svg aria-hidden="true" viewBox="0 0 16 16">
    <text x="8" y="12" textAnchor="middle" fontSize="11" fontWeight="700" fill="currentColor" fontFamily="inherit">
      {children}
    </text>
  </svg>
);

const I = {
  bold: <Glyph><path d="M4.5 2.5h4a2.5 2.5 0 0 1 0 5h-4zM4.5 7.5h4.5a2.5 2.5 0 0 1 0 5H4.5z" /></Glyph>,
  italic: <Glyph><path d="M10 2.5H6.5M9.5 13.5H6M9.5 2.5l-3 11" /></Glyph>,
  underline: <Glyph><path d="M4.5 2.5v5a3.5 3.5 0 0 0 7 0v-5M3 14h10" /></Glyph>,
  strike: <Glyph><path d="M3 8h10M10.5 4.5C10 3.4 9 3 8 3c-1.7 0-2.8.9-2.8 2.1 0 .7.4 1.2 1 1.5M5.5 11.5c.6 1 1.4 1.5 2.7 1.5 1.7 0 2.8-.9 2.8-2.1 0-.5-.2-.9-.6-1.2" /></Glyph>,
  code: <Glyph><path d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5" /></Glyph>,
  link: <Glyph><path d="M6.8 9.2a2.8 2.8 0 0 0 4 0l2-2a2.8 2.8 0 0 0-4-4l-.7.7M9.2 6.8a2.8 2.8 0 0 0-4 0l-2 2a2.8 2.8 0 0 0 4 4l.7-.7" /></Glyph>,
  unlink: <Glyph><path d="M6.8 9.2a2.8 2.8 0 0 0 4 0l2-2a2.8 2.8 0 0 0-4-4l-.7.7M9.2 6.8a2.8 2.8 0 0 0-4 0l-2 2a2.8 2.8 0 0 0 4 4l.7-.7M2 2l12 12" /></Glyph>,
  check: <Glyph><path d="m3.5 8.5 3 3 6-7" /></Glyph>,
  text: <Glyph><path d="M3 4V3h10v1M8 3v10M6 13h4" /></Glyph>,
  h1: <Letters>H1</Letters>,
  h2: <Letters>H2</Letters>,
  h3: <Letters>H3</Letters>,
  bullets: <Glyph><path d="M6 4h7M6 8h7M6 12h7M2.5 4h.01M2.5 8h.01M2.5 12h.01" /></Glyph>,
  numbers: <Glyph><path d="M7 4h6M7 8h6M7 12h6M2.5 3 3.5 2.5v3M2.5 9.5c0-.8 1.8-.8 1.8.2 0 .8-1.8 1.3-1.8 2h1.9" /></Glyph>,
  tasks: <Glyph><path d="M2.5 3.5h3v3h-3zM2.5 9.5h3v3h-3zM8 5h5.5M8 11h5.5M3.2 5l.6.6L5 4.3" /></Glyph>,
  quote: <Glyph><path d="M3 5.5v5M6 3v10M9.5 5.5h4M9.5 8h4M9.5 10.5h2.5" /></Glyph>,
  block: <Glyph><rect x="2" y="3" width="12" height="10" rx="2" /><path d="m6 6.5-1.5 1.5L6 9.5M10 6.5 11.5 8 10 9.5" /></Glyph>,
  image: <Glyph><rect x="2" y="3" width="12" height="10" rx="2" /><circle cx="5.8" cy="6.5" r="1" /><path d="m3 12 3.5-3.5 2.5 2.5 1.5-1.5L13 12" /></Glyph>,
  table: <Glyph><rect x="2" y="3" width="12" height="10" rx="2" /><path d="M2 6.5h12M2 9.8h12M6 6.5V13M10 6.5V13" /></Glyph>,
  rule: <Glyph><path d="M2.5 8h11" /><path d="M5 4.5h6M5 11.5h6" opacity="0.4" /></Glyph>,
  grip: <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor"><circle cx="6" cy="4" r="1.2" /><circle cx="10" cy="4" r="1.2" /><circle cx="6" cy="8" r="1.2" /><circle cx="10" cy="8" r="1.2" /><circle cx="6" cy="12" r="1.2" /><circle cx="10" cy="12" r="1.2" /></svg>,
  rowAdd: <Glyph><rect x="2" y="2.5" width="12" height="5" rx="1.5" /><path d="M8 10v4M6 12h4" /></Glyph>,
  colAdd: <Glyph><rect x="2.5" y="2" width="5" height="12" rx="1.5" /><path d="M12 6v4M10 8h4" /></Glyph>,
  rowDel: <Glyph><rect x="2" y="2.5" width="12" height="5" rx="1.5" /><path d="M6 12h4" /></Glyph>,
  colDel: <Glyph><rect x="2.5" y="2" width="5" height="12" rx="1.5" /><path d="M10 8h4" /></Glyph>,
  trash: <Glyph><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5M7 7v3.5M9 7v3.5" /></Glyph>,
};

const safeUrl = (url: string) => /^(https?:|mailto:|tel:|\/|#)/i.test(url.trim());
const withScheme = (url: string) => {
  const value = url.trim();
  return /^([a-z][a-z0-9+.-]*:|\/|#)/i.test(value) ? value : `https://${value}`;
};

const readFile = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

class SlashOption extends MenuOption {
  title: string;
  hint: string;
  group: string;
  glyph: ReactNode;
  words: string[];
  run: () => void;

  constructor(title: string, hint: string, group: string, icon: ReactNode, words: string[], run: () => void) {
    super(title);
    this.title = title;
    this.hint = hint;
    this.group = group;
    this.glyph = icon;
    this.words = words;
    this.run = run;
  }
}

function ImagePlugin() {
  const [editor] = useLexicalComposerContext();
  useEffect(
    () =>
      mergeRegister(
        editor.registerCommand(
          INSERT_IMAGE_COMMAND,
          ({ src, alt }) => {
            const node = $createImageNode(src, alt);
            $insertNodeToNearestRoot(node);
            if (!node.getNextSibling()) node.insertAfter($createParagraphNode());
            node.getNextSibling()?.selectStart();
            return true;
          },
          COMMAND_PRIORITY_LOW,
        ),
        editor.registerCommand(
          CLICK_COMMAND,
          (event) => {
            const holder = (event.target as HTMLElement | null)?.closest('[data-slot=rich-text-image]');
            if (!holder) return false;
            const node = $getNearestNodeFromDOMNode(holder);
            if (!$isImageNode(node)) return false;
            const selection = $createNodeSelection();
            selection.add(node.getKey());
            $setSelection(selection);
            return true;
          },
          COMMAND_PRIORITY_LOW,
        ),
        ...[KEY_BACKSPACE_COMMAND, KEY_DELETE_COMMAND].map((command) =>
          editor.registerCommand(
            command,
            (event) => {
              const selection = $getSelection();
              if (!$isNodeSelection(selection)) return false;
              const images = selection.getNodes().filter($isImageNode);
              if (!images.length) return false;
              event.preventDefault();
              for (const node of images) node.remove();
              return true;
            },
            COMMAND_PRIORITY_LOW,
          ),
        ),
        editor.registerUpdateListener(({ editorState }) => {
          const root = editor.getRootElement();
          if (!root) return;
          editorState.read(() => {
            const selection = $getSelection();
            const picked = new Set($isNodeSelection(selection) ? selection.getNodes().map((node) => node.getKey()) : []);
            root.querySelectorAll<HTMLElement>('[data-slot=rich-text-image]').forEach((element) => {
              const node = $getNearestNodeFromDOMNode(element);
              element.toggleAttribute('data-selected', !!node && picked.has(node.getKey()));
            });
          }, { editor });
        }),
      ),
    [editor],
  );
  return null;
}

type Spot = { left: number; top: number; width: number; height: number };

function FloatingToolbar() {
  const [editor] = useLexicalComposerContext();
  const [marks, setMarks] = useState<Marks | null>(null);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [linking, setLinking] = useState(false);
  const [address, setAddress] = useState('');
  const [dragging, setDragging] = useState(false);
  const saved = useRef<BaseSelection | null>(null);
  const linkingRef = useRef(false);
  const bar = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const place = usePortal();
  const open = !!marks && !!spot && !dragging;
  const { mounted, state } = usePresence(open, 140);
  const shown = useRef<{ marks: Marks; spot: Spot } | null>(null);
  if (marks && spot) shown.current = { marks, spot };
  const view = marks && spot ? { marks, spot } : shown.current;

  const refresh = useCallback(() => {
    if (linkingRef.current) return;
    const root = editor.getRootElement();
    const dom = window.getSelection();
    if (!root || !dom || !dom.rangeCount || !root.contains(dom.anchorNode) || !editor.isEditable()) {
      setMarks(null);
      return;
    }
    const next = editor.getEditorState().read((): Marks | null => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return null;
      const anchor = selection.anchor.getNode();
      const link = $findMatchingParent(anchor, $isLinkNode) ?? $findMatchingParent(selection.focus.getNode(), $isLinkNode);
      const table = !!$findMatchingParent(anchor, $isTableNode);
      const text = !selection.isCollapsed() && selection.getTextContent().length > 0;
      if (!text && !table) return null;
      return {
        bold: selection.hasFormat('bold'),
        italic: selection.hasFormat('italic'),
        underline: selection.hasFormat('underline'),
        strikethrough: selection.hasFormat('strikethrough'),
        code: selection.hasFormat('code'),
        link: link ? link.getURL() : null,
        table,
        text,
      };
    });
    if (!next) {
      setMarks(null);
      return;
    }
    const origin = dom.anchorNode instanceof Element ? dom.anchorNode : dom.anchorNode?.parentElement;
    let rect = dom.getRangeAt(0).getBoundingClientRect();
    if (!next.text) rect = (origin?.closest('table') ?? origin)?.getBoundingClientRect() ?? rect;
    else if (!rect.width && !rect.height && origin) rect = origin.getBoundingClientRect();
    setMarks((prev) => (prev && (Object.keys(next) as (keyof Marks)[]).every((key) => prev[key] === next[key]) ? prev : next));
    setSpot((prev) =>
      prev && prev.left === rect.left && prev.top === rect.top && prev.width === rect.width && prev.height === rect.height
        ? prev
        : { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
    );
  }, [editor]);

  useEffect(
    () =>
      mergeRegister(
        editor.registerUpdateListener(() => refresh()),
        editor.registerCommand(
          SELECTION_CHANGE_COMMAND,
          () => {
            refresh();
            return false;
          },
          COMMAND_PRIORITY_LOW,
        ),
      ),
    [editor, refresh],
  );

  useEffect(() => {
    const root = editor.getRootElement();
    const down = (event: globalThis.PointerEvent) => {
      if (root?.contains(event.target as Node)) setDragging(true);
    };
    const up = () => {
      setDragging(false);
      requestAnimationFrame(refresh);
    };
    document.addEventListener('pointerdown', down);
    document.addEventListener('pointerup', up);
    window.addEventListener('scroll', refresh, true);
    window.addEventListener('resize', refresh);
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('pointerup', up);
      window.removeEventListener('scroll', refresh, true);
      window.removeEventListener('resize', refresh);
    };
  }, [editor, refresh]);

  useEffect(() => {
    if (!open && linking) {
      linkingRef.current = false;
      setLinking(false);
    }
  }, [open, linking]);

  useEffect(() => {
    if (linking) field.current?.focus();
  }, [linking]);

  useLayoutEffect(() => {
    const element = bar.current;
    if (!element || !view) return;
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    const vw = document.documentElement.clientWidth;
    const above = view.spot.top - height - 8;
    const left = Math.max(8, Math.min(view.spot.left + view.spot.width / 2 - width / 2, vw - width - 8));
    element.style.left = `${Math.round(left)}px`;
    element.style.top = `${Math.round(above < 8 ? view.spot.top + view.spot.height + 8 : above)}px`;
  });

  if (!mounted || !view) return null;

  const format = (kind: 'bold' | 'italic' | 'underline' | 'strikethrough' | 'code') => editor.dispatchCommand(FORMAT_TEXT_COMMAND, kind);
  const tablePart = (change: () => void) => editor.update(change);
  const startLink = () => {
    saved.current = editor.getEditorState().read(() => $getSelection()?.clone() ?? null);
    setAddress(view.marks.link ?? '');
    linkingRef.current = true;
    setLinking(true);
  };
  const stopLink = () => {
    linkingRef.current = false;
    setLinking(false);
    editor.focus();
  };
  const applyLink = (url: string | null) => {
    const selection = saved.current;
    if (selection) editor.update(() => $setSelection(selection.clone()), { discrete: true });
    editor.dispatchCommand(TOGGLE_LINK_COMMAND, url && url.trim() ? withScheme(url) : null);
    stopLink();
  };
  const onField = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (address.trim() && safeUrl(withScheme(address))) applyLink(address);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      stopLink();
    }
  };
  const keep = (event: MouseEvent<HTMLDivElement>) => {
    if (!(event.target as HTMLElement).closest('input')) event.preventDefault();
  };

  const tool = (label: string, icon: ReactNode, run: () => void, on = false, shortcut?: string) => (
    <Tooltip content={label} shortcut={shortcut}>
      <Button variant={on ? 'soft' : 'ghost'} size="sm" shape="square" aria-label={label} aria-pressed={on || undefined} leading={icon} onClick={run} />
    </Tooltip>
  );

  return place(
    <div ref={bar} role="toolbar" aria-label="Formatting" data-state={state} className={S.bar} style={{ position: 'fixed' }} onMouseDown={keep}>
      <ScrollArea orientation="horizontal" className={S.barScroll} viewportClassName={S.barView}>
        {linking ? (
          <>
            <input
              ref={field}
              type="url"
              value={address}
              placeholder="Paste a link"
              aria-label="Link address"
              className={S.field}
              onChange={(event: ChangeEvent<HTMLInputElement>) => setAddress(event.target.value)}
              onKeyDown={onField}
            />
            {tool('Apply link', I.check, () => address.trim() && safeUrl(withScheme(address)) && applyLink(address))}
            {view.marks.link ? tool('Remove link', I.unlink, () => applyLink(null)) : null}
          </>
        ) : (
          <>
            {view.marks.text ? (
              <>
                {tool('Bold', I.bold, () => format('bold'), view.marks.bold, 'Ctrl B')}
                {tool('Italic', I.italic, () => format('italic'), view.marks.italic, 'Ctrl I')}
                {tool('Underline', I.underline, () => format('underline'), view.marks.underline, 'Ctrl U')}
                {tool('Strikethrough', I.strike, () => format('strikethrough'), view.marks.strikethrough)}
                {tool('Code', I.code, () => format('code'), view.marks.code)}
                {tool('Link', I.link, startLink, view.marks.link !== null)}
              </>
            ) : null}
            {view.marks.text && view.marks.table ? <span className={S.split} /> : null}
            {view.marks.table ? (
              <>
                {tool('Add row below', I.rowAdd, () => tablePart(() => $insertTableRowAtSelection(true)))}
                {tool('Add column after', I.colAdd, () => tablePart(() => $insertTableColumnAtSelection(true)))}
                {tool('Delete row', I.rowDel, () => tablePart(() => $deleteTableRowAtSelection()))}
                {tool('Delete column', I.colDel, () => tablePart(() => $deleteTableColumnAtSelection()))}
                {tool('Delete table', I.trash, () =>
                  tablePart(() => {
                    const selection = $getSelection();
                    if (!$isRangeSelection(selection)) return;
                    $findMatchingParent(selection.anchor.getNode(), $isTableNode)?.remove();
                  }),
                )}
              </>
            ) : null}
          </>
        )}
      </ScrollArea>
    </div>,
  );
}

function SlashMenu({ onPickImage }: { onPickImage: () => void }) {
  const [editor] = useLexicalComposerContext();
  const [query, setQuery] = useState<string | null>(null);
  const match = useBasicTypeaheadTriggerMatch('/', { minLength: 0 });

  const options = useMemo(() => {
    const blocks = (make: () => ReturnType<typeof $createParagraphNode> | ReturnType<typeof $createHeadingNode> | ReturnType<typeof $createQuoteNode> | ReturnType<typeof $createCodeNode>) => () =>
      editor.update(() => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) $setBlocksType(selection, make);
      });
    const send = (command: Parameters<LexicalEditor['dispatchCommand']>[0], payload?: unknown) => () => editor.dispatchCommand(command as never, payload as never);
    const heading = (tag: HeadingTagType) => blocks(() => $createHeadingNode(tag));
    const list: [string, string, string, ReactNode, string[], () => void][] = [
      ['Text', 'Plain paragraph', 'Basic', I.text, ['paragraph', 'plain', 'p'], blocks(() => $createParagraphNode())],
      ['Heading 1', 'Big section title', 'Basic', I.h1, ['title', 'h1', 'heading'], heading('h1')],
      ['Heading 2', 'Medium section title', 'Basic', I.h2, ['subtitle', 'h2', 'heading'], heading('h2')],
      ['Heading 3', 'Small section title', 'Basic', I.h3, ['h3', 'heading'], heading('h3')],
      ['Bulleted list', 'A simple list of points', 'Lists', I.bullets, ['ul', 'unordered', 'bullets'], send(INSERT_UNORDERED_LIST_COMMAND)],
      ['Numbered list', 'A list with order', 'Lists', I.numbers, ['ol', 'ordered', 'numbers'], send(INSERT_ORDERED_LIST_COMMAND)],
      ['Checklist', 'Track tasks with tick boxes', 'Lists', I.tasks, ['todo', 'task', 'check'], send(INSERT_CHECK_LIST_COMMAND)],
      ['Quote', 'Set a passage apart', 'Blocks', I.quote, ['blockquote', 'cite'], blocks(() => $createQuoteNode())],
      ['Code', 'A block of code', 'Blocks', I.block, ['snippet', 'pre'], blocks(() => $createCodeNode())],
      ['Divider', 'A line between sections', 'Blocks', I.rule, ['hr', 'line', 'separator'], send(INSERT_HORIZONTAL_RULE_COMMAND)],
      ['Image', 'Upload a picture', 'Media', I.image, ['picture', 'photo', 'upload'], onPickImage],
      ['Table', 'Rows and columns', 'Media', I.table, ['grid', 'rows', 'columns'], send(INSERT_TABLE_COMMAND, { rows: '3', columns: '3', includeHeaders: true })],
    ];
    return list.map(([title, hint, group, icon, words, run]) => new SlashOption(title, hint, group, icon, words, run));
  }, [editor, onPickImage]);

  const shown = useMemo(() => {
    const q = (query ?? '').trim().toLowerCase();
    return q ? options.filter((option) => option.title.toLowerCase().includes(q) || option.words.some((word) => word.includes(q))) : options;
  }, [options, query]);

  return (
    <LexicalTypeaheadMenuPlugin<SlashOption>
      triggerFn={match}
      options={shown}
      onQueryChange={setQuery}
      anchorClassName={S.anchor}
      onSelectOption={(option, node, close) => {
        editor.update(() => {
          node?.remove();
          option.run();
          close();
        });
      }}
      menuRenderFn={(anchor, { selectedIndex, selectOptionAndCleanUp, setHighlightedIndex, options: list }) =>
        anchor.current && list.length
          ? createPortal(
              <ScrollArea className={S.menu} viewportClassName={S.menuView}>
                <div role="listbox" aria-label="Blocks">
                  {list.map((option, index) => (
                    <div key={option.key}>
                      {index === 0 || list[index - 1]?.group !== option.group ? <div className={S.group}>{option.group}</div> : null}
                      <button
                        type="button"
                        role="option"
                        aria-selected={selectedIndex === index}
                        data-selected={selectedIndex === index}
                        ref={option.setRefElement}
                        className={S.item}
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseEnter={() => setHighlightedIndex(index)}
                        onClick={() => selectOptionAndCleanUp(option)}
                      >
                        <span className={S.tile}>{option.glyph}</span>
                        <span className={S.text}>
                          <span className={S.title}>{option.title}</span>
                          <span className={S.hint}>{option.hint}</span>
                        </span>
                      </button>
                    </div>
                  ))}
                </div>
              </ScrollArea>,
              anchor.current,
            )
          : null
      }
    />
  );
}

function Handle({ anchor }: { anchor: HTMLElement }) {
  const menu = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  return (
    <DraggableBlockPlugin_EXPERIMENTAL
      anchorElem={anchor}
      menuRef={menu}
      targetLineRef={line}
      isOnMenu={(element) => !!element.closest('[data-slot=rich-text-handle]')}
      menuComponent={
        <div ref={menu} data-slot="rich-text-handle" role="button" aria-label="Drag to move block" className={S.handle}>
          {I.grip}
        </div>
      }
      targetLineComponent={<div ref={line} className={S.line} />}
    />
  );
}

function Surface({
  value,
  onChange,
  editorRef,
  placeholder,
  label,
  readOnly,
  autoFocus,
  toolbar,
  slashMenu,
  dragHandle,
  minHeight,
  onImageUpload,
  className,
}: RichTextEditorProps) {
  const [editor] = useLexicalComposerContext();
  const [anchor, setAnchor] = useState<HTMLDivElement | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const last = useRef(value ? JSON.stringify(value) : '');
  const pick = useCallback(() => file.current?.click(), []);

  useEffect(() => {
    editor.setEditable(!readOnly);
  }, [editor, readOnly]);

  useEffect(() => {
    if (!value) return;
    const next = JSON.stringify(value);
    if (next === last.current) return;
    last.current = next;
    editor.setEditorState(editor.parseEditorState(next));
  }, [editor, value]);

  useImperativeHandle(
    editorRef,
    () => ({
      focus: () => editor.focus(),
      clear: () => editor.update(() => $getRoot().clear().append($createParagraphNode())),
      getValue: () => editor.getEditorState().toJSON(),
      getMarkdown: () => richTextToMarkdown(editor.getEditorState().toJSON()),
      getHTML: () => richTextToHTML(editor.getEditorState().toJSON()),
      setValue: (next) => editor.setEditorState(editor.parseEditorState(next)),
      setMarkdown: (markdown) => editor.update(() => $importMarkdown(markdown)),
      setHTML: (html) => editor.update(() => $importHTML(editor, html)),
    }),
    [editor],
  );

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    event.target.value = '';
    if (!picked) return;
    const src = onImageUpload ? await onImageUpload(picked) : await readFile(picked);
    editor.dispatchCommand(INSERT_IMAGE_COMMAND, { src, alt: picked.name.replace(/\.[^.]+$/, '') });
  };

  return (
    <div data-slot="rich-text-editor" data-readonly={readOnly || undefined} className={[S.root, className].filter(Boolean).join(' ')}>
      <div ref={setAnchor} className={S.frame}>
        <RichTextPlugin
          contentEditable={
            <ContentEditable
              aria-label={label}
              aria-placeholder={placeholder ?? ''}
              placeholder={<div className={S.placeholder}>{placeholder}</div>}
              className={S.content}
              style={{ minHeight } as CSSProperties}
            />
          }
          ErrorBoundary={LexicalErrorBoundary}
        />
        {dragHandle && !readOnly && anchor ? <Handle anchor={anchor} /> : null}
      </div>
      <HistoryPlugin />
      <ListPlugin />
      <CheckListPlugin />
      <LinkPlugin validateUrl={safeUrl} />
      <ClickableLinkPlugin newTab />
      <TablePlugin hasHorizontalScroll />
      <HorizontalRulePlugin />
      <TabIndentationPlugin />
      <MarkdownShortcutPlugin transformers={RICH_TEXT_TRANSFORMERS} />
      <ImagePlugin />
      <OnChangePlugin
        ignoreSelectionChange
        onChange={(state) => {
          const json = state.toJSON();
          last.current = JSON.stringify(json);
          onChange?.(json);
        }}
      />
      {autoFocus ? <AutoFocusPlugin /> : null}
      {toolbar && !readOnly ? <FloatingToolbar /> : null}
      {slashMenu && !readOnly ? <SlashMenu onPickImage={pick} /> : null}
      <input ref={file} type="file" accept="image/*" tabIndex={-1} aria-hidden="true" className={S.file} onChange={upload} />
    </div>
  );
}

/** A block-based rich text editor: headings, lists, checklists, quotes, code, images, tables and dividers, bold, italic, underline, strike, code and links. Type `/` for the block menu, select text for the toolbar, drag the handle to reorder, and use Markdown shortcuts. The content is JSON, and Markdown and HTML go in and out. */
export function RichTextEditor({
  value,
  defaultValue,
  defaultMarkdown,
  defaultHTML,
  placeholder = "Write something, or type '/' for blocks",
  label = 'Rich text editor',
  readOnly = false,
  autoFocus = false,
  toolbar = true,
  slashMenu = true,
  dragHandle = true,
  minHeight = 160,
  ...rest
}: RichTextEditorProps) {
  const [config] = useState(() => {
    const json = value ?? defaultValue;
    return {
      namespace: 'pixikit-rich-text',
      nodes: RICH_TEXT_NODES,
      theme,
      editable: !readOnly,
      editorState: json
        ? JSON.stringify(json)
        : defaultMarkdown != null
          ? () => $importMarkdown(defaultMarkdown)
          : defaultHTML != null
            ? (editor: LexicalEditor) => $importHTML(editor, defaultHTML)
            : undefined,
      onError: (error: Error) => {
        throw error;
      },
    };
  });
  return (
    <LexicalComposer initialConfig={config}>
      <Surface
        value={value}
        placeholder={placeholder}
        label={label}
        readOnly={readOnly}
        autoFocus={autoFocus}
        toolbar={toolbar}
        slashMenu={slashMenu}
        dragHandle={dragHandle}
        minHeight={minHeight}
        {...rest}
      />
    </LexicalComposer>
  );
}
