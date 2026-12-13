'use client';

import { toast, Toaster } from '@/components/pixikit/toast';

const BTN =
  'inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-solid border-[var(--border)] bg-[var(--background)] px-3.5 text-sm font-medium text-[color:var(--foreground)] outline-none transition-colors hover:bg-[var(--muted)] focus-visible:ring-2 focus-visible:ring-[var(--ring)]';

export default function Demo() {
  const save = () =>
    toast.promise(new Promise((resolve) => window.setTimeout(resolve, 1800)), {
      loading: 'Saving changes',
      success: 'Changes saved',
      error: 'Could not save',
    });
  const upload = () => {
    toast.info('Uploading brief.pdf', { id: 'upload', duration: Infinity });
    window.setTimeout(() => toast.success('Uploaded brief.pdf', { id: 'upload', description: 'Shared with 4 people on the Larkfield team.' }), 1600);
  };
  return (
    <div className="mx-auto flex w-full max-w-md flex-wrap items-center justify-center gap-3 p-10">
      <Toaster position="bottom-right" />
      <button type="button" className={BTN} onClick={() => toast('Invite link copied')}>
        Default
      </button>
      <button type="button" className={BTN} onClick={() => toast.success('Profile updated', { description: 'Your changes are live.' })}>
        Success
      </button>
      <button type="button" className={BTN} onClick={() => toast.error('Payment failed', { description: 'Check the card details and try again.' })}>
        Error
      </button>
      <button type="button" className={BTN} onClick={() => toast.info('A new version is ready')}>
        Info
      </button>
      <button
        type="button"
        className={BTN}
        onClick={() => toast('Message archived', { action: { label: 'Undo', onClick: () => toast.success('Message restored') } })}
      >
        Action
      </button>
      <button type="button" className={BTN} onClick={save}>
        Promise
      </button>
      <button type="button" className={BTN} onClick={upload}>
        Update by id
      </button>
      <button type="button" className={BTN} onClick={() => toast.dismiss()}>
        Dismiss all
      </button>
    </div>
  );
}
