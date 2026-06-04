import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Boxes,
  Filter,
  Package,
  DollarSign,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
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
import { ExportButtons } from "@/features/reports/ExportButtons";
import { reportsApi, StockAnalysisResponse } from "@/features/reports/api";
import { getApiErrorMessage } from "@/lib/api";
import { formatCurrency, formatNumber } from "@/lib/utils";

const TURNOVER_LABEL: Record<string, string> = {
  high: "Alto giro",
  medium: "Médio",
  low: "Baixo",
  none: "Sem giro",
};

const TURNOVER_VARIANT: Record<string, "success" | "warning" | "destructive" | "secondary"> = {
  high: "success",
  medium: "warning",
  low: "warning",
  none: "destructive",
};

export default function ReportStockPage() {
  const { toast } = useToast();
  const [data, setData] = useState<StockAnalysisResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(90);
  const [turnoverFilter, setTurnoverFilter] = useState<string>("");
  const [search, setSearch] = useState("");

  async function load() {
    setLoading(true);
    try {
      const res = await reportsApi.stock({ days });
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
  }, [days]);

  const items = data?.items ?? [];
  const filtered = items.filter((i) => {
    if (turnoverFilter && i.turnoverStatus !== turnoverFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      if (
        !i.name.toLowerCase().includes(s) &&
        !i.sku.toLowerCase().includes(s)
      ) {
        return false;
      }
    }
    return true;
  });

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
        title="Análise de estoque"
        description="Valor parado, giro de produtos e itens sem movimento"
      />

      <Card className="mb-4">
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row lg:items-end gap-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground mr-2">
              <Filter className="h-4 w-4" />
              <span className="font-medium">Análise dos últimos</span>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Dias</Label>
              <Select
                value={String(days)}
                onChange={(e) => setDays(Number(e.target.value))}
              >
                <option value="30">30 dias</option>
                <option value="60">60 dias</option>
                <option value="90">90 dias</option>
                <option value="180">180 dias</option>
                <option value="365">1 ano</option>
              </Select>
            </div>
            <div className="space-y-1.5 flex-1 max-w-xs">
              <Label className="text-xs">Buscar produto</Label>
              <Input
                placeholder="Nome ou SKU..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Giro</Label>
              <Select
                value={turnoverFilter}
                onChange={(e) => setTurnoverFilter(e.target.value)}
              >
                <option value="">Todos</option>
                <option value="high">Alto giro</option>
                <option value="medium">Médio</option>
                <option value="low">Baixo</option>
                <option value="none">Sem giro</option>
              </Select>
            </div>
            <div className="lg:ml-auto">
              <ExportButtons
                endpoint="/reports/stock/export"
                filename="analise-estoque"
                params={{ days }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPIs */}
      {data && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Package className="h-3.5 w-3.5" />
                <p className="text-[11px] uppercase tracking-wider">Produtos</p>
              </div>
              <p className="text-2xl font-bold">{data.totals.productCount}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Boxes className="h-3.5 w-3.5" />
                <p className="text-[11px] uppercase tracking-wider">Unidades</p>
              </div>
              <p className="text-2xl font-bold">
                {formatNumber(data.totals.totalStockUnits, 0)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <DollarSign className="h-3.5 w-3.5" />
                <p className="text-[11px] uppercase tracking-wider">Valor (custo)</p>
              </div>
              <p className="text-xl font-bold text-primary">
                {formatCurrency(data.totals.totalCost)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <DollarSign className="h-3.5 w-3.5" />
                <p className="text-[11px] uppercase tracking-wider">Venda potencial</p>
              </div>
              <p className="text-xl font-bold text-success">
                {formatCurrency(data.totals.totalSale)}
              </p>
            </CardContent>
          </Card>
          <Card className="border-destructive/40 bg-destructive/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <AlertTriangle className="h-3.5 w-3.5" />
                <p className="text-[11px] uppercase tracking-wider">Sem giro</p>
              </div>
              <p className="text-2xl font-bold text-destructive">
                {data.totals.noTurnover}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Carregando...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <Boxes className="h-12 w-12 mx-auto mb-2 opacity-40" />
            Nenhum produto
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produto</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead className="text-right">Estoque</TableHead>
                <TableHead className="text-right">Mín.</TableHead>
                <TableHead className="text-right">Vendido ({days}d)</TableHead>
                <TableHead className="text-right">Giro</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Valor (custo)</TableHead>
                <TableHead className="text-right">Venda potencial</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.slice(0, 200).map((i) => {
                const lowStock = i.stockQty <= i.minStock;
                return (
                  <TableRow key={i.productId}>
                    <TableCell>
                      <div className="font-medium">{i.name}</div>
                      <div className="text-xs text-muted-foreground font-mono">
                        {i.sku}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {i.category ?? "—"}
                    </TableCell>
                    <TableCell
                      className={`text-right ${lowStock ? "text-warning font-semibold" : ""}`}
                    >
                      {formatNumber(i.stockQty, 0)} {i.unit}
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">
                      {formatNumber(i.minStock, 0)}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatNumber(i.soldQty, 0)}
                    </TableCell>
                    <TableCell className="text-right text-sm">
                      {i.turnover > 0 ? `${i.turnover.toFixed(2)}x` : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={TURNOVER_VARIANT[i.turnoverStatus]}>
                        {TURNOVER_LABEL[i.turnoverStatus]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(i.stockValueCost)}
                    </TableCell>
                    <TableCell className="text-right text-success">
                      {formatCurrency(i.stockValueSale)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
        {filtered.length > 200 && (
          <div className="p-3 text-center text-xs text-muted-foreground border-t">
            Mostrando 200 de {filtered.length} — exporte para ver todos
          </div>
        )}
      </Card>
    </div>
  );
}
