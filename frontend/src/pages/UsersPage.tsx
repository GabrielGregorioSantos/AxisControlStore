import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  ShieldCheck,
  Users as UsersIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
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
import { SystemUser, usersApi } from "@/features/users/api";
import { UserFormDialog } from "@/features/users/UserFormDialog";
import { ROLE_LABEL, ROLES } from "@/lib/permissions";
import { getApiErrorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/utils";
import { useAuthStore } from "@/store/auth";
import { usePermission } from "@/store/permissions";

const ROLE_VARIANT: Record<string, "success" | "destructive" | "warning" | "secondary" | "default"> = {
  OWNER: "destructive",
  ADMIN: "destructive",
  MANAGER: "default",
  SELLER: "success",
  STOCK: "warning",
  FINANCE: "default",
  VIEWER: "secondary",
};

export default function UsersPage() {
  const { toast } = useToast();
  const currentUser = useAuthStore((s) => s.user);
  const canManage = usePermission("users:manage");
  const [items, setItems] = useState<SystemUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SystemUser | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await usersApi.list({
        page,
        pageSize,
        q: q || undefined,
        role: role || undefined,
      });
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
  }, [q, role, page]);

  function openCreate() {
    setEditing(null);
    setOpen(true);
  }
  function openEdit(u: SystemUser) {
    setEditing(u);
    setOpen(true);
  }

  async function handleDelete(u: SystemUser) {
    if (!confirm(`Remover "${u.name}"? Esta ação é irreversível.`)) return;
    try {
      await usersApi.remove(u.id);
      toast({ title: "Usuário removido", variant: "success" });
      load();
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    }
  }

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  return (
    <div>
      <PageHeader
        title="Usuários do sistema"
        description="Gerencie quem pode acessar e o que cada um pode fazer"
        actions={
          canManage ? (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Novo usuário
            </Button>
          ) : undefined
        }
      />

      <Card className="mb-4">
        <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome ou e-mail..."
              value={q}
              onChange={(e) => {
                setPage(1);
                setQ(e.target.value);
              }}
              className="pl-9"
            />
          </div>
          <Select
            value={role}
            onChange={(e) => {
              setPage(1);
              setRole(e.target.value);
            }}
          >
            <option value="">Todos os papéis</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      <Card>
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Carregando...</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={UsersIcon}
            title="Nenhum usuário"
            description="Crie usuários e atribua papéis"
            action={
              canManage ? (
                <Button onClick={openCreate}>
                  <Plus className="h-4 w-4" /> Novo usuário
                </Button>
              ) : undefined
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Usuário</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Papel</TableHead>
                <TableHead>Último acesso</TableHead>
                <TableHead>Status</TableHead>
                {canManage && <TableHead className="w-24 text-right">Ações</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="h-9 w-9 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-foreground font-semibold text-sm">
                        {u.name[0]?.toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium">
                          {u.name}
                          {currentUser?.id === u.id && (
                            <span className="ml-2 text-xs text-muted-foreground">(você)</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{u.email}</TableCell>
                  <TableCell>
                    <Badge variant={ROLE_VARIANT[u.role] ?? "secondary"} className="flex items-center gap-1 w-fit">
                      <ShieldCheck className="h-3 w-3" />
                      {ROLE_LABEL[u.role]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {u.lastLogin ? formatDateTime(u.lastLogin) : "Nunca"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={u.active ? "success" : "secondary"}>
                      {u.active ? "Ativo" : "Inativo"}
                    </Badge>
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(u)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      {currentUser?.id !== u.id && (
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(u)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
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
              {total} usuário{total > 1 ? "s" : ""} · Página {page} de {totalPages}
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

      <UserFormDialog
        open={open}
        onClose={() => setOpen(false)}
        user={editing}
        onSaved={load}
      />
    </div>
  );
}
