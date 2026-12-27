'use client';
import { useEffect, useState, type FormEvent } from 'react';
import type { Expense } from '../types/expense';
import type { AccountSummary } from '../types/account';
import { previewForecast, type Forecast } from '../lib/expensePaymentApi';
import { recurringAdjustment, billCents, localToday, paymentMethods, validateExpensePayment, type ExpensePaymentPayload } from '../lib/expensePayment';
export function ExpensePaymentForm({ expense, accounts, busy, error, onSubmit, onCancel, invoice = false, confirmOnly = false, getAccessToken }: {
  getAccessToken?: () => Promise<string>;
  confirmOnly?: boolean;
  expense: Partial<Pick<Expense, 'accountId' | 'incomeId' | 'totalPaid'>> & Pick<Expense, 'description' | 'value' | 'adjustmentType' | 'estimateRevision' | 'expenseId' | 'forecastType' | 'recurringExpenseId' | 'amountStatus' | 'originalAmount'>; accounts: AccountSummary[]; busy: boolean; error?: string; invoice?: boolean;
  onSubmit: (payload: ExpensePaymentPayload) => void; onCancel: () => void;
}) {
  const available = accounts.filter(a => a.accountType === 'CHECKING_ACCOUNT' && a.active !== false);
  const taxAccount = expense.incomeId && available.find(a => a.accountId === expense.accountId);
  const [payload, setPayload] = useState<ExpensePaymentPayload>({ paidFromAccountId: taxAccount ? taxAccount.accountId : '', paymentDate: localToday(), paymentMethod: '' });
  const [validation, setValidation] = useState('');
  const moving = !invoice && !!expense.recurringExpenseId && expense.forecastType === "MOVING_AVERAGE";
  const confirmed = moving && expense.amountStatus === "CONFIRMED";
  const manual = !moving && !invoice && expense.adjustmentType === "MANUAL";
  const [bill, setBill] = useState(confirmed ? String(expense.value).replace(".", ",") : "");
  const [propagate, setPropagate] = useState(false);
  const cents = billCents(bill);
  const predicted = confirmed ? expense.originalAmount ?? expense.value : expense.value;
  const delta = (cents ?? 0) - Math.round(predicted * 100);
  const payable = expense.incomeId
    ? (Math.round(expense.value * 100) - Math.round((expense.totalPaid ?? 0) * 100)) / 100
    : predicted;
  function submit(event: FormEvent) {
    event.preventDefault();
    const message = confirmOnly ? "" : validateExpensePayment(payload, accounts, invoice); setValidation(message);
    if (message || busy) return;
    if (!manual && !moving) return onSubmit(payload);
    if (cents == null) return setValidation("Informe o valor positivo do boleto com até duas casas decimais.");
    if (moving) return onSubmit({ ...payload, confirmOnly, adjustment: recurringAdjustment(expense, cents) });
    onSubmit({ ...payload, adjustment: {
      expectedAmount: expense.value, confirmedAmount: cents / 100, propagateToFuture: propagate, estimateRevision: expense.estimateRevision,
    } });
  }
  const inputClass = 'mt-1 w-full rounded-md border border-slate-400 bg-white p-2 text-slate-900 dark:bg-slate-900 dark:text-slate-100';
  return <section aria-label={confirmOnly ? "Informar valor real" : "Registrar pagamento"} className="mb-6 rounded-xl border border-emerald-600 bg-white p-4 dark:bg-slate-800">
    <h2 className="text-lg font-semibold">{confirmOnly ? "Informar valor real" : "Registrar pagamento"} — {expense.description}</h2>
    <p>{expense.incomeId ? "Saldo a pagar" : moving || manual ? "Valor previsto" : "Valor integral"}: {payable.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</p>
    <form onSubmit={submit} className="mt-4 space-y-3">
      <fieldset disabled={busy} className="min-w-0 space-y-3">
        {(manual || moving) && <div className="space-y-2 rounded-lg bg-slate-50 p-3 dark:bg-slate-900">
          <label className="block">{moving ? "Valor real" : "Valor do boleto"} (R$)
            <input required inputMode="decimal" className={inputClass} placeholder="0,00" value={bill}
              onChange={event => setBill(event.target.value)} />
          </label>
          <p aria-live="polite" className="text-sm">{cents !== null && `Diferença de ${(delta / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", signDisplay: "exceptZero" })}`}</p>
          {manual && <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1 size-4 shrink-0" checked={propagate} onChange={event => setPropagate(event.target.checked)} />
            Usar este valor como estimativa das próximas parcelas em aberto
          </label>}
          {confirmOnly && <p>A cobrança ficará em aberto, sem débito. A média muda apenas após o pagamento.</p>}
          {moving && !confirmOnly && expense.expenseId && cents && payload.paymentDate && getAccessToken &&
            <ForecastPreview key={`${expense.expenseId}-${cents}-${payload.paymentDate}-${expense.estimateRevision}`}
              id={expense.expenseId} confirmedAmount={cents / 100} paymentDate={payload.paymentDate}
              estimateRevision={expense.estimateRevision} getAccessToken={getAccessToken} />}
        </div>}
        {!confirmOnly && <>
        <label className="block">Conta corrente<select required className={inputClass} value={payload.paidFromAccountId} onChange={e => setPayload({ ...payload, paidFromAccountId: e.target.value })}>
          <option value="">Selecione a conta</option>{available.map(a => <option key={a.accountId} value={a.accountId}>{a.name}</option>)}
        </select></label>
        {!available.length && <p role="alert">Para pagar, cadastre ou ative uma conta corrente.</p>}
        <label className="block">Data do pagamento<input required type="date" min="0001-01-01" max={invoice ? localToday() : "9999-12-31"} className={inputClass} value={payload.paymentDate} onChange={e => setPayload({ ...payload, paymentDate: e.target.value })} /></label>
        {!invoice && <label className="block">Forma de pagamento<select required className={inputClass} value={payload.paymentMethod} onChange={e => setPayload({ ...payload, paymentMethod: e.target.value })}>
          <option value="">Selecione a forma</option>{Object.entries(paymentMethods).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>}
        </>}
      </fieldset>
      {(validation || error) && <p role="alert" className="text-red-700 dark:text-red-300">{validation || error}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy || (!confirmOnly && !available.length)} className="rounded-md bg-emerald-700 px-4 py-2 text-white disabled:opacity-60">{busy ? 'Salvando…' : confirmOnly ? 'Confirmar valor' : 'Confirmar pagamento'}</button>
        <button type="button" disabled={busy} onClick={onCancel} className="rounded-md border px-4 py-2 disabled:opacity-60">Cancelar</button>
      </div>
    </form>
  </section>;
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function ForecastPreview({ id, confirmedAmount, paymentDate, estimateRevision, getAccessToken }: {
  id: string; confirmedAmount: number; paymentDate: string; estimateRevision?: number; getAccessToken: () => Promise<string>;
}) {
  const [forecast, setForecast] = useState<Forecast>();
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(async () => {
      try {
        const result = await previewForecast(id, { confirmedAmount, paymentDate, estimateRevision }, await getAccessToken(), signal);
        if (!signal.aborted) setForecast(result);
      } catch (e) {
        if (!signal.aborted) setError((e as Error).message);
      }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [confirmedAmount, paymentDate, estimateRevision, getAccessToken, id]);
  return <div className="text-sm" aria-live="polite">
    {forecast ? <>
      <p>Previsão após o pagamento: {brl.format(forecast.forecastAmount)}</p>
      {forecast.basis.map(b => <p key={b.competence}>{b.competence} · {brl.format(b.amount)}</p>)}
    </> : error || 'Calculando previsão…'}
  </div>;
}
