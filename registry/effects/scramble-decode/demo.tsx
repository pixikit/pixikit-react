import { ScrambleDecode } from '@/components/effects/scramble-decode';

export default function Demo() {
  return (
    <div className="flex min-h-[320px] w-full items-center justify-center p-10">
      <ScrambleDecode
        text="Hacking into the mainframe..."
        effect="scramble"
        animateOn="inViewHover"
        clickMode="once"
        revealDirection="start"
        speed={60}
        maxIterations={10}
        hoverRadius={100}
        loop={false}
        loopDelay={2000}
        sequential
        useOriginalCharsOnly={false}
        parentClassName="text-3xl"
      />
    </div>
  );
}
