/**
 * Matriz de permissões por papel.
 * Cada permissão é uma string no formato "modulo:acao".
 * Ações comuns: read, create, update, delete, manage (atalho para tudo).
 */

export type Permission =
  // Inventory
  | "products:read" | "products:create" | "products:update" | "products:delete"
  | "categories:manage" | "brands:manage"
  | "stock:read" | "stock:movement"
  // Commercial
  | "suppliers:read" | "suppliers:manage"
  | "customers:read" | "customers:manage"
  | "sales:read" | "sales:create" | "sales:cancel"
  // Finance
  | "finance:read" | "finance:manage"
  | "finance:pay" | "finance:receive"
  // People
  | "employees:read" | "employees:manage"
  | "users:read" | "users:manage"
  | "commissions:read"
  // Reports
  | "reports:read"
  // Audit
  | "audit:read"
  // Settings
  | "settings:manage";

export type Role =
  | "OWNER"
  | "ADMIN"
  | "MANAGER"
  | "SELLER"
  | "STOCK"
  | "FINANCE"
  | "VIEWER";

const ALL: Permission[] = [
  "products:read", "products:create", "products:update", "products:delete",
  "categories:manage", "brands:manage",
  "stock:read", "stock:movement",
  "suppliers:read", "suppliers:manage",
  "customers:read", "customers:manage",
  "sales:read", "sales:create", "sales:cancel",
  "finance:read", "finance:manage", "finance:pay", "finance:receive",
  "employees:read", "employees:manage",
  "users:read", "users:manage",
  "commissions:read",
  "reports:read",
  "audit:read",
  "settings:manage",
];

const READ_ONLY: Permission[] = [
  "products:read",
  "stock:read",
  "suppliers:read",
  "customers:read",
  "sales:read",
  "finance:read",
  "employees:read",
  "commissions:read",
  "reports:read",
];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  OWNER: ALL,
  ADMIN: ALL.filter((p) => p !== "users:manage" ? true : true), // ADMIN tem tudo exceto pode ser limitado se necessário
  MANAGER: [
    "products:read", "products:create", "products:update",
    "categories:manage", "brands:manage",
    "stock:read", "stock:movement",
    "suppliers:read", "suppliers:manage",
    "customers:read", "customers:manage",
    "sales:read", "sales:create", "sales:cancel",
    "finance:read",
    "employees:read",
    "commissions:read",
    "reports:read",
    "audit:read",
  ],
  SELLER: [
    "products:read",
    "stock:read",
    "customers:read", "customers:manage",
    "sales:read", "sales:create",
    "commissions:read",
  ],
  STOCK: [
    "products:read", "products:create", "products:update",
    "categories:manage", "brands:manage",
    "stock:read", "stock:movement",
    "suppliers:read", "suppliers:manage",
  ],
  FINANCE: [
    "products:read",
    "customers:read",
    "sales:read",
    "suppliers:read",
    "finance:read", "finance:manage", "finance:pay", "finance:receive",
    "reports:read",
  ],
  VIEWER: READ_ONLY,
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function permissionsOf(role: Role): Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export const ROLE_LABEL: Record<Role, string> = {
  OWNER: "Proprietário",
  ADMIN: "Administrador",
  MANAGER: "Gerente",
  SELLER: "Vendedor",
  STOCK: "Estoquista",
  FINANCE: "Financeiro",
  VIEWER: "Visualizador",
};
