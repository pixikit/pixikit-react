import { ChoiceCards } from '@/components/blocks/choice-cards';

export default function Demo() {
  return (
    <div className="mx-auto w-full max-w-2xl p-8">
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
    </div>
  );
}
