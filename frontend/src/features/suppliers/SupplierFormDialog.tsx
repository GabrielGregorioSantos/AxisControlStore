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
import { Supplier, suppliersApi } from "./api";
import { getApiErrorMessage } from "@/lib/api";

type Props = {
  open: boolean;
  onClose: () => void;
  supplier?: Supplier | null;
  onSaved: () => void;
};

const initialForm = {
  personType: "PJ" as "PF" | "PJ",
  companyName: "",
  tradeName: "",
  responsibleName: "",
  document: "",
  stateRegistration: "",
  email: "",
  phone: "",
  whatsapp: "",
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

export function SupplierFormDialog({ open, onClose, supplier, onSaved }: Props) {
  const { toast } = useToast();
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      if (supplier) {
        setForm({
          personType: supplier.personType,
          companyName: supplier.companyName,
          tradeName: supplier.tradeName ?? "",
          responsibleName: supplier.responsibleName ?? "",
          document: supplier.document ?? "",
          stateRegistration: supplier.stateRegistration ?? "",
          email: supplier.email ?? "",
          phone: supplier.phone ?? "",
          whatsapp: supplier.whatsapp ?? "",
          zipCode: supplier.zipCode ?? "",
          address: supplier.address ?? "",
          number: supplier.number ?? "",
          complement: supplier.complement ?? "",
          district: supplier.district ?? "",
          city: supplier.city ?? "",
          state: supplier.state ?? "",
          notes: supplier.notes ?? "",
          active: supplier.active,
        });
      } else {
        setForm(initialForm);
      }
    }
  }, [open, supplier]);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (supplier) {
        await suppliersApi.update(supplier.id, form);
        toast({ title: "Fornecedor atualizado", variant: "success" });
      } else {
        await suppliersApi.create(form);
        toast({ title: "Fornecedor criado", variant: "success" });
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
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{supplier ? "Editar fornecedor" : "Novo fornecedor"}</DialogTitle>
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
                  <option value="PJ">Pessoa Jurídica</option>
                  <option value="PF">Pessoa Física</option>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{form.personType === "PJ" ? "CNPJ" : "CPF"}</Label>
                <Input
                  value={form.document}
                  onChange={(e) => set("document", e.target.value)}
                />
              </div>
              <div className="sm:col-span-2 space-y-2">
                <Label>{form.personType === "PJ" ? "Razão social *" : "Nome completo *"}</Label>
                <Input
                  required
                  value={form.companyName}
                  onChange={(e) => set("companyName", e.target.value)}
                />
              </div>
              {form.personType === "PJ" && (
                <>
                  <div className="space-y-2">
                    <Label>Nome fantasia</Label>
                    <Input
                      value={form.tradeName}
                      onChange={(e) => set("tradeName", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Inscrição estadual</Label>
                    <Input
                      value={form.stateRegistration}
                      onChange={(e) => set("stateRegistration", e.target.value)}
                    />
                  </div>
                </>
              )}
              <div className="sm:col-span-2 space-y-2">
                <Label>Responsável</Label>
                <Input
                  value={form.responsibleName}
                  onChange={(e) => set("responsibleName", e.target.value)}
                />
              </div>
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
              {supplier ? "Atualizar" : "Criar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
