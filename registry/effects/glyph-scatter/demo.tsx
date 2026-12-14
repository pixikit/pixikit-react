'use client';

import { useState } from 'react';
import { GlyphScatter } from '@/components/effects/glyph-scatter';

const ACCENTS = ['#f59e0b', '#34d399', '#38bdf8', '#f472b6'];

export default function Demo() {
  const [seed, setSeed] = useState(1);
  return (
    <GlyphScatter seed={seed} accent={ACCENTS[seed % ACCENTS.length]} className="h-[420px] rounded-xl border border-solid border-[var(--border)]">
      <button
        type="button"
        onClick={() => setSeed((value) => value + 1)}
        className="cursor-pointer rounded-lg border border-solid border-white/15 bg-[#18181b] px-6 py-4 text-sm font-medium text-zinc-100 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
      >
        Rescatter
      </button>
    </GlyphScatter>
  );
}
