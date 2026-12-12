import { TrendLine } from '@/components/pixikit/trend-line';

export default function Demo() {
  return (
    <div className="w-full max-w-3xl">
      <TrendLine
        height={320}
        gridLines="horizontal"
        gridStyle="dashed"
        gradientFade
        dotHoverGlow
        calculatePercentageDifference
        data={[
          { label: 'Mon', value: 120 },
          { label: 'Tue', value: 96 },
          { label: 'Wed', value: 188 },
          { label: 'Thu', value: 164 },
          { label: 'Fri', value: 236 },
          { label: 'Sat', value: 214 },
          { label: 'Sun', value: 292 },
        ]}
      />
    </div>
  );
}
