import { LiveCursors } from '@/components/effects/live-cursors';

export default function Demo() {
  return (
    <LiveCursors
      names={['Maya Chen', 'Leo Park', 'Ines Duarte']}
      colors={['#f97066', '#2e90fa', '#12b76a', '#9e77ed']}
      speed={1}
      range={90}
      cursorSize={22}
      showNames
      heading="Design together, in one file"
      description="Everyone on the team works on the same canvas at the same time."
      width={720}
      height={320}
    />
  );
}
