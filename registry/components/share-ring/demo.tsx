import { ShareRing } from '@/components/pixikit/share-ring';

export default function Demo() {
  return (
    <div className="flex w-full flex-wrap items-center justify-center gap-10 px-6 py-12">
      <ShareRing
        label="FoPost reach by platform"
        totalLabel="Total reach"
        labels={['Instagram', 'TikTok', 'LinkedIn', 'X']}
        values={[4820, 3910, 2140, 1260]}
        descriptions={['Posts and reels', 'Short videos', 'Articles', 'Threads']}
      />
      <div className="w-40">
        <ShareRing
          label="Goal progress"
          labels={['Saved', 'Left']}
          values={[62, 38]}
          colors={['var(--primary)', 'var(--muted)']}
          showLegend={false}
          gap={0}
          explode={0}
          thickness={26}
          size={160}
        >
          <span className="text-xl font-semibold tabular-nums text-foreground">62%</span>
        </ShareRing>
      </div>
    </div>
  );
}
