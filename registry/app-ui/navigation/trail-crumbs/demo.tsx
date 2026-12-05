'use client';

import { useState } from 'react';
import { TrailCrumbs, type TrailCrumb } from '@/components/blocks/trail-crumbs';

const HomeIcon = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2.5 7.5 8 3l5.5 4.5M4 6.8V13h8V6.8" />
  </svg>
);

const FOLDERS = ['Projects', 'Harbor Notes', 'Design', 'Releases', 'Spring release', 'Assets', 'Icons'];

function build(depth: number): TrailCrumb[] {
  const list: TrailCrumb[] = [{ id: 'home', label: 'Home', href: '#', icon: HomeIcon }];
  FOLDERS.slice(0, depth).forEach((label) => list.push({ id: label.toLowerCase().replace(/\s+/g, '-'), label, href: '#' }));
  const last = list[list.length - 1];
  list[list.length - 1] = { id: last.id, label: last.label, icon: last.icon };
  return list;
}

export default function Demo() {
  const [depth, setDepth] = useState(6);
  const [wide, setWide] = useState(true);
  const items = build(depth);
  const button =
    'h-8 cursor-pointer rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground';
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-5 p-8">
      <div className={wide ? 'w-full' : 'w-64'} style={{ transition: 'width 300ms' }}>
        <TrailCrumbs
          items={items}
          separator="chevron"
          maxVisible={4}
          collapse="auto"
          surface="bar"
          ariaLabel="Folder path"
          onNavigate={(id) => {
            const at = items.findIndex((item) => item.id === id);
            if (at > 0) setDepth(at);
          }}
        />
      </div>
      <p className="m-0 text-sm text-muted-foreground">Click a crumb to go up. The row folds when the path is deep or the box is narrow.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} onClick={() => setDepth((d) => Math.min(FOLDERS.length, d + 1))}>
          Go deeper
        </button>
        <button type="button" className={button} onClick={() => setWide((v) => !v)}>
          {wide ? 'Make it narrow' : 'Make it wide'}
        </button>
      </div>
    </div>
  );
}
