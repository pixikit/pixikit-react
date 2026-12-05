import { SignalGlitch } from '@/components/effects/signal-glitch';

export default function Demo() {
  return (
    <div className="flex min-h-[320px] w-full items-center justify-center overflow-hidden p-10">
      <SignalGlitch
        mode="slices"
        trigger="always"
        speed={1}
        intensity={0.5}
        burstDuration={0.6}
        flicker={false}
        offset={10}
        skew={0}
        enableShadows
        shadowColors={['#ff0000', '#00ffff']}
        fontSize={0}
        fontWeight={900}
        enableOnHover={false}
      >
        PixiKit
      </SignalGlitch>
    </div>
  );
}
