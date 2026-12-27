export type ExpenseCategory =
  | "GROCERIES"
  | "HOUSING"
  | "TRANSPORT"
  | "FUEL"
  | "SUBSCRIPTION"
  | "LEISURE"
  | "RESTAURANT"
  | "EDUCATION"
  | "ELECTRONICS"
  | "HEALTH"
  | "MOTORCYCLE"
  | "SUPERMARKET"
  | "TAXES"
  | "OTHER";

export type AdjustmentFields = {
  recurringExpenseId?: string | null;
  forecastType?: "FIXED" | "MOVING_AVERAGE" | null;
  estimateRevision?: number;
  adjustmentType?: "FIXED" | "MANUAL";
  adjustmentIndex?: "SELIC" | "TR" | "IPCA" | "OTHER" | null;
  amountStatus?: "ESTIMATED" | "CONFIRMED";
  originalAmount?: number;
};

export type Expense = AdjustmentFields & {
  expenseId?: string;
  incomeId?: string | null;
  date: string;
  dueDate?: string | null;
  effectiveDueDate?: string | null;
  description: string;
  value: number;
  category: ExpenseCategory;
  installments: number;
  accountId: string;
  accountName: string;
  isPaid: boolean;
  paidFromAccountId: string;
  paymentMethod?: string | null;
  paymentStatus?: 'PENDING' | 'PAID' | 'PARTIALLY_PAID' | 'REVERSED';
  canPay?: boolean;
  totalPaid?: number;
  payment?: { id: string; amount: number; paymentDate: string; paymentMethod: string; paidFromAccountId: string | null; movementId: string | null } | null;
  reversedDate?: string | null;
  canReverse?: boolean;
};

export const expenseCategoryOptions: Array<{ value: ExpenseCategory; label: string }> = [
  { value: "GROCERIES", label: "Mercearia" },
  { value: "HOUSING", label: "Moradia" },
  { value: "TRANSPORT", label: "Transporte" },
  { value: "FUEL", label: "Combustivel" },
  { value: "SUBSCRIPTION", label: "Assinaturas" },
  { value: "LEISURE", label: "Lazer" },
  { value: "RESTAURANT", label: "Restaurante" },
  { value: "EDUCATION", label: "Educacao" },
  { value: "ELECTRONICS", label: "Eletronicos" },
  { value: "HEALTH", label: "Saude" },
  { value: "MOTORCYCLE", label: "Moto" },
  { value: "SUPERMARKET", label: "Supermercado" },
  { value: "TAXES", label: "Impostos" },
  { value: "OTHER", label: "Outros" },
];
