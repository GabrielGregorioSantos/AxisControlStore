import { Prisma } from "@prisma/client";
import { prisma } from "../../../config/prisma";
import {
  ConflictError,
  NotFoundError,
} from "../../../shared/errors/AppError";

export const receivableService = {
  async list(
    tenantId: string,
    opts: {
      q?: string;
      status?: string;
      customerId?: string;
      from?: Date;
      to?: Date;
      overdueOnly?: boolean;
      skip: number;
      take: number;
    }
  ) {
    const now = new Date();
    const where: Prisma.ReceivableWhereInput = {
      tenantId,
      ...(opts.status
        ? { status: opts.status as Prisma.EnumPaymentStatusFilter }
        : {}),
      ...(opts.customerId ? { customerId: opts.customerId } : {}),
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
              { customer: { name: { contains: opts.q, mode: "insensitive" } } },
            ],
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      prisma.receivable.findMany({
        where,
        include: {
          customer: { select: { id: true, name: true } },
          sale: { select: { id: true, saleNumber: true } },
        },
        orderBy: [{ status: "asc" }, { dueDate: "asc" }],
        skip: opts.skip,
        take: opts.take,
      }),
      prisma.receivable.count({ where }),
    ]);

    const totalsAgg = await prisma.receivable.groupBy({
      by: ["status"],
      where: { tenantId },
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
    const overdueSum = await prisma.receivable.aggregate({
      where: { tenantId, status: "PENDING", dueDate: { lt: now } },
      _sum: { amount: true },
    });
    totals.overdue = Number(overdueSum._sum.amount ?? 0);

    return { data, total, totals };
  },

  async create(tenantId: string, input: Record<string, unknown>) {
    return prisma.receivable.create({
      data: { ...input, tenantId, status: "PENDING" } as Prisma.ReceivableUncheckedCreateInput,
      include: {
        customer: { select: { id: true, name: true } },
        sale: { select: { id: true, saleNumber: true } },
      },
    });
  },

  async update(tenantId: string, id: string, input: Record<string, unknown>) {
    const exists = await prisma.receivable.findFirst({
      where: { id, tenantId },
    });
    if (!exists) throw new NotFoundError("Conta a receber");
    return prisma.receivable.update({
      where: { id },
      data: input,
      include: {
        customer: { select: { id: true, name: true } },
        sale: { select: { id: true, saleNumber: true } },
      },
    });
  },

  async remove(tenantId: string, id: string) {
    const exists = await prisma.receivable.findFirst({
      where: { id, tenantId },
    });
    if (!exists) throw new NotFoundError("Conta a receber");
    await prisma.receivable.delete({ where: { id } });
  },

  async receive(tenantId: string, id: string, paidAt?: Date) {
    const rec = await prisma.receivable.findFirst({
      where: { id, tenantId },
      include: { customer: true },
    });
    if (!rec) throw new NotFoundError("Conta a receber");
    if (rec.status === "PAID") {
      throw new ConflictError("Esta conta já foi recebida");
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.receivable.update({
        where: { id },
        data: { status: "PAID", paidAt: paidAt ?? new Date() },
        include: {
          customer: { select: { id: true, name: true } },
          sale: { select: { id: true, saleNumber: true } },
        },
      });

      await tx.financialEntry.create({
        data: {
          tenantId,
          direction: "IN",
          description: `${rec.description}${rec.customer ? ` — ${rec.customer.name}` : ""}`,
          amount: rec.amount,
          date: paidAt ?? new Date(),
        },
      });

      return updated;
    });
  },
};
