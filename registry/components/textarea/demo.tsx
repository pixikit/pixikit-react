'use client';

import { useState } from 'react';
import { Field } from '@/components/pixikit/field';
import { Textarea } from '@/components/pixikit/textarea';

export default function Demo() {
  const [note, setNote] = useState('');
  return (
    <div className="mx-auto grid w-full max-w-md gap-6 p-8">
      <Field label="Subject" placeholder="Quarterly planning" />
      <Textarea label="Message" placeholder="Write a short note for the team" hint="Plain text only." size="md" variant="outline" />
      <Textarea
        label="Notes"
        labelStyle="floating"
        autoResize
        minRows={3}
        maxRows={6}
        maxLength={200}
        showCount
        value={note}
        onChange={(event) => setNote(event.target.value)}
        hint="Grows as you type, up to six lines."
      />
      <Textarea label="Summary" defaultValue="Launch checklist is ready for review." variant="filled" success resize="none" />
      <Textarea label="Feedback" error="Please add at least a sentence." />
    </div>
  );
}
