import { useEffect, useState } from "react";
import {
  Package,
  AlertTriangle,
  Layers,
  Boxes,
  ArrowRight,
  Sparkles,
  DollarSign,
  ShoppingCart,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/PageHeader";
import { useToast } from "@/components/ui/toast";
import { useAuthStore } from "@/store/auth";
import { productsApi, movementsApi, Product } from "@/features/inventory/api";
import { salesApi, SalesSummary } from "@/features/sales/api";
import { customersApi, CustomerSummary } from "@/features/customers/api";
import { getApiErrorMessage } from "@/lib/api";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

type Summary = {
  totalProducts: number;
  activeProducts: number;
  lowStockProducts: number;
  totalStockUnits: number;
};

const CHART_COLORS = ["#0ea5e9", "#6366f1", "#22c55e", "#f59e0b", "#ec4899", "#a855f7"];

export default function DashboardPage() {
  const { toast } = useToast();
  const { user, tenant } = useAuthStore();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [salesSummary, setSalesSummary] = useState<SalesSummary | null>(null);
  const [customerSummary, setCustomerSummary] = useState<CustomerSummary | null>(null);
  const [lowStock, setLowStock] = useState<Product[]>([]);
  const [movByDay, setMovByDay] = useState<
    { day: string; entradas: number; saidas: number }[]
  >([]);

  useEffect(() => {
    Promise.all([
      productsApi.summary(),
      productsApi.lowStock(),
      movementsApi.list({ page: 1, pageSize: 200 }),
      salesApi.summary().catch(() => null),
      customersApi.summary().catch(() => null),
    ])
      .then(([sum, low, movs, sales, customers]) => {
        setSummary(sum);
        setLowStock(low.slice(0, 5));
        if (sales) setSalesSummary(sales);
        if (customers) setCustomerSummary(customers);

        const days: Record<string, { entradas: number; saidas: number }> = {};
        const now = new Date();
        for (let i = 6; i >= 0; i--) {
          const d = new Date(now);
          d.setDate(d.getDate() - i);
          const key = d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
          days[key] = { entradas: 0, saidas: 0 };
        }
        movs.data.forEach((m) => {
          const d = new Date(m.createdAt);
          const key = d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
          if (!(key in days)) return;
          const q = Number(m.quantity);
          if (q >= 0) days[key].entradas += q;
          else days[key].saidas += Math.abs(q);
        });
        setMovByDay(Object.entries(days).map(([day, v]) => ({ day, ...v })));
      })
      .catch((err) =>
        toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" })
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats = [
    {
      label: "Faturamento total",
      value: formatCurrency(salesSummary?.revenue ?? 0),
      icon: DollarSign,
      color: "from-emerald-500 to-green-600",
    },
    {
      label: "Lucro acumulado",
      value: formatCurrency(salesSummary?.profit ?? 0),
      icon: TrendingUp,
      color: "from-sky-500 to-blue-600",
    },
    {
      label: "Vendas realizadas",
      value: salesSummary?.salesCount ?? 0,
      icon: ShoppingCart,
      color: "from-violet-500 to-purple-600",
    },
    {
      label: "Clientes cadastrados",
      value: customerSummary?.total ?? 0,
      icon: Users,
      color: "from-pink-500 to-rose-600",
    },
  ];

  const inventoryStats = [
    {
      label: "Total produtos",
      value: summary?.totalProducts ?? 0,
      icon: Package,
    },
    {
      label: "Produtos ativos",
      value: summary?.activeProducts ?? 0,
      icon: Layers,
    },
    {
      label: "Estoque baixo",
      value: summary?.lowStockProducts ?? 0,
      icon: AlertTriangle,
    },
    {
      label: "Unidades em estoque",
      value: formatNumber(summary?.totalStockUnits ?? 0, 0),
      icon: Boxes,
    },
  ];

  const topProductsData = (salesSummary?.topProducts ?? []).map((t) => ({
    name: t.product?.name ?? t.productId.slice(0, 6),
    value: t.quantity,
  }));

  return (
    <div>
      <PageHeader
        title={`Olá, ${user?.name?.split(" ")[0] ?? "bem-vindo"} 👋`}
        description={`${tenant?.name} · Visão geral do seu negócio`}
      />

      {/* Banner */}
      <div className="mb-6 rounded-xl bg-gradient-to-br from-primary via-accent to-purple-600 text-primary-foreground p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -right-20 bottom-0 h-60 w-60 rounded-full bg-white/5 blur-3xl" />
        <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="h-4 w-4" />
              <span className="text-xs uppercase tracking-wider opacity-90">
                AxisControl by GregEstoque
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold">
              Bem-vindo ao seu painel de gestão
            </h2>
            <p className="text-sm opacity-90 mt-1">
              Acompanhe estoque, vendas e finanças em um só lugar
            </p>
          </div>
          <Button asChild variant="secondary" size="lg">
            <Link to="/sales/new">
              <ShoppingCart className="h-4 w-4" /> Nova venda
            </Link>
          </Button>
        </div>
      </div>

      {/* KPIs de vendas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        {stats.map((s) => (
          <Card key={s.label} className="overflow-hidden">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">
                    {s.label}
                  </p>
                  <p className="text-xl sm:text-2xl font-bold mt-1.5">
                    {summary === null ? <Skeleton className="h-8 w-20" /> : s.value}
                  </p>
                </div>
                <div
                  className={`h-10 w-10 rounded-lg bg-gradient-to-br ${s.color} flex items-center justify-center shadow-sm`}
                >
                  <s.icon className="h-5 w-5 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Estoque cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {inventoryStats.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <s.icon className="h-3.5 w-3.5" />
                <p className="text-[11px] uppercase tracking-wider">{s.label}</p>
              </div>
              <p className="text-2xl font-bold">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <Card className="lg:col-span-2">
          <CardContent className="p-4 sm:p-6">
            <h3 className="font-semibold mb-1">Movimentação dos últimos 7 dias</h3>
            <p className="text-xs text-muted-foreground mb-4">
              Entradas e saídas de estoque
            </p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={movByDay}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="entradas" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="saidas" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-6">
            <h3 className="font-semibold mb-1">Produtos mais vendidos</h3>
            <p className="text-xs text-muted-foreground mb-4">Top 5 em quantidade</p>
            <div className="h-64">
              {topProductsData.length === 0 ? (
                <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                  Sem vendas ainda
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={topProductsData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={70}
                      label
                    >
                      {topProductsData.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Low stock list */}
      <Card>
        <CardContent className="p-4 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold">Alertas de estoque baixo</h3>
              <p className="text-xs text-muted-foreground">
                Produtos próximos do mínimo
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/low-stock">
                Ver todos <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>

          {lowStock.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              Nenhum alerta no momento ✅
            </p>
          ) : (
            <ul className="space-y-2">
              {lowStock.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between p-3 rounded-lg border bg-warning/5"
                >
                  <div>
                    <p className="font-medium text-sm">{p.name}</p>
                    <p className="text-xs text-muted-foreground font-mono">{p.sku}</p>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <AlertTriangle className="h-4 w-4 text-warning" />
                    <span className="font-semibold text-warning">
                      {formatNumber(Number(p.stockQty), 0)} {p.unit}
                    </span>
                    <span className="text-muted-foreground">
                      / mín {formatNumber(Number(p.minStock), 0)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
