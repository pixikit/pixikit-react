'use client';

import { useState } from 'react';
import { Button } from '@/components/pixikit/button';
import { Command, CommandDialog, type CommandGroup } from '@/components/pixikit/command';

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
      <path d={d} />
    </svg>
  );
}

export default function Demo() {
  const [last, setLast] = useState('Nothing chosen yet');
  const [open, setOpen] = useState(false);
  const run = (name: string) => () => setLast(name);

  const groups: CommandGroup[] = [
    {
      label: 'Projects',
      items: [
        { id: 'new', label: 'New project', description: 'Start from a blank canvas', icon: <Icon d="M8 3v10M3 8h10" />, shortcut: 'mod+N', keywords: ['create', 'add'], onSelect: run('New project') },
        { id: 'open', label: 'Open recent', icon: <Icon d="M2.5 4.5h4l1.5 1.5h5.5v6.5h-11z" />, shortcut: 'mod+O', onSelect: run('Open recent') },
        { id: 'archive', label: 'Archive project', icon: <Icon d="M2.5 4h11v2.5h-11zM3.5 6.5v6h9v-6" />, disabled: true, onSelect: run('Archive project') },
      ],
    },
    {
      label: 'Team',
      items: [
        { id: 'invite', label: 'Invite a teammate', description: 'Send an invite link', icon: <Icon d="M8 8a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM3 13.5c.7-2.2 2.6-3.5 5-3.5s4.3 1.3 5 3.5" />, keywords: ['people', 'member'], onSelect: run('Invite a teammate') },
        { id: 'roles', label: 'Manage roles', icon: <Icon d="M8 2.5l5 2v3.5c0 2.8-2 4.7-5 5.5-3-.8-5-2.7-5-5.5V4.5z" />, onSelect: run('Manage roles') },
      ],
    },
    {
      items: [{ id: 'theme', label: 'Switch theme', icon: <Icon d="M13 9.5A5.5 5.5 0 016.5 3a5.5 5.5 0 106.5 6.5z" />, shortcut: 'mod+shift+L', onSelect: run('Switch theme') }],
    },
  ];

  return (
    <div className="mx-auto grid w-full max-w-lg gap-6 p-8">
      <Command groups={groups} placeholder="Search commands" />
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={() => setOpen(true)}>
          Open the palette
        </Button>
        <p className="m-0 text-xs text-muted-foreground" aria-live="polite">
          {last}
        </p>
      </div>
      <CommandDialog open={open} onOpenChange={setOpen} hotkey="mod+j" groups={groups} />
    </div>
  );
}
