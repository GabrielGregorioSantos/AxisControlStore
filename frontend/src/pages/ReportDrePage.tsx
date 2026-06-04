import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  TrendingDown,
  TrendingUp,
  PieChart as PieIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/PageHeader";
import { useToast } from "@/components/ui/toast";
import {
  PeriodFilter,
  firstDayOfMonth,
  today,
} from "@/features/reports/PeriodFilter";
import { ExportButtons } from "@/features/reports/ExportButtons";
import { reportsApi, DreResponse } from "@/features/reports/api";
import { getApiErrorMessage } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";

const KIND_LABEL: Record<string, string> = {
  FIXED: "Custos fixos",
  VARIABLE: "Custos variáveis",
  OPERATIONAL: "Despesas operacionais",
  SALARY: "Salários",
  TAX: "Impostos",
  INVESTMENT: "Investimentos",
  REVENUE: "Outras receitas",
  OTHER: "Outros",
};

export default function ReportDrePage() {
  const { toast } = useToast();
  const [data, setData] = useState<DreResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState(firstDayOfMonth());
  const [to, setTo] = useState(today());

  async function load() {
    setLoading(true);
    try {
      const res = await reportsApi.dre({ from, to });
      setData(res);
    } catch (err) {
      toast({ title: "Erro", description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to]);

  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/reports">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <span className="text-sm text-muted-foreground">Relatórios</span>
      </div>

      <PageHeader
        title="DRE — Demonstrativo de Resultado"
        description="Versão simplificada: receita, CMV, despesas e lucro do período"
      />

      <PeriodFilter
        from={from}
        to={to}
        onChange={(f, t) => {
          setFrom(f);
          setTo(t);
        }}
        extraRight={
          <ExportButtons
            endpoint="/reports/dre/export"
            filename="dre"
            params={{ from, to }}
          />
        }
      />

      {loading || !data ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            {loading ? "Calculando..." : "Sem dados"}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2">
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <tbody>
                  <Section title="RECEITA">
                    <Row label="Receita bruta" value={data.revenue.gross} positive />
                    <Row
                      label="(−) Descontos concedidos"
                      value={-data.revenue.discount}
                    />
                    <RowTotal
                      label="(=) Receita líquida"
                      value={data.revenue.net}
                      hint={`${data.revenue.salesCount} venda${data.revenue.salesCount > 1 ? "s" : ""}`}
                      positive
                    />
                  </Section>

                  <Section title="CUSTOS DAS MERCADORIAS VENDIDAS">
                    <Row label="(−) CMV" value={-data.cogs} />
                    <RowTotal
                      label="(=) LUCRO BRUTO"
                      value={data.grossProfit}
                      hint={`margem ${data.grossMargin.toFixed(2)}%`}
                      positive={data.grossProfit >= 0}
                      strong
                    />
                  </Section>

                  {data.otherRevenue > 0 && (
                    <Section title="OUTRAS RECEITAS">
                      <Row label="(+) Outras entradas" value={data.otherRevenue} positive />
                    </Section>
                  )}

                  <Section title="DESPESAS OPERACIONAIS">
                    {Object.entries(data.expenses.byKind)
                      .filter(([k]) => k !== "REVENUE")
                      .sort((a, b) => b[1] - a[1])
                      .map(([kind, amount]) => (
                        <Row
                          key={kind}
                          label={`(−) ${KIND_LABEL[kind] ?? kind}`}
                          value={-amount}
                        />
                      ))}
                    <RowTotal
                      label="Total de despesas"
                      value={-data.expenses.total}
                    />
                  </Section>

                  <Section title="">
                    <tr
                      className={`border-t-2 ${data.netResult >= 0 ? "border-success" : "border-destructive"}`}
                    >
                      <td className="p-4 font-bold text-base">
                        (=) RESULTADO LÍQUIDO
                      </td>
                      <td className="p-4 text-right font-bold text-2xl">
                        <span
                          className={
                            data.netResult >= 0 ? "text-success" : "text-destructive"
                          }
                        >
                          {formatCurrency(data.netResult)}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 pb-3"></td>
                      <td className="px-4 pb-3 text-right">
                        <Badge
                          variant={data.netResult >= 0 ? "success" : "destructive"}
                        >
                          margem {data.netMargin.toFixed(2)}%
                        </Badge>
                      </td>
                    </tr>
                  </Section>
                </tbody>
              </table>
            </CardContent>
          </Card>

          {/* Coluna lateral: KPIs */}
          <div className="space-y-3">
            <Card className="bg-gradient-to-br from-primary/10 to-accent/10 border-primary/30">
              <CardContent className="p-4">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">
                  Receita líquida
                </p>
                <p className="text-3xl font-bold text-primary mt-1">
                  {formatCurrency(data.revenue.net)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    Lucro bruto
                  </p>
                  <TrendingUp className="h-4 w-4 text-success" />
                </div>
                <p className="text-2xl font-bold text-success">
                  {formatCurrency(data.grossProfit)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  margem {data.grossMargin.toFixed(2)}%
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    Despesas
                  </p>
                  <TrendingDown className="h-4 w-4 text-destructive" />
                </div>
                <p className="text-2xl font-bold text-destructive">
                  {formatCurrency(data.expenses.total)}
                </p>
              </CardContent>
            </Card>

            <Card
              className={
                data.netResult >= 0
                  ? "border-success/40 bg-success/5"
                  : "border-destructive/40 bg-destructive/5"
              }
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    Resultado líquido
                  </p>
                  <PieIcon className="h-4 w-4" />
                </div>
                <p
                  className={`text-2xl font-bold ${
                    data.netResult >= 0 ? "text-success" : "text-destructive"
                  }`}
                >
                  {formatCurrency(data.netResult)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  margem {data.netMargin.toFixed(2)}%
                </p>
              </CardContent>
            </Card>

            {data.pendingPayables > 0 && (
              <Card className="border-warning/40 bg-warning/5">
                <CardContent className="p-4">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    Contas a pagar pendentes (não no DRE)
                  </p>
                  <p className="text-xl font-bold text-warning mt-1">
                    {formatCurrency(data.pendingPayables)}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      {title && (
        <tr>
          <td colSpan={2} className="px-4 pt-4 pb-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {title}
            </p>
          </td>
        </tr>
      )}
      {children}
    </>
  );
}

function Row({
  label,
  value,
  positive,
}: {
  label: string;
  value: number;
  positive?: boolean;
}) {
  return (
    <tr className="border-b border-border/40">
      <td className="px-4 py-2 text-muted-foreground">{label}</td>
      <td
        className={`px-4 py-2 text-right font-mono ${
          positive ? "text-success" : value < 0 ? "text-destructive" : ""
        }`}
      >
        {formatCurrency(value)}
      </td>
    </tr>
  );
}

function RowTotal({
  label,
  value,
  hint,
  positive,
  strong,
}: {
  label: string;
  value: number;
  hint?: string;
  positive?: boolean;
  strong?: boolean;
}) {
  return (
    <tr className="border-y bg-muted/30">
      <td className={`px-4 py-3 ${strong ? "font-bold" : "font-semibold"}`}>
        {label}
        {hint && (
          <span className="text-xs text-muted-foreground ml-2 font-normal">
            ({hint})
          </span>
        )}
      </td>
      <td
        className={`px-4 py-3 text-right font-mono ${strong ? "text-lg" : ""} ${
          positive
            ? "text-success font-bold"
            : value < 0
              ? "text-destructive font-bold"
              : "font-semibold"
        }`}
      >
        {formatCurrency(value)}
      </td>
    </tr>
  );
}
