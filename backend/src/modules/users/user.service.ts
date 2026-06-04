import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../shared/errors/AppError";

export const userService = {
  async list(
    tenantId: string,
    opts: { q?: string; role?: string; active?: boolean; skip: number; take: number }
  ) {
    const where: Prisma.UserWhereInput = {
      tenantId,
      ...(opts.role ? { role: opts.role as Prisma.EnumUserRoleFilter } : {}),
      ...(opts.active !== undefined ? { active: opts.active } : {}),
      ...(opts.q
        ? {
            OR: [
              { name: { contains: opts.q, mode: "insensitive" } },
              { email: { contains: opts.q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          active: true,
          lastLogin: true,
          createdAt: true,
        },
        orderBy: { name: "asc" },
        skip: opts.skip,
        take: opts.take,
      }),
      prisma.user.count({ where }),
    ]);
    return { data: rows, total };
  },

  async get(tenantId: string, id: string) {
    const user = await prisma.user.findFirst({
      where: { id, tenantId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        active: true,
        lastLogin: true,
        createdAt: true,
      },
    });
    if (!user) throw new NotFoundError("Usuário");
    return user;
  },

  async create(
    tenantId: string,
    input: {
      name: string;
      email: string;
      password: string;
      role: string;
      active?: boolean;
    }
  ) {
    const dup = await prisma.user.findFirst({
      where: { tenantId, email: input.email },
    });
    if (dup) throw new ConflictError("E-mail já cadastrado");

    const hashed = await bcrypt.hash(input.password, 10);
    const user = await prisma.user.create({
      data: {
        tenantId,
        name: input.name,
        email: input.email,
        password: hashed,
        role: input.role as Prisma.UserCreateInput["role"],
        active: input.active ?? true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        active: true,
        createdAt: true,
      },
    });
    return user;
  },

  async update(
    tenantId: string,
    actorUserId: string,
    actorRole: string,
    id: string,
    input: Record<string, unknown>
  ) {
    const user = await prisma.user.findFirst({ where: { id, tenantId } });
    if (!user) throw new NotFoundError("Usuário");

    // Proteção: não permite rebaixar/desativar o último OWNER
    if (user.role === "OWNER" && (input.role !== undefined || input.active === false)) {
      const ownersCount = await prisma.user.count({
        where: { tenantId, role: "OWNER", active: true },
      });
      if (ownersCount <= 1) {
        throw new ForbiddenError(
          "Não é permitido rebaixar/desativar o único proprietário"
        );
      }
    }

    // Apenas OWNER pode promover outro a OWNER
    if (input.role === "OWNER" && actorRole !== "OWNER") {
      throw new ForbiddenError("Apenas o proprietário pode promover a OWNER");
    }

    if (input.email && input.email !== user.email) {
      const dup = await prisma.user.findFirst({
        where: { tenantId, email: input.email as string, NOT: { id } },
      });
      if (dup) throw new ConflictError("E-mail já cadastrado");
    }

    return prisma.user.update({
      where: { id },
      data: input,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        active: true,
        lastLogin: true,
      },
    });
  },

  async changePassword(tenantId: string, id: string, password: string) {
    const user = await prisma.user.findFirst({ where: { id, tenantId } });
    if (!user) throw new NotFoundError("Usuário");
    const hashed = await bcrypt.hash(password, 10);
    await prisma.user.update({
      where: { id },
      data: { password: hashed },
    });
  },

  async remove(tenantId: string, actorUserId: string, id: string) {
    if (id === actorUserId) {
      throw new ForbiddenError("Você não pode remover a si mesmo");
    }
    const user = await prisma.user.findFirst({ where: { id, tenantId } });
    if (!user) throw new NotFoundError("Usuário");

    if (user.role === "OWNER") {
      const ownersCount = await prisma.user.count({
        where: { tenantId, role: "OWNER", active: true },
      });
      if (ownersCount <= 1) {
        throw new ForbiddenError("Não é possível remover o único proprietário");
      }
    }

    await prisma.user.delete({ where: { id } });
  },
};
