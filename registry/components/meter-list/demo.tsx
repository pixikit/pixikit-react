'use client';

import { useState } from 'react';
import { MeterList, type MeterItem } from '@/components/pixikit/meter-list';
import { Avatar } from '@/components/pixikit/avatar';

const country = (name: string) => <Avatar name={name} size={20} shape="rounded" />;

const COUNTRIES: MeterItem[] = [
  { id: 'de', label: 'Germany', leading: country('Germany'), value: 4820, share: 28.4 },
  { id: 'us', label: 'United States', leading: country('United States'), value: 3910, share: 22.9 },
  { id: 'gb', label: 'United Kingdom', leading: country('United Kingdom'), value: 2160, share: 12.7 },
  { id: 'fr', label: 'France', leading: country('France'), value: 1740, share: 10.2 },
  { id: 'nl', label: 'Netherlands', leading: country('Netherlands'), value: 1120, share: 6.6 },
  { id: 'es', label: 'Spain', leading: country('Spain'), value: 980, share: 5.8 },
  { id: 'it', label: 'Italy', leading: country('Italy'), value: 760, share: 4.5 },
  { id: 'pl', label: 'Poland', leading: country('Poland'), value: 540, share: 3.2 },
];

const LANGUAGES: MeterItem[] = [
  { id: 'en', label: 'English', detail: 'en', value: 9120, share: 53.7 },
  { id: 'de', label: 'German', detail: 'de', value: 4210, share: 24.8 },
  { id: 'fr', label: 'French', detail: 'fr', value: 1960, share: 11.5, tone: 'warning' },
  { id: 'es', label: 'Spanish', detail: 'es', value: 1690, share: 9.9, tone: 'danger' },
];

const SOURCES: MeterItem[] = [
  { id: 'search', label: 'A search engine', value: 612 },
  { id: 'friend', label: 'A friend or colleague', value: 408 },
  { id: 'social', label: 'A social post', value: 355 },
  { id: 'ai', label: 'An AI assistant', value: 190 },
];

export default function Demo() {
  const [note, setNote] = useState('');
  return (
    <div className="mx-auto grid w-full max-w-xl gap-8 p-6">
      <section className="grid gap-2">
        <h3 className="m-0 text-sm font-semibold text-foreground">Where users come from</h3>
        <MeterList
          items={COUNTRIES.map((item) => ({ ...item, onSelect: () => setNote(`Opened ${item.label}`) }))}
          limit={5}
          ariaLabel="Users by country"
        />
        <p aria-live="polite" className="m-0 min-h-5 text-xs text-muted-foreground">
          {note}
        </p>
      </section>
      <section className="grid gap-2">
        <h3 className="m-0 text-sm font-semibold text-foreground">Sign-up language</h3>
        <MeterList items={LANGUAGES} tone="info" size="lg" ariaLabel="Sign-ups by language" />
      </section>
      <section className="grid gap-2">
        <h3 className="m-0 text-sm font-semibold text-foreground">How they found us</h3>
        <MeterList items={SOURCES} tone="neutral" size="sm" format={{ notation: 'compact' }} ariaLabel="How people found us" />
      </section>
    </div>
  );
}
