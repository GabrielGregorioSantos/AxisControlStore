import { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/asyncHandler";
import {
  buildPaginatedResponse,
  parsePagination,
} from "../../shared/utils/pagination";
import { userService } from "./user.service";
import {
  changePasswordSchema,
  createUserSchema,
  updateUserSchema,
} from "./user.schemas";
import { permissionsOf, Role } from "../../shared/permissions/permissions";
import { auditFromReq } from "../audit/audit.service";

export const userController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const { page, pageSize, skip, take } = parsePagination(req.query);
    const active =
      req.query.active === "true"
        ? true
        : req.query.active === "false"
          ? false
          : undefined;
    const { data, total } = await userService.list(req.tenantId!, {
      q: (req.query.q as string) || undefined,
      role: (req.query.role as string) || undefined,
      active,
      skip,
      take,
    });
    return res.json(buildPaginatedResponse(data, total, page, pageSize));
  }),

  get: asyncHandler(async (req: Request, res: Response) => {
    const u = await userService.get(req.tenantId!, req.params.id);
    return res.json(u);
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const data = createUserSchema.parse(req.body);
    const u = await userService.create(req.tenantId!, data);
    await auditFromReq(req, {
      action: "CREATE",
      entityType: "User",
      entityId: u.id,
      entityLabel: `${u.name} (${u.email})`,
      message: `Usuário "${u.name}" criado com papel ${u.role}`,
      after: u,
    });
    return res.status(201).json(u);
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const data = updateUserSchema.parse(req.body);
    const before = await userService.get(req.tenantId!, req.params.id);
    const u = await userService.update(
      req.tenantId!,
      req.user!.sub,
      req.user!.role,
      req.params.id,
      data
    );

    // Detecta mudanças sensíveis e gera logs específicos
    if (before.role !== u.role) {
      await auditFromReq(req, {
        action: "ROLE_CHANGE",
        entityType: "User",
        entityId: u.id,
        entityLabel: `${u.name} (${u.email})`,
        message: `Papel de "${u.name}" alterado de ${before.role} para ${u.role}`,
        before: { role: before.role },
        after: { role: u.role },
      });
    }
    if (before.active !== u.active) {
      await auditFromReq(req, {
        action: u.active ? "USER_ACTIVATE" : "USER_DEACTIVATE",
        entityType: "User",
        entityId: u.id,
        entityLabel: `${u.name} (${u.email})`,
        message: u.active
          ? `Usuário "${u.name}" reativado`
          : `Usuário "${u.name}" desativado`,
        before: { active: before.active },
        after: { active: u.active },
      });
    }
    // Update genérico (nome, email)
    if (before.name !== u.name || before.email !== u.email) {
      await auditFromReq(req, {
        action: "UPDATE",
        entityType: "User",
        entityId: u.id,
        entityLabel: `${u.name} (${u.email})`,
        message: `Dados do usuário "${u.name}" atualizados`,
        before,
        after: u,
      });
    }
    return res.json(u);
  }),

  changePassword: asyncHandler(async (req: Request, res: Response) => {
    const { password } = changePasswordSchema.parse(req.body);
    await userService.changePassword(req.tenantId!, req.params.id, password);
    const target = await userService.get(req.tenantId!, req.params.id);
    await auditFromReq(req, {
      action: "PASSWORD_CHANGE",
      entityType: "User",
      entityId: target.id,
      entityLabel: `${target.name} (${target.email})`,
      message: `Senha do usuário "${target.name}" foi alterada`,
    });
    return res.status(204).send();
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    const before = await userService.get(req.tenantId!, req.params.id);
    await userService.remove(req.tenantId!, req.user!.sub, req.params.id);
    await auditFromReq(req, {
      action: "DELETE",
      entityType: "User",
      entityId: before.id,
      entityLabel: `${before.name} (${before.email})`,
      message: `Usuário "${before.name}" removido`,
      before,
    });
    return res.status(204).send();
  }),

  /**
   * Permissões do usuário logado — usado pelo frontend para esconder/mostrar UI
   */
  myPermissions: asyncHandler(async (req: Request, res: Response) => {
    const role = req.user!.role as Role;
    return res.json({
      role,
      permissions: permissionsOf(role),
    });
  }),
};
