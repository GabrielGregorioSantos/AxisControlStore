import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { NotFoundError } from "../../shared/errors/AppError";
import {
  CreateCustomerInput,
  UpdateCustomerInput,
} from "./customer.schemas";

function clean<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === "") out[k] = null;
    else out[k] = v;
  }
  return out as T;
}

export const customerService = {
  async list(
    tenantId: string,
    opts: {
      q?: string;
      personType?: "PF" | "PJ";
      active?: boolean;
      skip: number;
      take: number;
    }
  ) {
    const where: Prisma.CustomerWhereInput = {
      tenantId,
      ...(opts.personType ? { personType: opts.personType } : {}),
      ...(opts.active !== undefined ? { active: opts.active } : {}),
      ...(opts.q
        ? {
            OR: [
              { name: { contains: opts.q, mode: "insensitive" } },
              { document: { contains: opts.q, mode: "insensitive" } },
              { email: { contains: opts.q, mode: "insensitive" } },
              { phone: { contains: opts.q, mode: "insensitive" } },
              { tradeName: { contains: opts.q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        orderBy: { name: "asc" },
        skip: opts.skip,
        take: opts.take,
      }),
      prisma.customer.count({ where }),
    ]);

    return { data, total };
  },

  async getById(tenantId: string, id: string) {
    const customer = await prisma.customer.findFirst({
      where: { id, tenantId },
    });
    if (!customer) throw new NotFoundError("Cliente");

    const sales = await prisma.sale.findMany({
      where: { tenantId, customerId: id, status: { not: "CANCELED" } },
      select: { id: true, saleNumber: true, saleDate: true, total: true, paymentStatus: true },
      orderBy: { saleDate: "desc" },
      take: 20,
    });

    const aggregates = await prisma.sale.aggregate({
      where: { tenantId, customerId: id, status: { not: "CANCELED" } },
      _sum: { total: true },
      _count: true,
      _max: { saleDate: true },
    });

    return {
      ...customer,
      sales,
      stats: {
        totalSpent: aggregates._sum.total ?? 0,
        salesCount: aggregates._count,
        lastPurchaseAt: aggregates._max.saleDate ?? null,
      },
    };
  },

  async create(tenantId: string, input: CreateCustomerInput) {
    return prisma.customer.create({
      data: { ...clean(input), tenantId },
    });
  },

  async update(tenantId: string, id: string, input: UpdateCustomerInput) {
    const exists = await prisma.customer.findFirst({
      where: { id, tenantId },
    });
    if (!exists) throw new NotFoundError("Cliente");
    return prisma.customer.update({
      where: { id },
      data: clean(input),
    });
  },

  async remove(tenantId: string, id: string) {
    const exists = await prisma.customer.findFirst({
      where: { id, tenantId },
    });
    if (!exists) throw new NotFoundError("Cliente");
    await prisma.customer.delete({ where: { id } });
  },

  async summary(tenantId: string) {
    const [total, active, inactive, pj] = await Promise.all([
      prisma.customer.count({ where: { tenantId } }),
      prisma.customer.count({ where: { tenantId, active: true } }),
      prisma.customer.count({ where: { tenantId, active: false } }),
      prisma.customer.count({ where: { tenantId, personType: "PJ" } }),
    ]);
    return { total, active, inactive, businessCustomers: pj };
  },
};
