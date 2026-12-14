import { NameTagCursor } from '@/components/effects/name-tag-cursor';

export default function Demo() {
  return (
    <div className="relative grid h-[360px] w-full place-items-center overflow-hidden rounded-xl border border-border bg-background">
      <div className="text-center select-none">
        <p className="text-xs tracking-[0.3em] text-muted-foreground uppercase">Move your cursor here</p>
        <p className="mt-2 text-5xl font-semibold tracking-tight text-foreground">Hello, Sophie</p>
      </div>
      <NameTagCursor name="Sophie" />
    </div>
  );
}
