import { FlingLetters } from '@/components/effects/fling-letters';

export default function Demo() {
  return (
    <div className="flex min-h-[360px] w-full items-center justify-center overflow-hidden px-6 py-16">
      <FlingLetters text="Bounce Back." className="text-[54px] font-bold" />
    </div>
  );
}
