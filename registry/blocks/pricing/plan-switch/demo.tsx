import { PlanSwitch } from '@/components/marketing/pricing/plan-switch';

export default function Demo() {
  return (
    <div className="flex min-h-[520px] w-full items-center">
      <div className="w-full">
        <PlanSwitch
          eyebrow="Pricing"
          heading="Simple plans that grow with you"
          lead="Pay monthly, or switch to yearly and pay less each month."
          currency="$"
          monthlyLabel="Monthly"
          yearlyLabel="Yearly"
          saveLabel="Save {percent}%"
          perLabel="per month"
          billedLabel="billed yearly"
          defaultPeriod="monthly"
        />
      </div>
    </div>
  );
}
