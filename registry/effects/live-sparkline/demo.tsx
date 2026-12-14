import { LiveSparkline } from '@/components/effects/live-sparkline';

export default function Demo() {
  return (
    <div className="mx-auto w-full max-w-xl p-6">
      <LiveSparkline className="h-32 rounded-xl border border-solid border-[var(--border)]" />
    </div>
  );
}
