import { LogoGrid } from '@/components/pixikit/logo-grid';

export default function Demo() {
  return (
    <div className="w-full p-8">
      <LogoGrid
        heading="Made for the tools you use"
        columns={4}
        minCellWidth={140}
        width={938}
        logoSize={73}
        hoverScale={1.15}
        tilt={19}
        depth={50}
        perspective={600}
        glow
        glowOpacity={1}
        blurIn
        duration={0.3}
        dividers
        labelSize={16}
        labelPadding={15}
        showLabels
      />
    </div>
  );
}
