const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function IncomeTaxSummary({ amount, rate }: { amount: number | string; rate?: number | null }) {
  if (!rate) return null;
  const decimal = String(amount).trim().replace(',', '.');
  if (!/^\d{1,13}(\.\d{1,2})?$/.test(decimal)) return null;

  // Match the API's HALF_UP rounding in cents, including large amounts.
  const cents = BigInt(Math.round(Number(decimal) * 100));
  const basisPoints = BigInt(Math.round(rate * 100));
  const tax = (cents * basisPoints + BigInt(5000)) / BigInt(10000);
  if (!tax) return null;
  return (
    <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm tabular-nums text-slate-700 dark:text-slate-200">
      <span>Imposto ({rate.toLocaleString('pt-BR')}%) {currency.format(Number(tax) / 100)}</span>
      <strong>Líquido {currency.format(Number(cents - tax) / 100)}</strong>
    </p>
  );
}
