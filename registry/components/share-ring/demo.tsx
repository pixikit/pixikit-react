import { ShareRing } from '@/components/pixikit/share-ring';

export default function Demo() {
  return (
    <div className="flex w-full justify-center px-6 py-12">
      <ShareRing
        label="FoPost reach by platform"
        totalLabel="Total reach"
        labels={['Instagram', 'TikTok', 'LinkedIn', 'X']}
        values={[4820, 3910, 2140, 1260]}
      />
    </div>
  );
}
