import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../../../config/prisma";
import { asyncHandler } from "../../../shared/utils/asyncHandler";

function parseDateRange(req: Request) {
  const from = req.query.from ? new Date(req.query.from as string) : undefined;
  const to = req.query.to ? new Date(req.query.to as string) : undefined;
  return { from, to };
}

export const reportController = {
  /**
   * Resumo financeiro do período: entradas, saídas, saldo, total a pagar/receber, vencidos
   */
  summary: asyncHandler(async (req: Request, res: Response) => {
    const tenantId = req.tenantId!;
    const { from, to } = parseDateRange(req);
    const now = new Date();

    const entriesWhere: Prisma.FinancialEntryWhereInput = {
      tenantId,
      ...(from || to
        ? {
            date: {
              ...(from ? { gte: from } : {}),
              ...(to ? { lte: to } : {}),
            },
          }
        : {}),
    };

    const [entriesByDir, payablesPending, receivablesPending, overdueP, overdueR] =
      await Promise.all([
        prisma.financialEntry.groupBy({
          by: ["direction"],
          where: entriesWhere,
          _sum: { amount: true },
        }),
        prisma.payable.aggregate({
          where: { tenantId, status: "PENDING" },
          _sum: { amount: true },
          _count: true,
        }),
        prisma.receivable.aggregate({
          where: { tenantId, status: "PENDING" },
          _sum: { amount: true },
          _count: true,
        }),
        prisma.payable.aggregate({
          where: { tenantId, status: "PENDING", dueDate: { lt: now } },
          _sum: { amount: true },
          _count: true,
        }),
        prisma.receivable.aggregate({
          where: { tenantId, status: "PENDING", dueDate: { lt: now } },
          _sum: { amount: true },
          _count: true,
        }),
      ]);

    const totalIn = Number(
      entriesByDir.find((d) => d.direction === "IN")?._sum.amount ?? 0
    );
    const totalOut = Number(
      entriesByDir.find((d) => d.direction === "OUT")?._sum.amount ?? 0
    );

    return res.json({
      period: {
        from: from?.toISOString() ?? null,
        to: to?.toISOString() ?? null,
      },
      cashFlow: {
        in: totalIn,
        out: totalOut,
        balance: totalIn - totalOut,
      },
      payables: {
        pending: Number(payablesPending._sum.amount ?? 0),
        pendingCount: payablesPending._count,
        overdue: Number(overdueP._sum.amount ?? 0),
        overdueCount: overdueP._count,
      },
      receivables: {
        pending: Number(receivablesPending._sum.amount ?? 0),
        pendingCount: receivablesPending._count,
        overdue: Number(overdueR._sum.amount ?? 0),
        overdueCount: overdueR._count,
      },
    });
  }),

  /**
   * Fluxo de caixa agregado por dia
   */
  cashflow: asyncHandler(async (req: Request, res: Response) => {
    const tenantId = req.tenantId!;
    const { from, to } = parseDateRange(req);

    // Default: últimos 30 dias
    const end = to ?? new Date();
    const start = from ?? new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);

    const entries = await prisma.financialEntry.findMany({
      where: { tenantId, date: { gte: start, lte: end } },
      select: { direction: true, amount: true, date: true },
      orderBy: { date: "asc" },
    });

    const byDay: Record<string, { in: number; out: number }> = {};
    // initialize days
    for (
      let d = new Date(start);
      d <= end;
      d.setDate(d.getDate() + 1)
    ) {
      const key = d.toISOString().slice(0, 10);
      byDay[key] = { in: 0, out: 0 };
    }
    for (const e of entries) {
      const key = e.date.toISOString().slice(0, 10);
      if (!byDay[key]) byDay[key] = { in: 0, out: 0 };
      const amount = Number(e.amount);
      if (e.direction === "IN") byDay[key].in += amount;
      else byDay[key].out += amount;
    }

    let running = 0;
    const data = Object.entries(byDay)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, v]) => {
        running += v.in - v.out;
        return {
          date,
          in: v.in,
          out: v.out,
          balance: running,
        };
      });

    return res.json({ data });
  }),

  /**
   * Saídas agrupadas por categoria (custos fixos/variáveis/etc.)
   */
  byCategory: asyncHandler(async (req: Request, res: Response) => {
    const tenantId = req.tenantId!;
    const { from, to } = parseDateRange(req);
    const direction = (req.query.direction as "IN" | "OUT") || "OUT";

    const grouped = await prisma.financialEntry.groupBy({
      by: ["categoryId"],
      where: {
        tenantId,
        direction,
        ...(from || to
          ? {
              date: {
                ...(from ? { gte: from } : {}),
                ...(to ? { lte: to } : {}),
              },
            }
          : {}),
      },
      _sum: { amount: true },
    });

    const categoryIds = grouped
      .map((g) => g.categoryId)
      .filter((id): id is string => !!id);
    const categories = await prisma.expenseCategory.findMany({
      where: { id: { in: categoryIds } },
      select: { id: true, name: true, kind: true },
    });
    const map = new Map(categories.map((c) => [c.id, c]));

    const data = grouped
      .map((g) => ({
        categoryId: g.categoryId,
        category: g.categoryId ? map.get(g.categoryId) ?? null : null,
        amount: Number(g._sum.amount ?? 0),
      }))
      .sort((a, b) => b.amount - a.amount);

    return res.json({ data });
  }),

  /**
   * Comparativo mensal: entradas, saídas, lucro
   */
  monthly: asyncHandler(async (req: Request, res: Response) => {
    const tenantId = req.tenantId!;
    const months = Number(req.query.months) || 6;

    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);

    const entries = await prisma.financialEntry.findMany({
      where: { tenantId, date: { gte: start } },
      select: { direction: true, amount: true, date: true },
    });

    const byMonth: Record<string, { in: number; out: number }> = {};
    for (let i = 0; i < months; i++) {
      const d = new Date(start);
      d.setMonth(d.getMonth() + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      byMonth[key] = { in: 0, out: 0 };
    }

    for (const e of entries) {
      const key = `${e.date.getFullYear()}-${String(e.date.getMonth() + 1).padStart(2, "0")}`;
      if (!byMonth[key]) byMonth[key] = { in: 0, out: 0 };
      const amount = Number(e.amount);
      if (e.direction === "IN") byMonth[key].in += amount;
      else byMonth[key].out += amount;
    }

    const data = Object.entries(byMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, v]) => ({
        month,
        in: v.in,
        out: v.out,
        net: v.in - v.out,
      }));

    return res.json({ data });
  }),
};
