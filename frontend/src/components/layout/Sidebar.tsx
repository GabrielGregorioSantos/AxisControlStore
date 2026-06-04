import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Tag,
  Layers,
  ArrowLeftRight,
  AlertTriangle,
  ShoppingCart,
  Users,
  Truck,
  DollarSign,
  BarChart3,
  UserCog,
  X,
  Plus,
  Wallet,
  TrendingDown,
  TrendingUp,
  Tags,
  Trophy,
  ShieldCheck,
  History,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { cn } from "@/lib/utils";
import { usePermissionsStore } from "@/store/permissions";
import { Permission } from "@/lib/permissions";

type NavItem = {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  disabled?: boolean;
  permissions?: Permission[]; // se vazio, mostra para todos
};

const groups: { title: string; items: NavItem[] }[] = [
  {
    title: "Visão geral",
    items: [{ to: "/", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Estoque",
    items: [
      { to: "/products", label: "Produtos", icon: Package, permissions: ["products:read"] },
      { to: "/categories", label: "Categorias", icon: Layers, permissions: ["categories:manage", "products:read"] },
      { to: "/brands", label: "Marcas", icon: Tag, permissions: ["brands:manage", "products:read"] },
      { to: "/movements", label: "Movimentações", icon: ArrowLeftRight, permissions: ["stock:read", "stock:movement"] },
      { to: "/low-stock", label: "Alertas de estoque", icon: AlertTriangle, permissions: ["stock:read", "products:read"] },
    ],
  },
  {
    title: "Comercial",
    items: [
      { to: "/sales/new", label: "Nova venda (PDV)", icon: Plus, permissions: ["sales:create"] },
      { to: "/sales", label: "Vendas", icon: ShoppingCart, permissions: ["sales:read"] },
      { to: "/customers", label: "Clientes", icon: Users, permissions: ["customers:read"] },
      { to: "/suppliers", label: "Fornecedores", icon: Truck, permissions: ["suppliers:read"] },
    ],
  },
  {
    title: "Financeiro",
    items: [
      { to: "/finance", label: "Painel financeiro", icon: DollarSign, permissions: ["finance:read"] },
      { to: "/finance/cashflow", label: "Fluxo de caixa", icon: Wallet, permissions: ["finance:read"] },
      { to: "/finance/payables", label: "Contas a pagar", icon: TrendingDown, permissions: ["finance:read", "finance:pay"] },
      { to: "/finance/receivables", label: "Contas a receber", icon: TrendingUp, permissions: ["finance:read", "finance:receive"] },
      { to: "/finance/categories", label: "Categorias financeiras", icon: Tags, permissions: ["finance:manage"] },
    ],
  },
  {
    title: "Pessoas e acesso",
    items: [
      { to: "/employees", label: "Funcionários", icon: UserCog, permissions: ["employees:read"] },
      { to: "/users", label: "Usuários do sistema", icon: ShieldCheck, permissions: ["users:read", "users:manage"] },
      { to: "/commissions", label: "Comissões e ranking", icon: Trophy, permissions: ["commissions:read"] },
    ],
  },
  {
    title: "Relatórios",
    items: [
      { to: "/reports", label: "Central de relatórios", icon: BarChart3, permissions: ["reports:read"] },
    ],
  },
  {
    title: "Administração",
    items: [
      { to: "/audit", label: "Auditoria", icon: History, permissions: ["audit:read"] },
    ],
  },
];

export function Sidebar({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const has = usePermissionsStore((s) => s.has);
  const loaded = usePermissionsStore((s) => s.loaded);

  // filtra itens conforme permissões; enquanto não carregou, mostra tudo
  function canSee(item: NavItem): boolean {
    if (!item.permissions || item.permissions.length === 0) return true;
    if (!loaded) return true;
    return has(...item.permissions);
  }

  const filteredGroups = groups
    .map((g) => ({ ...g, items: g.items.filter(canSee) }))
    .filter((g) => g.items.length > 0);

  return (
    <>
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={cn(
          "fixed lg:sticky top-0 left-0 z-40 h-screen w-64 shrink-0 border-r bg-card transition-transform duration-300 lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b">
          <Logo />
          <button
            onClick={onClose}
            className="lg:hidden rounded-md p-1.5 hover:bg-accent"
            aria-label="Fechar menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="px-3 py-4 space-y-6 overflow-y-auto h-[calc(100vh-4rem)]">
          {filteredGroups.map((group) => (
            <div key={group.title}>
              <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group.title}
              </p>
              <ul className="space-y-1">
                {group.items.map((item) => (
                  <li key={item.to}>
                    {item.disabled ? (
                      <span className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground/60 cursor-not-allowed">
                        <item.icon className="h-4 w-4" />
                        <span className="flex-1">{item.label}</span>
                        <span className="text-[10px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded-full">
                          em breve
                        </span>
                      </span>
                    ) : (
                      <NavLink
                        to={item.to}
                        end={item.to === "/" || item.to === "/finance"}
                        onClick={onClose}
                        className={({ isActive }) =>
                          cn(
                            "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                            isActive
                              ? "bg-primary/15 text-primary"
                              : "text-foreground/70 hover:bg-accent hover:text-foreground"
                          )
                        }
                      >
                        <item.icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </NavLink>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
