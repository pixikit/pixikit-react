'use client';

import { useState } from 'react';
import { Progress } from '@/components/pixikit/progress';

const STAGES = ['Ordered', 'Packed', 'Shipped', 'Delivered'];

const BUTTON = 'h-8 w-fit cursor-pointer rounded-md border border-border px-3 text-xs font-medium text-foreground hover:bg-muted';

export default function Demo() {
  const [value, setValue] = useState(25);
  const [step, setStep] = useState(1);
  return (
    <div className="mx-auto grid w-full max-w-xl gap-8 p-8">
      <div className="grid gap-3">
        <Progress label="Uploading photos" value={value} showValue tone="info" size="md" duration={500} />
        <div className="flex gap-2">
          <button type="button" className={BUTTON} onClick={() => setValue((v) => Math.min(100, v + 25))}>
            Advance
          </button>
          <button type="button" className={BUTTON} onClick={() => setValue(0)}>
            Reset
          </button>
        </div>
      </div>
      <Progress label="Preparing your export" size="sm" tone="neutral" />
      <Progress label="Posts scheduled" value={60} valueText="3 of 5 posts" tone="success" />
      <Progress label="Storage used" value={64} showValue color="oklch(0.7 0.14 300)" />
      <div className="grid gap-3">
        <Progress label="Order 4821" value={(step / (STAGES.length - 1)) * 100} stages={STAGES} tone="success" size="lg" duration={600} />
        <button type="button" className={BUTTON} onClick={() => setStep((s) => (s + 1) % STAGES.length)}>
          Next step
        </button>
      </div>
    </div>
  );
}
