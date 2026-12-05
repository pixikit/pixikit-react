import { ArcMarquee } from '@/components/effects/arc-marquee';

export default function Demo() {
  return (
    <div className="flex min-h-[320px] w-full items-center overflow-hidden">
      <ArcMarquee
        marqueeText="BE ✦ CREATIVE ✦ WITH ✦ PIXIKIT ✦"
        shape="arc"
        direction="left"
        speed={2}
        scrollBoost={0}
        curveAmount={400}
        fontSize={96}
        fontWeight={700}
        letterSpacing={0}
        edgeFade={0}
        outline={false}
        interactive
        pauseOnHover={false}
      />
    </div>
  );
}
