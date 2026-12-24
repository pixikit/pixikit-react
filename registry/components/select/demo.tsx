'use client';

import { useState } from 'react';
import { Select, type SelectOption } from '@/components/pixikit/select';

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
      <path d={d} />
    </svg>
  );
}

const PLANS: SelectOption[] = [
  { value: 'starter', label: 'Starter', description: 'For a single project', icon: <Icon d="M8 2.5l1.8 3.7 4 .6-2.9 2.8.7 4L8 11.7 4.4 13.6l.7-4L2.2 6.8l4-.6z" />, group: 'Personal' },
  { value: 'solo', label: 'Solo', description: 'For freelancers', icon: <Icon d="M8 8a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM3 13.5c.7-2.2 2.6-3.5 5-3.5s4.3 1.3 5 3.5" />, group: 'Personal' },
  { value: 'team', label: 'Team', description: 'Shared workspaces', icon: <Icon d="M2.5 13V6L8 2.5 13.5 6v7zM6.5 13V9h3v4" />, group: 'Business' },
  { value: 'scale', label: 'Scale', description: 'Priority support', icon: <Icon d="M3 12.5l3.5-4 2.500 2L13 4.5M9.5 4.5H13V8" />, group: 'Business' },
  { value: 'legacy', label: 'Legacy', description: 'No longer offered', icon: <Icon d="M4 3.5h8v9H4z" />, group: 'Business', disabled: true },
];

const REGIONS: SelectOption[] = [
  { value: 'north', label: 'Northern Europe' },
  { value: 'central', label: 'Central Europe' },
  { value: 'south', label: 'Southern Europe' },
  { value: 'east', label: 'Eastern Europe' },
];

export default function Demo() {
  const [plan, setPlan] = useState('team');
  return (
    <form className="mx-auto grid w-full max-w-md gap-6 p-8" onSubmit={(event) => event.preventDefault()}>
      <Select label="Plan" name="plan" options={PLANS} value={plan} onValueChange={setPlan} hint="You can change plans at any time." />
      <Select label="Region" name="region" options={REGIONS} placeholder="Choose a region" size="md" />
      <Select label="Region (native)" name="region-native" options={REGIONS} placeholder="Choose a region" native />
      <Select ariaLabel="Region, borderless" options={REGIONS} defaultValue="north" variant="ghost" size="sm" />
      <Select label="Team size" options={REGIONS} error="Choose one to continue." size="sm" />
    </form>
  );
}
