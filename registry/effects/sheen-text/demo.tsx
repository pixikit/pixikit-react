import { SheenText } from '@/components/effects/sheen-text';

export default function Demo() {
  return (
    <div className="flex min-h-[320px] w-full items-center justify-center p-10">
      <SheenText
        text="Shiny Text Effect"
        color="var(--muted-foreground)"
        shineColor="var(--foreground)"
        speed={2}
        delay={0}
        angle={120}
        shineWidth={40}
        softness={0.8}
        bands={1}
        glow={0}
        direction="left"
        easing="smooth"
        trigger="loop"
        yoyo={false}
        followPointer={false}
        pauseOnHover={false}
        disabled={false}
        className="text-4xl font-medium"
      />
    </div>
  );
}
