import { MoteWhirlpool } from '@/components/effects/mote-whirlpool';

export default function Demo() {
  return (
    <div className="relative h-[420px] w-full overflow-hidden rounded-xl border bg-background">
      <MoteWhirlpool className="absolute inset-0 size-full" />
    </div>
  );
}
