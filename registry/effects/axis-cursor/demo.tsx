import { AxisCursor } from '@/components/effects/axis-cursor';

export default function Demo() {
  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl border border-border bg-background text-foreground">
      <div className="absolute inset-0 z-20 grid place-content-center justify-items-center gap-4 text-white">
        <h3 data-crosshair-target className="text-4xl font-semibold tracking-tight">
          Measured to the pixel
        </h3>
        <p className="text-sm text-muted-foreground">Move around, then hover the buttons and the heading.</p>
        <div className="mt-2 flex items-center gap-3">
          <button type="button" className="rounded-lg bg-foreground px-4 py-2.5 text-sm font-medium text-background">
            Get started
          </button>
          <button type="button" className="rounded-lg border border-border bg-muted px-4 py-2.5 text-sm font-medium text-foreground">
            Read the docs
          </button>
        </div>
      </div>
      <AxisCursor className="bg-[#0f0e14]" />
    </div>
  );
}
