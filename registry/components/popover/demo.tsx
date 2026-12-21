'use client';

import { useState } from 'react';
import { Popover } from '@/components/pixikit/popover';

const STATUSES = ['Open', 'In review', 'Done'];
const BTN = 'inline-flex h-8 cursor-pointer items-center justify-center rounded-md border border-border px-3 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]';

export default function Demo() {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>(['Open']);
  const [sort, setSort] = useState('Newest');
  const [applied, setApplied] = useState('Open, newest first');

  const apply = () => {
    setApplied(`${picked.length ? picked.join(', ') : 'All'}, ${sort === 'Newest' ? 'newest first' : 'oldest first'}`);
    setOpen(false);
  };

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-4 p-12">
      <Popover
        trigger={`Filters${picked.length ? ` (${picked.length})` : ''}`}
        open={open}
        onOpenChange={setOpen}
        placement="bottom"
        offset={10}
        matchWidth={false}
        modal={false}
        arrow
        width={272}
        openOn="click"
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            apply();
          }}
          className="grid gap-4"
        >
          <fieldset className="m-0 grid gap-2 border-0 p-0">
            <legend className="mb-1 p-0 text-xs font-medium text-muted-foreground">Status</legend>
            {STATUSES.map((status) => (
              <label key={status} className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
                <input
                  type="checkbox"
                  checked={picked.includes(status)}
                  onChange={() => setPicked((list) => (list.includes(status) ? list.filter((s) => s !== status) : [...list, status]))}
                  className="size-4 accent-[var(--primary)]"
                />
                {status}
              </label>
            ))}
          </fieldset>
          <label className="grid gap-1.5 text-xs font-medium text-muted-foreground">
            Sort by
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              className="h-9 rounded-md border border-border bg-background px-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            >
              <option>Newest</option>
              <option>Oldest</option>
            </select>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPicked([])} className={`${BTN} bg-background text-foreground`}>
              Clear
            </button>
            <button type="submit" className={`${BTN} border-transparent bg-[var(--primary)] text-[color:var(--primary-foreground)]`}>
              Apply
            </button>
          </div>
        </form>
      </Popover>
      <p className="m-0 text-xs text-muted-foreground" aria-live="polite">
        Showing: {applied}
      </p>
    </div>
  );
}
