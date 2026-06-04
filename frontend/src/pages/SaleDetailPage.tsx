import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  XCircle,
  Receipt,
  User,
  Calendar,
  CreditCard,
  Printer,
} from "lucide-react";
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
import { salesApi, Sale } from "@/features/sales/api";
import { getApiErrorMessage } from "@/lib/api";
import { formatCurrency, formatDateTime, formatNumber } from "@/lib/utils";

const PAY_STATUS_LABEL: Record<string, string> = {
  PAID: "Pago",
  PENDING: "Pendente",
  PARTIAL: "Parcial",
  OVERDUE: "Em atraso",
  CANCELED: "Cancelado",
};

const PAYMENT_METHOD_LABEL: Record<string, string> = {
  CASH: "Dinheiro",
  PIX: "PIX",
  DEBIT_CARD: "Cartão de débito",
  CREDIT_CARD: "Cartão de crédito",
  BANK_TRANSFER: "Transferência",
  BANK_SLIP: "Boleto",
  CHECK: "Cheque",
  STORE_CREDIT: "Crediário",
  OTHER: "Outro",
};

export default function SaleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [sale, setSale] = useState<Sale | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!id) return;
    setLoading(true);
    try {
      const s = await salesApi.get(id);
      setSale(s);
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
      navigate("/sales");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleCancel() {
    if (!sale) return;
    const reason = prompt("Motivo do cancelamento (opcional):") ?? undefined;
    if (!confirm(`Cancelar a venda #${sale.saleNumber}? O estoque será devolvido.`)) return;
    try {
      await salesApi.cancel(sale.id, reason);
      toast({ title: "Venda cancelada", variant: "success" });
      load();
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    }
  }

  if (loading || !sale) {
    return <div className="p-8 text-center text-muted-foreground">Carregando...</div>;
  }

  const canceled = sale.status === "CANCELED";

  return (
    <div className="print:bg-white print:text-black">
      <div className="flex items-center gap-2 mb-4 print:hidden">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/sales">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <h1 className="text-xl font-bold flex-1">Venda #{sale.saleNumber}</h1>
        <Button variant="outline" onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> Imprimir
        </Button>
        {!canceled && (
          <Button variant="destructive" onClick={handleCancel}>
            <XCircle className="h-4 w-4" /> Cancelar venda
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-lg bg-primary/15 flex items-center justify-center">
                    <Receipt className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">Venda #{sale.saleNumber}</h2>
                    <p className="text-sm text-muted-foreground">
                      {formatDateTime(sale.saleDate)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Badge
                    variant={canceled ? "destructive" : "success"}
                    className="text-sm px-3 py-1"
                  >
                    {canceled ? "Cancelada" : "Confirmada"}
                  </Badge>
                  <Badge variant="secondary">
                    {PAY_STATUS_LABEL[sale.paymentStatus] ?? sale.paymentStatus}
                  </Badge>
                </div>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produto</TableHead>
                    <TableHead className="text-right">Qtd</TableHead>
                    <TableHead className="text-right">Unit.</TableHead>
                    <TableHead className="text-right">Desc.</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sale.items.map((i) => (
                    <TableRow key={i.id}>
                      <TableCell>
                        <div className="font-medium">{i.product?.name ?? "—"}</div>
                        <div className="text-xs font-mono text-muted-foreground">
                          {i.product?.sku ?? ""}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {formatNumber(Number(i.quantity), 0)} {i.product?.unit}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(i.unitPrice)}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {Number(i.discount) > 0 ? formatCurrency(i.discount) : "—"}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatCurrency(i.total)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {sale.notes && (
            <Card>
              <CardContent className="p-4">
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                  Observações
                </p>
                <p className="text-sm whitespace-pre-wrap">{sale.notes}</p>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <CardContent className="p-4 space-y-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1">
                  <User className="h-3 w-3" /> Cliente
                </p>
                <p className="text-sm font-medium">
                  {sale.customer?.name ?? "Consumidor não identificado"}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1">
                  <User className="h-3 w-3" /> Vendedor
                </p>
                <p className="text-sm font-medium">{sale.seller?.name ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1">
                  <Calendar className="h-3 w-3" /> Data
                </p>
                <p className="text-sm font-medium">{formatDateTime(sale.saleDate)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1">
                  <CreditCard className="h-3 w-3" /> Pagamento
                </p>
                <p className="text-sm font-medium">
                  {PAYMENT_METHOD_LABEL[sale.paymentMethod] ?? sale.paymentMethod}
                  {sale.installments > 1 && ` · ${sale.installments}x`}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-primary/10 to-accent/10 border-primary/30">
            <CardContent className="p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatCurrency(sale.subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Desconto</span>
                <span className="text-destructive">− {formatCurrency(sale.discount)}</span>
              </div>
              <div className="border-t pt-2 flex justify-between items-baseline">
                <span className="font-semibold">Total</span>
                <span className="text-2xl font-bold text-primary">
                  {formatCurrency(sale.total)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground pt-1">
                <span>Lucro</span>
                <span className={Number(sale.profit) < 0 ? "text-destructive" : "text-success"}>
                  {formatCurrency(sale.profit)}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
