import { api } from "@/lib/api";
import { Paginated } from "@/features/inventory/api";
import { Role } from "@/lib/permissions";

export type Employee = {
  id: string;
  userId?: string | null;
  name: string;
  document?: string | null;
  position?: string | null;
  phone?: string | null;
  email?: string | null;
  salary?: string | number | null;
  commission?: string | number | null;
  hiredAt?: string | null;
  active: boolean;
  notes?: string | null;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
    role: Role;
  } | null;
  stats?: {
    salesCount: number;
    totalSold: number;
    totalProfit: number;
  };
};

export const employeesApi = {
  list: (params: { page?: number; pageSize?: number; q?: string; active?: boolean }) =>
    api.get<Paginated<Employee>>("/employees", { params }).then((r) => r.data),
  get: (id: string) => api.get<Employee>(`/employees/${id}`).then((r) => r.data),
  create: (data: Partial<Employee>) =>
    api.post<Employee>("/employees", data).then((r) => r.data),
  update: (id: string, data: Partial<Employee>) =>
    api.put<Employee>(`/employees/${id}`, data).then((r) => r.data),
  remove: (id: string) => api.delete(`/employees/${id}`),
};
