import { SoftReveal } from '@/components/effects/soft-reveal';

export default function Demo() {
  return (
    <div className="grid w-full place-items-center p-6">
      <SoftReveal effect="mist" duration={1.8} className="text-center text-4xl font-semibold tracking-tight">
        Slow light over the bay
      </SoftReveal>
    </div>
  );
}
