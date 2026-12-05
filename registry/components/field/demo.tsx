'use client';

import { useState } from 'react';
import { Field } from '@/components/pixikit/field';

export default function Demo() {
  const [name, setName] = useState('');
  const [touched, setTouched] = useState(false);
  const [bio, setBio] = useState('');

  return (
    <form className="mx-auto grid w-full max-w-md gap-5 p-8" onSubmit={(event) => event.preventDefault()}>
      <Field
        label="Full name"
        labelStyle="floating"
        variant="outline"
        size="md"
        shape="rounded"
        value={name}
        onChange={(event) => setName(event.target.value)}
        onBlur={() => setTouched(true)}
        error={touched && !name ? 'Enter your name.' : undefined}
        clearable
        required
      />
      <Field
        label="Password"
        type="password"
        labelStyle="above"
        cornerHint="At least 8 characters"
        hint="Use a mix of letters and numbers."
        revealable
        defaultValue="pixikit-demo"
      />
      <Field
        label="Website"
        labelStyle="above"
        prefix="https://"
        suffix=".com"
        addonStyle="attached"
        placeholder="yourname"
      />
      <Field
        label="Budget"
        labelStyle="inset"
        variant="filled"
        prefix="$"
        suffix="USD"
        addonStyle="inline"
        inputMode="decimal"
        defaultValue="1200"
      />
      <Field
        label="Short bio"
        labelStyle="above"
        cornerHint="Optional"
        maxLength={80}
        showCount
        value={bio}
        onChange={(event) => setBio(event.target.value)}
        placeholder="One line about you"
        shortcut="/"
        shape="pill"
      />
    </form>
  );
}
