'use client';

import { SplitBar } from '@/components/pixikit/split-bar';

export default function Demo() {
  return (
    <div className="mx-auto w-full max-w-xl p-8">
      <SplitBar
        total={2000}
        prefix="$"
        step={10}
        defaultLocked={['rent']}
        defaultValue={{ rent: 800, food: 450, savings: 400, fun: 150 }}
      />
    </div>
  );
}
