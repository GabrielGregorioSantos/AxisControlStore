import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  AlertCircle,
  ArrowRight,
  PieChart as PieChartIcon,
  Activity,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/PageHeader";
import { useToast } from "@/components/ui/toast";
import {
  financeReportsApi,
  FinanceSummary,
  CashflowPoint,
  CategoryReport,
  MonthlyReport,
  EXPENSE_KIND_LABEL,
} from "@/features/finance/api";
import { getApiErrorMessage } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";

const COLORS = [
  "#0ea5e9",
  "#6366f1",
  "#22c55e",
  "#f59e0b",
  "#ec4899",
  "#a855f7",
  "#14b8a6",
  "#ef4444",
];

export default function FinanceDashboardPage() {
  const { toast } = useToast();
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [cashflow, setCashflow] = useState<CashflowPoint[]>([]);
  const [byCategory, setByCategory] = useState<CategoryReport["data"]>([]);
  const [monthly, setMonthly] = useState<MonthlyReport["data"]>([]);

  useEffect(() => {
    Promise.all([
      financeReportsApi.summary(),
      financeReportsApi.cashflow(),
      financeReportsApi.byCategory({ direction: "OUT" }),
      financeReportsApi.monthly({ months: 6 }),
    ])
      .then(([s, c, cat, m]) => {
        setSummary(s);
        setCashflow(c.data);
        setByCategory(cat.data);
        setMonthly(m.data);
      })
      .catch((err) =>
        toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" })
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats = summary
    ? [
        {
          label: "Entradas",
          value: formatCurrency(summary.cashFlow.in),
          icon: TrendingUp,
          color: "from-emerald-500 to-green-600",
          tone: "text-success",
        },
        {
          label: "Saídas",
          value: formatCurrency(summary.cashFlow.out),
          icon: TrendingDown,
          color: "from-red-500 to-rose-600",
          tone: "text-destructive",
        },
        {
          label: "Saldo",
          value: formatCurrency(summary.cashFlow.balance),
          icon: Wallet,
          color: "from-sky-500 to-blue-600",
          tone: summary.cashFlow.balance < 0 ? "text-destructive" : "text-primary",
        },
        {
          label: "Vencidas",
          value: formatCurrency(
            summary.payables.overdue + summary.receivables.overdue
          ),
          icon: AlertCircle,
          color: "from-amber-500 to-orange-600",
          tone: "text-warning",
        },
      ]
    : [];

  const cashflowData = cashflow.map((c) => ({
    date: new Date(c.date).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
    }),
    Entradas: c.in,
    Saídas: c.out,
    Saldo: c.balance,
  }));

  const monthlyData = monthly.map((m) => {
    const [y, mm] = m.month.split("-");
    return {
      month: `${mm}/${y.slice(2)}`,
      Entradas: m.in,
      Saídas: m.out,
      Lucro: m.net,
    };
  });

  const categoryData = byCategory.slice(0, 6).map((c) => ({
    name: c.category
      ? `${EXPENSE_KIND_LABEL[c.category.kind]} · ${c.category.name}`
      : "Sem categoria",
    value: c.amount,
  }));

  return (
    <div>
      <PageHeader
        title="Painel financeiro"
        description="Visão geral das finanças do seu negócio"
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    {s.label}
                  </p>
                  <p className={`text-xl sm:text-2xl font-bold mt-1.5 ${s.tone}`}>
                    {s.value}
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

      {/* Resumo Pagar / Receber */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold flex items-center gap-2">
                  <TrendingDown className="h-4 w-4 text-destructive" />
                  Contas a pagar
                </h3>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/finance/payables">
                    Ver tudo <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">A pagar</span>
                  <span className="font-bold text-warning">
                    {formatCurrency(summary.payables.pending)}{" "}
                    <span className="text-xs text-muted-foreground">
                      ({summary.payables.pendingCount})
                    </span>
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Vencidas</span>
                  <span className="font-bold text-destructive">
                    {formatCurrency(summary.payables.overdue)}{" "}
                    <span className="text-xs text-muted-foreground">
                      ({summary.payables.overdueCount})
                    </span>
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-success" />
                  Contas a receber
                </h3>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/finance/receivables">
                    Ver tudo <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">A receber</span>
                  <span className="font-bold text-primary">
                    {formatCurrency(summary.receivables.pending)}{" "}
                    <span className="text-xs text-muted-foreground">
                      ({summary.receivables.pendingCount})
                    </span>
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Inadimplentes</span>
                  <span className="font-bold text-destructive">
                    {formatCurrency(summary.receivables.overdue)}{" "}
                    <span className="text-xs text-muted-foreground">
                      ({summary.receivables.overdueCount})
                    </span>
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Fluxo de caixa - área */}
      <Card className="mb-6">
        <CardContent className="p-4 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" />
                Fluxo de caixa - 30 dias
              </h3>
              <p className="text-xs text-muted-foreground">
                Saldo acumulado e movimentação diária
              </p>
            </div>
          </div>
          <div className="h-72">
            {cashflowData.length === 0 ? (
              <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                Sem dados ainda
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cashflowData}>
                  <defs>
                    <linearGradient id="colorIn" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorBal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="date"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={11}
                    interval="preserveStartEnd"
                  />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                    formatter={(v: number) => formatCurrency(v)}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area
                    type="monotone"
                    dataKey="Entradas"
                    stroke="#22c55e"
                    fill="url(#colorIn)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="Saídas"
                    stroke="#ef4444"
                    fill="#ef4444"
                    fillOpacity={0.1}
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="Saldo"
                    stroke="#0ea5e9"
                    fill="url(#colorBal)"
                    strokeWidth={2.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Comparativo mensal + categorias */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <Card>
          <CardContent className="p-4 sm:p-6">
            <h3 className="font-semibold mb-1">Comparativo mensal</h3>
            <p className="text-xs text-muted-foreground mb-4">Últimos 6 meses</p>
            <div className="h-64">
              {monthlyData.length === 0 ? (
                <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                  Sem dados
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        background: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                      formatter={(v: number) => formatCurrency(v)}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="Entradas" fill="#22c55e" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Saídas" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Lucro" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-6">
            <h3 className="font-semibold flex items-center gap-2 mb-1">
              <PieChartIcon className="h-4 w-4" />
              Despesas por categoria
            </h3>
            <p className="text-xs text-muted-foreground mb-4">Top categorias de saída</p>
            <div className="h-64">
              {categoryData.length === 0 ? (
                <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                  Sem despesas categorizadas
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                    >
                      {categoryData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                      formatter={(v: number) => formatCurrency(v)}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            {categoryData.length > 0 && (
              <ul className="mt-3 space-y-1.5">
                {categoryData.map((c, i) => (
                  <li key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-sm shrink-0"
                        style={{ backgroundColor: COLORS[i % COLORS.length] }}
                      />
                      <span className="truncate max-w-[180px]">{c.name}</span>
                    </div>
                    <span className="font-medium">{formatCurrency(c.value)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Button asChild variant="outline" size="lg" className="justify-start h-auto py-4">
          <Link to="/finance/cashflow">
            <Wallet className="h-5 w-5" />
            <div className="text-left">
              <p className="font-semibold">Fluxo de caixa</p>
              <p className="text-xs text-muted-foreground">Entradas e saídas</p>
            </div>
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="justify-start h-auto py-4">
          <Link to="/finance/payables">
            <TrendingDown className="h-5 w-5" />
            <div className="text-left">
              <p className="font-semibold">A pagar</p>
              <p className="text-xs text-muted-foreground">Obrigações</p>
            </div>
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="justify-start h-auto py-4">
          <Link to="/finance/receivables">
            <TrendingUp className="h-5 w-5" />
            <div className="text-left">
              <p className="font-semibold">A receber</p>
              <p className="text-xs text-muted-foreground">Clientes</p>
            </div>
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="justify-start h-auto py-4">
          <Link to="/finance/categories">
            <PieChartIcon className="h-5 w-5" />
            <div className="text-left">
              <p className="font-semibold">Categorias</p>
              <p className="text-xs text-muted-foreground">Custos & receitas</p>
            </div>
          </Link>
        </Button>
      </div>
    </div>
  );
}
