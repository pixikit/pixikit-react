'use client';

import { useState } from 'react';
import { Button } from '@/components/pixikit/button';

const PLUS = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M12 5v14M5 12h14" />
  </svg>
);

const ARROW = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export default function Demo() {
  const [loading, setLoading] = useState(false);
  const save = () => {
    setLoading(true);
    window.setTimeout(() => setLoading(false), 1800);
  };
  return (
    <div className="mx-auto grid w-full max-w-xl gap-6 p-8">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="solid">Solid</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="soft">Soft</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="danger">Delete</Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button background="linear-gradient(135deg, oklch(0.62 0.2 290), oklch(0.62 0.18 340))" color="white">
          Gradient
        </Button>
        <Button background="linear-gradient(135deg, oklch(0.62 0.2 290), oklch(0.62 0.18 340))" color="white" disabled>
          Disabled
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button size="xs">Extra small</Button>
        <Button size="sm">Small</Button>
        <Button size="md">Medium</Button>
        <Button size="lg">Large</Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button leading={PLUS} loading={loading} onClick={save}>
          {loading ? 'Saving' : 'Save draft'}
        </Button>
        <Button variant="outline" trailing={ARROW} loading={loading} onClick={save}>
          Continue
        </Button>
        <Button variant="soft" shape="pill" onClick={save} loading={loading}>
          Publish
        </Button>
        <Button variant="outline" shape="square" aria-label="Add item" leading={PLUS} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button href="https://fopost.com/docs" target="_blank" rel="noreferrer" variant="outline" trailing={ARROW}>
          Read the docs
        </Button>
        <Button href="https://fopost.com/dashboard" variant="ghost" disabled>
          Disabled link
        </Button>
      </div>
      <Button variant="solid" size="lg" fullWidth loading={loading} onClick={save}>
        Start the trial
      </Button>
    </div>
  );
}
