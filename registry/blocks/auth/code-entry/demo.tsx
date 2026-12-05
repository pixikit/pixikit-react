'use client';

import { CodeEntry } from '@/components/marketing/auth/code-entry';

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function Demo() {
  return (
    <div className="flex min-h-[520px] w-full items-center justify-center">
      <CodeEntry
        heading="Check your inbox"
        text="Enter 123456 to see it pass."
        length={6}
        group={3}
        kind="digits"
        submitLabel="Verify"
        resendLabel="Send a new code"
        resendWait={30}
        waitLabel="New code in {s}s"
        errorText="That code did not match"
        successText="Verified"
        autoSubmit
        onComplete={async (code) => {
          await wait(900);
          return code === '123456';
        }}
      />
    </div>
  );
}
