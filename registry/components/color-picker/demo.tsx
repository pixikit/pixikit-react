'use client';

import { useState } from 'react';
import { ColorPicker } from '@/components/pixikit/color-picker';

export default function Demo() {
  const [brand, setBrand] = useState('#7c3aed');
  const [overlay, setOverlay] = useState('#0ea5e9cc');
  return (
    <form className="mx-auto grid w-full max-w-md gap-6 p-8" onSubmit={(event) => event.preventDefault()}>
      <ColorPicker label="Brand color" name="brand" value={brand} onChange={setBrand} hint="Used for buttons and links." />
      <ColorPicker label="Overlay" name="overlay" alpha value={overlay} onChange={setOverlay} />
      <ColorPicker label="Accent" size="sm" defaultValue="#22c55e" error="Pick a color with enough contrast." />
      <div className="flex items-center gap-3 text-sm">
        <ColorPicker label="Compact" triggerStyle="button" defaultValue="#f97316" />
        <span className="text-[color:var(--muted-foreground)]">Swatch button</span>
      </div>
    </form>
  );
}
