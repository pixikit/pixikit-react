import { FaceGrid } from '@/components/marketing/company/face-grid';

export default function Demo() {
  return (
    <FaceGrid
      eyebrow="The team"
      heading="The people behind the product"
      lead="A small group that likes making things simple. Hover a card to learn more."
      filter
      allLabel="Everyone"
      columns={4}
      shape="portrait"
    />
  );
}
