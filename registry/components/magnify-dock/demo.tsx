import { MagnifyDock } from '@/components/pixikit/magnify-dock';

export default function Demo() {
  return (
    <div className="relative h-[460px] w-full overflow-hidden rounded-xl bg-[#120f17]">
      <MagnifyDock
        position="bottom"
        theme="dark"
        baseItemSize={50}
        magnification={70}
        distance={200}
        panelHeight={68}
        gap={10}
        roundness={0.5}
        springMass={0.1}
        springStiffness={150}
        springDamping={12}
        bounce
        autoHide={false}
        tiles
        showLabels
        showIndicators
        showBadges
        badgeColor="#ff453a"
        accentColor="#0a84ff"
      />
    </div>
  );
}
