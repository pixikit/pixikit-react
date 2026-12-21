import { createElement, type ReactNode } from 'react';
import {
  $applyNodeReplacement,
  $createParagraphNode,
  $getRoot,
  $isDecoratorNode,
  $isElementNode,
  $isParagraphNode,
  $isTextNode,
  DecoratorNode,
  createEditor,
  type DOMConversionMap,
  type DOMExportOutput,
  type EditorConfig,
  type LexicalEditor,
  type LexicalNode,
  type LexicalUpdateJSON,
  type NodeKey,
  type SerializedEditorState,
  type SerializedLexicalNode,
  type Spread,
} from 'lexical';
import { CodeNode } from '@lexical/code';
import { $generateHtmlFromNodes, $generateNodesFromDOM } from '@lexical/html';
import { AutoLinkNode, LinkNode } from '@lexical/link';
import { ListItemNode, ListNode } from '@lexical/list';
import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
  CHECK_LIST,
  TRANSFORMERS,
  type ElementTransformer,
  type Transformer,
} from '@lexical/markdown';
import { $createHorizontalRuleNode, $isHorizontalRuleNode, HorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode';
import { HeadingNode, QuoteNode } from '@lexical/rich-text';
import {
  $createTableCellNode,
  $createTableNode,
  $createTableRowNode,
  $isTableCellNode,
  $isTableNode,
  $isTableRowNode,
  TableCellHeaderStates,
  TableCellNode,
  TableNode,
  TableRowNode,
} from '@lexical/table';

export type RichTextValue = SerializedEditorState;

type SerializedImageNode = Spread<{ src: string; alt: string }, SerializedLexicalNode>;

/** A block that shows one picture. */
export class ImageNode extends DecoratorNode<ReactNode> {
  __src: string;
  __alt: string;

  static getType() {
    return 'image';
  }

  static clone(node: ImageNode) {
    return new ImageNode(node.__src, node.__alt, node.__key);
  }

  static importJSON(serialized: SerializedImageNode) {
    return $createImageNode(serialized.src, serialized.alt).updateFromJSON(serialized);
  }

  static importDOM(): DOMConversionMap | null {
    return {
      img: () => ({
        conversion: (element) => ({ node: $createImageNode(element.getAttribute('src') ?? '', element.getAttribute('alt') ?? '') }),
        priority: 0,
      }),
    };
  }

  constructor(src = '', alt = '', key?: NodeKey) {
    super(key);
    this.__src = src;
    this.__alt = alt;
  }

  updateFromJSON(serialized: LexicalUpdateJSON<SerializedImageNode>) {
    return super.updateFromJSON(serialized).setSource(serialized.src, serialized.alt);
  }

  exportJSON(): SerializedImageNode {
    return { ...super.exportJSON(), src: this.__src, alt: this.__alt };
  }

  exportDOM(): DOMExportOutput {
    const element = document.createElement('img');
    element.setAttribute('src', this.__src);
    element.setAttribute('alt', this.__alt);
    return { element };
  }

  createDOM(_config: EditorConfig) {
    const element = document.createElement('div');
    element.setAttribute('data-slot', 'rich-text-image');
    return element;
  }

  updateDOM() {
    return false;
  }

  isInline() {
    return false;
  }

  getTextContent() {
    return '';
  }

  getSrc() {
    return this.__src;
  }

  getAlt() {
    return this.__alt;
  }

  setSource(src: string, alt: string) {
    const writable = this.getWritable();
    writable.__src = src;
    writable.__alt = alt;
    return writable;
  }

  decorate(): ReactNode {
    return createElement('img', { src: this.__src, alt: this.__alt, draggable: false });
  }
}

export function $createImageNode(src: string, alt = '') {
  return $applyNodeReplacement(new ImageNode(src, alt));
}

export function $isImageNode(node: LexicalNode | null | undefined): node is ImageNode {
  return node instanceof ImageNode;
}

/** Every node type the editor knows. */
export const RICH_TEXT_NODES = [
  HeadingNode,
  QuoteNode,
  ListNode,
  ListItemNode,
  LinkNode,
  AutoLinkNode,
  CodeNode,
  TableNode,
  TableRowNode,
  TableCellNode,
  HorizontalRuleNode,
  ImageNode,
];

const DIVIDER: ElementTransformer = {
  dependencies: [HorizontalRuleNode],
  export: (node) => ($isHorizontalRuleNode(node) ? '---' : null),
  regExp: /^(---|\*\*\*|___)\s?$/,
  replace: (parent, _children, _match, isImport) => {
    const line = $createHorizontalRuleNode();
    if (isImport || parent.getNextSibling() != null) parent.replace(line);
    else parent.insertBefore(line);
    line.selectNext();
  },
  type: 'element',
};

const IMAGE: ElementTransformer = {
  dependencies: [ImageNode],
  export: (node) => ($isImageNode(node) ? `![${node.getAlt()}](${node.getSrc()})` : null),
  regExp: /^!\[([^\]]*)\]\(([^)\s]+)\)\s?$/,
  replace: (parent, _children, match) => {
    parent.replace($createImageNode(match[2] ?? '', match[1] ?? ''));
  },
  type: 'element',
};

const ROW = /^\|(.+)\|\s?$/;
const ROW_DIVIDER = /^(\| ?:?-*:? ?)+\|\s?$/;

const cellsOf = (line: string) => {
  const parts = line.split(/(?<!\\)\|/).slice(1, -1);
  return parts.length ? parts.map((part) => part.trim().replace(/\\n/g, '\n')) : null;
};

const $cell = (text: string, header = false) => {
  const cell = $createTableCellNode(header ? TableCellHeaderStates.ROW : TableCellHeaderStates.NO_STATUS);
  if (text) $convertFromMarkdownString(text, TRANSFORMERS, cell);
  else cell.append($createParagraphNode());
  return cell;
};

const TABLE: ElementTransformer = {
  dependencies: [TableNode, TableRowNode, TableCellNode],
  export: (node) => {
    if (!$isTableNode(node)) return null;
    const lines: string[] = [];
    for (const row of node.getChildren()) {
      if (!$isTableRowNode(row)) continue;
      const cells: string[] = [];
      let header = false;
      for (const cell of row.getChildren()) {
        if (!$isTableCellNode(cell)) continue;
        cells.push($convertToMarkdownString(TRANSFORMERS, cell).replace(/\n/g, '\\n').trim());
        if (cell.getHeaderStyles() === TableCellHeaderStates.ROW) header = true;
      }
      lines.push(`| ${cells.join(' | ')} |`);
      if (header) lines.push(`| ${cells.map(() => '---').join(' | ')} |`);
    }
    return lines.join('\n');
  },
  regExp: ROW,
  replace: (parent, _children, match) => {
    if (ROW_DIVIDER.test(match[0])) {
      const table = parent.getPreviousSibling();
      if (!$isTableNode(table)) return;
      const first = table.getFirstChild();
      if ($isTableRowNode(first)) {
        for (const cell of first.getChildren()) if ($isTableCellNode(cell)) cell.setHeaderStyles(TableCellHeaderStates.ROW, TableCellHeaderStates.ROW);
      }
      parent.remove();
      return;
    }
    const mine = cellsOf(match[0]);
    if (!mine) return;
    const rows = [mine];
    let sibling = parent.getPreviousSibling();
    while (sibling && $isParagraphNode(sibling) && sibling.getChildrenSize() === 1) {
      const child = sibling.getFirstChild();
      if (!$isTextNode(child) || !ROW.test(child.getTextContent())) break;
      const cells = cellsOf(child.getTextContent());
      if (!cells) break;
      rows.unshift(cells);
      const before = sibling.getPreviousSibling();
      sibling.remove();
      sibling = before;
    }
    const width = Math.max(...rows.map((row) => row.length));
    const build = () => {
      const table = $createTableNode();
      for (const cells of rows) {
        const row = $createTableRowNode();
        for (let i = 0; i < width; i++) row.append($cell(cells[i] ?? ''));
        table.append(row);
      }
      return table;
    };
    const before = parent.getPreviousSibling();
    const head = $isTableNode(before) ? before.getFirstChild() : null;
    if ($isTableNode(before) && $isTableRowNode(head) && head.getChildrenSize() === width) {
      before.append(...build().getChildren());
      parent.remove();
    } else {
      parent.replace(build());
    }
  },
  type: 'element',
};

/** The Markdown rules the editor reads and writes. */
export const RICH_TEXT_TRANSFORMERS: Transformer[] = [TABLE, DIVIDER, IMAGE, CHECK_LIST, ...TRANSFORMERS];

const make = () =>
  createEditor({
    namespace: 'pixikit-rich-text',
    nodes: RICH_TEXT_NODES,
    onError: (error) => {
      throw error;
    },
  });

/** Replaces the content with Markdown. Call inside an editor update. */
export function $importMarkdown(markdown: string) {
  $convertFromMarkdownString(markdown, RICH_TEXT_TRANSFORMERS);
}

/** Replaces the content with HTML. Call inside an editor update. */
export function $importHTML(editor: LexicalEditor, html: string) {
  const dom = new DOMParser().parseFromString(html, 'text/html');
  const nodes = $generateNodesFromDOM(editor, dom);
  const root = $getRoot();
  root.clear();
  let run: ReturnType<typeof $createParagraphNode> | null = null;
  for (const node of nodes) {
    const block = ($isElementNode(node) || $isDecoratorNode(node)) && !node.isInline();
    if (block) {
      run = null;
      root.append(node);
    } else {
      run ??= $createParagraphNode();
      if (!run.isAttached()) root.append(run);
      run.append(node);
    }
  }
  if (root.isEmpty()) root.append($createParagraphNode());
}

/** Reads Markdown into the editor's JSON value. */
export function markdownToRichText(markdown: string): RichTextValue {
  const editor = make();
  editor.update(() => $importMarkdown(markdown), { discrete: true });
  return editor.getEditorState().toJSON();
}

/** Writes the editor's JSON value as Markdown. */
export function richTextToMarkdown(value: RichTextValue): string {
  const editor = make();
  editor.setEditorState(editor.parseEditorState(value));
  return editor.read(() => $convertToMarkdownString(RICH_TEXT_TRANSFORMERS));
}

/** Reads HTML into the editor's JSON value. Needs a browser. */
export function htmlToRichText(html: string): RichTextValue {
  const editor = make();
  editor.update(() => $importHTML(editor, html), { discrete: true });
  return editor.getEditorState().toJSON();
}

/** Writes the editor's JSON value as HTML. Needs a browser. */
export function richTextToHTML(value: RichTextValue): string {
  const editor = make();
  editor.setEditorState(editor.parseEditorState(value));
  return editor.read(() => $generateHtmlFromNodes(editor, null));
}
