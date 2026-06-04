import { Link } from "react-router-dom";
import {
  TrendingUp,
  BarChart3,
  PieChart,
  Layers,
  Boxes,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/PageHeader";

type ReportCard = {
  to: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
};

const reports: ReportCard[] = [
  {
    to: "/reports/sales",
    title: "Vendas por período",
    description: "Faturamento, lucro, descontos com agrupamento diário, semanal ou mensal. Exporta CSV/PDF.",
    icon: TrendingUp,
    color: "from-emerald-500 to-green-600",
  },
  {
    to: "/reports/abc",
    title: "Curva ABC de produtos",
    description: "Classifica produtos por participação no faturamento (A=80%, B=15%, C=5%).",
    icon: BarChart3,
    color: "from-sky-500 to-blue-600",
  },
  {
    to: "/reports/dre",
    title: "DRE simplificado",
    description: "Demonstrativo de Resultado: receita, CMV, lucro bruto, despesas e resultado líquido.",
    icon: PieChart,
    color: "from-violet-500 to-purple-600",
  },
  {
    to: "/reports/profitability",
    title: "Lucratividade por categoria",
    description: "Receita, lucro e margem por categoria de produtos no período.",
    icon: Layers,
    color: "from-amber-500 to-orange-600",
  },
  {
    to: "/reports/stock",
    title: "Análise de estoque",
    description: "Valor parado em estoque, giro por produto e identificação de itens sem movimento.",
    icon: Boxes,
    color: "from-rose-500 to-pink-600",
  },
];

export default function ReportsHubPage() {
  return (
    <div>
      <PageHeader
        title="Central de relatórios"
        description="Análises completas do seu negócio. Filtre por período e exporte em CSV ou PDF."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reports.map((r) => (
          <Link key={r.to} to={r.to} className="group">
            <Card className="h-full hover:shadow-lg hover:border-primary/40 transition-all hover:-translate-y-0.5">
              <CardContent className="p-5">
                <div
                  className={`h-12 w-12 rounded-lg bg-gradient-to-br ${r.color} flex items-center justify-center mb-3 shadow-sm`}
                >
                  <r.icon className="h-6 w-6 text-white" />
                </div>
                <h3 className="font-semibold text-base mb-1 flex items-center gap-1 group-hover:text-primary transition-colors">
                  {r.title}
                  <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </h3>
                <p className="text-sm text-muted-foreground">{r.description}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
