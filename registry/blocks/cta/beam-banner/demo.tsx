import { BeamBanner } from '@/components/marketing/cta/beam-banner';

export default function Demo() {
  return (
    <div className="flex min-h-[520px] w-full items-center">
      <div className="w-full">
        <BeamBanner
          heading="Ready to ship your next release?"
          text="Start free today and bring the whole team along in minutes."
          primary={{ label: 'Create your workspace', href: '#' }}
          secondary={{ label: 'Talk to us', href: '#' }}
          align="center"
          beam
          beamSpeed={8}
          pattern="dots"
          tone="card"
        />
      </div>
    </div>
  );
}
