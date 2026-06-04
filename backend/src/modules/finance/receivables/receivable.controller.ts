import { Request, Response } from "express";
import { asyncHandler } from "../../../shared/utils/asyncHandler";
import {
  buildPaginatedResponse,
  parsePagination,
} from "../../../shared/utils/pagination";
import { receivableService } from "./receivable.service";
import {
  createReceivableSchema,
  receiveSchema,
  updateReceivableSchema,
} from "./receivable.schemas";
import { auditFromReq } from "../../audit/audit.service";

export const receivableController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const { page, pageSize, skip, take } = parsePagination(req.query);
    const { data, total, totals } = await receivableService.list(req.tenantId!, {
      q: (req.query.q as string) || undefined,
      status: (req.query.status as string) || undefined,
      customerId: (req.query.customerId as string) || undefined,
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
    const data = createReceivableSchema.parse(req.body);
    const item = await receivableService.create(req.tenantId!, data);
    return res.status(201).json(item);
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const data = updateReceivableSchema.parse(req.body);
    const item = await receivableService.update(req.tenantId!, req.params.id, data);
    return res.json(item);
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await receivableService.remove(req.tenantId!, req.params.id);
    return res.status(204).send();
  }),

  receive: asyncHandler(async (req: Request, res: Response) => {
    const { paidAt } = receiveSchema.parse(req.body ?? {});
    const item = await receivableService.receive(req.tenantId!, req.params.id, paidAt);
    await auditFromReq(req, {
      action: "RECEIVE",
      entityType: "Receivable",
      entityId: item.id,
      entityLabel: item.description,
      message: `Recebimento "${item.description}" baixado — R$ ${Number(item.amount).toFixed(2)}`,
      after: item,
    });
    return res.json(item);
  }),
};
