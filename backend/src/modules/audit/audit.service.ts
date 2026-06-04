import { Request } from "express";
import { Prisma, AuditAction } from "@prisma/client";
import { prisma } from "../../config/prisma";

export interface AuditOptions {
  tenantId?: string | null;
  userId?: string | null;
  userName?: string | null;
  userEmail?: string | null;
  action: AuditAction;
  entityType: string;
  entityId?: string | null;
  entityLabel?: string | null;
  message?: string | null;
  before?: unknown;
  after?: unknown;
  ipAddress?: string | null;
  userAgent?: string | null;
}

/**
 * Sanitiza objetos removendo campos sensíveis antes de salvar no log.
 */
function sanitize(value: unknown): Prisma.InputJsonValue | undefined {
  if (value === null || value === undefined) return undefined;
  try {
    const json = JSON.parse(
      JSON.stringify(value, (key, val) => {
        if (typeof key === "string") {
          const lower = key.toLowerCase();
          if (lower === "password" || lower === "passwordhash" || lower === "token") {
            return "[REDACTED]";
          }
        }
        // Decimal/BigInt -> string para serialização
        if (typeof val === "bigint") return val.toString();
        if (val && typeof val === "object" && "toFixed" in val && typeof (val as { toFixed?: unknown }).toFixed === "function") {
          return (val as { toString: () => string }).toString();
        }
        return val;
      })
    );
    return json as Prisma.InputJsonValue;
  } catch {
    return undefined;
  }
}

/**
 * Registra evento de auditoria. Nunca quebra a operação principal —
 * se falhar, apenas loga no console.
 */
export async function audit(opts: AuditOptions): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        tenantId: opts.tenantId ?? null,
        userId: opts.userId ?? null,
        userName: opts.userName ?? null,
        userEmail: opts.userEmail ?? null,
        action: opts.action,
        entityType: opts.entityType,
        entityId: opts.entityId ?? null,
        entityLabel: opts.entityLabel ?? null,
        message: opts.message ?? null,
        before: sanitize(opts.before),
        after: sanitize(opts.after),
        ipAddress: opts.ipAddress ?? null,
        userAgent: opts.userAgent ?? null,
      },
    });
  } catch (err) {
    // Auditoria nunca deve derrubar a requisição principal
    console.error("[audit] falha ao gravar log:", err);
  }
}

/**
 * Helper para registrar a partir de uma request Express autenticada.
 */
export async function auditFromReq(
  req: Request,
  opts: Omit<AuditOptions, "tenantId" | "userId" | "userName" | "userEmail" | "ipAddress" | "userAgent">
): Promise<void> {
  const userId = req.user?.sub ?? null;
  const tenantId = req.tenantId ?? null;

  let userName: string | null = null;
  let userEmail: string | null = null;
  if (userId) {
    try {
      const u = await prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, email: true },
      });
      userName = u?.name ?? null;
      userEmail = u?.email ?? null;
    } catch {
      /* ignore */
    }
  }

  const ip =
    (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim() ||
    req.socket?.remoteAddress ||
    null;
  const ua = (req.headers["user-agent"] as string | undefined) || null;

  await audit({
    ...opts,
    tenantId,
    userId,
    userName,
    userEmail,
    ipAddress: ip,
    userAgent: ua,
  });
}
