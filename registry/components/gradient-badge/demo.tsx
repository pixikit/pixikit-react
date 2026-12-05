import { GradientBadge } from '@/components/pixikit/gradient-badge';

export default function Demo() {
  return (
    <div className="flex items-center justify-center gap-3 p-12 text-base">
      <span>Workspaces</span>
      <GradientBadge
        label="New"
        colors={['#ff4fa3', '#ff9a3c', '#ffe14a', '#5be0a0', '#4fb8ff', '#b06bff']}
        speed={2}
        angle={100}
        spread={90}
        motion="drift"
        blobSize={43}
        blobBlur={6}
        tilt={0}
        height={16}
        paddingX={8}
        radius={6}
        fontSize={10}
        fontWeight={600}
        textCase="capitalize"
        textColor="#ffffff"
      />
    </div>
  );
}
