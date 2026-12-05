'use client';

import { useState } from 'react';
import { Divider } from '@/components/pixikit/divider';

const LINKS = ['Docs', 'Pricing', 'Changelog', 'Status'];

export default function Demo() {
  const [more, setMore] = useState(false);
  return (
    <div className="mx-auto grid w-full max-w-xl gap-2 p-8 text-sm text-foreground">
      <p className="m-0">Create your account with a work address.</p>
      <Divider />
      <p className="m-0 text-muted-foreground">Or continue with</p>
      <Divider align="center" variant="fade">
        or
      </Divider>
      <Divider align="start" variant="dashed">
        Shipping details
      </Divider>
      <Divider align="end">Optional</Divider>
      <Divider align="center" spacing={8}>
        <button
          type="button"
          onClick={() => setMore((open) => !open)}
          className="h-7 cursor-pointer rounded-full border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-muted"
        >
          {more ? 'Show less' : 'Show more'}
        </button>
      </Divider>
      {more && <p className="m-0 text-muted-foreground">Two more sign-in options are available for work accounts.</p>}
      <div className="flex h-6 items-center">
        {LINKS.map((link, index) => (
          <div key={link} className="flex items-center">
            {index > 0 && <Divider orientation="vertical" spacing={12} />}
            <span className="text-muted-foreground">{link}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
