import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Layers } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { reportsApi, ProfitabilityResponse } from "@/features/reports/api";
import { getApiErrorMessage } from "@/lib/api";
import { formatCurrency, formatNumber } from "@/lib/utils";

export default function ReportProfitabilityPage() {
  const { toast } = useToast();
  const [data, setData] = useState<ProfitabilityResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState(firstDayOfMonth());
  const [to, setTo] = useState(today());

  async function load() {
    setLoading(true);
    try {
      const res = await reportsApi.profitability({ from, to });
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
  }, [from, to]);

  const chartData = (data?.data ?? []).slice(0, 12).map((d) => ({
    name: d.name.length > 20 ? d.name.slice(0, 20) + "…" : d.name,
    Receita: d.revenue,
    Lucro: d.profit,
  }));

  const totalRevenue = data?.totals.revenue ?? 0;
  const totalProfit = data?.totals.profit ?? 0;
  const avgMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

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
        title="Lucratividade por categoria"
        description="Receita, lucro e margem por categoria de produto"
      />

      <PeriodFilter
        from={from}
        to={to}
        onChange={(f, t) => {
          setFrom(f);
          setTo(t);
        }}
        extraRight={
          <ExportButtons
            endpoint="/reports/profitability/export"
            filename="lucratividade-categoria"
            params={{ from, to }}
          />
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              Receita total
            </p>
            <p className="text-2xl font-bold text-primary mt-1">
              {formatCurrency(totalRevenue)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              Lucro total
            </p>
            <p className="text-2xl font-bold text-success mt-1">
              {formatCurrency(totalProfit)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              Margem média
            </p>
            <p
              className={`text-2xl font-bold mt-1 ${
                avgMargin < 0 ? "text-destructive" : "text-success"
              }`}
            >
              {avgMargin.toFixed(2)}%
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico */}
      {chartData.length > 0 && (
        <Card className="mb-4">
          <CardContent className="p-4 sm:p-6">
            <h3 className="font-semibold mb-1">Comparativo</h3>
            <p className="text-xs text-muted-foreground mb-4">
              Receita e lucro por categoria
            </p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={11}
                    width={120}
                  />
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
                  <Bar dataKey="Receita" fill="#0ea5e9" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="Lucro" fill="#22c55e" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabela */}
      <Card>
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Carregando...</div>
        ) : !data?.data.length ? (
          <div className="p-8 text-center text-muted-foreground">
            <Layers className="h-12 w-12 mx-auto mb-2 opacity-40" />
            Sem dados no período
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Categoria</TableHead>
                <TableHead className="text-right">Qtd vendida</TableHead>
                <TableHead className="text-right">Receita</TableHead>
                <TableHead className="text-right">Lucro</TableHead>
                <TableHead className="text-right">Margem</TableHead>
                <TableHead className="text-right">% da receita</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.data.map((c) => {
                const pct = totalRevenue > 0 ? (c.revenue / totalRevenue) * 100 : 0;
                return (
                  <TableRow key={c.categoryId ?? "no_cat"}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell className="text-right text-sm">
                      {formatNumber(c.quantity, 0)}
                    </TableCell>
                    <TableCell className="text-right font-bold">
                      {formatCurrency(c.revenue)}
                    </TableCell>
                    <TableCell className="text-right text-success">
                      {formatCurrency(c.profit)}
                    </TableCell>
                    <TableCell
                      className={`text-right font-medium ${
                        c.margin < 0 ? "text-destructive" : "text-success"
                      }`}
                    >
                      {c.margin.toFixed(2)}%
                    </TableCell>
                    <TableCell className="text-right text-sm">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-20 h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary"
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                        <span className="text-xs">{pct.toFixed(1)}%</span>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
