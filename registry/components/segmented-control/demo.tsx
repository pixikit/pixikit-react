import { SegmentedControl } from '@/components/pixikit/segmented-control';

export default function Demo() {
  return (
    <div className="flex items-center justify-center p-12">
      <SegmentedControl
        options={['Personal', 'Team', 'Studio']}
        defaultValue="Personal"
        orientation="row"
        height={45}
        padding={4}
        itemPaddingX={14}
        gap={0}
        radius={14}
        pillRadius={10}
        fontSize={12}
        fontWeight={400}
        duration={0.3}
        easing="ease"
        borderWidth={1}
        ariaLabel="Plan type"
      />
    </div>
  );
}
