import { SceneGrid } from '@/components/marketing/bento/scene-grid';

export default function Demo() {
  return (
    <SceneGrid
      eyebrow="Platform"
      title="Everything your team ships with"
      description="Harborline brings requests, checks and releases into one calm workspace."
      align="start"
      layout="spotlight"
      flip={false}
      gap={16}
      interactive
      tiles={[
        { title: 'One inbox for every request', description: 'Mail, forms and chat land in a single queue.', scene: 'inbox', href: '#inbox' },
        { title: 'Checks that run themselves', description: 'Know the state of every service at a glance.', scene: 'meter', href: '#checks' },
        { title: 'Edit together, live', description: 'See who is where, and talk in the margin.', scene: 'cursors', href: '#docs' },
        { title: 'Settings per team', description: 'Switch a feature on for one team at a time.', scene: 'toggles', href: '#settings' },
        { title: 'Releases you can follow', description: 'Every change moves along a clear path to done.', scene: 'timeline', href: '#releases' },
      ]}
    />
  );
}
