import { HatchTail } from '@/components/effects/hatch-tail';

export default function Demo() {
  return (
    <div className="relative grid h-[360px] w-full place-items-center overflow-hidden rounded-xl border border-border bg-background">
      <p className="text-4xl font-semibold tracking-tight text-muted-foreground/30 select-none">MOVE CURSOR</p>
      <HatchTail />
    </div>
  );
}
