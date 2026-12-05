import { FlipLetters } from '@/components/effects/flip-letters';

export default function Demo() {
  return (
    <div className="flex min-h-[360px] w-full items-center justify-center overflow-hidden px-6 py-16">
      <FlipLetters text="Hover Me!" staggerInterval={0.03} blur />
    </div>
  );
}
