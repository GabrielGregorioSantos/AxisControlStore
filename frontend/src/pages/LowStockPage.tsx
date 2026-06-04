import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { useToast } from "@/components/ui/toast";
import { productsApi, Product } from "@/features/inventory/api";
import { getApiErrorMessage } from "@/lib/api";
import { formatNumber } from "@/lib/utils";

export default function LowStockPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    productsApi
      .lowStock()
      .then(setItems)
      .catch((err) =>
        toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" })
      )
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <PageHeader
        title="Alertas de estoque"
        description="Produtos com estoque atual abaixo (ou igual) ao mínimo"
      />

      <Card>
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Carregando...</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="Tudo certo!"
            description="Nenhum produto está com estoque baixo no momento."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produto</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead className="text-right">Estoque atual</TableHead>
                <TableHead className="text-right">Mínimo</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((p) => {
                const stock = Number(p.stockQty);
                const min = Number(p.minStock);
                const critical = stock === 0;
                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.name}</TableCell>
                    <TableCell className="font-mono text-xs">{p.sku}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {p.category?.name ?? "—"}
                    </TableCell>
                    <TableCell className="text-right font-semibold text-warning">
                      <div className="flex items-center justify-end gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        {formatNumber(stock, 0)} {p.unit}
                      </div>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {formatNumber(min, 0)} {p.unit}
                    </TableCell>
                    <TableCell>
                      <Badge variant={critical ? "destructive" : "warning"}>
                        {critical ? "Sem estoque" : "Estoque baixo"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
