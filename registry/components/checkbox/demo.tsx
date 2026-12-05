'use client';

import { Checkbox, CheckboxGroup } from '@/components/pixikit/checkbox';

export default function Demo() {
  return (
    <div className="mx-auto grid w-full max-w-md gap-8 p-8">
      <CheckboxGroup
        legend="Email me about"
        selectAllLabel="All updates"
        defaultValue={['product']}
        divided
        options={[
          { value: 'product', label: 'Product news', description: 'New features and releases.' },
          { value: 'tips', label: 'Tips and guides', description: 'A short note every other week.' },
          { value: 'events', label: 'Events', description: 'Talks and meetups near you.' },
          { value: 'beta', label: 'Beta invites', description: 'Closed for this region.', disabled: true },
        ]}
      />
      <Checkbox
        label="I agree to the terms"
        description="You can change this later."
        descriptionInline={false}
        side="start"
        size="md"
        defaultChecked={false}
        indeterminate={false}
        disabled={false}
      />
    </div>
  );
}
