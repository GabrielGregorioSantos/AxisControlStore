import { create } from "zustand";
import { persist } from "zustand/middleware";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export type AuthTenant = {
  id: string;
  name: string;
};

type AuthState = {
  token: string | null;
  user: AuthUser | null;
  tenant: AuthTenant | null;
  isAuthenticated: boolean;
  setAuth: (data: { token: string; user: AuthUser; tenant: AuthTenant }) => void;
  logout: () => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      tenant: null,
      isAuthenticated: false,
      setAuth: ({ token, user, tenant }) =>
        set({ token, user, tenant, isAuthenticated: true }),
      logout: () =>
        set({ token: null, user: null, tenant: null, isAuthenticated: false }),
    }),
    { name: "axiscontrol.auth" }
  )
);
