// The API accepts the plan total. Fixed bills are entered as a monthly amount.
export function fixedBillTotal(value: number, installments: number) {
  return Math.round(value * 100) * installments / 100;
}

import type { Expense } from "../types/expense";

export function adjustmentFields(expense: Expense, fixed: boolean) {
  if (!fixed || expense.installments < 2 || expense.adjustmentType !== "MANUAL") return {};
  return { adjustmentType: expense.adjustmentType, adjustmentIndex: expense.adjustmentIndex || undefined };
}
