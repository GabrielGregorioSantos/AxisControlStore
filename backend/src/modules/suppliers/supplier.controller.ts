import { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/asyncHandler";
import {
  buildPaginatedResponse,
  parsePagination,
} from "../../shared/utils/pagination";
import { supplierService } from "./supplier.service";
import {
  createSupplierSchema,
  updateSupplierSchema,
} from "./supplier.schemas";

export const supplierController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const { page, pageSize, skip, take } = parsePagination(req.query);
    const active =
      req.query.active === "true"
        ? true
        : req.query.active === "false"
          ? false
          : undefined;

    const { data, total } = await supplierService.list(req.tenantId!, {
      q: (req.query.q as string) || undefined,
      active,
      skip,
      take,
    });
    return res.json(buildPaginatedResponse(data, total, page, pageSize));
  }),

  get: asyncHandler(async (req: Request, res: Response) => {
    const item = await supplierService.getById(req.tenantId!, req.params.id);
    return res.json(item);
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const data = createSupplierSchema.parse(req.body);
    const item = await supplierService.create(req.tenantId!, data);
    return res.status(201).json(item);
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const data = updateSupplierSchema.parse(req.body);
    const item = await supplierService.update(req.tenantId!, req.params.id, data);
    return res.json(item);
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await supplierService.remove(req.tenantId!, req.params.id);
    return res.status(204).send();
  }),
};
