// The API accepts the plan total. Fixed bills are entered as a monthly amount.
export function fixedBillTotal(value: number, installments: number) {
  return Math.round(value * 100) * installments / 100;
}
