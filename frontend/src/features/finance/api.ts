import { api } from "@/lib/api";
import { Paginated } from "@/features/inventory/api";

export const EXPENSE_KINDS = [
  "FIXED",
  "VARIABLE",
  "OPERATIONAL",
  "SALARY",
  "TAX",
  "INVESTMENT",
  "REVENUE",
  "OTHER",
] as const;
export type ExpenseKind = (typeof EXPENSE_KINDS)[number];

export const EXPENSE_KIND_LABEL: Record<ExpenseKind, string> = {
  FIXED: "Custo fixo",
  VARIABLE: "Custo variável",
  OPERATIONAL: "Operacional",
  SALARY: "Salários",
  TAX: "Impostos",
  INVESTMENT: "Investimento",
  REVENUE: "Receita",
  OTHER: "Outros",
};

export type ExpenseCategory = {
  id: string;
  name: string;
  kind: ExpenseKind;
  active: boolean;
  createdAt: string;
};

export type FinancialDirection = "IN" | "OUT";

export type FinancialEntry = {
  id: string;
  direction: FinancialDirection;
  description: string;
  amount: string | number;
  date: string;
  categoryId?: string | null;
  category?: ExpenseCategory | null;
  notes?: string | null;
  createdAt: string;
};

export type PaymentStatus = "PENDING" | "PARTIAL" | "PAID" | "OVERDUE" | "CANCELED";

export type Payable = {
  id: string;
  supplierId?: string | null;
  categoryId?: string | null;
  description: string;
  amount: string | number;
  dueDate: string;
  paidAt?: string | null;
  status: PaymentStatus;
  notes?: string | null;
  supplier?: { id: string; companyName: string } | null;
  category?: { id: string; name: string; kind: ExpenseKind } | null;
};

export type Receivable = {
  id: string;
  customerId?: string | null;
  saleId?: string | null;
  description: string;
  amount: string | number;
  dueDate: string;
  paidAt?: string | null;
  status: PaymentStatus;
  installmentNumber: number;
  notes?: string | null;
  customer?: { id: string; name: string } | null;
  sale?: { id: string; saleNumber: number } | null;
};

export type FinanceSummary = {
  period: { from: string | null; to: string | null };
  cashFlow: { in: number; out: number; balance: number };
  payables: {
    pending: number;
    pendingCount: number;
    overdue: number;
    overdueCount: number;
  };
  receivables: {
    pending: number;
    pendingCount: number;
    overdue: number;
    overdueCount: number;
  };
};

export type CashflowPoint = {
  date: string;
  in: number;
  out: number;
  balance: number;
};

export type CategoryReport = {
  data: Array<{
    categoryId: string | null;
    category: { id: string; name: string; kind: ExpenseKind } | null;
    amount: number;
  }>;
};

export type MonthlyReport = {
  data: Array<{ month: string; in: number; out: number; net: number }>;
};

// ===== APIs =====

export const expenseCategoriesApi = {
  list: (kind?: ExpenseKind) =>
    api
      .get<{ data: ExpenseCategory[] }>("/finance/categories", {
        params: kind ? { kind } : undefined,
      })
      .then((r) => r.data.data),
  create: (data: { name: string; kind: ExpenseKind }) =>
    api.post<ExpenseCategory>("/finance/categories", data).then((r) => r.data),
  update: (id: string, data: Partial<ExpenseCategory>) =>
    api.put<ExpenseCategory>(`/finance/categories/${id}`, data).then((r) => r.data),
  remove: (id: string) => api.delete(`/finance/categories/${id}`),
};

export const entriesApi = {
  list: (params: {
    page?: number;
    pageSize?: number;
    q?: string;
    direction?: FinancialDirection;
    categoryId?: string;
    from?: string;
    to?: string;
  }) =>
    api
      .get<Paginated<FinancialEntry> & { totals: { in: number; out: number; net: number } }>(
        "/finance/entries",
        { params }
      )
      .then((r) => r.data),
  create: (data: {
    direction: FinancialDirection;
    description: string;
    amount: number;
    date?: string;
    categoryId?: string | null;
    notes?: string;
  }) => api.post<FinancialEntry>("/finance/entries", data).then((r) => r.data),
  update: (id: string, data: Partial<FinancialEntry>) =>
    api.put<FinancialEntry>(`/finance/entries/${id}`, data).then((r) => r.data),
  remove: (id: string) => api.delete(`/finance/entries/${id}`),
};

export const payablesApi = {
  list: (params: {
    page?: number;
    pageSize?: number;
    q?: string;
    status?: string;
    supplierId?: string;
    overdueOnly?: boolean;
    from?: string;
    to?: string;
  }) =>
    api
      .get<Paginated<Payable> & { totals: { pending: number; paid: number; overdue: number } }>(
        "/finance/payables",
        { params }
      )
      .then((r) => r.data),
  create: (data: {
    supplierId?: string | null;
    categoryId?: string | null;
    description: string;
    amount: number;
    dueDate: string;
    notes?: string;
  }) => api.post<Payable>("/finance/payables", data).then((r) => r.data),
  update: (id: string, data: Partial<Payable>) =>
    api.put<Payable>(`/finance/payables/${id}`, data).then((r) => r.data),
  remove: (id: string) => api.delete(`/finance/payables/${id}`),
  pay: (id: string, paidAt?: string) =>
    api.post<Payable>(`/finance/payables/${id}/pay`, { paidAt }).then((r) => r.data),
};

export const receivablesApi = {
  list: (params: {
    page?: number;
    pageSize?: number;
    q?: string;
    status?: string;
    customerId?: string;
    overdueOnly?: boolean;
    from?: string;
    to?: string;
  }) =>
    api
      .get<Paginated<Receivable> & { totals: { pending: number; paid: number; overdue: number } }>(
        "/finance/receivables",
        { params }
      )
      .then((r) => r.data),
  create: (data: {
    customerId?: string | null;
    description: string;
    amount: number;
    dueDate: string;
    notes?: string;
  }) => api.post<Receivable>("/finance/receivables", data).then((r) => r.data),
  update: (id: string, data: Partial<Receivable>) =>
    api.put<Receivable>(`/finance/receivables/${id}`, data).then((r) => r.data),
  remove: (id: string) => api.delete(`/finance/receivables/${id}`),
  receive: (id: string, paidAt?: string) =>
    api.post<Receivable>(`/finance/receivables/${id}/receive`, { paidAt }).then((r) => r.data),
};

export const financeReportsApi = {
  summary: (params?: { from?: string; to?: string }) =>
    api.get<FinanceSummary>("/finance/reports/summary", { params }).then((r) => r.data),
  cashflow: (params?: { from?: string; to?: string }) =>
    api
      .get<{ data: CashflowPoint[] }>("/finance/reports/cashflow", { params })
      .then((r) => r.data),
  byCategory: (params?: { from?: string; to?: string; direction?: "IN" | "OUT" }) =>
    api.get<CategoryReport>("/finance/reports/by-category", { params }).then((r) => r.data),
  monthly: (params?: { months?: number }) =>
    api.get<MonthlyReport>("/finance/reports/monthly", { params }).then((r) => r.data),
};
