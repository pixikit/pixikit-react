import { ComparisonTable } from '@/components/pixikit/comparison-table';

export default function Demo() {
  return (
    <div className="w-full p-8">
      <ComparisonTable
        columns={['Free', 'Pro', 'Team']}
        featuresLabel="Features"
        width={1200}
        rowHeight={55}
        valueColumnWidth={117}
        cellPaddingX={20}
        radius={20}
        groupGap={20}
        fontSize={15}
        yesColor="#22c55e"
        noColor="#ef4444"
        iconSize={24}
        iconStyle="boxed"
        headerDots
        dotSize={3}
        titleLines
        highlightColumn={-1}
      />
    </div>
  );
}
