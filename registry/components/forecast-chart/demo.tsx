import { ForecastChart } from '@/components/pixikit/forecast-chart';

export default function Demo() {
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10">
      <ForecastChart
        label="FoPost followers so far and the forecast"
        historyLabel="Followers"
        marks={[{ date: '2027-03-31', label: 'Launch week', tone: 'positive' }]}
        target={{ label: 'Goal', value: 9000 }}
        compare={{
          label: 'Post twice a week',
          data: [
            { date: '2027-01-31', value: 6050 },
            { date: '2027-02-28', value: 6700 },
            { date: '2027-03-31', value: 7350 },
            { date: '2027-04-30', value: 8000 },
            { date: '2027-05-31', value: 8650 },
            { date: '2027-06-30', value: 9300 },
          ],
        }}
      />
    </div>
  );
}
