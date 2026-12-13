'use client';

import { useState } from 'react';
import { Menu, type MenuEntry } from '@/components/pixikit/menu';

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
      <path d={d} />
    </svg>
  );
}

export default function Demo() {
  const [pinned, setPinned] = useState(true);
  const [last, setLast] = useState('Nothing chosen yet');

  const items: MenuEntry[] = [
    { type: 'label', label: 'Board' },
    { id: 'rename', label: 'Rename', icon: <Icon d="M10.5 3.5l2 2L6 12l-3 1 1-3z" />, shortcut: 'R', onSelect: () => setLast('Rename') },
    { id: 'duplicate', label: 'Duplicate', icon: <Icon d="M5.5 5.5h7v7h-7zM3.5 10.5v-7h7" />, shortcut: 'Ctrl D', onSelect: () => setLast('Duplicate') },
    { id: 'share', label: 'Share link', icon: <Icon d="M8 10V2.5M5 5l3-3 3 3M3 9v4h10V9" />, onSelect: () => setLast('Share link') },
    {
      id: 'move',
      label: 'Move to',
      icon: <Icon d="M3 8h9M9 5l3 3-3 3" />,
      items: [
        { id: 'inbox', label: 'Inbox', onSelect: () => setLast('Move to Inbox') },
        { id: 'archive', label: 'Archive', onSelect: () => setLast('Move to Archive') },
        { type: 'separator' },
        {
          id: 'projects',
          label: 'Projects',
          items: [
            { id: 'design', label: 'Design', onSelect: () => setLast('Move to Design') },
            { id: 'marketing', label: 'Marketing', onSelect: () => setLast('Move to Marketing') },
            { id: 'research', label: 'Research', disabled: true },
          ],
        },
      ],
    },
    { id: 'pin', label: 'Pin to top', icon: <Icon d="M8 2.5l3 3-1 2 2 2H4l2-2-1-2zM8 9.5v4" />, checked: pinned, onSelect: () => setPinned((v) => !v) },
    { id: 'export', label: 'Export as PDF', icon: <Icon d="M4 2.5h5l3 3v8H4zM9 2.5v3h3" />, disabled: true },
    { type: 'separator' },
    { id: 'delete', label: 'Delete board', icon: <Icon d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.5 8.5h6l.5-8.5" />, shortcut: 'Del', tone: 'danger', onSelect: () => setLast('Delete board') },
  ];

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-4 p-12">
      <Menu
        trigger="Board actions"
        items={items}
        placement="bottom-start"
        offset={6}
        width={232}
        closeOnSelect
        header={
          <div className="grid gap-0.5">
            <p className="m-0 text-sm font-medium text-foreground">Launch plan</p>
            <p className="m-0 text-xs text-muted-foreground">Edited 2 hours ago</p>
          </div>
        }
      />
      <p className="m-0 text-xs text-muted-foreground" aria-live="polite">
        {last}
      </p>
    </div>
  );
}
