'use client';

import { CopyButton } from '@/components/pixikit/copy-button';

export default function Demo() {
  return (
    <div className="mx-auto grid w-full max-w-md grid-cols-[minmax(0,1fr)] gap-6 p-8">
      <div className="flex items-center gap-2 rounded-xl border border-solid border-[var(--border)] bg-[var(--card)] p-2 pl-4">
        <code className="min-w-0 flex-1 truncate text-sm text-[color:var(--foreground)]">https://larkfield.example/invite/9fk2-ma71</code>
        <CopyButton value="https://larkfield.example/invite/9fk2-ma71" label="Copy invite link" />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <CopyButton value="LARK-2048-WREN" showLabel />
        <CopyButton value="LARK-2048-WREN" variant="soft" showLabel size="sm" />
        <CopyButton value="LARK-2048-WREN" variant="solid" showLabel label="Copy code" copiedLabel="Code copied" />
        <CopyButton value="LARK-2048-WREN" variant="ghost" size="xs" />
        <CopyButton value="LARK-2048-WREN" variant="outline" size="lg" />
      </div>
    </div>
  );
}
