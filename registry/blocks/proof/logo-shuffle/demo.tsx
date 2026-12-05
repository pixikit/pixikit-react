import { LogoShuffle } from '@/components/marketing/proof/logo-shuffle';

export default function Demo() {
  return (
    <div className="flex min-h-[520px] w-full items-center">
      <div className="w-full">
        <LogoShuffle text="Trusted by teams at" cells={6} interval={2200} effect="rise" tone="muted" dividers />
      </div>
    </div>
  );
}
