'use client';

import { useState } from 'react';
import { MoneyField, type MoneyValue } from '@/components/pixikit/money-field';

export default function Demo() {
  const [price, setPrice] = useState<MoneyValue>({ amount: 1234.5, currency: 'USD' });
  const [budget, setBudget] = useState<MoneyValue>({ amount: null, currency: 'EUR' });
  const tooLow = budget.amount !== null && budget.amount < 100;

  return (
    <form className="mx-auto grid w-full max-w-md gap-6 p-8" onSubmit={(event) => event.preventDefault()}>
      <MoneyField label="Price" value={price} onChange={setPrice} hint="Type, paste or pick another currency." />
      <MoneyField
        label="Monthly budget"
        locale="de-DE"
        min={100}
        max={5000}
        value={budget}
        onChange={setBudget}
        error={tooLow ? 'Enter at least 100.' : undefined}
        placeholder="0,00"
      />
      <MoneyField label="Balance" allowNegative defaultValue={{ amount: -250, currency: 'GBP' }} size="sm" />
      <MoneyField label="Total" disabled defaultValue={{ amount: 980, currency: 'JPY' }} />
    </form>
  );
}
