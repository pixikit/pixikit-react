import { ScrambleHover } from '@/components/effects/scramble-hover';

export default function Demo() {
  return (
    <div className="flex min-h-[320px] w-full items-center justify-center p-10">
      <ScrambleHover
        effect="scramble"
        radius={100}
        strength={1}
        trail={0.6}
        duration={1.2}
        speed={0.5}
        clickBurst
        scrambleChars=".:"
        intro
        className="max-w-[560px] text-[32px] font-bold leading-normal"
      >
        Once you hover over me, you will see the effect in action! You can customize the radius, duration, and speed of the scramble effect.
      </ScrambleHover>
    </div>
  );
}
