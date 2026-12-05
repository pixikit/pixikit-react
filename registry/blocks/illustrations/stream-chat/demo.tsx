import { StreamChat } from '@/components/marketing/illustrations/stream-chat';

export default function Demo() {
  return (
    <div className="flex min-h-[520px] w-full items-center justify-center px-4 py-12">
      <div className="w-full">
        <StreamChat
          title="Assistant"
          speed={14}
          hold={2600}
          loop
          autoplay
          height={360}
          width={560}
          replayLabel="Replay"
          defaultTurn={0}
        />
      </div>
    </div>
  );
}
