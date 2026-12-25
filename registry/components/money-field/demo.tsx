'use client';

import { useState } from 'react';
import { MoneyField, type MoneyValue } from '@/components/pixikit/money-field';

const STRIPES: Record<string, [string[], boolean]> = {
  EUR: [['#003399'], false],
  PLN: [['#ffffff', '#dc143c'], false],
  HUF: [['#ce2939', '#ffffff', '#477050'], false],
  RON: [['#002b7f', '#fcd116', '#ce1126'], true],
  UAH: [['#0057b7', '#ffd700'], false],
};

function CurrencyFlag({ currency }: { currency: string }) {
  const [colors, upright] = STRIPES[currency] ?? [[], false];
  const step = (upright ? 32 : 24) / colors.length;
  return (
    <svg viewBox="0 0 32 24" width="20" height="15" style={{ borderRadius: 2 }}>
      {colors.map((color, i) => (
        <rect key={color} x={upright ? i * step : 0} y={upright ? 0 : i * step} width={upright ? step : 32} height={upright ? 24 : step} fill={color} />
      ))}
      {currency === 'EUR' &&
        Array.from({ length: 12 }, (_, i) => (
          <circle key={i} cx={(16 + 7.5 * Math.sin((i * Math.PI) / 6)).toFixed(2)} cy={(12 - 7.5 * Math.cos((i * Math.PI) / 6)).toFixed(2)} r="1.2" fill="#ffcc00" />
        ))}
      <rect x="0.5" y="0.5" width="31" height="23" rx="2" fill="none" stroke="#000" strokeOpacity="0.15" />
    </svg>
  );
}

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
      <MoneyField
        label="Invoice"
        currencies={Object.keys(STRIPES)}
        currencyIcon={(currency) => <CurrencyFlag currency={currency} />}
        defaultValue={{ amount: 640, currency: 'EUR' }}
      />
      <MoneyField label="Balance" allowNegative defaultValue={{ amount: -250, currency: 'GBP' }} size="sm" />
      <MoneyField label="Total" disabled defaultValue={{ amount: 980, currency: 'JPY' }} />
    </form>
  );
}
