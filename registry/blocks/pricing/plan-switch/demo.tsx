import { PlanSwitch } from '@/components/marketing/pricing/plan-switch';

export default function Demo() {
  return (
    <div className="flex min-h-[520px] w-full items-center">
      <div className="w-full">
        <PlanSwitch
          eyebrow="Pricing"
          heading="FoPost plans for every team"
          lead="Pay monthly, or pay for ten months and get twelve."
          plans={[
            {
              name: 'Creator',
              text: 'For one person posting to a handful of networks.',
              monthly: 31,
              yearly: 25.83,
              features: ['6 connected accounts', 'Every feature included'],
              action: { label: 'Start Creator', href: '#' },
            },
            {
              name: 'Business',
              text: 'For small businesses running a few brands.',
              monthly: 55,
              yearly: 45.83,
              features: ['10 connected accounts', 'Every feature included'],
              action: { label: 'Start Business', href: '#' },
            },
            {
              name: 'Agency',
              text: 'For teams managing many accounts.',
              prefix: 'from',
              monthly: 100,
              yearly: 83.33,
              features: ['25 connected accounts, more any time', 'Every feature included'],
              action: { label: 'Start Agency', href: '#' },
              featured: true,
              badge: 'Most popular',
            },
          ]}
          currency="$"
          monthlyLabel="Monthly"
          yearlyLabel="Yearly"
          saveLabel="Save {percent}%"
          perLabel="per month"
          billedLabel="billed yearly"
          variant="raised"
          defaultPeriod="monthly"
        />
      </div>
    </div>
  );
}
