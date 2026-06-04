import { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/asyncHandler";
import {
  buildPaginatedResponse,
  parsePagination,
} from "../../shared/utils/pagination";
import { employeeService } from "./employee.service";
import {
  createEmployeeSchema,
  updateEmployeeSchema,
} from "./employee.schemas";

export const employeeController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const { page, pageSize, skip, take } = parsePagination(req.query);
    const active =
      req.query.active === "true"
        ? true
        : req.query.active === "false"
          ? false
          : undefined;
    const { data, total } = await employeeService.list(req.tenantId!, {
      q: (req.query.q as string) || undefined,
      active,
      skip,
      take,
    });
    return res.json(buildPaginatedResponse(data, total, page, pageSize));
  }),

  get: asyncHandler(async (req: Request, res: Response) => {
    const e = await employeeService.get(req.tenantId!, req.params.id);
    return res.json(e);
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const data = createEmployeeSchema.parse(req.body);
    const e = await employeeService.create(req.tenantId!, data);
    return res.status(201).json(e);
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const data = updateEmployeeSchema.parse(req.body);
    const e = await employeeService.update(req.tenantId!, req.params.id, data);
    return res.json(e);
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await employeeService.remove(req.tenantId!, req.params.id);
    return res.status(204).send();
  }),
};
