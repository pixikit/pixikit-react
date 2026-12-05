import { OrbitHub } from '@/components/marketing/integrations/orbit-hub';

export default function Demo() {
  return (
    <OrbitHub
      eyebrow="Integrations"
      heading="Works with the tools your team already uses"
      lead="Bring your work together in one place. Hover a name to see where it connects."
      rings={3}
      speed={1}
      side="right"
    />
  );
}
