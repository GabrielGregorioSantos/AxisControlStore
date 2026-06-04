import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Search, Users, User, Building2 } from "lucide-react";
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
import { customersApi, Customer, CustomerSummary } from "@/features/customers/api";
import { CustomerFormDialog } from "@/features/customers/CustomerFormDialog";
import { getApiErrorMessage } from "@/lib/api";

export default function CustomersPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<Customer[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState<CustomerSummary | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [personType, setPersonType] = useState<"" | "PF" | "PJ">("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);

  async function load() {
    setLoading(true);
    try {
      const [list, sum] = await Promise.all([
        customersApi.list({
          page,
          pageSize,
          q: q || undefined,
          personType: personType || undefined,
        }),
        customersApi.summary(),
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
  }, [q, personType, page]);

  function openCreate() {
    setEditing(null);
    setOpen(true);
  }
  function openEdit(c: Customer) {
    setEditing(c);
    setOpen(true);
  }

  async function handleDelete(c: Customer) {
    if (!confirm(`Remover o cliente "${c.name}"?`)) return;
    try {
      await customersApi.remove(c.id);
      toast({ title: "Cliente removido", variant: "success" });
      load();
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    }
  }

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  return (
    <div>
      <PageHeader
        title="Clientes"
        description="Cadastre seus clientes pessoa física e jurídica"
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> Novo cliente
          </Button>
        }
      />

      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Total</p>
              <p className="text-2xl font-bold mt-1">{summary.total}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Ativos</p>
              <p className="text-2xl font-bold mt-1 text-success">{summary.active}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Inativos</p>
              <p className="text-2xl font-bold mt-1 text-muted-foreground">
                {summary.inactive}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">
                Empresas (PJ)
              </p>
              <p className="text-2xl font-bold mt-1">{summary.businessCustomers}</p>
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="mb-4">
        <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome, documento, e-mail..."
              value={q}
              onChange={(e) => {
                setPage(1);
                setQ(e.target.value);
              }}
              className="pl-9"
            />
          </div>
          <Select
            value={personType}
            onChange={(e) => {
              setPage(1);
              setPersonType(e.target.value as "" | "PF" | "PJ");
            }}
          >
            <option value="">Todos os tipos</option>
            <option value="PF">Pessoa Física</option>
            <option value="PJ">Pessoa Jurídica</option>
          </Select>
        </div>
      </Card>

      <Card>
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Carregando...</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Nenhum cliente"
            description="Cadastre o primeiro cliente"
            action={
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4" /> Novo cliente
              </Button>
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>Documento</TableHead>
                <TableHead>Contato</TableHead>
                <TableHead>Cidade/UF</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-32 text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="h-9 w-9 rounded-full bg-accent/15 flex items-center justify-center">
                        {c.personType === "PJ" ? (
                          <Building2 className="h-4 w-4 text-accent" />
                        ) : (
                          <User className="h-4 w-4 text-accent" />
                        )}
                      </div>
                      <div>
                        <div className="font-medium">{c.name}</div>
                        {c.tradeName && (
                          <div className="text-xs text-muted-foreground">{c.tradeName}</div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground font-mono">
                    {c.document || "—"}
                  </TableCell>
                  <TableCell className="text-sm">
                    {c.email && <div className="text-muted-foreground">{c.email}</div>}
                    {(c.phone || c.whatsapp) && (
                      <div className="text-xs text-muted-foreground">
                        {c.whatsapp || c.phone}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {c.city || "—"}
                    {c.state ? `/${c.state}` : ""}
                  </TableCell>
                  <TableCell>
                    <Badge variant={c.active ? "success" : "secondary"}>
                      {c.active ? "Ativo" : "Inativo"}
                    </Badge>
                  </TableCell>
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
        )}

        {total > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t text-sm">
            <span className="text-muted-foreground">
              {total} cliente{total > 1 ? "s" : ""} · Página {page} de {totalPages}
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

      <CustomerFormDialog
        open={open}
        onClose={() => setOpen(false)}
        customer={editing}
        onSaved={load}
      />
    </div>
  );
}
