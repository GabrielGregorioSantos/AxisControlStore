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
import { useToast } from "@/components/ui/toast";
import { SystemUser, usersApi } from "./api";
import { ROLE_LABEL, ROLES, Role } from "@/lib/permissions";
import { getApiErrorMessage } from "@/lib/api";

type Props = {
  open: boolean;
  onClose: () => void;
  user?: SystemUser | null;
  onSaved: () => void;
};

export function UserFormDialog({ open, onClose, user, onSaved }: Props) {
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "SELLER" as Role,
    active: true,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (user) {
      setForm({
        name: user.name,
        email: user.email,
        password: "",
        role: user.role,
        active: user.active,
      });
    } else {
      setForm({
        name: "",
        email: "",
        password: "",
        role: "SELLER",
        active: true,
      });
    }
  }, [open, user]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (user) {
        await usersApi.update(user.id, {
          name: form.name,
          email: form.email,
          role: form.role,
          active: form.active,
        });
        if (form.password) {
          await usersApi.changePassword(user.id, form.password);
        }
        toast({ title: "Usuário atualizado", variant: "success" });
      } else {
        if (!form.password) {
          toast({
            title: "Erro",
            description: "Senha é obrigatória para novo usuário",
            variant: "destructive",
          });
          setSaving(false);
          return;
        }
        await usersApi.create({
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role,
          active: form.active,
        });
        toast({ title: "Usuário criado", variant: "success" });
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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{user ? "Editar usuário" : "Novo usuário"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Nome *</Label>
            <Input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>E-mail *</Label>
            <Input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>
              {user ? "Nova senha (deixe em branco para manter)" : "Senha *"}
            </Label>
            <Input
              type="password"
              required={!user}
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Papel *</Label>
              <Select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={form.active ? "1" : "0"}
                onChange={(e) =>
                  setForm({ ...form, active: e.target.value === "1" })
                }
              >
                <option value="1">Ativo</option>
                <option value="0">Inativo</option>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {user ? "Atualizar" : "Criar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
