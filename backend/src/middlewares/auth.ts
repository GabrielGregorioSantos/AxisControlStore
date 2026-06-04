import { NextFunction, Request, Response } from "express";
import { UnauthorizedError, ForbiddenError } from "../shared/errors/AppError";
import { verifyJwt, JwtPayload } from "../shared/utils/jwt";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: JwtPayload;
      tenantId?: string;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw new UnauthorizedError("Token não enviado");
  }
  const token = header.slice("Bearer ".length).trim();
  try {
    const payload = verifyJwt(token);
    req.user = payload;
    req.tenantId = payload.tenantId;
    next();
  } catch {
    throw new UnauthorizedError("Token inválido ou expirado");
  }
}

export function requireRole(...roles: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw new UnauthorizedError();
    if (!roles.includes(req.user.role)) {
      throw new ForbiddenError("Você não tem permissão para esta ação");
    }
    next();
  };
}
