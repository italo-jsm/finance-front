import { useEffect, useState } from "react";
import { expenseCategoryOptions } from "../types/expense";
import type { AccountFormValues, RecurrenceDraft } from "../types/account";
import { buildAccountPayload, recurrenceDraft, unresolvedMonths } from "../lib/accountForm";
import { previewRecurrence, type RecurrencePreview } from "../lib/recurrenceApi";

const field = "mt-1 block min-h-11 w-full min-w-0 rounded-md border border-slate-300 bg-white px-3 dark:bg-slate-900";
const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function useRecurrencePreview(account: AccountFormValues, id: string | null, getToken: () => Promise<string>, error: string) {
  const [attempt, retry] = useState(0);
  const [result, setResult] = useState<{ key: string; preview?: RecurrencePreview; message?: string }>();
  let body = "";
  let invalid = "";
  try {
    if (id && account.accountType === "FIXED_BILL") body = JSON.stringify(buildAccountPayload(account, true).recurrence) ?? "";
  } catch (e) {
    invalid = (e as Error).message;
  }
  const key = JSON.stringify([id, body, attempt, error]);
  useEffect(() => {
    if (!id || !body) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(async () => {
      try {
        const preview = await previewRecurrence(id, body, await getToken(), signal);
        if (!signal.aborted) setResult({ key, preview });
      } catch (e) {
        if (!signal.aborted) setResult({ key, message: (e as Error).message });
      }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [id, body, getToken, key]);
  const current = result?.key === key ? result : undefined;
  const preview = current?.preview;
  const rule = account.recurrence;
  const unresolved = preview && rule ? unresolvedMonths(preview, rule) : [];
  const candidates = body && !current ? result?.preview?.candidates : preview?.candidates;
  return { preview, candidates, unresolved, invalid, message: current?.message, loading: !!body && !current,
    retry: () => retry(x => x + 1), blocked: !!invalid || (!!body && (!preview || unresolved.length > 0)) };
}

export function RecurrenceFields({ rule = recurrenceDraft(), change, state }: {
  rule?: RecurrenceDraft;
  change: (value: RecurrenceDraft) => void;
  state: ReturnType<typeof useRecurrencePreview>;
}) {
  const { preview, candidates } = state;
  const update = (patch: Partial<RecurrenceDraft>) =>
    change({ ...rule, selectedExpenseIds: [], acknowledgedExpenseIds: [], ...patch });
  const moving = rule.forecastType === "MOVING_AVERAGE";
  return <div className="space-y-3 rounded-lg border border-slate-300 p-3 text-sm">
    <label className="flex min-h-11 items-center gap-2 font-semibold">
      <input type="checkbox" checked={rule.enabled} onChange={e => update({ enabled: e.target.checked })} />
      Gerar cobranças mensais automaticamente
    </label>
    {rule.enabled && <>
      <p>As estimativas não afetam o saldo. O débito ocorre ao registrar o pagamento.</p>
      <label className="block">Categoria<select className={field} value={rule.category} onChange={e => update({ category: e.target.value })}>
        {expenseCategoryOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select></label>
      <label className="block">Início<input required type="month" className={field} value={rule.startMonth} onChange={e => update({ startMonth: e.target.value })} /></label>
      <label className="block">Previsão<select className={field} value={rule.forecastType} onChange={e => update({ forecastType: e.target.value as RecurrenceDraft["forecastType"] })}>
        <option value="FIXED">Valor fixo</option><option value="MOVING_AVERAGE">Média móvel</option>
      </select></label>
      <label className="block">{moving ? "Estimativa inicial" : "Valor fixo"} (R$)
        <input required inputMode="decimal" className={field} value={rule.initialAmount} onChange={e => update({ initialAmount: e.target.value })} />
      </label>
      {moving && <label className="block">Últimos pagamentos usados na média
        <input type="number" required min="1" max="12" className={field} value={rule.averageWindow} onChange={e => update({ averageWindow: e.target.value })} />
      </label>}
    </>}
    {(rule.enabled || rule.revision !== undefined) && <label className="block">Última competência (opcional)
      <input type="month" min={rule.enabled ? rule.startMonth : undefined} className={field} value={rule.endMonth} onChange={e => update({ endMonth: e.target.value })} />
    </label>}
    <div aria-live="polite">
      {state.loading && "Calculando previsão…"}
      {state.invalid}
      {state.message && <p role="alert">{state.message} <button type="button" className="underline" onClick={state.retry}>Tentar novamente</button>
        {(rule.selectedExpenseIds.length > 0 || rule.acknowledgedExpenseIds.length > 0) &&
          <button className="block min-h-11 underline" type="button" onClick={() => update({})}>Limpar seleção e atualizar histórico</button>}</p>}
      {preview && (rule.enabled ? <>
        <p>Previsão de {money.format(preview.forecastAmount)}</p>
        {moving && preview.basis.map(b => <p key={b.competence}>{b.competence} · {money.format(b.amount)}</p>)}
      </> : <p>Encerramento da geração mensal</p>)}
      {preview && (preview.cancelCount > 0 || !rule.enabled) && <p>Cobranças que sairão da agenda: {preview.cancelCount}</p>}
    </div>
    {candidates && rule.enabled && candidates.map(c => {
      const linked = rule.selectedExpenseIds.includes(c.id);
      const separate = rule.acknowledgedExpenseIds.includes(c.id);
      const occupied = candidates.some(other => other.competence === c.competence && other.id !== c.id && rule.selectedExpenseIds.includes(other.id));
      return <label className="block break-words" key={c.id}>
        {c.competence} · {c.description} · {money.format(c.amount)} · {c.paid ? "Paga" : "Em aberto"}
        <select className={field} value={linked ? "link" : separate ? "keep" : ""} onChange={e => {
          const selectedExpenseIds = rule.selectedExpenseIds.filter(id => id !== c.id);
          const acknowledgedExpenseIds = rule.acknowledgedExpenseIds.filter(id => id !== c.id);
          if (e.target.value === "link") selectedExpenseIds.push(c.id);
          if (e.target.value === "keep") acknowledgedExpenseIds.push(c.id);
          update({ selectedExpenseIds, acknowledgedExpenseIds });
        }}>
          <option value="">Escolha o destino</option>
          <option value="link" disabled={occupied}>Vincular à série</option>
          <option value="keep">Manter avulsa</option>
        </select>
      </label>;
    })}
    {preview && state.blocked && <p role="alert">Em {state.unresolved.join(", ")}, escolha o destino de cada cobrança. Vincule até uma por mês. Manter todas avulsas gera uma cobrança adicional.</p>}
  </div>;
}
