import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  TrendingUp,
  TrendingDown,
  Search,
  Pencil,
  Trash2,
  Loader2,
  Wallet,
  ArrowDown,
  ArrowUp,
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
  entriesApi,
  expenseCategoriesApi,
  ExpenseCategory,
  FinancialEntry,
  EXPENSE_KIND_LABEL,
} from "@/features/finance/api";
import { getApiErrorMessage } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function CashflowPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<FinancialEntry[]>([]);
  const [totals, setTotals] = useState({ in: 0, out: 0, net: 0 });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [direction, setDirection] = useState<"" | "IN" | "OUT">("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<FinancialEntry | null>(null);
  const [form, setForm] = useState({
    direction: "OUT" as "IN" | "OUT",
    description: "",
    amount: "",
    date: new Date().toISOString().slice(0, 10),
    categoryId: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await entriesApi.list({
        page,
        pageSize,
        q: q || undefined,
        direction: direction || undefined,
        from: from || undefined,
        to: to || undefined,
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
    expenseCategoriesApi.list().then(setCategories);
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, direction, from, to, page]);

  function openCreate(dir: "IN" | "OUT" = "OUT") {
    setEditing(null);
    setForm({
      direction: dir,
      description: "",
      amount: "",
      date: new Date().toISOString().slice(0, 10),
      categoryId: "",
      notes: "",
    });
    setOpen(true);
  }

  function openEdit(item: FinancialEntry) {
    setEditing(item);
    setForm({
      direction: item.direction,
      description: item.description,
      amount: String(item.amount),
      date: item.date.slice(0, 10),
      categoryId: item.categoryId ?? "",
      notes: item.notes ?? "",
    });
    setOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        direction: form.direction,
        description: form.description,
        amount: Number(form.amount),
        date: form.date,
        categoryId: form.categoryId || null,
        notes: form.notes || undefined,
      };
      if (editing) {
        await entriesApi.update(editing.id, payload);
        toast({ title: "Lançamento atualizado", variant: "success" });
      } else {
        await entriesApi.create(payload);
        toast({ title: "Lançamento criado", variant: "success" });
      }
      setOpen(false);
      load();
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: FinancialEntry) {
    if (!confirm(`Remover este lançamento?`)) return;
    try {
      await entriesApi.remove(item.id);
      toast({ title: "Removido", variant: "success" });
      load();
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    }
  }

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  return (
    <div>
      <PageHeader
        title="Fluxo de caixa"
        description="Entradas e saídas financeiras"
        actions={
          <div className="flex gap-2">
            <Button variant="success" onClick={() => openCreate("IN")}>
              <ArrowDown className="h-4 w-4" /> Entrada
            </Button>
            <Button variant="destructive" onClick={() => openCreate("OUT")}>
              <ArrowUp className="h-4 w-4" /> Saída
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <Card className="border-success/40 bg-success/5">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">
                Entradas
              </p>
              <p className="text-2xl font-bold text-success mt-1">
                {formatCurrency(totals.in)}
              </p>
            </div>
            <TrendingUp className="h-8 w-8 text-success/60" />
          </CardContent>
        </Card>
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Saídas</p>
              <p className="text-2xl font-bold text-destructive mt-1">
                {formatCurrency(totals.out)}
              </p>
            </div>
            <TrendingDown className="h-8 w-8 text-destructive/60" />
          </CardContent>
        </Card>
        <Card className="border-primary/40 bg-primary/5">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">
                Saldo do período
              </p>
              <p
                className={`text-2xl font-bold mt-1 ${
                  totals.net < 0 ? "text-destructive" : "text-primary"
                }`}
              >
                {formatCurrency(totals.net)}
              </p>
            </div>
            <Wallet className="h-8 w-8 text-primary/60" />
          </CardContent>
        </Card>
      </div>

      <Card className="mb-4">
        <div className="p-4 grid grid-cols-1 md:grid-cols-5 gap-3">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar descrição..."
              value={q}
              onChange={(e) => {
                setPage(1);
                setQ(e.target.value);
              }}
              className="pl-9"
            />
          </div>
          <Select
            value={direction}
            onChange={(e) => {
              setPage(1);
              setDirection(e.target.value as "" | "IN" | "OUT");
            }}
          >
            <option value="">Todas</option>
            <option value="IN">Apenas entradas</option>
            <option value="OUT">Apenas saídas</option>
          </Select>
          <Input
            type="date"
            value={from}
            onChange={(e) => {
              setPage(1);
              setFrom(e.target.value);
            }}
          />
          <Input
            type="date"
            value={to}
            onChange={(e) => {
              setPage(1);
              setTo(e.target.value);
            }}
          />
        </div>
      </Card>

      <Card>
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Carregando...</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="Nenhum lançamento"
            description="Registre suas entradas e saídas financeiras"
            action={
              <Button onClick={() => openCreate("OUT")}>
                <Plus className="h-4 w-4" /> Novo lançamento
              </Button>
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead className="w-24 text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="text-sm">{formatDate(e.date)}</TableCell>
                  <TableCell className="font-medium">{e.description}</TableCell>
                  <TableCell className="text-sm">
                    {e.category ? (
                      <Badge variant="secondary">
                        {EXPENSE_KIND_LABEL[e.category.kind]} · {e.category.name}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={e.direction === "IN" ? "success" : "destructive"}>
                      {e.direction === "IN" ? "Entrada" : "Saída"}
                    </Badge>
                  </TableCell>
                  <TableCell
                    className={`text-right font-bold ${
                      e.direction === "IN" ? "text-success" : "text-destructive"
                    }`}
                  >
                    {e.direction === "IN" ? "+ " : "− "}
                    {formatCurrency(e.amount)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(e)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(e)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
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
              {total} lançamento{total > 1 ? "s" : ""} · Página {page} de {totalPages}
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
            <DialogTitle>
              {editing ? "Editar lançamento" : "Novo lançamento"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Tipo *</Label>
                <Select
                  value={form.direction}
                  onChange={(e) =>
                    setForm({ ...form, direction: e.target.value as "IN" | "OUT" })
                  }
                >
                  <option value="IN">Entrada</option>
                  <option value="OUT">Saída</option>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Data *</Label>
                <Input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>
            </div>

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
