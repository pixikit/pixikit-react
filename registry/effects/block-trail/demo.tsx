import { BlockTrail } from '@/components/effects/block-trail';

export default function Demo() {
  return <BlockTrail className="h-[360px] rounded-xl bg-[#0f0e14]" gridSize={50} maxAge={500} color="#a855f7" trailColor="#a855f7" />;
}
