import { api } from "@/lib/api";
import { Paginated } from "@/features/inventory/api";

export type Supplier = {
  id: string;
  personType: "PF" | "PJ";
  companyName: string;
  tradeName?: string | null;
  responsibleName?: string | null;
  document?: string | null;
  stateRegistration?: string | null;
  email?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  zipCode?: string | null;
  address?: string | null;
  number?: string | null;
  complement?: string | null;
  district?: string | null;
  city?: string | null;
  state?: string | null;
  notes?: string | null;
  active: boolean;
  createdAt: string;
  stats?: {
    movementsCount: number;
    lastMovementAt: string | null;
  };
};

export const suppliersApi = {
  list: (params: { page?: number; pageSize?: number; q?: string; active?: boolean }) =>
    api.get<Paginated<Supplier>>("/suppliers", { params }).then((r) => r.data),
  get: (id: string) => api.get<Supplier>(`/suppliers/${id}`).then((r) => r.data),
  create: (data: Partial<Supplier>) =>
    api.post<Supplier>("/suppliers", data).then((r) => r.data),
  update: (id: string, data: Partial<Supplier>) =>
    api.put<Supplier>(`/suppliers/${id}`, data).then((r) => r.data),
  remove: (id: string) => api.delete(`/suppliers/${id}`),
};
