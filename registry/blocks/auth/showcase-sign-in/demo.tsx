'use client';

import { ShowcaseSignIn } from '@/components/marketing/auth/showcase-sign-in';

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function Demo() {
  return (
    <div className="flex min-h-[600px] w-full items-center">
      <div className="w-full">
        <ShowcaseSignIn mode="sign-in" forgotHref="#" interval={6} side="right" onSubmit={() => wait(1200)} />
      </div>
    </div>
  );
}
