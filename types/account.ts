export type AccountType = "CREDIT_CARD" | "CHECKING_ACCOUNT" | "FIXED_BILL";

export type AccountSummary = {
  recurrence?: Recurrence | null;
  accountId: string;
  name: string;
  accountType: AccountType;
  closingDay?: number | null;
  dueDay?: number | null;
  active?: boolean;
  balance?: number | null;
};

export type AccountTypeOption = {
  value: AccountType;
  label: string;
  helperText: string;
};

export type AccountFormValues = {
  recurrence?: RecurrenceDraft;
  name: string;
  accountType: AccountType;
  closingDay: string;
  dueDay: string;
  initialBalance: string;
};

export const accountTypeOptions: AccountTypeOption[] = [
  {
    value: "CREDIT_CARD",
    label: "Cartao de credito",
    helperText: "Permite informar dia de fechamento e vencimento.",
  },
  {
    value: "CHECKING_ACCOUNT",
    label: "Conta corrente",
    helperText: "Conta para saldo e movimentacoes do dia a dia.",
  },
  {
    value: "FIXED_BILL",
    label: "Conta fixa",
    helperText: "Ideal para despesas recorrentes com vencimento mensal.",
  },
];

export const emptyAccountForm: AccountFormValues = {
  name: "",
  accountType: "CHECKING_ACCOUNT",
  closingDay: "",
  dueDay: "",
  initialBalance: "",
};

export type Recurrence = {
  enabled: boolean;
  category: string;
  startMonth: string;
  endMonth: string | null;
  forecastType: "FIXED" | "MOVING_AVERAGE";
  initialAmount: number;
  averageWindow?: number | null;
  revision: number;
  nextDueDate?: string | null;
  forecastAmount?: number;
};

export type RecurrenceDraft = Pick<Recurrence, "enabled" | "category" | "startMonth" | "forecastType"> & {
  revision?: number;
  endMonth: string;
  averageWindow: string;
  initialAmount: string;
  selectedExpenseIds: string[];
  acknowledgedExpenseIds: string[];
};
