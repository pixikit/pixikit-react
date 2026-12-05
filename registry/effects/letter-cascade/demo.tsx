import { LetterCascade } from '@/components/effects/letter-cascade';

export default function Demo() {
  return (
    <div className="flex min-h-[320px] w-full items-center justify-center p-10">
      <LetterCascade
        text="Hello, you!"
        tag="p"
        effect="rise"
        splitType="chars"
        trigger="view"
        loop={false}
        loopDelay={1.5}
        hoverEffect="lift"
        delay={50}
        duration={1.25}
        staggerFrom="start"
        mask={false}
        rootMargin="0px"
        textAlign="center"
        className="text-7xl font-bold tracking-tight"
      />
    </div>
  );
}
