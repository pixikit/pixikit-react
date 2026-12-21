'use client';

import { useState } from 'react';
import { Badge } from '@/components/pixikit/badge';

const TONES = ['neutral', 'success', 'info', 'warning', 'danger'] as const;
const VARIANTS = ['soft', 'outline', 'solid'] as const;
const TAGS = ['Design', 'Billing', 'Mobile', 'Onboarding', 'Research'];

export default function Demo() {
  const [tags, setTags] = useState(TAGS);
  return (
    <div className="mx-auto grid w-full max-w-xl gap-6 p-8">
      <div className="grid gap-3">
        {VARIANTS.map((variant) => (
          <div key={variant} className="flex flex-wrap items-center gap-2">
            {TONES.map((tone) => (
              <Badge key={tone} tone={tone} variant={variant} size="md" shape="pill">
                {tone}
              </Badge>
            ))}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="success" dot pulse>
          Live
        </Badge>
        <Badge tone="warning" dot variant="outline" shape="rounded">
          Review
        </Badge>
        <Badge tone="info" size="sm" shape="rounded">
          v2.4
        </Badge>
        <Badge color="#8b5cf6" dot>
          Violet
        </Badge>
      </div>
      <div className="grid gap-3">
        <div className="flex min-h-7 flex-wrap items-center gap-2">
          {tags.map((tag) => (
            <Badge key={tag} variant="outline" removeLabel={`Remove ${tag}`} onRemove={() => setTags((list) => list.filter((item) => item !== tag))}>
              {tag}
            </Badge>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setTags(TAGS)}
          className="h-8 w-fit cursor-pointer rounded-md border border-border px-3 text-xs font-medium text-muted-foreground hover:bg-muted"
        >
          Bring the tags back
        </button>
      </div>
    </div>
  );
}
