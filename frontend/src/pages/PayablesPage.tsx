import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  CheckCircle2,
  Loader2,
  AlertCircle,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { useToast } from "@/components/ui/toast";
import {
  payablesApi,
  expenseCategoriesApi,
  Payable,
  ExpenseCategory,
  EXPENSE_KIND_LABEL,
} from "@/features/finance/api";
import { suppliersApi, Supplier } from "@/features/suppliers/api";
import { getApiErrorMessage } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";

const STATUS_LABEL: Record<string, string> = {
  PENDING: "Pendente",
  PAID: "Pago",
  PARTIAL: "Parcial",
  OVERDUE: "Vencido",
  CANCELED: "Cancelado",
};

const STATUS_VARIANT: Record<string, "success" | "destructive" | "warning" | "secondary"> = {
  PENDING: "warning",
  PAID: "success",
  PARTIAL: "warning",
  OVERDUE: "destructive",
  CANCELED: "secondary",
};

function isOverdue(p: Payable) {
  if (p.status !== "PENDING") return false;
  return new Date(p.dueDate) < new Date();
}

export default function PayablesPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<Payable[]>([]);
  const [totals, setTotals] = useState({ pending: 0, paid: 0, overdue: 0 });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [overdueOnly, setOverdueOnly] = useState(false);

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Payable | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    supplierId: "",
    categoryId: "",
    description: "",
    amount: "",
    dueDate: new Date().toISOString().slice(0, 10),
    notes: "",
  });

  async function load() {
    setLoading(true);
    try {
      const res = await payablesApi.list({
        page,
        pageSize,
        q: q || undefined,
        status: status || undefined,
        overdueOnly,
      });
      setItems(res.data);
      setTotal(res.pagination.total);
      setTotals(res.totals);
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    suppliersApi.list({ page: 1, pageSize: 200 }).then((r) => setSuppliers(r.data));
    expenseCategoriesApi.list().then(setCategories);
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, status, overdueOnly, page]);

  function openCreate() {
    setEditing(null);
    setForm({
      supplierId: "",
      categoryId: "",
      description: "",
      amount: "",
      dueDate: new Date().toISOString().slice(0, 10),
      notes: "",
    });
    setOpen(true);
  }

  function openEdit(p: Payable) {
    setEditing(p);
    setForm({
      supplierId: p.supplierId ?? "",
      categoryId: p.categoryId ?? "",
      description: p.description,
      amount: String(p.amount),
      dueDate: p.dueDate.slice(0, 10),
      notes: p.notes ?? "",
    });
    setOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        supplierId: form.supplierId || null,
        categoryId: form.categoryId || null,
        description: form.description,
        amount: Number(form.amount),
        dueDate: form.dueDate,
        notes: form.notes || undefined,
      };
      if (editing) {
        await payablesApi.update(editing.id, payload);
        toast({ title: "Conta atualizada", variant: "success" });
      } else {
        await payablesApi.create(payload);
        toast({ title: "Conta criada", variant: "success" });
      }
      setOpen(false);
      load();
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function handlePay(p: Payable) {
    if (!confirm(`Confirmar pagamento de ${formatCurrency(p.amount)}?`)) return;
    try {
      await payablesApi.pay(p.id);
      toast({ title: "Pagamento registrado", variant: "success" });
      load();
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    }
  }

  async function handleDelete(p: Payable) {
    if (!confirm(`Remover esta conta?`)) return;
    try {
      await payablesApi.remove(p.id);
      toast({ title: "Conta removida", variant: "success" });
      load();
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    }
  }

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  return (
    <div>
      <PageHeader
        title="Contas a pagar"
        description="Compromissos financeiros com fornecedores e despesas"
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> Nova conta
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">A pagar</p>
            <p className="text-2xl font-bold text-warning mt-1">
              {formatCurrency(totals.pending)}
            </p>
          </CardContent>
        </Card>
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="p-4">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Vencidas</p>
            <p className="text-2xl font-bold text-destructive mt-1">
              {formatCurrency(totals.overdue)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              Pagas (total)
            </p>
            <p className="text-2xl font-bold text-success mt-1">
              {formatCurrency(totals.paid)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="mb-4">
        <div className="p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar descrição ou fornecedor..."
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
              setOverdueOnly(false);
            }}
          >
            <option value="">Todos status</option>
            <option value="PENDING">Pendentes</option>
            <option value="PAID">Pagas</option>
            <option value="CANCELED">Canceladas</option>
          </Select>
          <Button
            variant={overdueOnly ? "destructive" : "outline"}
            onClick={() => {
              setPage(1);
              setOverdueOnly(!overdueOnly);
              setStatus("");
            }}
          >
            <AlertCircle className="h-4 w-4" /> Apenas vencidas
          </Button>
        </div>
      </Card>

      <Card>
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Carregando...</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="Nenhuma conta a pagar"
            description="Cadastre suas obrigações financeiras"
            action={
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4" /> Nova conta
              </Button>
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vencimento</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Fornecedor</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-36 text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((p) => {
                const overdue = isOverdue(p);
                return (
                  <TableRow key={p.id} className={overdue ? "bg-destructive/5" : undefined}>
                    <TableCell className="text-sm">
                      <span className={overdue ? "text-destructive font-medium" : ""}>
                        {formatDate(p.dueDate)}
                      </span>
                    </TableCell>
                    <TableCell className="font-medium">{p.description}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {p.supplier?.companyName ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm">
                      {p.category ? (
                        <Badge variant="secondary">
                          {EXPENSE_KIND_LABEL[p.category.kind]}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-bold">
                      {formatCurrency(p.amount)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={overdue ? "destructive" : STATUS_VARIANT[p.status] ?? "secondary"}>
                        {overdue ? "Vencida" : STATUS_LABEL[p.status] ?? p.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {p.status === "PENDING" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handlePay(p)}
                          title="Marcar como pago"
                        >
                          <CheckCircle2 className="h-4 w-4 text-success" />
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" onClick={() => openEdit(p)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(p)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}

        {total > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t text-sm">
            <span className="text-muted-foreground">
              {total} conta{total > 1 ? "s" : ""} · Página {page} de {totalPages}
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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Editar conta" : "Nova conta a pagar"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Descrição *</Label>
              <Input
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Valor (R$) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Vencimento *</Label>
                <Input
                  type="date"
                  required
                  value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Fornecedor</Label>
              <Select
                value={form.supplierId}
                onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
              >
                <option value="">— sem fornecedor —</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.companyName}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Categoria</Label>
              <Select
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              >
                <option value="">— sem categoria —</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {EXPENSE_KIND_LABEL[c.kind]} · {c.name}
                  </option>
                ))}
              </Select>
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
                Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
