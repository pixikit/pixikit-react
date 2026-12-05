import { DotFrame } from '@/components/pixikit/dot-frame';

export default function Demo() {
  return (
    <div className="grid place-items-center p-8">
      <DotFrame
        rows={2}
        dotSize={4}
        gap={4}
        radius={20}
        tone="tint"
        trigger="both"
        speed={0.5}
        tail={10}
        className="w-full max-w-sm"
        panelClassName="flex flex-col gap-3 p-5"
      >
        <label htmlFor="dot-frame-demo" className="text-sm font-medium text-foreground">
          Project name
        </label>
        <input
          id="dot-frame-demo"
          type="text"
          placeholder="Spring launch"
          className="h-9 rounded-md border border-border bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <button type="button" className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">
          Create project
        </button>
      </DotFrame>
    </div>
  );
}
