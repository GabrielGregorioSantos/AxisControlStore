import { api } from "@/lib/api";
import { Paginated } from "@/features/inventory/api";

export type Customer = {
  id: string;
  personType: "PF" | "PJ";
  name: string;
  document?: string | null;
  legalName?: string | null;
  tradeName?: string | null;
  stateRegistration?: string | null;
  email?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  birthDate?: string | null;
  zipCode?: string | null;
  address?: string | null;
  number?: string | null;
  complement?: string | null;
  district?: string | null;
  city?: string | null;
  state?: string | null;
  notes?: string | null;
  responsibleSellerId?: string | null;
  active: boolean;
  createdAt: string;
  sales?: Array<{
    id: string;
    saleNumber: number;
    saleDate: string;
    total: string | number;
    paymentStatus: string;
  }>;
  stats?: {
    totalSpent: string | number;
    salesCount: number;
    lastPurchaseAt: string | null;
  };
};

export type CustomerSummary = {
  total: number;
  active: number;
  inactive: number;
  businessCustomers: number;
};

export const customersApi = {
  list: (params: {
    page?: number;
    pageSize?: number;
    q?: string;
    personType?: "PF" | "PJ";
    active?: boolean;
  }) => api.get<Paginated<Customer>>("/customers", { params }).then((r) => r.data),
  get: (id: string) => api.get<Customer>(`/customers/${id}`).then((r) => r.data),
  create: (data: Partial<Customer>) =>
    api.post<Customer>("/customers", data).then((r) => r.data),
  update: (id: string, data: Partial<Customer>) =>
    api.put<Customer>(`/customers/${id}`, data).then((r) => r.data),
  remove: (id: string) => api.delete(`/customers/${id}`),
  summary: () => api.get<CustomerSummary>("/customers/summary").then((r) => r.data),
};
