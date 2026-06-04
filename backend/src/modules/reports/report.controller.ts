import { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/asyncHandler";
import { reportsService } from "./report.service";
import { sendCsv, CsvColumn } from "../../shared/utils/csv";
import { streamPdfReport, PdfColumn } from "../../shared/utils/pdf";
import { prisma } from "../../config/prisma";

function parseRange(req: Request) {
  const from = req.query.from ? new Date(req.query.from as string) : undefined;
  const to = req.query.to ? new Date(req.query.to as string) : undefined;
  return { from, to };
}

function periodLabel(range: { from?: Date; to?: Date }): string {
  if (!range.from && !range.to) return "Todos os períodos";
  const fmt = (d?: Date) => (d ? d.toLocaleDateString("pt-BR") : "—");
  return `${fmt(range.from)} a ${fmt(range.to)}`;
}

async function getTenantName(tenantId: string): Promise<string> {
  const t = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { name: true },
  });
  return t?.name ?? "";
}

function currency(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
function number(v: number, digits = 2) {
  return v.toLocaleString("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export const reportController = {
  // =========================================================================
  // VENDAS POR PERÍODO
  // =========================================================================
  salesByPeriod: asyncHandler(async (req: Request, res: Response) => {
    const range = parseRange(req);
    const granularity = ((req.query.granularity as string) ?? "day") as
      | "day"
      | "week"
      | "month";
    const data = await reportsService.salesByPeriod(
      req.tenantId!,
      range,
      granularity
    );
    return res.json(data);
  }),

  salesByPeriodExport: asyncHandler(async (req: Request, res: Response) => {
    const range = parseRange(req);
    const granularity = ((req.query.granularity as string) ?? "day") as
      | "day"
      | "week"
      | "month";
    const format = (req.query.format as string) ?? "csv";
    const { sales, totals } = await reportsService.salesByPeriod(
      req.tenantId!,
      range,
      granularity
    );

    if (format === "pdf") {
      const tenantName = await getTenantName(req.tenantId!);
      const columns: PdfColumn<(typeof sales)[number]>[] = [
        { header: "Nº", accessor: (s) => `#${s.saleNumber}`, width: 50 },
        {
          header: "Data",
          accessor: (s) => s.saleDate.toLocaleDateString("pt-BR"),
          width: 70,
        },
        {
          header: "Cliente",
          accessor: (s) => s.customer?.name ?? "—",
        },
        { header: "Vendedor", accessor: (s) => s.seller?.name ?? "—" },
        {
          header: "Itens",
          accessor: (s) => String(s._count.items),
          width: 50,
          align: "right",
        },
        {
          header: "Total",
          accessor: (s) => currency(Number(s.total)),
          width: 90,
          align: "right",
        },
        {
          header: "Lucro",
          accessor: (s) => currency(Number(s.profit)),
          width: 90,
          align: "right",
        },
      ];
      return streamPdfReport(res, "relatorio-vendas", {
        title: "Relatório de Vendas",
        subtitle: `Agrupamento: ${granularity}`,
        tenantName,
        period: periodLabel(range),
        columns,
        rows: sales,
        summaryRows: [
          { label: "Total de vendas", value: String(totals.count) },
          { label: "Faturamento", value: currency(totals.revenue) },
          { label: "Descontos concedidos", value: currency(totals.discount) },
          { label: "Lucro total", value: currency(totals.profit) },
        ],
      });
    }

    const columns: CsvColumn<(typeof sales)[number]>[] = [
      { header: "Numero", accessor: (s) => s.saleNumber },
      { header: "Data", accessor: (s) => s.saleDate.toISOString() },
      { header: "Cliente", accessor: (s) => s.customer?.name ?? "" },
      { header: "Vendedor", accessor: (s) => s.seller?.name ?? "" },
      { header: "Itens", accessor: (s) => s._count.items },
      { header: "Total", accessor: (s) => Number(s.total).toFixed(2) },
      { header: "Lucro", accessor: (s) => Number(s.profit).toFixed(2) },
      { header: "Desconto", accessor: (s) => Number(s.discount).toFixed(2) },
      { header: "Forma_pagamento", accessor: (s) => s.paymentMethod },
      { header: "Status_pagamento", accessor: (s) => s.paymentStatus },
    ];
    return sendCsv(res, "relatorio-vendas", sales, columns as CsvColumn<unknown>[]);
  }),

  // =========================================================================
  // CURVA ABC
  // =========================================================================
  productAbc: asyncHandler(async (req: Request, res: Response) => {
    const data = await reportsService.productAbc(req.tenantId!, parseRange(req));
    return res.json(data);
  }),

  productAbcExport: asyncHandler(async (req: Request, res: Response) => {
    const format = (req.query.format as string) ?? "csv";
    const { items, totalRevenue, summary } = await reportsService.productAbc(
      req.tenantId!,
      parseRange(req)
    );

    if (format === "pdf") {
      const tenantName = await getTenantName(req.tenantId!);
      const columns: PdfColumn<(typeof items)[number]>[] = [
        { header: "#", accessor: (i) => String(i.rank), width: 30 },
        { header: "Classe", accessor: (i) => i.classification, width: 50 },
        { header: "SKU", accessor: (i) => i.sku, width: 80 },
        { header: "Produto", accessor: (i) => i.name },
        { header: "Categoria", accessor: (i) => i.category ?? "—" },
        {
          header: "Qtd",
          accessor: (i) => number(i.quantity, 0),
          width: 60,
          align: "right",
        },
        {
          header: "Receita",
          accessor: (i) => currency(i.revenue),
          width: 90,
          align: "right",
        },
        {
          header: "% Total",
          accessor: (i) => `${number(i.revenuePct, 1)}%`,
          width: 60,
          align: "right",
        },
        {
          header: "% Acum.",
          accessor: (i) => `${number(i.cumulativePct, 1)}%`,
          width: 60,
          align: "right",
        },
      ];
      return streamPdfReport(res, "curva-abc-produtos", {
        title: "Curva ABC de Produtos",
        subtitle: "Classificação por participação no faturamento",
        tenantName,
        period: periodLabel(parseRange(req)),
        columns,
        rows: items,
        summaryRows: [
          {
            label: "Receita total",
            value: currency(totalRevenue),
          },
          {
            label: "Classe A (80% do faturamento)",
            value: `${summary.A.count} produtos · ${currency(summary.A.revenue)}`,
          },
          {
            label: "Classe B (15%)",
            value: `${summary.B.count} produtos · ${currency(summary.B.revenue)}`,
          },
          {
            label: "Classe C (5%)",
            value: `${summary.C.count} produtos · ${currency(summary.C.revenue)}`,
          },
        ],
      });
    }

    const columns: CsvColumn<(typeof items)[number]>[] = [
      { header: "Rank", accessor: (i) => i.rank },
      { header: "Classe", accessor: (i) => i.classification },
      { header: "SKU", accessor: (i) => i.sku },
      { header: "Produto", accessor: (i) => i.name },
      { header: "Categoria", accessor: (i) => i.category ?? "" },
      { header: "Marca", accessor: (i) => i.brand ?? "" },
      { header: "Quantidade", accessor: (i) => i.quantity },
      { header: "Receita", accessor: (i) => i.revenue.toFixed(2) },
      { header: "Lucro", accessor: (i) => i.profit.toFixed(2) },
      { header: "Pct_total", accessor: (i) => i.revenuePct.toFixed(2) },
      { header: "Pct_acumulado", accessor: (i) => i.cumulativePct.toFixed(2) },
      { header: "Estoque_atual", accessor: (i) => i.currentStock },
    ];
    return sendCsv(res, "curva-abc-produtos", items, columns as CsvColumn<unknown>[]);
  }),

  // =========================================================================
  // DRE
  // =========================================================================
  dre: asyncHandler(async (req: Request, res: Response) => {
    const data = await reportsService.dre(req.tenantId!, parseRange(req));
    return res.json(data);
  }),

  dreExport: asyncHandler(async (req: Request, res: Response) => {
    const format = (req.query.format as string) ?? "csv";
    const range = parseRange(req);
    const dre = await reportsService.dre(req.tenantId!, range);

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

    type Row = { label: string; value: string; positive?: boolean };
    const rows: Row[] = [
      { label: "(=) Receita bruta", value: currency(dre.revenue.gross), positive: true },
      { label: "(−) Descontos concedidos", value: currency(dre.revenue.discount) },
      { label: "(=) Receita líquida", value: currency(dre.revenue.net), positive: true },
      { label: "(−) CMV (custo das mercadorias vendidas)", value: currency(dre.cogs) },
      {
        label: "(=) LUCRO BRUTO",
        value: `${currency(dre.grossProfit)} (margem ${number(dre.grossMargin, 2)}%)`,
        positive: true,
      },
    ];

    Object.entries(dre.expenses.byKind).forEach(([kind, amount]) => {
      if (kind === "REVENUE") {
        rows.push({
          label: `(+) ${KIND_LABEL[kind] ?? kind}`,
          value: currency(amount),
          positive: true,
        });
      } else {
        rows.push({
          label: `(−) ${KIND_LABEL[kind] ?? kind}`,
          value: currency(amount),
        });
      }
    });

    rows.push({
      label: "(=) RESULTADO LÍQUIDO",
      value: `${currency(dre.netResult)} (margem ${number(dre.netMargin, 2)}%)`,
      positive: dre.netResult >= 0,
    });

    if (format === "pdf") {
      const tenantName = await getTenantName(req.tenantId!);
      const columns: PdfColumn<Row>[] = [
        { header: "Conta", accessor: (r) => r.label },
        { header: "Valor", accessor: (r) => r.value, width: 200, align: "right" },
      ];
      return streamPdfReport(res, "dre", {
        title: "DRE — Demonstrativo de Resultado",
        subtitle: "Simplificado",
        tenantName,
        period: periodLabel(range),
        columns,
        rows,
      });
    }

    const columns: CsvColumn<Row>[] = [
      { header: "Conta", accessor: (r) => r.label },
      { header: "Valor_BRL", accessor: (r) => r.value },
    ];
    return sendCsv(res, "dre", rows, columns as CsvColumn<unknown>[]);
  }),

  // =========================================================================
  // LUCRATIVIDADE POR CATEGORIA
  // =========================================================================
  profitabilityByCategory: asyncHandler(async (req: Request, res: Response) => {
    const data = await reportsService.profitabilityByCategory(
      req.tenantId!,
      parseRange(req)
    );
    return res.json(data);
  }),

  profitabilityExport: asyncHandler(async (req: Request, res: Response) => {
    const format = (req.query.format as string) ?? "csv";
    const range = parseRange(req);
    const { data, totals } = await reportsService.profitabilityByCategory(
      req.tenantId!,
      range
    );

    if (format === "pdf") {
      const tenantName = await getTenantName(req.tenantId!);
      const columns: PdfColumn<(typeof data)[number]>[] = [
        { header: "Categoria", accessor: (c) => c.name },
        {
          header: "Quantidade",
          accessor: (c) => number(c.quantity, 0),
          width: 80,
          align: "right",
        },
        {
          header: "Receita",
          accessor: (c) => currency(c.revenue),
          width: 120,
          align: "right",
        },
        {
          header: "Lucro",
          accessor: (c) => currency(c.profit),
          width: 120,
          align: "right",
        },
        {
          header: "Margem",
          accessor: (c) => `${number(c.margin, 2)}%`,
          width: 80,
          align: "right",
        },
      ];
      return streamPdfReport(res, "lucratividade-categoria", {
        title: "Lucratividade por Categoria",
        tenantName,
        period: periodLabel(range),
        columns,
        rows: data,
        summaryRows: [
          { label: "Receita total", value: currency(totals.revenue) },
          { label: "Lucro total", value: currency(totals.profit) },
          {
            label: "Margem média",
            value: `${number(
              totals.revenue > 0 ? (totals.profit / totals.revenue) * 100 : 0,
              2
            )}%`,
          },
        ],
      });
    }

    const columns: CsvColumn<(typeof data)[number]>[] = [
      { header: "Categoria", accessor: (c) => c.name },
      { header: "Quantidade", accessor: (c) => c.quantity },
      { header: "Receita", accessor: (c) => c.revenue.toFixed(2) },
      { header: "Lucro", accessor: (c) => c.profit.toFixed(2) },
      { header: "Margem_pct", accessor: (c) => c.margin.toFixed(2) },
    ];
    return sendCsv(res, "lucratividade-categoria", data, columns as CsvColumn<unknown>[]);
  }),

  // =========================================================================
  // ESTOQUE - ANÁLISE
  // =========================================================================
  stockAnalysis: asyncHandler(async (req: Request, res: Response) => {
    const days = Number(req.query.days) || 90;
    const data = await reportsService.stockAnalysis(req.tenantId!, days);
    return res.json(data);
  }),

  stockAnalysisExport: asyncHandler(async (req: Request, res: Response) => {
    const format = (req.query.format as string) ?? "csv";
    const days = Number(req.query.days) || 90;
    const { items, totals } = await reportsService.stockAnalysis(
      req.tenantId!,
      days
    );

    const TURNOVER_LABEL: Record<string, string> = {
      high: "Alto",
      medium: "Médio",
      low: "Baixo",
      none: "Sem giro",
    };

    if (format === "pdf") {
      const tenantName = await getTenantName(req.tenantId!);
      const columns: PdfColumn<(typeof items)[number]>[] = [
        { header: "SKU", accessor: (i) => i.sku, width: 70 },
        { header: "Produto", accessor: (i) => i.name },
        { header: "Categoria", accessor: (i) => i.category ?? "—" },
        {
          header: "Estoque",
          accessor: (i) => number(i.stockQty, 0),
          width: 60,
          align: "right",
        },
        {
          header: "Vendido",
          accessor: (i) => number(i.soldQty, 0),
          width: 60,
          align: "right",
        },
        {
          header: "Giro",
          accessor: (i) => TURNOVER_LABEL[i.turnoverStatus],
          width: 60,
        },
        {
          header: "Valor estoque",
          accessor: (i) => currency(i.stockValueCost),
          width: 100,
          align: "right",
        },
      ];
      return streamPdfReport(res, "analise-estoque", {
        title: "Análise de Estoque",
        subtitle: `Período de análise: últimos ${days} dias`,
        tenantName,
        columns,
        rows: items,
        summaryRows: [
          { label: "Produtos ativos", value: String(totals.productCount) },
          { label: "Unidades em estoque", value: number(totals.totalStockUnits, 0) },
          { label: "Valor de custo", value: currency(totals.totalCost) },
          { label: "Valor de venda potencial", value: currency(totals.totalSale) },
          { label: "Sem giro (período)", value: String(totals.noTurnover) },
          { label: "Baixo giro", value: String(totals.lowTurnover) },
        ],
      });
    }

    const columns: CsvColumn<(typeof items)[number]>[] = [
      { header: "SKU", accessor: (i) => i.sku },
      { header: "Produto", accessor: (i) => i.name },
      { header: "Categoria", accessor: (i) => i.category ?? "" },
      { header: "Marca", accessor: (i) => i.brand ?? "" },
      { header: "Unidade", accessor: (i) => i.unit },
      { header: "Estoque_atual", accessor: (i) => i.stockQty },
      { header: "Estoque_minimo", accessor: (i) => i.minStock },
      { header: "Custo_unitario", accessor: (i) => i.costPrice.toFixed(2) },
      { header: "Preco_venda", accessor: (i) => i.salePrice.toFixed(2) },
      { header: "Valor_em_estoque_custo", accessor: (i) => i.stockValueCost.toFixed(2) },
      { header: "Valor_em_estoque_venda", accessor: (i) => i.stockValueSale.toFixed(2) },
      { header: "Vendido_periodo", accessor: (i) => i.soldQty },
      { header: "Vendas_no_periodo", accessor: (i) => i.salesCount },
      { header: "Giro", accessor: (i) => TURNOVER_LABEL[i.turnoverStatus] },
    ];
    return sendCsv(res, "analise-estoque", items, columns as CsvColumn<unknown>[]);
  }),
};
