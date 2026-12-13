'use client';

import { Chart } from '@/components/pixikit/chart';

const MONTHS = [
  { month: 'Jan', orders: 320, returns: 24, samples: 80 },
  { month: 'Feb', orders: 410, returns: 31, samples: 96 },
  { month: 'Mar', orders: 380, returns: 22, samples: 120 },
  { month: 'Apr', orders: 520, returns: 40, samples: 110 },
  { month: 'May', orders: 610, returns: 38, samples: 150 },
  { month: 'Jun', orders: 570, returns: 45, samples: 170 },
];

const SERIES = [
  { key: 'orders', label: 'Orders' },
  { key: 'returns', label: 'Returns' },
  { key: 'samples', label: 'Samples' },
];

export default function Demo() {
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-10 p-6">
      <Chart type="area" data={MONTHS} xKey="month" series={SERIES.slice(0, 2)} label="Orders and returns by month" />
      <Chart type="bar" stacked data={MONTHS} xKey="month" series={SERIES} label="Orders, returns and samples by month" />
      <Chart type="line" data={MONTHS} xKey="month" series={[SERIES[0]]} height={200} label="Orders by month" />
    </div>
  );
}
