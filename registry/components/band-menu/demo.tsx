import { BandMenu } from '@/components/pixikit/band-menu';

export default function Demo() {
  return (
    <div className="h-[460px] w-full overflow-hidden rounded-xl">
      <BandMenu
        className="max-h-[460px]"
        speed={60}
        direction="left"
        followCursor={0.4}
        duration={0.5}
        stretch={0.6}
        magnet={0.25}
        bandInset={0}
        carryContent={false}
        bandRadius={0}
        textColor="#ffffff"
        bgColor="#120F17"
        marqueeBgColor="#ffffff"
        marqueeTextColor="#120F17"
        dividers
        dimInactive={false}
        align="center"
        showIndex={false}
        showArrow={false}
        imageShape="pill"
        intro
        ariaLabel="Menu"
      />
    </div>
  );
}
