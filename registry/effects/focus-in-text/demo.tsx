import { FocusInText } from '@/components/effects/focus-in-text';

export default function Demo() {
  return (
    <div className="flex min-h-[320px] w-full items-center justify-center p-10">
      <FocusInText
        text="Isn't this so cool?!"
        effect="blur"
        animateBy="words"
        direction="top"
        staggerFrom="start"
        trigger="view"
        delay={200}
        stepDuration={0.35}
        loop={false}
        loopDelay={2}
        blur={10}
        distance={50}
        focusOnHover={false}
        className="justify-center text-7xl font-bold tracking-tight"
      />
    </div>
  );
}
