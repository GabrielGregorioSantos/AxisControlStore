import { api } from "@/lib/api";
import { Paginated } from "@/features/inventory/api";
import { Role } from "@/lib/permissions";

export type SystemUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  lastLogin?: string | null;
  createdAt: string;
};

export const usersApi = {
  list: (params: { page?: number; pageSize?: number; q?: string; role?: string; active?: boolean }) =>
    api.get<Paginated<SystemUser>>("/users", { params }).then((r) => r.data),
  get: (id: string) => api.get<SystemUser>(`/users/${id}`).then((r) => r.data),
  create: (data: {
    name: string;
    email: string;
    password: string;
    role: Role;
    active?: boolean;
  }) => api.post<SystemUser>("/users", data).then((r) => r.data),
  update: (id: string, data: Partial<SystemUser>) =>
    api.put<SystemUser>(`/users/${id}`, data).then((r) => r.data),
  changePassword: (id: string, password: string) =>
    api.post(`/users/${id}/change-password`, { password }),
  remove: (id: string) => api.delete(`/users/${id}`),
};
