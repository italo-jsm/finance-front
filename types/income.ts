export type Income = {
  id: string;
  incomeSourceId: string;
  competence: string;
  amount: number;
  taxRate?: number | null;
  expectedDate: string;
  accountId: string;
  receivedDate: string | null;
  recurrenceId?: string | null;
  recurrenceCancelledOn?: string | null;
  status: 'PENDING' | 'RECEIVED';
};
export type SaveIncomePayload = Pick<Income, 'incomeSourceId' | 'competence' | 'amount' | 'expectedDate' | 'accountId'> & { recurrenceMonths?: number };
export type IncomeFormValues = Omit<SaveIncomePayload, 'amount' | 'recurrenceMonths'> & { amount: string; recurrenceMonths?: string };
export const emptyIncomeForm: IncomeFormValues = {
  incomeSourceId: '', competence: '', amount: '', expectedDate: '', accountId: '',
};
