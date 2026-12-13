'use client';

import { useState } from 'react';
import { Calendar, type DateRange } from '@/components/pixikit/calendar';

export default function Demo() {
  const [day, setDay] = useState<Date | undefined>();
  const [span, setSpan] = useState<DateRange>({});
  const today = new Date();
  const noPast = { before: new Date(today.getFullYear(), today.getMonth(), today.getDate()) };

  return (
    <div className="mx-auto grid w-full max-w-3xl justify-items-center gap-10 p-6">
      <Calendar mode="single" selected={day} onSelect={(value) => setDay(value as Date)} disabled={noPast} />
      <Calendar mode="range" numberOfMonths={2} selected={span} onSelect={(value) => setSpan(value as DateRange)} disabled={(date) => date.getDay() === 0} />
    </div>
  );
}
