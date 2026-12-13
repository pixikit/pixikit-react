'use client';

import { useState } from 'react';
import { Collapsible } from '@/components/pixikit/collapsible';

export default function Demo() {
  const [open, setOpen] = useState(true);
  return (
    <div className="mx-auto grid w-full max-w-md grid-cols-[minmax(0,1fr)] gap-4 p-8">
      <div className="rounded-xl border border-solid border-[var(--border)] bg-[var(--card)] p-1">
        <Collapsible trigger="What is included in the studio plan?" open={open} onOpenChange={setOpen}>
          Unlimited boards, shared libraries for the whole team, version history for ninety days and priority support during working hours.
        </Collapsible>
      </div>
      <div className="rounded-xl border border-solid border-[var(--border)] bg-[var(--card)] p-1">
        <Collapsible trigger="Can I invite guests?" defaultOpen={false} keepMounted>
          Yes. Guests can view and comment on any board you share with them, and they never count toward your seats.
        </Collapsible>
      </div>
      <div className="rounded-xl border border-solid border-[var(--border)] bg-[var(--card)] p-1">
        <Collapsible trigger="Advanced export settings" disabled chevron={false}>
          Not available on this plan.
        </Collapsible>
      </div>
    </div>
  );
}
