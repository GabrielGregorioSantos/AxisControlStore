/**
 * Espelho do backend — matriz de permissões.
 * Usado para esconder elementos da UI quando o usuário não tem acesso.
 * (A autoridade final continua sendo o backend.)
 */

export type Permission =
  | "products:read" | "products:create" | "products:update" | "products:delete"
  | "categories:manage" | "brands:manage"
  | "stock:read" | "stock:movement"
  | "suppliers:read" | "suppliers:manage"
  | "customers:read" | "customers:manage"
  | "sales:read" | "sales:create" | "sales:cancel"
  | "finance:read" | "finance:manage" | "finance:pay" | "finance:receive"
  | "employees:read" | "employees:manage"
  | "users:read" | "users:manage"
  | "commissions:read"
  | "reports:read"
  | "audit:read"
  | "settings:manage";

export type Role =
  | "OWNER"
  | "ADMIN"
  | "MANAGER"
  | "SELLER"
  | "STOCK"
  | "FINANCE"
  | "VIEWER";

export const ROLE_LABEL: Record<Role, string> = {
  OWNER: "Proprietário",
  ADMIN: "Administrador",
  MANAGER: "Gerente",
  SELLER: "Vendedor",
  STOCK: "Estoquista",
  FINANCE: "Financeiro",
  VIEWER: "Visualizador",
};

export const ROLES: Role[] = [
  "OWNER",
  "ADMIN",
  "MANAGER",
  "SELLER",
  "STOCK",
  "FINANCE",
  "VIEWER",
];
