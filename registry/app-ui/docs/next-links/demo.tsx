'use client';

import { useState } from 'react';
import { NextLinks } from '@/components/blocks/next-links';

export default function Demo() {
  const [last, setLast] = useState('Nothing opened yet');
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-6 p-8">
      <p className="m-0 text-sm text-muted-foreground" aria-live="polite">
        {last}
      </p>
      <NextLinks
        relatedTitle="Related"
        defaultRelatedOpen
        related={[
          { href: '#tokens', title: 'Access tokens', description: 'Create, scope and rotate tokens.' },
          { href: '#limits', title: 'Rate limits', description: 'How many requests a workspace can send.' },
          { href: '#errors', title: 'Error codes', description: 'What each status and code means.' },
          { href: '#idempotency', title: 'Safe retries' },
        ]}
        prev={{ href: '#overview', section: 'Getting started', title: 'Overview' }}
        next={{ href: '#webhooks', section: 'Guides', title: 'Receiving webhooks' }}
        edited={{ label: 'March 4, 2026', href: '#edit' }}
        onNavigate={(href) => setLast(`Opened ${href}`)}
      />
    </div>
  );
}
