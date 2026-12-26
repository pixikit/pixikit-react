'use client';

import { SettingRow } from '@/components/blocks/setting-row';

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
let tries = 0;

export default function Demo() {
  return (
    <div className="mx-auto w-full max-w-2xl p-8">
      <div className="divide-y divide-border rounded-xl border border-border bg-card px-4">
        <SettingRow
          title="Weekly summary"
          description="Get an email every Monday with last week's activity."
          control="switch"
          defaultChecked
          undoable
          onCheckedChange={() => wait(1000)}
        />
        <SettingRow
          title="Public profile"
          description="Anyone with the link can see your profile. The first change fails so you can try Retry."
          control="switch"
          onCheckedChange={async () => {
            tries += 1;
            await wait(800);
            if (tries === 1) throw new Error('offline');
          }}
        />
        <SettingRow
          title="Delete workspace"
          description="Removes every project and member. This cannot be undone."
          control="button"
          actionLabel="Delete workspace"
          tone="danger"
          confirm="Delete workspace"
          onAction={() => wait(1200)}
        />
        <SettingRow
          title="Display name"
          description="Shown next to your comments."
          control="input"
          defaultValue="Maple Studio"
          inputLabel="Display name"
          placeholder="Your name"
          submitLabel="Save"
          onSubmit={() => wait(900)}
        />
      </div>
    </div>
  );
}
