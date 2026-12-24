import { UsageCalculator } from '@/components/marketing/pricing/usage-calculator';

export default function Demo() {
  return (
    <UsageCalculator
      variant="detailed"
      title="Need more accounts? Build your own"
      description="Pick the accounts and storage you need, and see the FoPost price before you start."
      meters={[
        {
          id: 'accounts',
          label: 'Connected social accounts',
          min: 1,
          max: 10000,
          step: 1,
          defaultValue: 4,
          unit: 'accounts',
          unitOne: 'account',
          averageLabel: 'average per account',
          tiers: [
            { upTo: 4, unitPrice: 0, included: true, label: 'Included in $19/mo' },
            { upTo: 10, unitPrice: 6 },
            { upTo: 100, unitPrice: 3 },
            { upTo: 2000, unitPrice: 1 },
            { upTo: null, unitPrice: 1 },
          ],
        },
        {
          id: 'storage',
          label: 'Media storage',
          min: 0,
          max: 1000,
          step: 1,
          defaultValue: 25,
          unit: 'GB',
          stepper: false,
          tiers: [
            { upTo: 25, unitPrice: 0 },
            { upTo: null, unitPrice: 0.1 },
          ],
        },
      ]}
      currency="USD"
      locale="en-US"
      period="month"
      baseFee={19}
      note="Each price applies only to the accounts inside its range. Prices before tax."
      cta={{ label: 'Start with FoPost', href: '#' }}
      labels={{ total: 'Your monthly price', base: 'Base fee', free: 'Free', each: 'each' }}
      accentColor="#0072f5"
    />
  );
}
