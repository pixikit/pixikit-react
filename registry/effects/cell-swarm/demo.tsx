import { CellSwarm } from '@/components/effects/cell-swarm';

export default function Demo() {
  return (
    <CellSwarm className="h-[420px] rounded-xl border border-solid border-[var(--border)]">
      <button
        type="button"
        className="cursor-pointer rounded-lg border border-solid border-[var(--border)] bg-[var(--background)] px-6 py-4 font-mono text-sm text-[color:var(--foreground)] shadow-sm"
      >
        Worker.spawn()
      </button>
    </CellSwarm>
  );
}
