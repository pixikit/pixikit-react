'use client';

import { useState, type ReactNode } from 'react';
import { TabBar } from '@/components/pixikit/tab-bar';

const icon = (path: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    {path}
  </svg>
);

const ITEMS = [
  { id: 'home', label: 'Home', icon: icon(<path d="M4 11l8-7 8 7v8a2 2 0 0 1-2 2h-3v-6H9v6H6a2 2 0 0 1-2-2v-8Z" />) },
  {
    id: 'calendar',
    label: 'Calendar',
    icon: icon(
      <>
        <rect x="3" y="5" width="18" height="16" rx="3" />
        <path d="M3 10h18M8 3v4M16 3v4" />
      </>,
    ),
  },
  {
    id: 'inbox',
    label: 'Inbox',
    badge: 3,
    icon: icon(
      <>
        <path d="M3 13l2.5-7.5A2 2 0 0 1 7.4 4h9.2a2 2 0 0 1 1.9 1.5L21 13" />
        <path d="M3 13v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5h-5l-1.5 2h-5L8 13H3Z" />
      </>,
    ),
  },
  { id: 'more', label: 'More', icon: icon(<path d="M5 12h.01M12 12h.01M19 12h.01" />) },
];

const PLUS = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export default function Demo() {
  const [current, setCurrent] = useState('home');
  const [composing, setComposing] = useState(false);
  return (
    <div className="mx-auto flex h-80 w-full max-w-sm flex-col justify-end overflow-hidden rounded-3xl border border-border bg-background">
      <div className="flex-1 p-5 text-sm text-muted-foreground">
        {composing ? 'Composing a FoPost draft' : `FoPost, ${ITEMS.find((item) => item.id === current)?.label}`}
      </div>
      <TabBar
        items={ITEMS}
        current={composing ? '' : current}
        onNavigate={(id) => {
          setComposing(false);
          setCurrent(id);
        }}
        action={{ label: 'Compose', icon: PLUS, active: composing, onClick: () => setComposing((on) => !on) }}
        ariaLabel="FoPost"
      />
    </div>
  );
}
