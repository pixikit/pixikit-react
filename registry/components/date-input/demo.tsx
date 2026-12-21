'use client';

import { useState } from 'react';
import { DateInput } from '@/components/pixikit/date-input';

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export default function Demo() {
  const [due, setDue] = useState('');
  const [start, setStart] = useState(`${iso(1)}T09:30`);
  return (
    <form className="mx-auto grid w-full max-w-md gap-6 p-8" onSubmit={(event) => event.preventDefault()}>
      <DateInput label="Due date" name="due" value={due} onChange={setDue} min={iso(0)} max={iso(60)} clearable hint="Within the next 60 days." />
      <DateInput label="Kickoff" name="start" mode="datetime" value={start} onChange={setStart} clearable />
      <DateInput label="Reminder" name="reminder" mode="time" defaultValue="08:00" size="sm" />
      <DateInput label="Review" error="Choose a review date." size="sm" />
      <div className="flex items-center gap-3 text-sm">
        <DateInput label="Compact" triggerStyle="button" defaultValue={iso(3)} />
      </div>
    </form>
  );
}
