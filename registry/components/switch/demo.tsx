'use client';

import { useState } from 'react';
import { Switch } from '@/components/pixikit/switch';

export default function Demo() {
  const [saved, setSaved] = useState(true);
  const [saving, setSaving] = useState(false);

  const save = (next: boolean) => {
    setSaved(next);
    setSaving(true);
    setTimeout(() => setSaving(false), 1000);
  };

  return (
    <div className="mx-auto grid w-full max-w-md gap-6 p-8">
      <Switch label="Airplane mode" description="Turns off Wi-Fi and Bluetooth." side="start" size="md" defaultChecked={false} />
      <Switch label="Dark appearance" icons size="lg" side="start" defaultChecked />
      <Switch
        label="Share activity"
        description="Saves to your account. This takes a second."
        checked={saved}
        pending={saving}
        onCheckedChange={save}
        size="md"
        side="end"
      />
    </div>
  );
}
