import { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/asyncHandler";
import {
  buildPaginatedResponse,
  parsePagination,
} from "../../shared/utils/pagination";
import { customerService } from "./customer.service";
import {
  createCustomerSchema,
  updateCustomerSchema,
} from "./customer.schemas";

export const customerController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const { page, pageSize, skip, take } = parsePagination(req.query);
    const active =
      req.query.active === "true"
        ? true
        : req.query.active === "false"
          ? false
          : undefined;

    const { data, total } = await customerService.list(req.tenantId!, {
      q: (req.query.q as string) || undefined,
      personType: (req.query.personType as "PF" | "PJ") || undefined,
      active,
      skip,
      take,
    });
    return res.json(buildPaginatedResponse(data, total, page, pageSize));
  }),

  get: asyncHandler(async (req: Request, res: Response) => {
    const item = await customerService.getById(req.tenantId!, req.params.id);
    return res.json(item);
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const data = createCustomerSchema.parse(req.body);
    const item = await customerService.create(req.tenantId!, data);
    return res.status(201).json(item);
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const data = updateCustomerSchema.parse(req.body);
    const item = await customerService.update(req.tenantId!, req.params.id, data);
    return res.json(item);
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await customerService.remove(req.tenantId!, req.params.id);
    return res.status(204).send();
  }),

  summary: asyncHandler(async (req: Request, res: Response) => {
    const data = await customerService.summary(req.tenantId!);
    return res.json(data);
  }),
};
