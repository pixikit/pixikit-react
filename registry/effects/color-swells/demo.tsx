import { ColorSwells } from '@/components/effects/color-swells';

export default function Demo() {
  return (
    <ColorSwells height={420} color1="#5227FF" color2="#ffffff" speed={0.2} frequency={0.5} intensity={3} complexity={0.5} className="rounded-xl">
      <div className="grid h-full place-items-center p-6 text-center">
        <div>
          <h3 className="text-3xl font-semibold tracking-tight">Halden & Co</h3>
          <p className="mt-2 text-sm opacity-70">Colour that flows like liquid.</p>
        </div>
      </div>
    </ColorSwells>
  );
}
