import { StaticText } from '@/components/effects/static-text';

export default function Demo() {
  return (
    <div className="flex min-h-[320px] w-full flex-col items-center justify-center gap-1 p-10">
      <StaticText
        fontSize="clamp(2rem, 8vw, 8rem)"
        fontWeight={900}
        colorSplit={0}
        trigger="hover"
        enableHover
        baseIntensity={0.2}
        hoverIntensity={0.5}
        fuzzRange={30}
        sliceSize={1}
        fps={60}
        direction="horizontal"
        transitionDuration={0}
        intro
        introDuration={1400}
        clickEffect={false}
        glitchMode={false}
        glitchInterval={2000}
        glitchDuration={200}
        letterSpacing={0}
      >
        404
      </StaticText>
      <StaticText fontSize="clamp(1.5rem, 4vw, 4rem)" fontWeight={700} baseIntensity={0.2} hoverIntensity={0.5}>
        not found
      </StaticText>
    </div>
  );
}
