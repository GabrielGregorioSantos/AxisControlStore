import { useEffect, useMemo, useState } from "react";
import {
  Trophy,
  DollarSign,
  TrendingUp,
  ShoppingCart,
  Crown,
  Medal,
  Filter,
} from "lucide-react";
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
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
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
import { EmptyState } from "@/components/EmptyState";
import { useToast } from "@/components/ui/toast";
import { commissionsApi, RankingItem } from "@/features/commissions/api";
import { ROLE_LABEL } from "@/lib/permissions";
import { getApiErrorMessage } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";

function firstDayOfMonth() {
  const d = new Date();
  d.setDate(1);
  return d.toISOString().slice(0, 10);
}
function today() {
  return new Date().toISOString().slice(0, 10);
}

const RANK_ICONS = [
  { icon: Crown, color: "text-amber-500" },
  { icon: Medal, color: "text-slate-400" },
  { icon: Medal, color: "text-amber-700" },
];

export default function CommissionsPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<RankingItem[]>([]);
  const [totals, setTotals] = useState({
    salesCount: 0,
    totalSold: 0,
    totalProfit: 0,
    commissionAmount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState(firstDayOfMonth());
  const [to, setTo] = useState(today());

  async function load() {
    setLoading(true);
    try {
      const res = await commissionsApi.ranking({ from, to });
      setItems(res.data);
      setTotals(res.totals);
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

  const chartData = useMemo(
    () =>
      items.slice(0, 10).map((i) => ({
        name: i.user?.name?.split(" ")[0] ?? "—",
        Vendas: i.totalSold,
        Lucro: i.totalProfit,
        Comissão: i.commissionAmount,
      })),
    [items]
  );

  return (
    <div>
      <PageHeader
        title="Comissões e ranking de vendedores"
        description="Desempenho da equipe comercial no período"
      />

      {/* Filtro de período */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row items-end gap-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground mr-2">
              <Filter className="h-4 w-4" />
              <span>Período:</span>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">De</Label>
              <Input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Até</Label>
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
            <div className="flex flex-wrap gap-2 sm:ml-auto">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setFrom(firstDayOfMonth());
                  setTo(today());
                }}
              >
                Este mês
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const d = new Date();
                  d.setMonth(d.getMonth() - 1, 1);
                  const start = d.toISOString().slice(0, 10);
                  d.setMonth(d.getMonth() + 1, 0);
                  setFrom(start);
                  setTo(d.toISOString().slice(0, 10));
                }}
              >
                Mês passado
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const d = new Date();
                  d.setDate(d.getDate() - 30);
                  setFrom(d.toISOString().slice(0, 10));
                  setTo(today());
                }}
              >
                Últimos 30d
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Totais */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <ShoppingCart className="h-3.5 w-3.5" />
              <p className="text-[11px] uppercase tracking-wider">Vendas</p>
            </div>
            <p className="text-2xl font-bold">{totals.salesCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <DollarSign className="h-3.5 w-3.5" />
              <p className="text-[11px] uppercase tracking-wider">Faturamento</p>
            </div>
            <p className="text-2xl font-bold text-primary">
              {formatCurrency(totals.totalSold)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <TrendingUp className="h-3.5 w-3.5" />
              <p className="text-[11px] uppercase tracking-wider">Lucro</p>
            </div>
            <p className="text-2xl font-bold text-success">
              {formatCurrency(totals.totalProfit)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Trophy className="h-3.5 w-3.5" />
              <p className="text-[11px] uppercase tracking-wider">Comissões a pagar</p>
            </div>
            <p className="text-2xl font-bold text-warning">
              {formatCurrency(totals.commissionAmount)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico */}
      {chartData.length > 0 && (
        <Card className="mb-4">
          <CardContent className="p-4 sm:p-6">
            <h3 className="font-semibold mb-1">Top vendedores</h3>
            <p className="text-xs text-muted-foreground mb-4">
              Comparativo de faturamento, lucro e comissão
            </p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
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
                  <Bar dataKey="Vendas" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Lucro" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Comissão" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabela ranking */}
      <Card>
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Carregando...</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="Sem vendas no período"
            description="Vendas com vendedor associado aparecerão no ranking"
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">#</TableHead>
                <TableHead>Vendedor</TableHead>
                <TableHead>Cargo</TableHead>
                <TableHead className="text-right">Vendas</TableHead>
                <TableHead className="text-right">Faturamento</TableHead>
                <TableHead className="text-right">Lucro</TableHead>
                <TableHead className="text-right">Taxa</TableHead>
                <TableHead className="text-right">Comissão</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((it, i) => {
                const rankIcon = RANK_ICONS[i];
                return (
                  <TableRow key={it.sellerId}>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        {rankIcon ? (
                          <rankIcon.icon className={`h-4 w-4 ${rankIcon.color}`} />
                        ) : (
                          <span className="font-mono text-sm text-muted-foreground">
                            {i + 1}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="h-9 w-9 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-foreground font-semibold text-sm">
                          {it.user?.name?.[0]?.toUpperCase() ?? "?"}
                        </div>
                        <div>
                          <div className="font-medium">{it.user?.name ?? "—"}</div>
                          {it.user?.role && (
                            <Badge variant="secondary" className="text-[10px]">
                              {ROLE_LABEL[it.user.role]}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {it.employee?.position ?? "—"}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {it.salesCount}
                    </TableCell>
                    <TableCell className="text-right font-bold text-primary">
                      {formatCurrency(it.totalSold)}
                    </TableCell>
                    <TableCell className="text-right text-success">
                      {formatCurrency(it.totalProfit)}
                    </TableCell>
                    <TableCell className="text-right text-sm">
                      {it.employee?.commissionRate
                        ? `${it.employee.commissionRate.toFixed(2)}%`
                        : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-right font-bold text-warning">
                      {formatCurrency(it.commissionAmount)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      {items.some((i) => !i.employee?.commissionRate) && (
        <p className="text-xs text-muted-foreground mt-3">
          ℹ️ Vendedores sem comissão cadastrada aparecem com taxa "—". Configure em{" "}
          <strong>Funcionários</strong>.
        </p>
      )}
    </div>
  );
}
