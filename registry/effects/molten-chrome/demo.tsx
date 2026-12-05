import { MoltenChrome } from '@/components/effects/molten-chrome';

export default function Demo() {
  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-xl bg-[#120f17] text-white">
      <MoltenChrome
        className="absolute inset-0 size-full"
        color="#ffffff"
        speed={0.2}
        amplitude={0.3}
        frequencyX={3}
        frequencyY={3}
        detail={4}
        thickness={1}
        depth={1}
        roughness={0.3}
        exposure={1}
        rippleStrength={1}
        rippleSize={1}
        tilt={1}
        interactive={true}
        intro={true}
        lightMode={false}
      />
      <div className="relative grid h-full place-items-center p-6 text-center">
        <div>
          <h3 className="text-3xl font-semibold tracking-tight">Northwind Studio</h3>
          <p className="mt-2 text-sm text-white/70">Mirrored metal that never settles.</p>
        </div>
      </div>
    </div>
  );
}
