'use client';

import { useMemo } from 'react';
import { RichTextEditor, markdownToRichText, type RichTextValue } from '@/components/pixikit/rich-text-editor';

const art = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 200"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dbeafe"/><stop offset="1" stop-color="#e0e7ff"/></linearGradient></defs><rect width="640" height="200" fill="url(#g)"/><text x="40" y="100" font-family="Inter,Arial,sans-serif" font-size="34" font-weight="700" fill="#0f172a">FoPost</text><text x="40" y="136" font-family="Inter,Arial,sans-serif" font-size="18" fill="#334155">Plan every post in one calendar</text></svg>`;
const banner = `data:image/svg+xml;utf8,${encodeURIComponent(art).replace(/\(/g, '%28').replace(/\)/g, '%29')}`;

const notes = `# Launch week

A short plan for the **first week**, with *notes*, ~~old ideas~~, \`inline code\`, a [link](https://fopost.com) and underlined words.

## Tasks

- [x] Draft the announcement
- [ ] Schedule a post for every channel
- [ ] Review the results on Friday

### Order of channels

1. Instagram
2. LinkedIn
3. X

- Keep each post short
- Add one picture per post

> Keep the plan short enough to read in a minute.

\`\`\`
const days = ['Mon', 'Tue', 'Wed'];
\`\`\`

| Day | Channel | Status |
| --- | --- | --- |
| Mon | Instagram | Ready |
| Tue | LinkedIn | Draft |
| Wed | X | Idea |

---

![Banner](${banner})

Type / for more blocks, or select text for the toolbar.`;

const underline = (node: unknown): unknown => {
  if (!node || typeof node !== 'object') return node;
  const item = node as { type?: string; text?: string; format?: number; children?: unknown[] };
  if (item.children) return { ...item, children: item.children.flatMap((child) => underline(child)) };
  if (item.type === 'text' && item.text?.includes('underlined')) {
    const [before = '', after = ''] = item.text.split('underlined');
    return [
      { ...item, text: before },
      { ...item, text: 'underlined', format: (item.format ?? 0) | 8 },
      { ...item, text: after },
    ];
  }
  return item;
};

export default function Demo() {
  const value = useMemo(() => {
    const json = markdownToRichText(notes);
    return { root: underline(json.root) } as unknown as RichTextValue;
  }, []);
  return (
    <div className="w-full max-w-2xl">
      <RichTextEditor defaultValue={value} minHeight={320} />
    </div>
  );
}
