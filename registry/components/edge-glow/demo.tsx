import { EdgeGlow } from '@/components/pixikit/edge-glow';

export default function Demo() {
  return (
    <div className="grid min-h-[480px] place-items-center p-10">
      <EdgeGlow colors={['#c084fc', '#f472b6', '#38bdf8']} />
    </div>
  );
}
