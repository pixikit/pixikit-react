'use client';

import { SideSheet } from '@/components/blocks/side-sheet';

const FIELD =
  'w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-[var(--ring)]';

const CHOICES = [
  { id: 'private', label: 'Private', hint: 'Only you' },
  { id: 'team', label: 'Team', hint: 'Everyone in the team' },
  { id: 'public', label: 'Public', hint: 'Anyone with the link' },
];

const wait = () => new Promise<void>((resolve) => window.setTimeout(resolve, 1000));

export default function Demo() {
  return (
    <div className="relative h-[520px] w-full overflow-hidden rounded-xl border border-border bg-background">
      <div className="grid gap-1 p-6">
        <h3 className="m-0 text-base font-semibold text-foreground">Projects</h3>
        <p className="m-0 mb-4 text-sm text-muted-foreground">Nothing here yet. Start with a new project.</p>
        <div>
          <SideSheet
            trigger="New project"
            side="right"
            size="md"
            title="New project"
            description="Give it a name and decide who can see it."
            header="filled"
            submitLabel="Create project"
            cancelLabel="Cancel"
            guard
            portal={false}
            onSubmit={wait}
          >
            <div className="grid gap-5 py-2">
              <label className="grid gap-1.5 text-sm font-medium text-foreground">
                Name
                <input name="name" required placeholder="Harbor notes" autoComplete="off" className={`${FIELD} h-9`} />
              </label>
              <label className="grid gap-1.5 text-sm font-medium text-foreground">
                Description
                <textarea name="description" rows={3} placeholder="What is this project for?" className={`${FIELD} resize-none py-2`} />
              </label>
              <fieldset className="m-0 grid min-w-0 gap-2 border-0 p-0">
                <legend className="mb-1.5 p-0 text-sm font-medium text-foreground">Visibility</legend>
                {CHOICES.map((choice) => (
                  <label
                    key={choice.id}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5 text-sm text-foreground has-[:checked]:border-foreground has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--ring)]"
                  >
                    <span className="font-medium">{choice.label}</span>
                    <span className="text-muted-foreground">{choice.hint}</span>
                    <input type="radio" name="visibility" value={choice.id} defaultChecked={choice.id === 'private'} className="sr-only" />
                  </label>
                ))}
              </fieldset>
            </div>
          </SideSheet>
        </div>
      </div>
    </div>
  );
}
