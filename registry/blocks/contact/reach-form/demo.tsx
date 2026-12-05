'use client';

import { ReachForm } from '@/components/marketing/contact/reach-form';

export default function Demo() {
  return (
    <div className="flex min-h-[520px] w-full items-center">
      <div className="w-full">
        <ReachForm
          eyebrow="Contact"
          heading="Tell us what you need"
          lead="Choose a route that fits, or send a note using the form."
          topics={['General', 'Sales', 'Support', 'Press']}
          maxLength={600}
          side="right"
          onSubmit={() => new Promise<void>((resolve) => setTimeout(resolve, 1200))}
        />
      </div>
    </div>
  );
}
