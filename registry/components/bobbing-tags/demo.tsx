import { BobbingTags } from '@/components/pixikit/bobbing-tags';

const TAGS = [
  { label: 'Components', x: 29, y: 27, width: 360, rotate: -3, depth: 1 },
  { label: 'Animations', x: 72, y: 28, width: 290, rotate: 2, depth: 0.6 },
  { label: 'Backgrounds', x: 49, y: 50, width: 390, rotate: 3, depth: 1.3 },
  { label: 'Text Effects', x: 30, y: 77, width: 320, rotate: -2, depth: 0.7 },
  { label: 'Blocks + Templates', x: 71, y: 77, width: 340, rotate: 3, depth: 1.1 },
];

export default function Demo() {
  return (
    <div className="w-full">
      <BobbingTags tags={TAGS} />
    </div>
  );
}
