import { DuskStrands } from '@/components/effects/dusk-strands';

export default function Demo() {
  return (
    <div className="relative h-[420px] w-full overflow-hidden rounded-xl">
      <DuskStrands className="absolute inset-0 size-full">
        <div className="grid h-full place-items-center p-6 text-center">
          <div>
            <h3 className="text-3xl font-semibold tracking-tight text-foreground">Twilight Hour</h3>
            <p className="mt-2 text-sm text-muted-foreground">Strands of light at the end of the day.</p>
          </div>
        </div>
      </DuskStrands>
    </div>
  );
}
