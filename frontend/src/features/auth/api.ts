import { api } from "@/lib/api";
import { AuthTenant, AuthUser } from "@/store/auth";

export type AuthResponse = {
  token: string;
  user: AuthUser;
  tenant: AuthTenant;
};

export type RegisterPayload = {
  company: {
    name: string;
    legalName?: string;
    cnpj?: string;
    email: string;
    phone?: string;
  };
  user: {
    name: string;
    email: string;
    password: string;
  };
};

export type LoginPayload = {
  email: string;
  password: string;
};

export const authApi = {
  register: (p: RegisterPayload) =>
    api.post<AuthResponse>("/auth/register", p).then((r) => r.data),
  login: (p: LoginPayload) =>
    api.post<AuthResponse>("/auth/login", p).then((r) => r.data),
  me: () => api.get<{ user: AuthUser; tenant: AuthTenant }>("/auth/me").then((r) => r.data),
};
