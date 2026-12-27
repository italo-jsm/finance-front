import { expensesApiUrl } from './config';
import type { ExpensePaymentPayload } from './expensePayment';
export class ExpensePaymentApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}
export async function payExpense(id: string, payload: ExpensePaymentPayload, token: string): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`${expensesApiUrl}/${encodeURIComponent(id)}/${payload.confirmOnly ? "confirm-amount" : "pay"}`, {
      method: 'POST', signal: AbortSignal.timeout(30000), headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload.confirmOnly ? payload.adjustment : { paidFromAccountId: payload.paidFromAccountId, paymentDate: payload.paymentDate, paymentMethod: payload.paymentMethod, adjustment: payload.adjustment }),
    });
  } catch {
    throw new Error('Não foi possível confirmar o resultado do pagamento. Atualize os dados antes de tentar novamente.');
  }
  if (response.status === 409) throw new ExpensePaymentApiError('A previsão mudou. Confira o valor atualizado e confirme novamente.', 409);
  if (!response.ok) throw new ExpensePaymentApiError(response.status === 400 || response.status === 404
    ? 'Pagamento não disponível ou dados inválidos. Atualize os dados e confira a despesa e a conta escolhida.'
    : 'Não foi possível registrar o pagamento. Atualize os dados antes de tentar novamente.', response.status);
}

export type Forecast = { forecastAmount: number; basis: { competence: string; amount: number }[] };
export async function previewForecast(id: string, proposal: { confirmedAmount: number; paymentDate: string; estimateRevision?: number },
  token: string, signal: AbortSignal): Promise<Forecast> {
  const response = await fetch(`${expensesApiUrl}/${encodeURIComponent(id)}/forecast-preview`, {
    method: 'POST', signal, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(proposal),
  });
  if (!response.ok) throw new Error(response.status === 409
    ? 'A previsão mudou. Atualize os dados e confirme novamente.'
    : 'Não foi possível calcular a média.');
  return response.json();
}
