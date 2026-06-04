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
import {
  brandsApi,
  categoriesApi,
  productsApi,
  Brand,
  Category,
  Product,
} from "@/features/inventory/api";
import { getApiErrorMessage } from "@/lib/api";

type Props = {
  open: boolean;
  onClose: () => void;
  product?: Product | null;
  onSaved: () => void;
};

const initialForm = {
  sku: "",
  barcode: "",
  name: "",
  description: "",
  categoryId: "",
  brandId: "",
  costPrice: "0",
  salePrice: "0",
  profitMargin: "0",
  stockQty: "0",
  minStock: "0",
  unit: "UN",
  color: "",
  size: "",
  variation: "",
  status: "ACTIVE",
};

export function ProductFormDialog({ open, onClose, product, onSaved }: Props) {
  const { toast } = useToast();
  const [form, setForm] = useState(initialForm);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      Promise.all([categoriesApi.list(), brandsApi.list()]).then(([c, b]) => {
        setCategories(c);
        setBrands(b);
      });
      if (product) {
        setForm({
          sku: product.sku,
          barcode: product.barcode ?? "",
          name: product.name,
          description: product.description ?? "",
          categoryId: product.categoryId ?? "",
          brandId: product.brandId ?? "",
          costPrice: String(product.costPrice),
          salePrice: String(product.salePrice),
          profitMargin: String(product.profitMargin),
          stockQty: String(product.stockQty),
          minStock: String(product.minStock),
          unit: product.unit,
          color: product.color ?? "",
          size: product.size ?? "",
          variation: product.variation ?? "",
          status: product.status,
        });
      } else {
        setForm(initialForm);
      }
      setImageFiles([]);
    }
  }, [open, product]);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      // recalc margin if cost/sale changed
      if (key === "costPrice" || key === "salePrice") {
        const cost = Number(key === "costPrice" ? value : next.costPrice) || 0;
        const sale = Number(key === "salePrice" ? value : next.salePrice) || 0;
        const margin = sale > 0 ? ((sale - cost) / sale) * 100 : 0;
        next.profitMargin = margin.toFixed(2);
      }
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        sku: form.sku,
        barcode: form.barcode || null,
        name: form.name,
        description: form.description || null,
        categoryId: form.categoryId || null,
        brandId: form.brandId || null,
        costPrice: Number(form.costPrice) || 0,
        salePrice: Number(form.salePrice) || 0,
        profitMargin: Number(form.profitMargin) || 0,
        stockQty: Number(form.stockQty) || 0,
        minStock: Number(form.minStock) || 0,
        unit: form.unit as Product["unit"],
        color: form.color || null,
        size: form.size || null,
        variation: form.variation || null,
        status: form.status as "ACTIVE" | "INACTIVE",
      };

      const saved = product
        ? await productsApi.update(product.id, payload)
        : await productsApi.create(payload);

      if (imageFiles.length > 0) {
        await productsApi.uploadImages(saved.id, imageFiles);
      }

      toast({
        title: product ? "Produto atualizado" : "Produto criado",
        variant: "success",
      });
      onSaved();
      onClose();
    } catch (err) {
      toast({
        title: "Erro",
        description: getApiErrorMessage(err),
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{product ? "Editar produto" : "Novo produto"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-2">
              <Label htmlFor="name">Nome *</Label>
              <Input
                id="name"
                required
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sku">SKU/Código *</Label>
              <Input
                id="sku"
                required
                value={form.sku}
                onChange={(e) => set("sku", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="barcode">Código de barras</Label>
              <Input
                id="barcode"
                value={form.barcode}
                onChange={(e) => set("barcode", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Categoria</Label>
              <Select
                id="category"
                value={form.categoryId}
                onChange={(e) => set("categoryId", e.target.value)}
              >
                <option value="">— sem categoria —</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="brand">Marca</Label>
              <Select
                id="brand"
                value={form.brandId}
                onChange={(e) => set("brandId", e.target.value)}
              >
                <option value="">— sem marca —</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="sm:col-span-2 space-y-2">
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                rows={2}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cost">Valor de custo (R$)</Label>
              <Input
                id="cost"
                type="number"
                step="0.01"
                min="0"
                value={form.costPrice}
                onChange={(e) => set("costPrice", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sale">Valor de venda (R$)</Label>
              <Input
                id="sale"
                type="number"
                step="0.01"
                min="0"
                value={form.salePrice}
                onChange={(e) => set("salePrice", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="margin">Margem de lucro (%)</Label>
              <Input
                id="margin"
                type="number"
                step="0.01"
                value={form.profitMargin}
                onChange={(e) => set("profitMargin", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="unit">Unidade</Label>
              <Select
                id="unit"
                value={form.unit}
                onChange={(e) => set("unit", e.target.value)}
              >
                {["UN", "KG", "G", "L", "ML", "M", "CM", "M2", "CX", "PCT"].map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="stock">Estoque atual</Label>
              <Input
                id="stock"
                type="number"
                step="0.01"
                min="0"
                value={form.stockQty}
                onChange={(e) => set("stockQty", e.target.value)}
                disabled={!!product}
              />
              {product && (
                <p className="text-xs text-muted-foreground">
                  Use movimentações para alterar estoque
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="min">Estoque mínimo</Label>
              <Input
                id="min"
                type="number"
                step="0.01"
                min="0"
                value={form.minStock}
                onChange={(e) => set("minStock", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="color">Cor</Label>
              <Input
                id="color"
                value={form.color}
                onChange={(e) => set("color", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="size">Tamanho</Label>
              <Input
                id="size"
                value={form.size}
                onChange={(e) => set("size", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="variation">Variação</Label>
              <Input
                id="variation"
                value={form.variation}
                onChange={(e) => set("variation", e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                id="status"
                value={form.status}
                onChange={(e) => set("status", e.target.value)}
              >
                <option value="ACTIVE">Ativo</option>
                <option value="INACTIVE">Inativo</option>
              </Select>
            </div>

            <div className="sm:col-span-2 space-y-2">
              <Label htmlFor="images">Imagens</Label>
              <Input
                id="images"
                type="file"
                accept="image/*"
                multiple
                onChange={(e) =>
                  setImageFiles(e.target.files ? Array.from(e.target.files) : [])
                }
              />
              {imageFiles.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  {imageFiles.length} arquivo(s) selecionado(s)
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {product ? "Atualizar" : "Criar produto"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
