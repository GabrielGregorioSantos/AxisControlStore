import { api } from "@/lib/api";
import { Paginated } from "@/features/inventory/api";

export type SaleItem = {
  id: string;
  productId: string;
  quantity: string | number;
  unitPrice: string | number;
  unitCost: string | number;
  discount: string | number;
  total: string | number;
  profit: string | number;
  product?: {
    id: string;
    name: string;
    sku: string;
    unit: string;
  };
};

export type Sale = {
  id: string;
  saleNumber: number;
  customerId?: string | null;
  sellerId?: string | null;
  saleDate: string;
  status: "DRAFT" | "CONFIRMED" | "CANCELED" | "RETURNED";
  subtotal: string | number;
  discount: string | number;
  total: string | number;
  profit: string | number;
  paymentMethod: string;
  paymentStatus: string;
  installments: number;
  notes?: string | null;
  customer?: { id: string; name: string } | null;
  seller?: { id: string; name: string } | null;
  items: SaleItem[];
  createdAt: string;
};

export type SalesSummary = {
  salesCount: number;
  revenue: number;
  profit: number;
  discount: number;
  topProducts: Array<{
    productId: string;
    product?: { id: string; name: string; sku: string };
    quantity: number;
    total: number;
  }>;
};

export const salesApi = {
  list: (params: {
    page?: number;
    pageSize?: number;
    q?: string;
    customerId?: string;
    status?: string;
    paymentStatus?: string;
    from?: string;
    to?: string;
  }) => api.get<Paginated<Sale>>("/sales", { params }).then((r) => r.data),
  get: (id: string) => api.get<Sale>(`/sales/${id}`).then((r) => r.data),
  create: (data: {
    customerId?: string | null;
    saleDate?: string;
    items: Array<{
      productId: string;
      quantity: number;
      unitPrice: number;
      discount?: number;
    }>;
    discount?: number;
    paymentMethod: string;
    paymentStatus: string;
    installments?: number;
    notes?: string;
  }) => api.post<Sale>("/sales", data).then((r) => r.data),
  cancel: (id: string, reason?: string) =>
    api.post<Sale>(`/sales/${id}/cancel`, { reason }).then((r) => r.data),
  summary: (params?: { from?: string; to?: string }) =>
    api.get<SalesSummary>("/sales/summary", { params }).then((r) => r.data),
};
