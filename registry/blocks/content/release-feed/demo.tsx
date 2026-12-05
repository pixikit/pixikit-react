import { ReleaseFeed } from '@/components/marketing/content/release-feed';

export default function Demo() {
  return (
    <ReleaseFeed
      heading="What is new"
      lead="Every release, newest first."
      allLabel="All"
      countLabel="Entries: {n}"
      collapseAfter={3}
      moreLabel="Show more"
      lessLabel="Show less"
      emptyText="No entry of this kind"
    />
  );
}
