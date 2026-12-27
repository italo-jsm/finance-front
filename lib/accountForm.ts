import type { Recurrence, RecurrenceDraft, AccountFormValues } from '../types/account';
import { parseMoney } from './money';

export function buildAccountPayload(values: AccountFormValues, editing: boolean) {
  return {
    ...(values.accountType === 'FIXED_BILL' ? recurrencePayload(values.recurrence) : {}),
    name: values.name.trim(),
    accountType: values.accountType,
    closingDay: values.accountType === 'CREDIT_CARD' ? Number(values.closingDay) : null,
    dueDay: values.accountType === 'CREDIT_CARD' || values.accountType === 'FIXED_BILL' ? Number(values.dueDay) : null,
    ...(!editing && values.accountType === 'CHECKING_ACCOUNT' ? { initialBalance: parseMoney(values.initialBalance, true) } : {}),
  };
}

export function recurrenceDraft(rule?: Recurrence | null): RecurrenceDraft {
  return {
    enabled: rule?.enabled ?? false,
    revision: rule?.revision,
    category: rule?.category ?? 'HOUSING',
    startMonth: rule?.startMonth ?? '',
    endMonth: rule?.endMonth ?? '',
    forecastType: rule?.forecastType ?? 'FIXED',
    initialAmount: String(rule?.initialAmount ?? '').replace('.', ','),
    averageWindow: String(rule?.averageWindow ?? 3),
    selectedExpenseIds: [],
    acknowledgedExpenseIds: [],
  };
}

function recurrencePayload(rule?: RecurrenceDraft) {
  if (!rule) return {};
  const { enabled, revision, category, startMonth, forecastType, selectedExpenseIds, acknowledgedExpenseIds } = rule;
  const endMonth = rule.endMonth || null;
  if (!enabled) return revision === undefined ? {} : { recurrence: { enabled, revision, endMonth } };
  if (!startMonth || (endMonth && endMonth < startMonth)) throw new Error('Confira o período da geração.');
  const averageWindow = Number(rule.averageWindow);
  if (forecastType === 'MOVING_AVERAGE' && (!Number.isInteger(averageWindow) || averageWindow < 1 || averageWindow > 12))
    throw new Error('Escolha entre 1 e 12 pagamentos.');
  return { recurrence: {
    enabled, revision, frequency: 'MONTHLY', category, startMonth, endMonth, forecastType,
    initialAmount: parseMoney(rule.initialAmount, false),
    ...(forecastType === 'MOVING_AVERAGE' ? { averageWindow } : {}),
    selectedExpenseIds, acknowledgedExpenseIds,
  } };
}

export function unresolvedMonths(preview: import('./recurrenceApi').RecurrencePreview, rule: RecurrenceDraft) {
  const decisions = new Set([...rule.selectedExpenseIds, ...rule.acknowledgedExpenseIds]);
  return preview.conflicts.filter(month =>
    preview.candidates.some(c => c.competence === month && !decisions.has(c.id)));
}
