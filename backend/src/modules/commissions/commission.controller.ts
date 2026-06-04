import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { asyncHandler } from "../../shared/utils/asyncHandler";

function parsePeriod(req: Request) {
  const from = req.query.from ? new Date(req.query.from as string) : undefined;
  const to = req.query.to ? new Date(req.query.to as string) : undefined;
  return { from, to };
}

export const commissionController = {
  /**
   * Ranking de vendedores no período.
   * Calcula comissão baseada no % cadastrado no Employee vinculado ao User vendedor.
   */
  ranking: asyncHandler(async (req: Request, res: Response) => {
    const tenantId = req.tenantId!;
    const { from, to } = parsePeriod(req);

    const where: Prisma.SaleWhereInput = {
      tenantId,
      status: { not: "CANCELED" },
      sellerId: { not: null },
      ...(from || to
        ? {
            saleDate: {
              ...(from ? { gte: from } : {}),
              ...(to ? { lte: to } : {}),
            },
          }
        : {}),
    };

    // Agrupa por vendedor
    const grouped = await prisma.sale.groupBy({
      by: ["sellerId"],
      where,
      _sum: { total: true, profit: true },
      _count: true,
      orderBy: { _sum: { total: "desc" } },
    });

    const sellerIds = grouped
      .map((g) => g.sellerId)
      .filter((id): id is string => !!id);

    const [users, employees] = await Promise.all([
      prisma.user.findMany({
        where: { id: { in: sellerIds } },
        select: { id: true, name: true, email: true, role: true },
      }),
      prisma.employee.findMany({
        where: { tenantId, userId: { in: sellerIds } },
        select: { id: true, userId: true, commission: true, position: true },
      }),
    ]);

    const userMap = new Map(users.map((u) => [u.id, u]));
    const empMap = new Map(employees.map((e) => [e.userId!, e]));

    const data = grouped.map((g) => {
      const user = userMap.get(g.sellerId!);
      const emp = empMap.get(g.sellerId!);
      const commissionRate = emp?.commission ? Number(emp.commission) : 0;
      const totalSold = Number(g._sum.total ?? 0);
      const totalProfit = Number(g._sum.profit ?? 0);
      const commissionAmount = (totalSold * commissionRate) / 100;
      return {
        sellerId: g.sellerId,
        user: user ?? null,
        employee: emp
          ? {
              id: emp.id,
              position: emp.position,
              commissionRate,
            }
          : null,
        salesCount: g._count,
        totalSold,
        totalProfit,
        commissionAmount,
      };
    });

    const totals = data.reduce(
      (acc, d) => ({
        salesCount: acc.salesCount + d.salesCount,
        totalSold: acc.totalSold + d.totalSold,
        totalProfit: acc.totalProfit + d.totalProfit,
        commissionAmount: acc.commissionAmount + d.commissionAmount,
      }),
      { salesCount: 0, totalSold: 0, totalProfit: 0, commissionAmount: 0 }
    );

    return res.json({
      period: {
        from: from?.toISOString() ?? null,
        to: to?.toISOString() ?? null,
      },
      data,
      totals,
    });
  }),

  /**
   * Detalhe das vendas de um vendedor no período (para extrato de comissão)
   */
  sellerDetail: asyncHandler(async (req: Request, res: Response) => {
    const tenantId = req.tenantId!;
    const { from, to } = parsePeriod(req);
    const sellerId = req.params.sellerId;

    const where: Prisma.SaleWhereInput = {
      tenantId,
      sellerId,
      status: { not: "CANCELED" },
      ...(from || to
        ? {
            saleDate: {
              ...(from ? { gte: from } : {}),
              ...(to ? { lte: to } : {}),
            },
          }
        : {}),
    };

    const [sales, user, employee] = await Promise.all([
      prisma.sale.findMany({
        where,
        include: {
          customer: { select: { id: true, name: true } },
        },
        orderBy: { saleDate: "desc" },
      }),
      prisma.user.findUnique({
        where: { id: sellerId },
        select: { id: true, name: true, email: true, role: true },
      }),
      prisma.employee.findFirst({
        where: { tenantId, userId: sellerId },
        select: { id: true, position: true, commission: true, salary: true },
      }),
    ]);

    const commissionRate = employee?.commission ? Number(employee.commission) : 0;
    const totalSold = sales.reduce((s, x) => s + Number(x.total), 0);
    const totalProfit = sales.reduce((s, x) => s + Number(x.profit), 0);
    const commissionAmount = (totalSold * commissionRate) / 100;

    return res.json({
      user,
      employee,
      sales,
      totals: {
        salesCount: sales.length,
        totalSold,
        totalProfit,
        commissionRate,
        commissionAmount,
      },
    });
  }),
};
