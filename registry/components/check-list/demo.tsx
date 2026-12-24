import { CheckList, type CheckItem } from '@/components/pixikit/check-list';

const icon = (path: string) => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d={path} />
  </svg>
);

const ACCESS: CheckItem[] = [
  { id: 'balances', label: 'See your balances', description: 'Read only, refreshed every day', state: 'yes' },
  { id: 'history', label: 'Read the last 12 months of activity', state: 'yes' },
  { id: 'send', label: 'Move or send money', description: 'Not possible with this link', state: 'no' },
  { id: 'change', label: 'Change anything in your account', state: 'no' },
];

const SPENDING: CheckItem[] = [
  { id: 'home', label: 'Home and bills', description: 'Rent, power, internet', state: 'neutral', icon: icon('M3 9.5L10 3l7 6.5V17H3z') },
  { id: 'food', label: 'Food and drink', state: 'neutral', icon: icon('M5 3v6a2 2 0 002 2v6M9 3v6M15 3c-2 2-2 6 0 8v6') },
  { id: 'travel', label: 'Travel and fuel', state: 'neutral', icon: icon('M3 11l2-5h10l2 5v4H3zM6 15v2M14 15v2') },
  { id: 'fun', label: 'Fun and gifts', state: 'neutral', icon: icon('M3 8h14v9H3zM10 8v9M3 5h14v3H3zM10 5C8 2 5 3 6 5M10 5c2-3 5-2 4 0') },
];

const PERKS: CheckItem[] = [
  { id: 'a', label: 'Unlimited projects' },
  { id: 'b', label: 'Share with your team' },
  { id: 'c', label: 'Export to any format' },
  { id: 'd', label: 'Priority support' },
  { id: 'e', label: 'Custom domains' },
  { id: 'f', label: 'Audit log', state: 'no' },
];

export default function Demo() {
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-8 p-6">
      <section className="grid gap-3">
        <h3 className="m-0 text-sm font-semibold text-foreground">What this link can and cannot do</h3>
        <CheckList items={ACCESS} ariaLabel="What this link can and cannot do" />
      </section>
      <section className="grid gap-3">
        <h3 className="m-0 text-sm font-semibold text-foreground">How you spend</h3>
        <CheckList items={SPENDING} columns={2} ariaLabel="How you spend" />
      </section>
      <section className="grid gap-3">
        <h3 className="m-0 text-sm font-semibold text-foreground">Included</h3>
        <CheckList items={PERKS} columns={3} size="sm" ariaLabel="Included in the plan" />
      </section>
    </div>
  );
}
