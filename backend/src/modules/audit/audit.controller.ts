import { Request, Response } from "express";
import { Prisma, AuditAction } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { asyncHandler } from "../../shared/utils/asyncHandler";

function parseDate(value: unknown): Date | undefined {
  if (typeof value !== "string" || !value) return undefined;
  const d = new Date(value);
  return isNaN(d.getTime()) ? undefined : d;
}

export const auditController = {
  /**
   * Lista logs de auditoria com filtros opcionais.
   * Query params:
   *   from, to          (ISO dates)
   *   userId            (uuid)
   *   action            (AuditAction)
   *   entityType        (string)
   *   entityId          (string)
   *   q                 (busca em message/entityLabel/userName/userEmail)
   *   page, pageSize    (default 1, 50; max 200)
   */
  list: asyncHandler(async (req: Request, res: Response) => {
    const tenantId = req.tenantId!;
    const from = parseDate(req.query.from);
    const to = parseDate(req.query.to);
    const userId = (req.query.userId as string | undefined) || undefined;
    const action = (req.query.action as string | undefined) || undefined;
    const entityType = (req.query.entityType as string | undefined) || undefined;
    const entityId = (req.query.entityId as string | undefined) || undefined;
    const q = (req.query.q as string | undefined) || undefined;

    const page = Math.max(1, parseInt((req.query.page as string) ?? "1", 10) || 1);
    const pageSize = Math.min(
      200,
      Math.max(1, parseInt((req.query.pageSize as string) ?? "50", 10) || 50)
    );

    const where: Prisma.AuditLogWhereInput = {
      tenantId,
      ...(userId ? { userId } : {}),
      ...(action ? { action: action as AuditAction } : {}),
      ...(entityType ? { entityType } : {}),
      ...(entityId ? { entityId } : {}),
      ...(from || to
        ? {
            createdAt: {
              ...(from ? { gte: from } : {}),
              ...(to ? { lte: to } : {}),
            },
          }
        : {}),
      ...(q
        ? {
            OR: [
              { message: { contains: q, mode: "insensitive" } },
              { entityLabel: { contains: q, mode: "insensitive" } },
              { userName: { contains: q, mode: "insensitive" } },
              { userEmail: { contains: q, mode: "insensitive" } },
              { entityId: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return res.json({
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      items,
    });
  }),

  /**
   * Detalhe de um log (com before/after completos)
   */
  detail: asyncHandler(async (req: Request, res: Response) => {
    const tenantId = req.tenantId!;
    const { id } = req.params;
    const item = await prisma.auditLog.findFirst({ where: { id, tenantId } });
    if (!item) return res.status(404).json({ message: "Log não encontrado" });
    return res.json(item);
  }),

  /**
   * Lista valores únicos para popular dropdowns de filtros
   */
  filters: asyncHandler(async (req: Request, res: Response) => {
    const tenantId = req.tenantId!;
    const [entityTypes, users] = await Promise.all([
      prisma.auditLog.findMany({
        where: { tenantId },
        select: { entityType: true },
        distinct: ["entityType"],
        orderBy: { entityType: "asc" },
      }),
      prisma.auditLog.findMany({
        where: { tenantId, userId: { not: null } },
        select: { userId: true, userName: true, userEmail: true },
        distinct: ["userId"],
        orderBy: { userName: "asc" },
      }),
    ]);

    const actions: AuditAction[] = [
      "CREATE",
      "UPDATE",
      "DELETE",
      "LOGIN",
      "LOGOUT",
      "LOGIN_FAILED",
      "CANCEL",
      "PAY",
      "RECEIVE",
      "ROLE_CHANGE",
      "USER_DEACTIVATE",
      "USER_ACTIVATE",
      "PASSWORD_CHANGE",
      "OTHER",
    ];

    return res.json({
      actions,
      entityTypes: entityTypes.map((e) => e.entityType).filter(Boolean),
      users: users.map((u) => ({
        id: u.userId,
        name: u.userName,
        email: u.userEmail,
      })),
    });
  }),
};
