import { StatusDot } from '@/components/pixikit/status-dot';

export default function Demo() {
  return (
    <div className="grid gap-3">
      <StatusDot status="online" label="All systems running" pulse />
      <StatusDot status="away" label="Back in ten minutes" />
      <StatusDot status="offline" label="Offline since Monday" />
    </div>
  );
}
