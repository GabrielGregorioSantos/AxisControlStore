import { Prisma } from "@prisma/client";
import { prisma } from "../../../config/prisma";
import {
  ConflictError,
  NotFoundError,
} from "../../../shared/errors/AppError";
import { CreatePayableInput } from "./payable.schemas";

export const payableService = {
  async list(
    tenantId: string,
    opts: {
      q?: string;
      status?: string;
      supplierId?: string;
      from?: Date;
      to?: Date;
      overdueOnly?: boolean;
      skip: number;
      take: number;
    }
  ) {
    const now = new Date();
    const where: Prisma.PayableWhereInput = {
      tenantId,
      ...(opts.status
        ? { status: opts.status as Prisma.EnumPaymentStatusFilter }
        : {}),
      ...(opts.supplierId ? { supplierId: opts.supplierId } : {}),
      ...(opts.overdueOnly
        ? { status: "PENDING", dueDate: { lt: now } }
        : {}),
      ...(opts.from || opts.to
        ? {
            dueDate: {
              ...(opts.from ? { gte: opts.from } : {}),
              ...(opts.to ? { lte: opts.to } : {}),
            },
          }
        : {}),
      ...(opts.q
        ? {
            OR: [
              { description: { contains: opts.q, mode: "insensitive" } },
              { supplier: { companyName: { contains: opts.q, mode: "insensitive" } } },
            ],
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      prisma.payable.findMany({
        where,
        include: {
          supplier: { select: { id: true, companyName: true } },
          category: { select: { id: true, name: true, kind: true } },
        },
        orderBy: [{ status: "asc" }, { dueDate: "asc" }],
        skip: opts.skip,
        take: opts.take,
      }),
      prisma.payable.count({ where }),
    ]);

    const totalsAgg = await prisma.payable.groupBy({
      by: ["status"],
      where: { tenantId, ...(opts.from || opts.to ? where : {}) },
      _sum: { amount: true },
    });
    const totals = {
      pending: Number(
        totalsAgg.find((t) => t.status === "PENDING")?._sum.amount ?? 0
      ),
      paid: Number(
        totalsAgg.find((t) => t.status === "PAID")?._sum.amount ?? 0
      ),
      overdue: 0,
    };

    const overdueSum = await prisma.payable.aggregate({
      where: { tenantId, status: "PENDING", dueDate: { lt: now } },
      _sum: { amount: true },
    });
    totals.overdue = Number(overdueSum._sum.amount ?? 0);

    return { data, total, totals };
  },

  async create(tenantId: string, input: CreatePayableInput) {
    return prisma.payable.create({
      data: { ...input, tenantId, status: "PENDING" },
      include: {
        supplier: { select: { id: true, companyName: true } },
        category: { select: { id: true, name: true, kind: true } },
      },
    });
  },

  async update(
    tenantId: string,
    id: string,
    input: Record<string, unknown>
  ) {
    const exists = await prisma.payable.findFirst({
      where: { id, tenantId },
    });
    if (!exists) throw new NotFoundError("Conta a pagar");
    return prisma.payable.update({
      where: { id },
      data: input,
      include: {
        supplier: { select: { id: true, companyName: true } },
        category: { select: { id: true, name: true, kind: true } },
      },
    });
  },

  async remove(tenantId: string, id: string) {
    const exists = await prisma.payable.findFirst({
      where: { id, tenantId },
    });
    if (!exists) throw new NotFoundError("Conta a pagar");
    await prisma.payable.delete({ where: { id } });
  },

  async pay(tenantId: string, id: string, paidAt?: Date) {
    const payable = await prisma.payable.findFirst({
      where: { id, tenantId },
      include: { category: true, supplier: true },
    });
    if (!payable) throw new NotFoundError("Conta a pagar");
    if (payable.status === "PAID") {
      throw new ConflictError("Esta conta já está paga");
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.payable.update({
        where: { id },
        data: { status: "PAID", paidAt: paidAt ?? new Date() },
        include: {
          supplier: { select: { id: true, companyName: true } },
          category: { select: { id: true, name: true, kind: true } },
        },
      });

      // Cria lançamento financeiro de saída
      await tx.financialEntry.create({
        data: {
          tenantId,
          direction: "OUT",
          description: `${payable.description}${payable.supplier ? ` — ${payable.supplier.companyName}` : ""}`,
          amount: payable.amount,
          date: paidAt ?? new Date(),
          categoryId: payable.categoryId,
        },
      });

      return updated;
    });
  },
};
