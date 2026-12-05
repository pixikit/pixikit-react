import { PopMenu } from '@/components/pixikit/pop-menu';

export default function Demo() {
  return (
    <div className="relative h-[460px] w-full overflow-hidden rounded-xl bg-[#120f17]">
      <PopMenu
        menuAriaLabel="Toggle menu"
        menuBg="#ffffff"
        menuContentColor="#111111"
        useFixedPosition={false}
        animationEase="back.out(1.5)"
        animationDuration={0.5}
        staggerDelay={0.12}
      />
    </div>
  );
}
