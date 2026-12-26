import { accountsApiUrl } from './config';

export type RecurrencePreview = {
  candidates: { id: string; description: string; competence: string; amount: number; paid: boolean }[];
  conflicts: string[];
  forecastAmount: number;
  basis: { competence: string; amount: number }[];
  cancelCount: number;
};

export async function previewRecurrence(id: string, body: string, token: string, signal: AbortSignal): Promise<RecurrencePreview> {
  const response = await fetch(`${accountsApiUrl}/${encodeURIComponent(id)}/recurrence/preview`, {
    method: 'POST', body, signal,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
  if (!response.ok) throw new Error(response.status === 409
    ? 'A regra mudou. Reabra a conta com os dados atualizados.'
    : 'Não foi possível calcular a previsão. Confira os dados e tente novamente.');
  return response.json();
}
