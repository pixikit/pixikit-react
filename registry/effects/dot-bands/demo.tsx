import { DotBands } from '@/components/effects/dot-bands';

export default function Demo() {
  return (
    <section className="relative grid h-[420px] w-full place-items-center overflow-hidden rounded-xl bg-background">
      <DotBands
        direction="both"
        sides="both"
        bands={3}
        bandWidth={7}
        dotSize={4}
        gap={4}
        shape="circle"
        color="var(--primary)"
        density={0.7}
        twinkle={6}
        pointer
        pointerRadius={120}
        seed={1}
      />
      <h2 className="relative text-center text-3xl font-semibold tracking-tight text-foreground">
        Quiet bands, loud content
      </h2>
    </section>
  );
}
