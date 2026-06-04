import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Search,
  ShoppingCart,
  Receipt,
  TrendingUp,
  DollarSign,
  Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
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
import { EmptyState } from "@/components/EmptyState";
import { useToast } from "@/components/ui/toast";
import { Sale, salesApi, SalesSummary } from "@/features/sales/api";
import { getApiErrorMessage } from "@/lib/api";
import { formatCurrency, formatDateTime } from "@/lib/utils";

const STATUS_VARIANT: Record<string, "success" | "destructive" | "warning" | "secondary"> = {
  CONFIRMED: "success",
  CANCELED: "destructive",
  DRAFT: "warning",
  RETURNED: "secondary",
};

const PAY_STATUS_VARIANT: Record<string, "success" | "destructive" | "warning" | "secondary"> = {
  PAID: "success",
  PENDING: "warning",
  PARTIAL: "warning",
  OVERDUE: "destructive",
  CANCELED: "secondary",
};

const STATUS_LABEL: Record<string, string> = {
  CONFIRMED: "Confirmada",
  CANCELED: "Cancelada",
  DRAFT: "Rascunho",
  RETURNED: "Devolvida",
};

const PAY_STATUS_LABEL: Record<string, string> = {
  PAID: "Pago",
  PENDING: "Pendente",
  PARTIAL: "Parcial",
  OVERDUE: "Em atraso",
  CANCELED: "Cancelado",
};

export default function SalesPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<Sale[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState<SalesSummary | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");

  async function load() {
    setLoading(true);
    try {
      const [list, sum] = await Promise.all([
        salesApi.list({
          page,
          pageSize,
          q: q || undefined,
          status: status || undefined,
          paymentStatus: paymentStatus || undefined,
        }),
        salesApi.summary(),
      ]);
      setItems(list.data);
      setTotal(list.pagination.total);
      setSummary(sum);
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, status, paymentStatus, page]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  return (
    <div>
      <PageHeader
        title="Vendas"
        description="Histórico de vendas e PDV"
        actions={
          <Button asChild>
            <Link to="/sales/new">
              <Plus className="h-4 w-4" /> Nova venda
            </Link>
          </Button>
        }
      />

      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">
                Vendas (todas)
              </p>
              <p className="text-2xl font-bold mt-1">{summary.salesCount}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">
                Faturamento
              </p>
              <p className="text-2xl font-bold mt-1 text-primary">
                {formatCurrency(summary.revenue)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Lucro</p>
              <p className="text-2xl font-bold mt-1 text-success">
                {formatCurrency(summary.profit)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">
                Descontos
              </p>
              <p className="text-2xl font-bold mt-1 text-muted-foreground">
                {formatCurrency(summary.discount)}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="mb-4">
        <div className="p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por cliente, observação..."
              value={q}
              onChange={(e) => {
                setPage(1);
                setQ(e.target.value);
              }}
              className="pl-9"
            />
          </div>
          <Select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
          >
            <option value="">Todos os status</option>
            <option value="CONFIRMED">Confirmadas</option>
            <option value="CANCELED">Canceladas</option>
            <option value="DRAFT">Rascunhos</option>
          </Select>
          <Select
            value={paymentStatus}
            onChange={(e) => {
              setPage(1);
              setPaymentStatus(e.target.value);
            }}
          >
            <option value="">Todos pagamentos</option>
            <option value="PAID">Pago</option>
            <option value="PENDING">Pendente</option>
            <option value="PARTIAL">Parcial</option>
            <option value="OVERDUE">Em atraso</option>
          </Select>
        </div>
      </Card>

      <Card>
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Carregando...</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={ShoppingCart}
            title="Nenhuma venda registrada"
            description="Comece registrando sua primeira venda no PDV"
            action={
              <Button asChild>
                <Link to="/sales/new">
                  <Plus className="h-4 w-4" /> Nova venda
                </Link>
              </Button>
            }
          />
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
                <TableHead>Pagto</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-20 text-right"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-mono font-medium">#{s.saleNumber}</TableCell>
                  <TableCell className="text-sm">{formatDateTime(s.saleDate)}</TableCell>
                  <TableCell>{s.customer?.name ?? "—"}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {s.seller?.name ?? "—"}
                  </TableCell>
                  <TableCell className="text-right text-sm">{s.items.length}</TableCell>
                  <TableCell className="text-right font-bold">
                    {formatCurrency(s.total)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={PAY_STATUS_VARIANT[s.paymentStatus] ?? "secondary"}>
                      {PAY_STATUS_LABEL[s.paymentStatus] ?? s.paymentStatus}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={STATUS_VARIANT[s.status] ?? "secondary"}>
                      {STATUS_LABEL[s.status] ?? s.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" asChild>
                      <Link to={`/sales/${s.id}`}>
                        <Eye className="h-4 w-4" />
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {total > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t text-sm">
            <span className="text-muted-foreground">
              {total} venda{total > 1 ? "s" : ""} · Página {page} de {totalPages}
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Anterior
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
              >
                Próxima
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
