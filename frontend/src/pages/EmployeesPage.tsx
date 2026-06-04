import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  UserCog,
  Phone,
  Mail,
} from "lucide-react";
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
import { Employee, employeesApi } from "@/features/employees/api";
import { EmployeeFormDialog } from "@/features/employees/EmployeeFormDialog";
import { ROLE_LABEL } from "@/lib/permissions";
import { getApiErrorMessage } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import { usePermission } from "@/store/permissions";

export default function EmployeesPage() {
  const { toast } = useToast();
  const canManage = usePermission("employees:manage");
  const [items, setItems] = useState<Employee[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await employeesApi.list({ page, pageSize, q: q || undefined });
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

  function openEdit(e: Employee) {
    setEditing(e);
    setOpen(true);
  }

  async function handleDelete(e: Employee) {
    if (!confirm(`Remover "${e.name}"?`)) return;
    try {
      await employeesApi.remove(e.id);
      toast({ title: "Funcionário removido", variant: "success" });
      load();
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    }
  }

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  return (
    <div>
      <PageHeader
        title="Funcionários"
        description="Equipe da empresa, salários, comissões e vínculos com o sistema"
        actions={
          canManage ? (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Novo funcionário
            </Button>
          ) : undefined
        }
      />

      <Card className="mb-4">
        <div className="p-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome, cargo, e-mail..."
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
            icon={UserCog}
            title="Nenhum funcionário"
            description="Cadastre os funcionários da sua empresa"
            action={
              canManage ? (
                <Button onClick={openCreate}>
                  <Plus className="h-4 w-4" /> Novo funcionário
                </Button>
              ) : undefined
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Funcionário</TableHead>
                <TableHead>Cargo</TableHead>
                <TableHead>Contato</TableHead>
                <TableHead className="text-right">Salário</TableHead>
                <TableHead className="text-right">Comissão</TableHead>
                <TableHead>Acesso</TableHead>
                <TableHead>Status</TableHead>
                {canManage && <TableHead className="w-24 text-right">Ações</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((e) => (
                <TableRow key={e.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="h-9 w-9 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-foreground font-semibold text-sm">
                        {e.name[0]?.toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium">{e.name}</div>
                        {e.document && (
                          <div className="text-xs text-muted-foreground font-mono">
                            {e.document}
                          </div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {e.position || "—"}
                  </TableCell>
                  <TableCell className="text-sm">
                    {e.email && (
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <Mail className="h-3 w-3" /> {e.email}
                      </div>
                    )}
                    {e.phone && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Phone className="h-3 w-3" /> {e.phone}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-right text-sm">
                    {e.salary != null ? formatCurrency(e.salary) : "—"}
                  </TableCell>
                  <TableCell className="text-right text-sm font-medium">
                    {e.commission != null ? `${Number(e.commission).toFixed(2)}%` : "—"}
                  </TableCell>
                  <TableCell>
                    {e.user ? (
                      <Badge variant="default">{ROLE_LABEL[e.user.role]}</Badge>
                    ) : (
                      <Badge variant="secondary">Sem acesso</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={e.active ? "success" : "secondary"}>
                      {e.active ? "Ativo" : "Inativo"}
                    </Badge>
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(e)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(e)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {total > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t text-sm">
            <span className="text-muted-foreground">
              {total} funcionário{total > 1 ? "s" : ""} · Página {page} de {totalPages}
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

      <EmployeeFormDialog
        open={open}
        onClose={() => setOpen(false)}
        employee={editing}
        onSaved={load}
      />
    </div>
  );
}
