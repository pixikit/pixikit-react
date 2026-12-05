import { GooTabs } from '@/components/pixikit/goo-tabs';

export default function Demo() {
  return (
    <div className="grid min-h-[360px] w-full place-items-center rounded-xl bg-[#120f17] p-8">
      <GooTabs
        initialActiveIndex={0}
        theme="dark"
        color="#f4f4f5"
        size="md"
        frame
        animationTime={600}
        particleCount={15}
        spread={56}
        timeVariance={300}
        gooeyness={0.5}
        wobble={0.5}
        hoverEffect
      />
    </div>
  );
}
