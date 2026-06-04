import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";

type DateRange = { from?: Date; to?: Date };
type Granularity = "day" | "week" | "month";

function buildSaleWhere(tenantId: string, range: DateRange): Prisma.SaleWhereInput {
  return {
    tenantId,
    status: { not: "CANCELED" },
    ...(range.from || range.to
      ? {
          saleDate: {
            ...(range.from ? { gte: range.from } : {}),
            ...(range.to ? { lte: range.to } : {}),
          },
        }
      : {}),
  };
}

function groupKey(date: Date, granularity: Granularity): string {
  if (granularity === "day") {
    return date.toISOString().slice(0, 10);
  }
  if (granularity === "week") {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // segunda-feira
    d.setDate(diff);
    return d.toISOString().slice(0, 10);
  }
  // month
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export const reportsService = {
  /**
   * Vendas por período agrupadas (day/week/month)
   * Retorna série temporal e totais
   */
  async salesByPeriod(
    tenantId: string,
    range: DateRange,
    granularity: Granularity
  ) {
    const where = buildSaleWhere(tenantId, range);
    const sales = await prisma.sale.findMany({
      where,
      select: {
        id: true,
        saleNumber: true,
        saleDate: true,
        total: true,
        profit: true,
        discount: true,
        paymentMethod: true,
        paymentStatus: true,
        customer: { select: { id: true, name: true } },
        seller: { select: { id: true, name: true } },
        _count: { select: { items: true } },
      },
      orderBy: { saleDate: "desc" },
    });

    // Série temporal
    const groups: Record<
      string,
      { revenue: number; profit: number; discount: number; count: number }
    > = {};
    for (const s of sales) {
      const key = groupKey(s.saleDate, granularity);
      if (!groups[key])
        groups[key] = { revenue: 0, profit: 0, discount: 0, count: 0 };
      groups[key].revenue += Number(s.total);
      groups[key].profit += Number(s.profit);
      groups[key].discount += Number(s.discount);
      groups[key].count += 1;
    }
    const series = Object.entries(groups)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([period, v]) => ({ period, ...v }));

    const totals = sales.reduce(
      (acc, s) => ({
        revenue: acc.revenue + Number(s.total),
        profit: acc.profit + Number(s.profit),
        discount: acc.discount + Number(s.discount),
        count: acc.count + 1,
      }),
      { revenue: 0, profit: 0, discount: 0, count: 0 }
    );

    return { series, totals, sales };
  },

  /**
   * Curva ABC de produtos baseada no faturamento.
   * A = 80% da receita, B = 15%, C = 5%
   */
  async productAbc(tenantId: string, range: DateRange) {
    const where: Prisma.SaleItemWhereInput = {
      sale: buildSaleWhere(tenantId, range),
    };
    const grouped = await prisma.saleItem.groupBy({
      by: ["productId"],
      where,
      _sum: { quantity: true, total: true, profit: true },
    });

    const productIds = grouped.map((g) => g.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: {
        id: true,
        sku: true,
        name: true,
        unit: true,
        stockQty: true,
        category: { select: { name: true } },
        brand: { select: { name: true } },
      },
    });
    const pmap = new Map(products.map((p) => [p.id, p]));

    // Soma total e ordena por revenue
    const items = grouped
      .map((g) => {
        const p = pmap.get(g.productId);
        return {
          productId: g.productId,
          sku: p?.sku ?? "",
          name: p?.name ?? "(produto removido)",
          category: p?.category?.name ?? null,
          brand: p?.brand?.name ?? null,
          unit: p?.unit ?? "UN",
          quantity: Number(g._sum.quantity ?? 0),
          revenue: Number(g._sum.total ?? 0),
          profit: Number(g._sum.profit ?? 0),
          currentStock: Number(p?.stockQty ?? 0),
        };
      })
      .sort((a, b) => b.revenue - a.revenue);

    const totalRevenue = items.reduce((s, i) => s + i.revenue, 0);

    let cumulative = 0;
    const ranked = items.map((it, idx) => {
      cumulative += it.revenue;
      const cumulativePct = totalRevenue > 0 ? (cumulative / totalRevenue) * 100 : 0;
      let classification: "A" | "B" | "C";
      if (cumulativePct <= 80) classification = "A";
      else if (cumulativePct <= 95) classification = "B";
      else classification = "C";
      return {
        rank: idx + 1,
        ...it,
        revenuePct: totalRevenue > 0 ? (it.revenue / totalRevenue) * 100 : 0,
        cumulativePct,
        classification,
      };
    });

    const summary = ranked.reduce(
      (acc, r) => {
        acc[r.classification].count += 1;
        acc[r.classification].revenue += r.revenue;
        return acc;
      },
      {
        A: { count: 0, revenue: 0 },
        B: { count: 0, revenue: 0 },
        C: { count: 0, revenue: 0 },
      }
    );

    return { items: ranked, totalRevenue, summary };
  },

  /**
   * DRE simplificado:
   *   Receita bruta (vendas confirmadas)
   *   - Custo das mercadorias vendidas (CMV)
   *   = Lucro bruto
   *   - Despesas operacionais (FinancialEntry OUT no período)
   *   = Resultado líquido
   */
  async dre(tenantId: string, range: DateRange) {
    const salesWhere = buildSaleWhere(tenantId, range);

    const [salesAgg, salesItems, entries, payables] = await Promise.all([
      prisma.sale.aggregate({
        where: salesWhere,
        _sum: { total: true, profit: true, discount: true, subtotal: true },
        _count: true,
      }),
      prisma.saleItem.findMany({
        where: { sale: salesWhere },
        select: { quantity: true, unitCost: true, total: true },
      }),
      prisma.financialEntry.findMany({
        where: {
          tenantId,
          ...(range.from || range.to
            ? {
                date: {
                  ...(range.from ? { gte: range.from } : {}),
                  ...(range.to ? { lte: range.to } : {}),
                },
              }
            : {}),
        },
        include: { category: true },
      }),
      prisma.payable.aggregate({
        where: {
          tenantId,
          status: "PENDING",
        },
        _sum: { amount: true },
      }),
    ]);

    const revenue = Number(salesAgg._sum.total ?? 0);
    const discount = Number(salesAgg._sum.discount ?? 0);
    const grossRevenue = Number(salesAgg._sum.subtotal ?? 0);
    const cogs = salesItems.reduce(
      (s, i) => s + Number(i.unitCost) * Number(i.quantity),
      0
    );
    const grossProfit = revenue - cogs;

    // Agrupar despesas por tipo (kind)
    const expensesByKind: Record<string, number> = {};
    let totalExpenses = 0;
    let otherRevenue = 0;
    for (const e of entries) {
      const amount = Number(e.amount);
      if (e.direction === "OUT") {
        const kind = e.category?.kind ?? "OTHER";
        expensesByKind[kind] = (expensesByKind[kind] ?? 0) + amount;
        totalExpenses += amount;
      } else if (e.direction === "IN") {
        // Outras receitas que NÃO são vendas (vendas já estão acima)
        // Heurística: se a descrição começa com "Venda #" pula
        if (!e.description.startsWith("Venda #")) {
          otherRevenue += amount;
          expensesByKind["REVENUE"] = (expensesByKind["REVENUE"] ?? 0) + amount;
        }
      }
    }

    const netResult = grossProfit + otherRevenue - totalExpenses;
    const grossMargin = revenue > 0 ? (grossProfit / revenue) * 100 : 0;
    const netMargin = revenue > 0 ? (netResult / revenue) * 100 : 0;

    return {
      revenue: {
        gross: grossRevenue,
        discount,
        net: revenue,
        salesCount: salesAgg._count,
      },
      cogs,
      grossProfit,
      grossMargin,
      otherRevenue,
      expenses: {
        total: totalExpenses,
        byKind: expensesByKind,
      },
      netResult,
      netMargin,
      pendingPayables: Number(payables._sum.amount ?? 0),
    };
  },

  /**
   * Lucratividade por categoria de produtos
   */
  async profitabilityByCategory(tenantId: string, range: DateRange) {
    const items = await prisma.saleItem.findMany({
      where: { sale: buildSaleWhere(tenantId, range) },
      select: {
        quantity: true,
        total: true,
        profit: true,
        product: {
          select: {
            category: { select: { id: true, name: true } },
          },
        },
      },
    });

    const map: Record<
      string,
      {
        categoryId: string | null;
        name: string;
        revenue: number;
        profit: number;
        quantity: number;
      }
    > = {};

    for (const it of items) {
      const cat = it.product?.category;
      const key = cat?.id ?? "_no_category";
      if (!map[key]) {
        map[key] = {
          categoryId: cat?.id ?? null,
          name: cat?.name ?? "Sem categoria",
          revenue: 0,
          profit: 0,
          quantity: 0,
        };
      }
      map[key].revenue += Number(it.total);
      map[key].profit += Number(it.profit);
      map[key].quantity += Number(it.quantity);
    }

    const data = Object.values(map)
      .map((r) => ({
        ...r,
        margin: r.revenue > 0 ? (r.profit / r.revenue) * 100 : 0,
      }))
      .sort((a, b) => b.revenue - a.revenue);

    const totals = data.reduce(
      (acc, r) => ({
        revenue: acc.revenue + r.revenue,
        profit: acc.profit + r.profit,
        quantity: acc.quantity + r.quantity,
      }),
      { revenue: 0, profit: 0, quantity: 0 }
    );

    return { data, totals };
  },

  /**
   * Análise de estoque: valor parado, produtos sem giro
   */
  async stockAnalysis(tenantId: string, days = 90) {
    const products = await prisma.product.findMany({
      where: { tenantId, status: "ACTIVE" },
      include: {
        category: { select: { id: true, name: true } },
        brand: { select: { id: true, name: true } },
      },
    });

    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const movementCounts = await prisma.stockMovement.groupBy({
      by: ["productId"],
      where: {
        tenantId,
        createdAt: { gte: cutoff },
        type: { in: ["OUT", "RETURN_OUT"] },
      },
      _sum: { quantity: true },
      _count: true,
    });
    const movMap = new Map(movementCounts.map((m) => [m.productId, m]));

    const items = products.map((p) => {
      const stock = Number(p.stockQty);
      const cost = Number(p.costPrice);
      const sale = Number(p.salePrice);
      const stockValueCost = stock * cost;
      const stockValueSale = stock * sale;
      const mov = movMap.get(p.id);
      const soldQty = mov ? Math.abs(Number(mov._sum.quantity ?? 0)) : 0;
      const salesCount = mov?._count ?? 0;
      // Turnover (giro): vendas no período / estoque atual
      const turnover = stock > 0 ? soldQty / stock : 0;
      // Status de giro
      let turnoverStatus: "high" | "medium" | "low" | "none";
      if (salesCount === 0) turnoverStatus = "none";
      else if (turnover >= 1) turnoverStatus = "high";
      else if (turnover >= 0.3) turnoverStatus = "medium";
      else turnoverStatus = "low";

      return {
        productId: p.id,
        sku: p.sku,
        name: p.name,
        category: p.category?.name ?? null,
        brand: p.brand?.name ?? null,
        unit: p.unit,
        stockQty: stock,
        minStock: Number(p.minStock),
        costPrice: cost,
        salePrice: sale,
        stockValueCost,
        stockValueSale,
        soldQty,
        salesCount,
        turnover,
        turnoverStatus,
      };
    });

    const totals = items.reduce(
      (acc, i) => ({
        productCount: acc.productCount + 1,
        totalStockUnits: acc.totalStockUnits + i.stockQty,
        totalCost: acc.totalCost + i.stockValueCost,
        totalSale: acc.totalSale + i.stockValueSale,
        noTurnover: acc.noTurnover + (i.turnoverStatus === "none" ? 1 : 0),
        lowTurnover: acc.lowTurnover + (i.turnoverStatus === "low" ? 1 : 0),
      }),
      {
        productCount: 0,
        totalStockUnits: 0,
        totalCost: 0,
        totalSale: 0,
        noTurnover: 0,
        lowTurnover: 0,
      }
    );

    return { items, totals, periodDays: days };
  },
};
