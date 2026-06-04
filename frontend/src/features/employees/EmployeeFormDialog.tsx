import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { Employee, employeesApi } from "./api";
import { usersApi, SystemUser } from "@/features/users/api";
import { getApiErrorMessage } from "@/lib/api";

type Props = {
  open: boolean;
  onClose: () => void;
  employee?: Employee | null;
  onSaved: () => void;
};

const initialForm = {
  name: "",
  document: "",
  position: "",
  phone: "",
  email: "",
  salary: "",
  commission: "",
  hiredAt: "",
  notes: "",
  userId: "",
  active: true,
};

export function EmployeeFormDialog({ open, onClose, employee, onSaved }: Props) {
  const { toast } = useToast();
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [users, setUsers] = useState<SystemUser[]>([]);

  useEffect(() => {
    if (!open) return;
    usersApi
      .list({ page: 1, pageSize: 200 })
      .then((r) => setUsers(r.data))
      .catch(() => setUsers([]));

    if (employee) {
      setForm({
        name: employee.name,
        document: employee.document ?? "",
        position: employee.position ?? "",
        phone: employee.phone ?? "",
        email: employee.email ?? "",
        salary: employee.salary != null ? String(employee.salary) : "",
        commission: employee.commission != null ? String(employee.commission) : "",
        hiredAt: employee.hiredAt ? employee.hiredAt.slice(0, 10) : "",
        notes: employee.notes ?? "",
        userId: employee.userId ?? "",
        active: employee.active,
      });
    } else {
      setForm(initialForm);
    }
  }, [open, employee]);

  function set<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        document: form.document || null,
        position: form.position || null,
        phone: form.phone || null,
        email: form.email || null,
        salary: form.salary ? Number(form.salary) : null,
        commission: form.commission ? Number(form.commission) : null,
        hiredAt: form.hiredAt || null,
        notes: form.notes || null,
        userId: form.userId || null,
        active: form.active,
      };
      if (employee) {
        await employeesApi.update(employee.id, payload);
        toast({ title: "Funcionário atualizado", variant: "success" });
      } else {
        await employeesApi.create(payload);
        toast({ title: "Funcionário criado", variant: "success" });
      }
      onSaved();
      onClose();
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {employee ? "Editar funcionário" : "Novo funcionário"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <h3 className="text-sm font-semibold mb-3 text-foreground/80">Dados</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2 space-y-2">
                <Label>Nome completo *</Label>
                <Input
                  required
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>CPF</Label>
                <Input
                  value={form.document}
                  onChange={(e) => set("document", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Cargo</Label>
                <Input
                  value={form.position}
                  onChange={(e) => set("position", e.target.value)}
                  placeholder="Ex: Vendedor, Gerente..."
                />
              </div>
              <div className="space-y-2">
                <Label>Telefone</Label>
                <Input value={form.phone} onChange={(e) => set("phone", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>E-mail</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                />
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-3 text-foreground/80">
              Remuneração
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label>Salário base (R$)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.salary}
                  onChange={(e) => set("salary", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Comissão (%)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={form.commission}
                  onChange={(e) => set("commission", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Admissão</Label>
                <Input
                  type="date"
                  value={form.hiredAt}
                  onChange={(e) => set("hiredAt", e.target.value)}
                />
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-3 text-foreground/80">
              Acesso ao sistema
            </h3>
            <div className="space-y-2">
              <Label>Usuário vinculado</Label>
              <Select
                value={form.userId}
                onChange={(e) => set("userId", e.target.value)}
              >
                <option value="">— Sem acesso ao sistema —</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email}) — {u.role}
                  </option>
                ))}
              </Select>
              <p className="text-xs text-muted-foreground">
                Vincular um usuário permite ao funcionário acessar o sistema com as
                permissões do papel. Crie usuários em "Usuários do sistema".
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Observações</Label>
            <Textarea
              rows={2}
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {employee ? "Atualizar" : "Criar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
