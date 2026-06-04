import { api } from "@/lib/api";

export type DateRangeParams = {
  from?: string;
  to?: string;
};

export type SalesSeriesPoint = {
  period: string;
  revenue: number;
  profit: number;
  discount: number;
  count: number;
};

export type SalesByPeriodResponse = {
  series: SalesSeriesPoint[];
  totals: {
    revenue: number;
    profit: number;
    discount: number;
    count: number;
  };
  sales: Array<{
    id: string;
    saleNumber: number;
    saleDate: string;
    total: string | number;
    profit: string | number;
    discount: string | number;
    paymentMethod: string;
    paymentStatus: string;
    customer: { id: string; name: string } | null;
    seller: { id: string; name: string } | null;
    _count: { items: number };
  }>;
};

export type AbcItem = {
  rank: number;
  productId: string;
  sku: string;
  name: string;
  category: string | null;
  brand: string | null;
  unit: string;
  quantity: number;
  revenue: number;
  profit: number;
  currentStock: number;
  revenuePct: number;
  cumulativePct: number;
  classification: "A" | "B" | "C";
};

export type AbcResponse = {
  items: AbcItem[];
  totalRevenue: number;
  summary: {
    A: { count: number; revenue: number };
    B: { count: number; revenue: number };
    C: { count: number; revenue: number };
  };
};

export type DreResponse = {
  revenue: {
    gross: number;
    discount: number;
    net: number;
    salesCount: number;
  };
  cogs: number;
  grossProfit: number;
  grossMargin: number;
  otherRevenue: number;
  expenses: {
    total: number;
    byKind: Record<string, number>;
  };
  netResult: number;
  netMargin: number;
  pendingPayables: number;
};

export type CategoryProfitability = {
  categoryId: string | null;
  name: string;
  revenue: number;
  profit: number;
  quantity: number;
  margin: number;
};

export type ProfitabilityResponse = {
  data: CategoryProfitability[];
  totals: { revenue: number; profit: number; quantity: number };
};

export type StockItem = {
  productId: string;
  sku: string;
  name: string;
  category: string | null;
  brand: string | null;
  unit: string;
  stockQty: number;
  minStock: number;
  costPrice: number;
  salePrice: number;
  stockValueCost: number;
  stockValueSale: number;
  soldQty: number;
  salesCount: number;
  turnover: number;
  turnoverStatus: "high" | "medium" | "low" | "none";
};

export type StockAnalysisResponse = {
  items: StockItem[];
  totals: {
    productCount: number;
    totalStockUnits: number;
    totalCost: number;
    totalSale: number;
    noTurnover: number;
    lowTurnover: number;
  };
  periodDays: number;
};

export const reportsApi = {
  salesByPeriod: (params: DateRangeParams & { granularity?: "day" | "week" | "month" }) =>
    api.get<SalesByPeriodResponse>("/reports/sales", { params }).then((r) => r.data),

  productAbc: (params: DateRangeParams) =>
    api.get<AbcResponse>("/reports/products/abc", { params }).then((r) => r.data),

  dre: (params: DateRangeParams) =>
    api.get<DreResponse>("/reports/dre", { params }).then((r) => r.data),

  profitability: (params: DateRangeParams) =>
    api.get<ProfitabilityResponse>("/reports/profitability", { params }).then((r) => r.data),

  stock: (params: { days?: number }) =>
    api.get<StockAnalysisResponse>("/reports/stock", { params }).then((r) => r.data),
};

/**
 * Faz download de um relatório (CSV ou PDF) via blob.
 */
export async function downloadReport(
  endpoint: string,
  params: Record<string, string | number | undefined>,
  filename: string
) {
  const res = await api.get(endpoint, {
    params,
    responseType: "blob",
  });
  const blob = new Blob([res.data], {
    type: params.format === "pdf" ? "application/pdf" : "text/csv",
  });
  const url = URL.createObjectURL(blob);
  const ext = params.format === "pdf" ? "pdf" : "csv";
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.${ext}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
