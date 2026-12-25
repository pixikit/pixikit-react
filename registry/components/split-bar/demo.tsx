'use client';

import { SplitBar } from '@/components/pixikit/split-bar';

export default function Demo() {
  return (
    <div className="mx-auto grid w-full max-w-xl gap-10 p-8">
      <SplitBar
        total={2000}
        prefix="$"
        step={10}
        defaultLocked={['rent']}
        defaultValue={{ rent: 800, food: 450, savings: 400, fun: 150 }}
      />
      <SplitBar
        readOnly
        total={2000}
        formatValue={(value) => `$${value}`}
        parts={[
          { id: 'needs', label: 'Needs', color: '#6366f1', description: 'Rent, food and bills', help: 'What you must pay every month.' },
          { id: 'wants', label: 'Wants', color: '#f59e0b', description: 'Fun and travel', help: 'What you like, and could skip.' },
          { id: 'saved', label: 'Saved', color: '#10b981', description: 'Goals and a buffer', help: 'What you keep for later.' },
        ]}
        defaultValue={{ needs: 1000, wants: 600, saved: 400 }}
      />
    </div>
  );
}
