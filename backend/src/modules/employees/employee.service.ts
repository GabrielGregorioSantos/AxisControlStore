import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import {
  ConflictError,
  NotFoundError,
} from "../../shared/errors/AppError";
import {
  CreateEmployeeInput,
} from "./employee.schemas";

function clean<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    out[k] = v === "" ? null : v;
  }
  return out as T;
}

export const employeeService = {
  async list(
    tenantId: string,
    opts: { q?: string; active?: boolean; skip: number; take: number }
  ) {
    const where: Prisma.EmployeeWhereInput = {
      tenantId,
      ...(opts.active !== undefined ? { active: opts.active } : {}),
      ...(opts.q
        ? {
            OR: [
              { name: { contains: opts.q, mode: "insensitive" } },
              { email: { contains: opts.q, mode: "insensitive" } },
              { document: { contains: opts.q, mode: "insensitive" } },
              { position: { contains: opts.q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      prisma.employee.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true, role: true } },
        },
        orderBy: { name: "asc" },
        skip: opts.skip,
        take: opts.take,
      }),
      prisma.employee.count({ where }),
    ]);
    return { data, total };
  },

  async get(tenantId: string, id: string) {
    const employee = await prisma.employee.findFirst({
      where: { id, tenantId },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });
    if (!employee) throw new NotFoundError("Funcionário");

    if (employee.userId) {
      const [salesCount, salesAgg] = await Promise.all([
        prisma.sale.count({
          where: { tenantId, sellerId: employee.userId, status: { not: "CANCELED" } },
        }),
        prisma.sale.aggregate({
          where: { tenantId, sellerId: employee.userId, status: { not: "CANCELED" } },
          _sum: { total: true, profit: true },
        }),
      ]);
      return {
        ...employee,
        stats: {
          salesCount,
          totalSold: Number(salesAgg._sum.total ?? 0),
          totalProfit: Number(salesAgg._sum.profit ?? 0),
        },
      };
    }
    return { ...employee, stats: { salesCount: 0, totalSold: 0, totalProfit: 0 } };
  },

  async create(tenantId: string, input: CreateEmployeeInput) {
    if (input.userId) {
      const userExists = await prisma.user.findFirst({
        where: { id: input.userId, tenantId },
      });
      if (!userExists) throw new NotFoundError("Usuário");
      const linked = await prisma.employee.findUnique({
        where: { userId: input.userId },
      });
      if (linked) throw new ConflictError("Este usuário já está vinculado a outro funcionário");
    }
    return prisma.employee.create({
      data: { ...clean(input), tenantId },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });
  },

  async update(
    tenantId: string,
    id: string,
    input: Partial<CreateEmployeeInput>
  ) {
    const exists = await prisma.employee.findFirst({
      where: { id, tenantId },
    });
    if (!exists) throw new NotFoundError("Funcionário");

    if (input.userId && input.userId !== exists.userId) {
      const linked = await prisma.employee.findUnique({
        where: { userId: input.userId },
      });
      if (linked && linked.id !== id) {
        throw new ConflictError(
          "Este usuário já está vinculado a outro funcionário"
        );
      }
    }

    return prisma.employee.update({
      where: { id },
      data: clean(input),
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });
  },

  async remove(tenantId: string, id: string) {
    const exists = await prisma.employee.findFirst({
      where: { id, tenantId },
    });
    if (!exists) throw new NotFoundError("Funcionário");
    await prisma.employee.delete({ where: { id } });
  },
};
