import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  DollarSign,
  TrendingUp,
  ShoppingCart,
  Percent,
} from "lucide-react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/PageHeader";
import { useToast } from "@/components/ui/toast";
import {
  PeriodFilter,
  firstDayOfMonth,
  today,
} from "@/features/reports/PeriodFilter";
import { ExportButtons } from "@/features/reports/ExportButtons";
import {
  reportsApi,
  SalesByPeriodResponse,
} from "@/features/reports/api";
import { getApiErrorMessage } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function ReportSalesPage() {
  const { toast } = useToast();
  const [data, setData] = useState<SalesByPeriodResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState(firstDayOfMonth());
  const [to, setTo] = useState(today());
  const [granularity, setGranularity] = useState<"day" | "week" | "month">("day");

  async function load() {
    setLoading(true);
    try {
      const res = await reportsApi.salesByPeriod({ from, to, granularity });
      setData(res);
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to, granularity]);

  const totals = data?.totals;
  const avgTicket =
    totals && totals.count > 0 ? totals.revenue / totals.count : 0;

  const chartData = (data?.series ?? []).map((s) => ({
    label: s.period,
    Faturamento: s.revenue,
    Lucro: s.profit,
    Vendas: s.count,
  }));

  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/reports">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <span className="text-sm text-muted-foreground">Relatórios</span>
      </div>

      <PageHeader
        title="Vendas por período"
        description="Faturamento, lucro e quantidade de vendas no período"
      />

      <PeriodFilter
        from={from}
        to={to}
        onChange={(f, t) => {
          setFrom(f);
          setTo(t);
        }}
        extraRight={
          <div className="flex items-end gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Agrupamento</Label>
              <Select
                value={granularity}
                onChange={(e) => setGranularity(e.target.value as "day" | "week" | "month")}
              >
                <option value="day">Diário</option>
                <option value="week">Semanal</option>
                <option value="month">Mensal</option>
              </Select>
            </div>
            <ExportButtons
              endpoint="/reports/sales/export"
              filename="relatorio-vendas"
              params={{ from, to, granularity }}
            />
          </div>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">
                  Vendas
                </p>
                <p className="text-2xl font-bold">{totals?.count ?? 0}</p>
              </div>
              <ShoppingCart className="h-8 w-8 text-primary/60" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">
                  Faturamento
                </p>
                <p className="text-2xl font-bold text-primary">
                  {formatCurrency(totals?.revenue ?? 0)}
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-primary/60" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">
                  Lucro
                </p>
                <p className="text-2xl font-bold text-success">
                  {formatCurrency(totals?.profit ?? 0)}
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-success/60" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground">
                  Ticket médio
                </p>
                <p className="text-2xl font-bold">{formatCurrency(avgTicket)}</p>
              </div>
              <Percent className="h-8 w-8 text-muted-foreground/60" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico */}
      <Card className="mb-4">
        <CardContent className="p-4 sm:p-6">
          <h3 className="font-semibold mb-1">Série temporal</h3>
          <p className="text-xs text-muted-foreground mb-4">
            Faturamento, lucro e quantidade de vendas
          </p>
          <div className="h-72">
            {chartData.length === 0 ? (
              <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                Sem dados no período
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="label" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <YAxis
                    yAxisId="money"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={11}
                  />
                  <YAxis
                    yAxisId="count"
                    orientation="right"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={11}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                    formatter={(v: number, name: string) =>
                      name === "Vendas" ? v : formatCurrency(v)
                    }
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar yAxisId="money" dataKey="Faturamento" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  <Bar yAxisId="money" dataKey="Lucro" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  <Line
                    yAxisId="count"
                    type="monotone"
                    dataKey="Vendas"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Tabela de vendas */}
      <Card>
        <div className="p-4 border-b">
          <h3 className="font-semibold">
            Vendas detalhadas{" "}
            <span className="text-sm text-muted-foreground font-normal">
              ({data?.sales.length ?? 0})
            </span>
          </h3>
        </div>
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Carregando...</div>
        ) : !data?.sales.length ? (
          <div className="p-8 text-center text-muted-foreground">
            Nenhuma venda no período
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nº</TableHead>
                <TableHead>Data</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Vendedor</TableHead>
                <TableHead className="text-right">Itens</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Lucro</TableHead>
                <TableHead>Pagamento</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.sales.slice(0, 100).map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-mono font-medium">#{s.saleNumber}</TableCell>
                  <TableCell className="text-sm">{formatDate(s.saleDate)}</TableCell>
                  <TableCell>{s.customer?.name ?? "—"}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {s.seller?.name ?? "—"}
                  </TableCell>
                  <TableCell className="text-right text-sm">{s._count.items}</TableCell>
                  <TableCell className="text-right font-bold">
                    {formatCurrency(s.total)}
                  </TableCell>
                  <TableCell className="text-right text-success">
                    {formatCurrency(s.profit)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{s.paymentStatus}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        {data && data.sales.length > 100 && (
          <div className="p-3 text-center text-xs text-muted-foreground border-t">
            Mostrando 100 de {data.sales.length} vendas — exporte para ver todas
          </div>
        )}
      </Card>
    </div>
  );
}
