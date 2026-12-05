import { LinkGrid } from '@/components/marketing/integrations/link-grid';

export default function Demo() {
  return (
    <LinkGrid
      heading="Works with the tools you already use"
      lead="Pick a group or search, then connect what you need."
      allLabel="All"
      searchPlaceholder="Search integrations"
      emptyText="No integration matches"
      connectLabel="Connect"
      connectedLabel="Connected"
      countLabel="{n} integrations"
      searchable
      columns={3}
    />
  );
}
