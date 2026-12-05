import { TypedLine } from '@/components/effects/typed-line';

export default function Demo() {
  return (
    <div className="min-h-[320px] w-full p-10">
      <TypedLine
        text={['Welcome to PixiKit! Good to see you!', 'Build some amazing experiences!']}
        typingSpeed={75}
        deletingSpeed={50}
        pauseDuration={1500}
        deleteMode="backspace"
        typeEffect="none"
        mistakes={0}
        variableSpeed={false}
        variableSpeedMin={60}
        variableSpeedMax={120}
        loop
        showCursor
        cursorStyle="underscore"
        cursorCharacter="_"
        cursorBlinkDuration={0.5}
        cursorGlide
        hideCursorWhileTyping={false}
        startOnVisible={false}
        reverseMode={false}
        className="w-full text-left text-5xl font-bold leading-tight"
      />
    </div>
  );
}
