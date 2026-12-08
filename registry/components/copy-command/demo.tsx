import { CopyCommand } from '@/components/pixikit/copy-command';

export default function Demo() {
  return (
    <div className="grid place-items-center py-10">
      <CopyCommand
        commands={[
          { label: 'pnpm', command: 'pnpm dlx shadcn@latest add @pixikit/aurora' },
          { label: 'npm', command: 'npx shadcn@latest add @pixikit/aurora' },
          { label: 'yarn', command: 'yarn dlx shadcn@latest add @pixikit/aurora' },
          { label: 'bun', command: 'bunx --bun shadcn@latest add @pixikit/aurora' },
        ]}
        prompt="$"
        resetAfter={1500}
        accent="#7c3aed"
      />
    </div>
  );
}
