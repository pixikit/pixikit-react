'use client';

import { useState } from 'react';
import { ChoiceCards } from '@/components/blocks/choice-cards';

const Swatch = ({ color }: { color: string }) => <span aria-hidden="true" className="block size-10 rounded-lg" style={{ background: color }} />;

export default function Demo() {
  const [topics, setTopics] = useState<string[]>(['saving']);
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-8 p-8">
      <ChoiceCards
        legend="Choose a plan"
        name="plan"
        defaultValue="team"
        layout="grid"
        columns={3}
        indicator="check"
        duration={380}
        easing="spring"
        options={[
          { value: 'starter', label: 'Starter', description: 'For one person and a first project.', note: '$9 a month' },
          { value: 'team', label: 'Team', description: 'Shared projects and roles for up to ten.', note: '$29 a month' },
          { value: 'studio', label: 'Studio', description: 'Unlimited members and priority help.', note: '$79 a month' },
          { value: 'campus', label: 'Campus', description: 'For schools. Opens with a verified domain.', note: 'Free', disabled: true },
        ]}
      />
      <ChoiceCards
        legend="What do you want to work on?"
        name="topics"
        multiple
        values={topics}
        onValuesChange={setTopics}
        layout="grid"
        columns={2}
        options={[
          { value: 'saving', label: 'Saving', description: 'Put money aside each month.', leading: <Swatch color="oklch(0.7 0.14 160)" /> },
          { value: 'debt', label: 'Paying off debt', description: 'Clear what you owe.', leading: <Swatch color="oklch(0.66 0.18 25)" /> },
          { value: 'budget', label: 'Budgeting', description: 'Know where it goes.', leading: <Swatch color="oklch(0.65 0.16 255)" />, children: 'Tracks every category' },
          { value: 'invest', label: 'Investing', description: 'Grow it over time.', leading: <Swatch color="oklch(0.75 0.15 80)" /> },
        ]}
      />
      <ChoiceCards
        legend="Pick a colour"
        name="colour"
        defaultValue="sea"
        layout="grid"
        columns={3}
        indicator="none"
        options={[
          { value: 'sea', label: 'Sea', showLabel: false, leading: <Swatch color="oklch(0.65 0.14 230)" /> },
          { value: 'moss', label: 'Moss', showLabel: false, leading: <Swatch color="oklch(0.62 0.12 150)" /> },
          { value: 'clay', label: 'Clay', showLabel: false, leading: <Swatch color="oklch(0.62 0.12 45)" /> },
        ]}
      />
    </div>
  );
}
