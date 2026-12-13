import { QuietRings } from '@/components/effects/quiet-rings';

export default function Demo() {
  return (
    <QuietRings height={420} className="rounded-xl">
      <div className="grid h-full place-items-center p-6 text-center">
        <div>
          <h3 className="text-3xl font-semibold tracking-tight">Stillwater</h3>
          <p className="mt-2 text-sm opacity-70">Rings that follow your pointer.</p>
        </div>
      </div>
    </QuietRings>
  );
}
