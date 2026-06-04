import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { NotFoundError } from "../../shared/errors/AppError";
import {
  CreateSupplierInput,
  UpdateSupplierInput,
} from "./supplier.schemas";

function clean<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === "") out[k] = null;
    else out[k] = v;
  }
  return out as T;
}

export const supplierService = {
  async list(
    tenantId: string,
    opts: { q?: string; active?: boolean; skip: number; take: number }
  ) {
    const where: Prisma.SupplierWhereInput = {
      tenantId,
      ...(opts.active !== undefined ? { active: opts.active } : {}),
      ...(opts.q
        ? {
            OR: [
              { companyName: { contains: opts.q, mode: "insensitive" } },
              { tradeName: { contains: opts.q, mode: "insensitive" } },
              { document: { contains: opts.q, mode: "insensitive" } },
              { email: { contains: opts.q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      prisma.supplier.findMany({
        where,
        orderBy: { companyName: "asc" },
        skip: opts.skip,
        take: opts.take,
      }),
      prisma.supplier.count({ where }),
    ]);

    return { data, total };
  },

  async getById(tenantId: string, id: string) {
    const supplier = await prisma.supplier.findFirst({
      where: { id, tenantId },
    });
    if (!supplier) throw new NotFoundError("Fornecedor");

    const [movementsCount, lastMovement] = await Promise.all([
      prisma.stockMovement.count({
        where: { tenantId, supplierId: id },
      }),
      prisma.stockMovement.findFirst({
        where: { tenantId, supplierId: id },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      }),
    ]);

    return {
      ...supplier,
      stats: {
        movementsCount,
        lastMovementAt: lastMovement?.createdAt ?? null,
      },
    };
  },

  async create(tenantId: string, input: CreateSupplierInput) {
    return prisma.supplier.create({
      data: { ...clean(input), tenantId },
    });
  },

  async update(tenantId: string, id: string, input: UpdateSupplierInput) {
    const exists = await prisma.supplier.findFirst({
      where: { id, tenantId },
    });
    if (!exists) throw new NotFoundError("Fornecedor");
    return prisma.supplier.update({
      where: { id },
      data: clean(input),
    });
  },

  async remove(tenantId: string, id: string) {
    const exists = await prisma.supplier.findFirst({
      where: { id, tenantId },
    });
    if (!exists) throw new NotFoundError("Fornecedor");
    await prisma.supplier.delete({ where: { id } });
  },
};
