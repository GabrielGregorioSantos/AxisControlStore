import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Plus,
  Trash2,
  ShoppingCart,
  Loader2,
  Package as PackageIcon,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/PageHeader";
import { useToast } from "@/components/ui/toast";
import { productsApi, Product } from "@/features/inventory/api";
import { customersApi, Customer } from "@/features/customers/api";
import { salesApi } from "@/features/sales/api";
import { getApiErrorMessage } from "@/lib/api";
import { formatCurrency, formatNumber } from "@/lib/utils";

type CartItem = {
  product: Product;
  quantity: number;
  unitPrice: number;
  discount: number;
};

const PAYMENT_METHODS: Record<string, string> = {
  CASH: "Dinheiro",
  PIX: "PIX",
  DEBIT_CARD: "Cartão débito",
  CREDIT_CARD: "Cartão crédito",
  BANK_TRANSFER: "Transferência",
  BANK_SLIP: "Boleto",
  CHECK: "Cheque",
  STORE_CREDIT: "Crediário",
  OTHER: "Outro",
};

export default function SalesNewPage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [productSearch, setProductSearch] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [items, setItems] = useState<CartItem[]>([]);
  const [discount, setDiscount] = useState("0");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [paymentStatus, setPaymentStatus] = useState("PAID");
  const [installments, setInstallments] = useState("1");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    productsApi
      .list({ page: 1, pageSize: 200, status: "ACTIVE" })
      .then((r) => setProducts(r.data));
    customersApi.list({ page: 1, pageSize: 200 }).then((r) => setCustomers(r.data));
  }, []);

  const filteredProducts = useMemo(() => {
    const term = productSearch.trim().toLowerCase();
    if (!term) return products.slice(0, 50);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          p.sku.toLowerCase().includes(term) ||
          (p.barcode ?? "").toLowerCase().includes(term)
      )
      .slice(0, 50);
  }, [products, productSearch]);

  function addProduct(p: Product) {
    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === p.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === p.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        { product: p, quantity: 1, unitPrice: Number(p.salePrice), discount: 0 },
      ];
    });
  }

  function updateItem(productId: string, patch: Partial<CartItem>) {
    setItems((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, ...patch } : i))
    );
  }

  function removeItem(productId: string) {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  }

  const totals = useMemo(() => {
    const subtotal = items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
    const itemDiscounts = items.reduce((s, i) => s + (i.discount || 0), 0);
    const totalDiscount = itemDiscounts + (Number(discount) || 0);
    const total = Math.max(0, subtotal - totalDiscount);
    const costTotal = items.reduce(
      (s, i) => s + Number(i.product.costPrice) * i.quantity,
      0
    );
    const profit = total - costTotal;
    return { subtotal, totalDiscount, total, profit };
  }, [items, discount]);

  async function handleSubmit() {
    if (items.length === 0) {
      toast({
        title: "Carrinho vazio",
        description: "Adicione ao menos um produto",
        variant: "destructive",
      });
      return;
    }
    setSaving(true);
    try {
      const sale = await salesApi.create({
        customerId: customerId || null,
        items: items.map((i) => ({
          productId: i.product.id,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          discount: i.discount || 0,
        })),
        discount: Number(discount) || 0,
        paymentMethod,
        paymentStatus,
        installments: Number(installments) || 1,
        notes: notes || undefined,
      });
      toast({
        title: `Venda #${sale.saleNumber} registrada`,
        description: formatCurrency(sale.total),
        variant: "success",
      });
      navigate(`/sales/${sale.id}`);
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Nova venda"
        description="Selecione produtos, defina forma de pagamento e finalize"
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Coluna esquerda: produtos */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardContent className="p-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar produto por nome, SKU ou código de barras..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="pl-9"
                  autoFocus
                />
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[420px] overflow-y-auto">
                {filteredProducts.map((p) => {
                  const stock = Number(p.stockQty);
                  const noStock = stock <= 0;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => !noStock && addProduct(p)}
                      disabled={noStock}
                      className={`text-left p-3 border rounded-lg transition-colors ${
                        noStock
                          ? "opacity-50 cursor-not-allowed"
                          : "hover:border-primary hover:bg-primary/5 active:scale-[0.98]"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <PackageIcon className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-xs font-mono text-muted-foreground">
                          {p.sku}
                        </span>
                      </div>
                      <p className="text-sm font-medium line-clamp-2">{p.name}</p>
                      <div className="flex justify-between items-end mt-2">
                        <span className="text-sm font-bold text-primary">
                          {formatCurrency(p.salePrice)}
                        </span>
                        <Badge variant={noStock ? "destructive" : "secondary"}>
                          {formatNumber(stock, 0)} {p.unit}
                        </Badge>
                      </div>
                    </button>
                  );
                })}
                {filteredProducts.length === 0 && (
                  <div className="col-span-full py-8 text-center text-sm text-muted-foreground">
                    Nenhum produto encontrado
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Carrinho */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4" />
                  Itens da venda ({items.length})
                </h3>
                {items.length > 0 && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setItems([])}
                  >
                    Limpar
                  </Button>
                )}
              </div>

              {items.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  Clique em um produto acima para adicionar
                </div>
              ) : (
                <div className="space-y-2">
                  {items.map((i) => (
                    <div
                      key={i.product.id}
                      className="grid grid-cols-12 gap-2 items-center p-2 rounded-lg border bg-card"
                    >
                      <div className="col-span-12 sm:col-span-4">
                        <p className="text-sm font-medium line-clamp-1">{i.product.name}</p>
                        <p className="text-xs text-muted-foreground font-mono">
                          {i.product.sku}
                        </p>
                      </div>
                      <div className="col-span-3 sm:col-span-2">
                        <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">
                          Qtd
                        </Label>
                        <Input
                          type="number"
                          min={1}
                          max={Number(i.product.stockQty)}
                          step="0.01"
                          value={i.quantity}
                          onChange={(e) =>
                            updateItem(i.product.id, {
                              quantity: Number(e.target.value) || 1,
                            })
                          }
                          className="h-9"
                        />
                      </div>
                      <div className="col-span-4 sm:col-span-2">
                        <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">
                          Unit.
                        </Label>
                        <Input
                          type="number"
                          step="0.01"
                          min={0}
                          value={i.unitPrice}
                          onChange={(e) =>
                            updateItem(i.product.id, {
                              unitPrice: Number(e.target.value) || 0,
                            })
                          }
                          className="h-9"
                        />
                      </div>
                      <div className="col-span-3 sm:col-span-2">
                        <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">
                          Desc.
                        </Label>
                        <Input
                          type="number"
                          step="0.01"
                          min={0}
                          value={i.discount}
                          onChange={(e) =>
                            updateItem(i.product.id, {
                              discount: Number(e.target.value) || 0,
                            })
                          }
                          className="h-9"
                        />
                      </div>
                      <div className="col-span-10 sm:col-span-1 text-right">
                        <p className="text-sm font-bold">
                          {formatCurrency(
                            Math.max(0, i.quantity * i.unitPrice - (i.discount || 0))
                          )}
                        </p>
                      </div>
                      <div className="col-span-2 sm:col-span-1 text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeItem(i.product.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Coluna direita: resumo + pagamento */}
        <div className="space-y-4">
          <Card>
            <CardContent className="p-4 space-y-4">
              <h3 className="font-semibold">Cliente</h3>
              <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                <option value="">Consumidor não identificado</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.document ? `· ${c.document}` : ""}
                  </option>
                ))}
              </Select>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 space-y-4">
              <h3 className="font-semibold">Pagamento</h3>

              <div className="space-y-2">
                <Label>Forma</Label>
                <Select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  {Object.entries(PAYMENT_METHODS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value)}
                  >
                    <option value="PAID">Pago</option>
                    <option value="PENDING">Pendente</option>
                    <option value="PARTIAL">Parcial</option>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Parcelas</Label>
                  <Input
                    type="number"
                    min={1}
                    max={36}
                    value={installments}
                    onChange={(e) => setInstallments(e.target.value)}
                    disabled={paymentStatus === "PAID"}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Desconto geral (R$)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min={0}
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Observações</Label>
                <Textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-primary/10 to-accent/10 border-primary/30">
            <CardContent className="p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatCurrency(totals.subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Descontos</span>
                <span className="text-destructive">
                  − {formatCurrency(totals.totalDiscount)}
                </span>
              </div>
              <div className="border-t pt-2 flex justify-between items-baseline">
                <span className="font-semibold">Total</span>
                <span className="text-2xl font-bold text-primary">
                  {formatCurrency(totals.total)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Lucro estimado</span>
                <span className={totals.profit < 0 ? "text-destructive" : "text-success"}>
                  {formatCurrency(totals.profit)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Button
            size="lg"
            className="w-full"
            onClick={handleSubmit}
            disabled={saving || items.length === 0}
          >
            {saving ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                <CheckCircle2 className="h-5 w-5" /> Finalizar venda
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
