import { api } from "@/lib/api";
import { Sale } from "@/features/sales/api";
import { Role } from "@/lib/permissions";

export type RankingItem = {
  sellerId: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
  } | null;
  employee: {
    id: string;
    position?: string | null;
    commissionRate: number;
  } | null;
  salesCount: number;
  totalSold: number;
  totalProfit: number;
  commissionAmount: number;
};

export type RankingResponse = {
  period: { from: string | null; to: string | null };
  data: RankingItem[];
  totals: {
    salesCount: number;
    totalSold: number;
    totalProfit: number;
    commissionAmount: number;
  };
};

export type SellerDetailResponse = {
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
  } | null;
  employee: {
    id: string;
    position?: string | null;
    commission?: string | number | null;
    salary?: string | number | null;
  } | null;
  sales: Sale[];
  totals: {
    salesCount: number;
    totalSold: number;
    totalProfit: number;
    commissionRate: number;
    commissionAmount: number;
  };
};

export const commissionsApi = {
  ranking: (params?: { from?: string; to?: string }) =>
    api.get<RankingResponse>("/commissions/ranking", { params }).then((r) => r.data),
  sellerDetail: (sellerId: string, params?: { from?: string; to?: string }) =>
    api
      .get<SellerDetailResponse>(`/commissions/sellers/${sellerId}`, { params })
      .then((r) => r.data),
};
