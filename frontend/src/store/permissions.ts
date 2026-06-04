import { create } from "zustand";
import { api } from "@/lib/api";
import { Permission, Role } from "@/lib/permissions";

type State = {
  loaded: boolean;
  role: Role | null;
  permissions: Permission[];
  fetch: () => Promise<void>;
  reset: () => void;
  has: (...perms: Permission[]) => boolean;
};

export const usePermissionsStore = create<State>((set, get) => ({
  loaded: false,
  role: null,
  permissions: [],
  async fetch() {
    try {
      const { data } = await api.get<{ role: Role; permissions: Permission[] }>(
        "/users/me/permissions"
      );
      set({
        loaded: true,
        role: data.role,
        permissions: data.permissions,
      });
    } catch {
      set({ loaded: true, role: null, permissions: [] });
    }
  },
  reset() {
    set({ loaded: false, role: null, permissions: [] });
  },
  has(...perms: Permission[]) {
    if (get().role === "OWNER") return true;
    const set = get().permissions;
    return perms.some((p) => set.includes(p));
  },
}));

/** Hook conveniente para verificar permissões */
export function usePermission(...perms: Permission[]): boolean {
  return usePermissionsStore((s) => s.has(...perms));
}
