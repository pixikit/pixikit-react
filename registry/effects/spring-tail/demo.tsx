import { SpringTail } from '@/components/effects/spring-tail';

export default function Demo() {
  return (
    <div className="relative grid h-[360px] w-full place-content-center overflow-hidden rounded-xl border border-border bg-background text-center text-foreground">
      <h3 className="text-3xl font-semibold tracking-tight">Move your cursor</h3>
      <p className="text-sm text-muted-foreground">The tail follows and springs back.</p>
      <SpringTail color="currentColor" lineWidth={0.6} blur={6} trailOpacity={0.3} pointsCount={60} smoothFactor={1.5} />
    </div>
  );
}
