import { useEffect, useState } from "react";
import { Plus, ArrowLeftRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { useToast } from "@/components/ui/toast";
import {
  movementsApi,
  productsApi,
  Product,
  StockMovement,
} from "@/features/inventory/api";
import { getApiErrorMessage } from "@/lib/api";
import { formatCurrency, formatDateTime, formatNumber } from "@/lib/utils";

const TYPE_LABEL: Record<string, string> = {
  IN: "Entrada",
  OUT: "Saída",
  ADJUSTMENT: "Ajuste",
  RETURN_IN: "Dev. cliente",
  RETURN_OUT: "Dev. fornecedor",
  TRANSFER: "Transferência",
};

const TYPE_VARIANT: Record<string, "success" | "destructive" | "warning" | "secondary"> = {
  IN: "success",
  RETURN_IN: "success",
  OUT: "destructive",
  RETURN_OUT: "destructive",
  ADJUSTMENT: "warning",
  TRANSFER: "secondary",
};

export default function MovementsPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    productId: "",
    type: "IN",
    quantity: "1",
    unitCost: "",
    reason: "",
    notes: "",
  });

  async function load() {
    setLoading(true);
    try {
      const res = await movementsApi.list({ page: 1, pageSize: 50 });
      setItems(res.data);
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    productsApi.list({ page: 1, pageSize: 100, status: "ACTIVE" }).then((r) => {
      setProducts(r.data);
    });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await movementsApi.create({
        productId: form.productId,
        type: form.type,
        quantity: Number(form.quantity),
        unitCost: form.unitCost ? Number(form.unitCost) : undefined,
        reason: form.reason || undefined,
        notes: form.notes || undefined,
      });
      toast({ title: "Movimentação registrada", variant: "success" });
      setOpen(false);
      setForm({
        productId: "",
        type: "IN",
        quantity: "1",
        unitCost: "",
        reason: "",
        notes: "",
      });
      load();
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Movimentações"
        description="Histórico de entradas, saídas e ajustes de estoque"
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Nova movimentação
          </Button>
        }
      />

      <Card>
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Carregando...</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={ArrowLeftRight}
            title="Nenhuma movimentação"
            description="Registre entradas, saídas e ajustes para acompanhar o estoque"
            action={
              <Button onClick={() => setOpen(true)}>
                <Plus className="h-4 w-4" /> Nova movimentação
              </Button>
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Produto</TableHead>
                <TableHead className="text-right">Quantidade</TableHead>
                <TableHead className="text-right">Custo unit.</TableHead>
                <TableHead>Usuário</TableHead>
                <TableHead>Motivo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((m) => {
                const qty = Number(m.quantity);
                return (
                  <TableRow key={m.id}>
                    <TableCell className="text-sm">{formatDateTime(m.createdAt)}</TableCell>
                    <TableCell>
                      <Badge variant={TYPE_VARIANT[m.type] ?? "secondary"}>
                        {TYPE_LABEL[m.type] ?? m.type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{m.product.name}</div>
                      <div className="text-xs text-muted-foreground font-mono">
                        {m.product.sku}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      <span className={qty < 0 ? "text-destructive" : "text-success"}>
                        {qty > 0 ? "+" : ""}
                        {formatNumber(qty, 0)} {m.product.unit}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {m.unitCost ? formatCurrency(m.unitCost) : "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {m.user?.name ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {m.reason || m.notes || "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova movimentação</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Produto *</Label>
              <Select
                required
                value={form.productId}
                onChange={(e) => setForm({ ...form, productId: e.target.value })}
              >
                <option value="">Selecione...</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.sku}
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Tipo *</Label>
                <Select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                >
                  <option value="IN">Entrada</option>
                  <option value="OUT">Saída</option>
                  <option value="ADJUSTMENT">Ajuste</option>
                  <option value="RETURN_IN">Devolução de cliente</option>
                  <option value="RETURN_OUT">Devolução p/ fornecedor</option>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Quantidade *</Label>
                <Input
                  type="number"
                  step="0.01"
                  required
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                />
              </div>
            </div>

            {form.type === "IN" && (
              <div className="space-y-2">
                <Label>Custo unitário (R$)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.unitCost}
                  onChange={(e) => setForm({ ...form, unitCost: e.target.value })}
                  placeholder="opcional — atualiza custo do produto"
                />
              </div>
            )}

            <div className="space-y-2">
              <Label>Motivo</Label>
              <Input
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="ex: compra, perda, correção..."
              />
            </div>

            <div className="space-y-2">
              <Label>Observações</Label>
              <Textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Registrar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
