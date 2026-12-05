import { CommandCta } from '@/components/marketing/cta/command-cta';

export default function Demo() {
  return (
    <div className="flex min-h-[520px] w-full items-center">
      <div className="w-full">
        <CommandCta
          eyebrow="Get started"
          heading="Start building in one command"
          text="Install the package, import it and ship. It works with the tools you already use."
          primary={{ label: 'Read the docs', href: '#' }}
          secondary={{ label: 'See examples', href: '#' }}
          copyLabel="Copy"
          copiedLabel="Copied"
          typing
          notes={['No account needed', 'Types included', 'Free to try']}
          side="right"
        />
      </div>
    </div>
  );
}
