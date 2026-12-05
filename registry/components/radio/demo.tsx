'use client';

import { RadioGroup } from '@/components/pixikit/radio';

export default function Demo() {
  return (
    <div className="mx-auto w-full max-w-md p-8">
      <RadioGroup
        legend="How should we notify you?"
        name="notify"
        defaultValue="email"
        orientation="vertical"
        side="start"
        size="md"
        divided
        options={[
          { value: 'email', label: 'Email', description: 'A summary once a day, at 8 in the morning.' },
          { value: 'push', label: 'Push', description: 'Instant alerts on your phone.' },
          { value: 'sms', label: 'Text message', description: 'Only for urgent changes.' },
          { value: 'none', label: 'Do not notify me', description: 'You can still see everything in the app.' },
        ]}
      />
    </div>
  );
}
