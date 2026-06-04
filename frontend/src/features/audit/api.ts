import { api } from "@/lib/api";

export type AuditAction =
  | "CREATE"
  | "UPDATE"
  | "DELETE"
  | "LOGIN"
  | "LOGOUT"
  | "LOGIN_FAILED"
  | "CANCEL"
  | "PAY"
  | "RECEIVE"
  | "ROLE_CHANGE"
  | "USER_DEACTIVATE"
  | "USER_ACTIVATE"
  | "PASSWORD_CHANGE"
  | "OTHER";

export interface AuditLog {
  id: string;
  tenantId: string | null;
  userId: string | null;
  userName: string | null;
  userEmail: string | null;
  action: AuditAction;
  entityType: string;
  entityId: string | null;
  entityLabel: string | null;
  message: string | null;
  before: unknown;
  after: unknown;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

export interface AuditListParams {
  page?: number;
  pageSize?: number;
  from?: string;
  to?: string;
  userId?: string;
  action?: AuditAction;
  entityType?: string;
  entityId?: string;
  q?: string;
}

export interface AuditListResponse {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  items: AuditLog[];
}

export interface AuditFilters {
  actions: AuditAction[];
  entityTypes: string[];
  users: { id: string; name: string | null; email: string | null }[];
}

export const auditApi = {
  list: (params?: AuditListParams) =>
    api.get<AuditListResponse>("/audit", { params }).then((r) => r.data),
  detail: (id: string) =>
    api.get<AuditLog>(`/audit/${id}`).then((r) => r.data),
  filters: () => api.get<AuditFilters>("/audit/filters").then((r) => r.data),
};

export const ACTION_LABEL: Record<AuditAction, string> = {
  CREATE: "Criação",
  UPDATE: "Atualização",
  DELETE: "Exclusão",
  LOGIN: "Login",
  LOGOUT: "Logout",
  LOGIN_FAILED: "Falha de login",
  CANCEL: "Cancelamento",
  PAY: "Pagamento",
  RECEIVE: "Recebimento",
  ROLE_CHANGE: "Mudança de papel",
  USER_DEACTIVATE: "Desativação",
  USER_ACTIVATE: "Ativação",
  PASSWORD_CHANGE: "Troca de senha",
  OTHER: "Outro",
};

export const ACTION_COLOR: Record<AuditAction, string> = {
  CREATE: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  UPDATE: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  DELETE: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
  LOGIN: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
  LOGOUT: "bg-slate-100 text-slate-800 dark:bg-slate-900/40 dark:text-slate-300",
  LOGIN_FAILED: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
  CANCEL: "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300",
  PAY: "bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300",
  RECEIVE: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/40 dark:text-cyan-300",
  ROLE_CHANGE: "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300",
  USER_DEACTIVATE: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  USER_ACTIVATE: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  PASSWORD_CHANGE: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300",
  OTHER: "bg-slate-100 text-slate-800 dark:bg-slate-900/40 dark:text-slate-300",
};
