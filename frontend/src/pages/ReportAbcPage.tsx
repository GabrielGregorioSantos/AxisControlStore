import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, BarChart3 } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Line,
  ComposedChart,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { reportsApi, AbcResponse } from "@/features/reports/api";
import { getApiErrorMessage } from "@/lib/api";
import { formatCurrency, formatNumber } from "@/lib/utils";

const CLASS_VARIANT: Record<"A" | "B" | "C", "success" | "warning" | "secondary"> = {
  A: "success",
  B: "warning",
  C: "secondary",
};

export default function ReportAbcPage() {
  const { toast } = useToast();
  const [data, setData] = useState<AbcResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState(firstDayOfMonth());
  const [to, setTo] = useState(today());
  const [classFilter, setClassFilter] = useState<"" | "A" | "B" | "C">("");

  async function load() {
    setLoading(true);
    try {
      const res = await reportsApi.productAbc({ from, to });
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

  const items = data?.items ?? [];
  const filtered = classFilter ? items.filter((i) => i.classification === classFilter) : items;

  const chartData = items.slice(0, 20).map((i) => ({
    name: i.sku,
    Receita: i.revenue,
    Acumulado: i.cumulativePct,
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
        title="Curva ABC de produtos"
        description="Classificação por participação no faturamento"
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
            endpoint="/reports/products/abc/export"
            filename="curva-abc"
            params={{ from, to }}
          />
        }
      />

      {/* Resumo das classes */}
      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <Card
            className={`cursor-pointer transition-all ${classFilter === "A" ? "ring-2 ring-success" : ""}`}
            onClick={() => setClassFilter(classFilter === "A" ? "" : "A")}
          >
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-1">
                <Badge variant="success" className="text-base px-3 py-1">
                  Classe A
                </Badge>
                <span className="text-xs text-muted-foreground">80% receita</span>
              </div>
              <p className="text-3xl font-bold mt-2">{data.summary.A.count}</p>
              <p className="text-sm text-muted-foreground">
                produtos · {formatCurrency(data.summary.A.revenue)}
              </p>
            </CardContent>
          </Card>
          <Card
            className={`cursor-pointer transition-all ${classFilter === "B" ? "ring-2 ring-warning" : ""}`}
            onClick={() => setClassFilter(classFilter === "B" ? "" : "B")}
          >
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-1">
                <Badge variant="warning" className="text-base px-3 py-1">
                  Classe B
                </Badge>
                <span className="text-xs text-muted-foreground">15% receita</span>
              </div>
              <p className="text-3xl font-bold mt-2">{data.summary.B.count}</p>
              <p className="text-sm text-muted-foreground">
                produtos · {formatCurrency(data.summary.B.revenue)}
              </p>
            </CardContent>
          </Card>
          <Card
            className={`cursor-pointer transition-all ${classFilter === "C" ? "ring-2 ring-muted-foreground" : ""}`}
            onClick={() => setClassFilter(classFilter === "C" ? "" : "C")}
          >
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-1">
                <Badge variant="secondary" className="text-base px-3 py-1">
                  Classe C
                </Badge>
                <span className="text-xs text-muted-foreground">5% receita</span>
              </div>
              <p className="text-3xl font-bold mt-2">{data.summary.C.count}</p>
              <p className="text-sm text-muted-foreground">
                produtos · {formatCurrency(data.summary.C.revenue)}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Gráfico Pareto */}
      {chartData.length > 0 && (
        <Card className="mb-4">
          <CardContent className="p-4 sm:p-6">
            <h3 className="font-semibold mb-1">Gráfico de Pareto — Top 20</h3>
            <p className="text-xs text-muted-foreground mb-4">
              Receita por produto e % acumulada
            </p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="name"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={10}
                    angle={-30}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis
                    yAxisId="money"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={11}
                  />
                  <YAxis
                    yAxisId="pct"
                    orientation="right"
                    domain={[0, 100]}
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
                      name === "Acumulado" ? `${v.toFixed(1)}%` : formatCurrency(v)
                    }
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar yAxisId="money" dataKey="Receita" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  <Line
                    yAxisId="pct"
                    type="monotone"
                    dataKey="Acumulado"
                    stroke="#f59e0b"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabela */}
      <Card>
        <div className="p-4 border-b flex items-center justify-between">
          <h3 className="font-semibold">
            Ranking{" "}
            <span className="text-sm text-muted-foreground font-normal">
              ({filtered.length})
            </span>
          </h3>
          {classFilter && (
            <Button size="sm" variant="ghost" onClick={() => setClassFilter("")}>
              Limpar filtro
            </Button>
          )}
        </div>
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Carregando...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <BarChart3 className="h-12 w-12 mx-auto mb-2 opacity-40" />
            Sem dados no período
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">#</TableHead>
                <TableHead className="w-20">Classe</TableHead>
                <TableHead>Produto</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead className="text-right">Qtd</TableHead>
                <TableHead className="text-right">Receita</TableHead>
                <TableHead className="text-right">% Total</TableHead>
                <TableHead className="text-right">% Acumulado</TableHead>
                <TableHead className="text-right">Estoque</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.slice(0, 200).map((i) => (
                <TableRow key={i.productId}>
                  <TableCell className="font-mono text-sm">{i.rank}</TableCell>
                  <TableCell>
                    <Badge variant={CLASS_VARIANT[i.classification]}>
                      {i.classification}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{i.name}</div>
                    <div className="text-xs text-muted-foreground font-mono">
                      {i.sku}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {i.category ?? "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatNumber(i.quantity, 0)} {i.unit}
                  </TableCell>
                  <TableCell className="text-right font-bold">
                    {formatCurrency(i.revenue)}
                  </TableCell>
                  <TableCell className="text-right text-sm">
                    {i.revenuePct.toFixed(2)}%
                  </TableCell>
                  <TableCell className="text-right text-sm">
                    <div className="flex items-center justify-end gap-2">
                      <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary"
                          style={{ width: `${Math.min(100, i.cumulativePct)}%` }}
                        />
                      </div>
                      <span className="text-xs">{i.cumulativePct.toFixed(1)}%</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right text-sm text-muted-foreground">
                    {formatNumber(i.currentStock, 0)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
