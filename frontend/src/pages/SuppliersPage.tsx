import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Search, Truck, Building2, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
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
import { Supplier, suppliersApi } from "@/features/suppliers/api";
import { SupplierFormDialog } from "@/features/suppliers/SupplierFormDialog";
import { getApiErrorMessage } from "@/lib/api";

export default function SuppliersPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<Supplier[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await suppliersApi.list({ page, pageSize, q: q || undefined });
      setItems(res.data);
      setTotal(res.pagination.total);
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
  }, [q, page]);

  function openCreate() {
    setEditing(null);
    setOpen(true);
  }
  function openEdit(s: Supplier) {
    setEditing(s);
    setOpen(true);
  }

  async function handleDelete(s: Supplier) {
    if (!confirm(`Remover o fornecedor "${s.companyName}"?`)) return;
    try {
      await suppliersApi.remove(s.id);
      toast({ title: "Fornecedor removido", variant: "success" });
      load();
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    }
  }

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  return (
    <div>
      <PageHeader
        title="Fornecedores"
        description="Cadastre os fornecedores e relacione com seus produtos"
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> Novo fornecedor
          </Button>
        }
      />

      <Card className="mb-4">
        <div className="p-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome, CNPJ, e-mail..."
              value={q}
              onChange={(e) => {
                setPage(1);
                setQ(e.target.value);
              }}
              className="pl-9"
            />
          </div>
        </div>
      </Card>

      <Card>
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Carregando...</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Truck}
            title="Nenhum fornecedor"
            description="Cadastre seu primeiro fornecedor"
            action={
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4" /> Novo fornecedor
              </Button>
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fornecedor</TableHead>
                <TableHead>Documento</TableHead>
                <TableHead>Contato</TableHead>
                <TableHead>Cidade/UF</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-32 text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="h-9 w-9 rounded-md bg-primary/10 flex items-center justify-center">
                        <Building2 className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <div className="font-medium">{s.companyName}</div>
                        {s.tradeName && (
                          <div className="text-xs text-muted-foreground">{s.tradeName}</div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground font-mono">
                    {s.document || "—"}
                  </TableCell>
                  <TableCell className="text-sm">
                    {s.email && <div className="text-muted-foreground">{s.email}</div>}
                    {(s.phone || s.whatsapp) && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Phone className="h-3 w-3" />
                        {s.whatsapp || s.phone}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {s.city || "—"}
                    {s.state ? `/${s.state}` : ""}
                  </TableCell>
                  <TableCell>
                    <Badge variant={s.active ? "success" : "secondary"}>
                      {s.active ? "Ativo" : "Inativo"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(s)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(s)}>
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
              {total} fornecedor{total > 1 ? "es" : ""} · Página {page} de {totalPages}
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

      <SupplierFormDialog
        open={open}
        onClose={() => setOpen(false)}
        supplier={editing}
        onSaved={load}
      />
    </div>
  );
}
