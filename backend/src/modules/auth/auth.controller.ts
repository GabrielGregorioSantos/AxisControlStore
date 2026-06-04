import { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/asyncHandler";
import { authService } from "./auth.service";
import { loginSchema, registerSchema } from "./auth.schemas";
import { audit } from "../audit/audit.service";

function getIp(req: Request): string | null {
  return (
    (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim() ||
    req.socket?.remoteAddress ||
    null
  );
}

export const authController = {
  register: asyncHandler(async (req: Request, res: Response) => {
    const data = registerSchema.parse(req.body);
    const result = await authService.register(data);

    await audit({
      tenantId: result.tenant.id,
      userId: result.user.id,
      userName: result.user.name,
      userEmail: result.user.email,
      action: "CREATE",
      entityType: "Tenant",
      entityId: result.tenant.id,
      entityLabel: result.tenant.name,
      message: `Empresa "${result.tenant.name}" registrada com usuário OWNER`,
      ipAddress: getIp(req),
      userAgent: (req.headers["user-agent"] as string | undefined) ?? null,
    });

    return res.status(201).json(result);
  }),

  login: asyncHandler(async (req: Request, res: Response) => {
    const data = loginSchema.parse(req.body);
    const ip = getIp(req);
    const ua = (req.headers["user-agent"] as string | undefined) ?? null;

    try {
      const result = await authService.login(data);
      await audit({
        tenantId: result.tenant.id,
        userId: result.user.id,
        userName: result.user.name,
        userEmail: result.user.email,
        action: "LOGIN",
        entityType: "Auth",
        entityId: result.user.id,
        entityLabel: result.user.email,
        message: `Login efetuado por ${result.user.name}`,
        ipAddress: ip,
        userAgent: ua,
      });
      return res.json(result);
    } catch (err) {
      await audit({
        action: "LOGIN_FAILED",
        entityType: "Auth",
        entityLabel: data.email,
        message: `Tentativa de login falhou para ${data.email}`,
        ipAddress: ip,
        userAgent: ua,
      });
      throw err;
    }
  }),

  me: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.me(req.user!.sub);
    return res.json(result);
  }),
};
