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
import { Customer, customersApi } from "./api";
import { getApiErrorMessage } from "@/lib/api";

type Props = {
  open: boolean;
  onClose: () => void;
  customer?: Customer | null;
  onSaved: () => void;
};

const initialForm = {
  personType: "PF" as "PF" | "PJ",
  name: "",
  document: "",
  legalName: "",
  tradeName: "",
  stateRegistration: "",
  email: "",
  phone: "",
  whatsapp: "",
  birthDate: "",
  zipCode: "",
  address: "",
  number: "",
  complement: "",
  district: "",
  city: "",
  state: "",
  notes: "",
  active: true,
};

export function CustomerFormDialog({ open, onClose, customer, onSaved }: Props) {
  const { toast } = useToast();
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      if (customer) {
        setForm({
          personType: customer.personType,
          name: customer.name,
          document: customer.document ?? "",
          legalName: customer.legalName ?? "",
          tradeName: customer.tradeName ?? "",
          stateRegistration: customer.stateRegistration ?? "",
          email: customer.email ?? "",
          phone: customer.phone ?? "",
          whatsapp: customer.whatsapp ?? "",
          birthDate: customer.birthDate ? customer.birthDate.split("T")[0] : "",
          zipCode: customer.zipCode ?? "",
          address: customer.address ?? "",
          number: customer.number ?? "",
          complement: customer.complement ?? "",
          district: customer.district ?? "",
          city: customer.city ?? "",
          state: customer.state ?? "",
          notes: customer.notes ?? "",
          active: customer.active,
        });
      } else {
        setForm(initialForm);
      }
    }
  }, [open, customer]);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        birthDate: form.birthDate || null,
      };
      if (customer) {
        await customersApi.update(customer.id, payload);
        toast({ title: "Cliente atualizado", variant: "success" });
      } else {
        await customersApi.create(payload);
        toast({ title: "Cliente criado", variant: "success" });
      }
      onSaved();
      onClose();
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  const isPJ = form.personType === "PJ";

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{customer ? "Editar cliente" : "Novo cliente"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <h2 className="text-sm font-semibold mb-3 text-foreground/80">Identificação</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Tipo *</Label>
                <Select
                  value={form.personType}
                  onChange={(e) => set("personType", e.target.value as "PF" | "PJ")}
                >
                  <option value="PF">Pessoa Física</option>
                  <option value="PJ">Pessoa Jurídica</option>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{isPJ ? "CNPJ" : "CPF"}</Label>
                <Input
                  value={form.document}
                  onChange={(e) => set("document", e.target.value)}
                />
              </div>
              <div className="sm:col-span-2 space-y-2">
                <Label>{isPJ ? "Nome / Apelido *" : "Nome completo *"}</Label>
                <Input
                  required
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                />
              </div>

              {isPJ ? (
                <>
                  <div className="space-y-2">
                    <Label>Razão social</Label>
                    <Input
                      value={form.legalName}
                      onChange={(e) => set("legalName", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Nome fantasia</Label>
                    <Input
                      value={form.tradeName}
                      onChange={(e) => set("tradeName", e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-2">
                    <Label>Inscrição estadual</Label>
                    <Input
                      value={form.stateRegistration}
                      onChange={(e) => set("stateRegistration", e.target.value)}
                    />
                  </div>
                </>
              ) : (
                <div className="sm:col-span-2 space-y-2">
                  <Label>Data de nascimento</Label>
                  <Input
                    type="date"
                    value={form.birthDate}
                    onChange={(e) => set("birthDate", e.target.value)}
                  />
                </div>
              )}
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold mb-3 text-foreground/80">Contato</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-3 space-y-2">
                <Label>E-mail</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Telefone</Label>
                <Input value={form.phone} onChange={(e) => set("phone", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>WhatsApp</Label>
                <Input
                  value={form.whatsapp}
                  onChange={(e) => set("whatsapp", e.target.value)}
                />
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold mb-3 text-foreground/80">Endereço</h2>
            <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
              <div className="sm:col-span-2 space-y-2">
                <Label>CEP</Label>
                <Input
                  value={form.zipCode}
                  onChange={(e) => set("zipCode", e.target.value)}
                />
              </div>
              <div className="sm:col-span-4 space-y-2">
                <Label>Endereço</Label>
                <Input
                  value={form.address}
                  onChange={(e) => set("address", e.target.value)}
                />
              </div>
              <div className="sm:col-span-1 space-y-2">
                <Label>Número</Label>
                <Input value={form.number} onChange={(e) => set("number", e.target.value)} />
              </div>
              <div className="sm:col-span-3 space-y-2">
                <Label>Complemento</Label>
                <Input
                  value={form.complement}
                  onChange={(e) => set("complement", e.target.value)}
                />
              </div>
              <div className="sm:col-span-2 space-y-2">
                <Label>Bairro</Label>
                <Input
                  value={form.district}
                  onChange={(e) => set("district", e.target.value)}
                />
              </div>
              <div className="sm:col-span-4 space-y-2">
                <Label>Cidade</Label>
                <Input value={form.city} onChange={(e) => set("city", e.target.value)} />
              </div>
              <div className="sm:col-span-2 space-y-2">
                <Label>UF</Label>
                <Input
                  maxLength={2}
                  value={form.state}
                  onChange={(e) => set("state", e.target.value.toUpperCase())}
                />
              </div>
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
              {customer ? "Atualizar" : "Criar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
