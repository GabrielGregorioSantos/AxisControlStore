import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Tags } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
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
  expenseCategoriesApi,
  ExpenseCategory,
  EXPENSE_KIND_LABEL,
  EXPENSE_KINDS,
  ExpenseKind,
} from "@/features/finance/api";
import { getApiErrorMessage } from "@/lib/api";

const KIND_VARIANT: Record<ExpenseKind, "success" | "destructive" | "warning" | "secondary" | "default"> = {
  REVENUE: "success",
  FIXED: "destructive",
  VARIABLE: "warning",
  OPERATIONAL: "secondary",
  SALARY: "default",
  TAX: "destructive",
  INVESTMENT: "default",
  OTHER: "secondary",
};

export default function ExpenseCategoriesPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<ExpenseCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ExpenseCategory | null>(null);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<ExpenseKind>("VARIABLE");

  async function load() {
    setLoading(true);
    try {
      const data = await expenseCategoriesApi.list();
      setItems(data);
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setEditing(null);
    setName("");
    setKind("VARIABLE");
    setOpen(true);
  }

  function openEdit(item: ExpenseCategory) {
    setEditing(item);
    setName(item.name);
    setKind(item.kind);
    setOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editing) {
        await expenseCategoriesApi.update(editing.id, { name, kind });
        toast({ title: "Categoria atualizada", variant: "success" });
      } else {
        await expenseCategoriesApi.create({ name, kind });
        toast({ title: "Categoria criada", variant: "success" });
      }
      setOpen(false);
      load();
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    }
  }

  async function handleDelete(item: ExpenseCategory) {
    if (!confirm(`Remover "${item.name}"?`)) return;
    try {
      await expenseCategoriesApi.remove(item.id);
      toast({ title: "Categoria removida", variant: "success" });
      load();
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    }
  }

  // Agrupar por kind
  const grouped = items.reduce<Record<string, ExpenseCategory[]>>((acc, c) => {
    (acc[c.kind] ??= []).push(c);
    return acc;
  }, {});

  return (
    <div>
      <PageHeader
        title="Categorias financeiras"
        description="Organize custos fixos, variáveis, salários, impostos e investimentos"
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> Nova categoria
          </Button>
        }
      />

      {loading ? (
        <Card>
          <div className="p-8 text-center text-muted-foreground">Carregando...</div>
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={Tags}
            title="Nenhuma categoria"
            description="Crie categorias para classificar suas despesas e receitas"
            action={
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4" /> Nova categoria
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {EXPENSE_KINDS.filter((k) => grouped[k]?.length).map((k) => (
            <Card key={k}>
              <div className="p-4 border-b flex items-center gap-2">
                <Badge variant={KIND_VARIANT[k]}>{EXPENSE_KIND_LABEL[k]}</Badge>
                <span className="text-sm text-muted-foreground">
                  {grouped[k].length} categoria{grouped[k].length > 1 ? "s" : ""}
                </span>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead className="w-32 text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {grouped[k].map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">{c.name}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(c)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(c)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Editar categoria" : "Nova categoria"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Nome *</Label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <Label>Tipo *</Label>
              <Select
                value={kind}
                onChange={(e) => setKind(e.target.value as ExpenseKind)}
              >
                {EXPENSE_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {EXPENSE_KIND_LABEL[k]}
                  </option>
                ))}
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">Salvar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
