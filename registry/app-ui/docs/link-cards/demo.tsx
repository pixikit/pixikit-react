'use client';

import { useState, type ReactNode } from 'react';
import { LinkCard, LinkCards, type LinkCardPage } from '@/components/blocks/link-cards';

const icon = (paths: ReactNode) => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {paths}
  </svg>
);

const PAGES: Record<string, LinkCardPage> = {
  '#install': {
    title: 'Installation',
    description: 'Add the package and set up your first project.',
    icon: icon(<path d="M10 3v9M6.5 8.5L10 12l3.5-3.5M4 15.5h12" />),
  },
  '#concepts': {
    title: 'Core concepts',
    description: 'Workspaces, boards and how they connect.',
    icon: icon(<path d="M10 3l6.5 3.5v7L10 17l-6.5-3.5v-7L10 3zM10 10l6.5-3.5M10 10v7M10 10L3.5 6.5" />),
  },
  '#auth': {
    title: 'Authentication',
    description: 'Sign requests with a token and rotate it safely.',
    icon: icon(<path d="M5.5 9V7a4.5 4.5 0 019 0v2M4.5 9h11v7.5h-11V9z" />),
  },
};

export default function Demo() {
  const [last, setLast] = useState('Nothing opened yet');
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-8 p-8">
      <LinkCards
        columns="auto"
        minColumnWidth={260}
        title="Get started"
        description="Everything you need for the first hour."
        pages={PAGES}
      >
        <LinkCard href="#install" onSelect={(href) => setLast(`Opened ${href}`)} />
        <LinkCard href="#concepts" onSelect={(href) => setLast(`Opened ${href}`)} />
        <LinkCard href="#auth" badge="New" onSelect={(href) => setLast(`Opened ${href}`)} />
      </LinkCards>
      <LinkCards columns="auto" minColumnWidth={260} title="Go further" description="Guides and references for larger projects.">
        <LinkCard
          href="#webhooks"
          title="Webhooks"
          description="Get told when a board changes."
          icon={icon(<path d="M7 13a3 3 0 110-6h1M13 7a3 3 0 110 6h-1M7.5 10h5" />)}
          onSelect={(href) => setLast(`Opened ${href}`)}
        />
        <LinkCard
          href="https://example.com/changelog"
          title="Changelog"
          description="What shipped, in release order."
          icon={icon(<path d="M4 5h12M4 10h12M4 15h7" />)}
          external
        />
        <LinkCard
          href="#migrations"
          title="Migrations"
          description="Move data from an older workspace."
          icon={icon(<path d="M4 7h9M10 4l3 3-3 3M16 13H7M10 10l-3 3 3 3" />)}
          disabled
        />
      </LinkCards>
      <p className="m-0 text-sm text-muted-foreground" aria-live="polite">
        {last}
      </p>
    </div>
  );
}
