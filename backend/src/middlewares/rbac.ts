import { NextFunction, Request, Response } from "express";
import { ForbiddenError, UnauthorizedError } from "../shared/errors/AppError";
import {
  hasPermission,
  Permission,
  Role,
} from "../shared/permissions/permissions";

/**
 * Exige uma permissão específica (modulo:acao).
 * OWNER sempre passa.
 */
export function requirePermission(...permissions: Permission[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw new UnauthorizedError();
    const role = req.user.role as Role;

    if (role === "OWNER") return next();

    const allowed = permissions.some((p) => hasPermission(role, p));
    if (!allowed) {
      throw new ForbiddenError(
        `Você não tem permissão (${permissions.join(", ")})`
      );
    }
    next();
  };
}
