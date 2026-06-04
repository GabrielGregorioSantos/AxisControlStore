import { Request, Response } from "express";
import { asyncHandler } from "../../../shared/utils/asyncHandler";
import {
  buildPaginatedResponse,
  parsePagination,
} from "../../../shared/utils/pagination";
import { payableService } from "./payable.service";
import {
  createPayableSchema,
  payPayableSchema,
  updatePayableSchema,
} from "./payable.schemas";
import { auditFromReq } from "../../audit/audit.service";

export const payableController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const { page, pageSize, skip, take } = parsePagination(req.query);
    const { data, total, totals } = await payableService.list(req.tenantId!, {
      q: (req.query.q as string) || undefined,
      status: (req.query.status as string) || undefined,
      supplierId: (req.query.supplierId as string) || undefined,
      overdueOnly: req.query.overdueOnly === "true",
      from: req.query.from ? new Date(req.query.from as string) : undefined,
      to: req.query.to ? new Date(req.query.to as string) : undefined,
      skip,
      take,
    });
    return res.json({
      ...buildPaginatedResponse(data, total, page, pageSize),
      totals,
    });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const data = createPayableSchema.parse(req.body);
    const item = await payableService.create(req.tenantId!, data);
    return res.status(201).json(item);
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const data = updatePayableSchema.parse(req.body);
    const item = await payableService.update(req.tenantId!, req.params.id, data);
    return res.json(item);
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await payableService.remove(req.tenantId!, req.params.id);
    return res.status(204).send();
  }),

  pay: asyncHandler(async (req: Request, res: Response) => {
    const { paidAt } = payPayableSchema.parse(req.body ?? {});
    const item = await payableService.pay(req.tenantId!, req.params.id, paidAt);
    await auditFromReq(req, {
      action: "PAY",
      entityType: "Payable",
      entityId: item.id,
      entityLabel: item.description,
      message: `Conta a pagar "${item.description}" baixada — R$ ${Number(item.amount).toFixed(2)}`,
      after: item,
    });
    return res.json(item);
  }),
};
