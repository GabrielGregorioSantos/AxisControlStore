import { Request, Response } from "express";
import { asyncHandler } from "../../shared/utils/asyncHandler";
import {
  buildPaginatedResponse,
  parsePagination,
} from "../../shared/utils/pagination";
import { saleService } from "./sale.service";
import { cancelSaleSchema, createSaleSchema } from "./sale.schemas";
import { auditFromReq } from "../audit/audit.service";

export const saleController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const { page, pageSize, skip, take } = parsePagination(req.query);
    const { data, total } = await saleService.list(req.tenantId!, {
      q: (req.query.q as string) || undefined,
      customerId: (req.query.customerId as string) || undefined,
      sellerId: (req.query.sellerId as string) || undefined,
      status: (req.query.status as string) || undefined,
      paymentStatus: (req.query.paymentStatus as string) || undefined,
      from: req.query.from ? new Date(req.query.from as string) : undefined,
      to: req.query.to ? new Date(req.query.to as string) : undefined,
      skip,
      take,
    });
    return res.json(buildPaginatedResponse(data, total, page, pageSize));
  }),

  get: asyncHandler(async (req: Request, res: Response) => {
    const sale = await saleService.getById(req.tenantId!, req.params.id);
    return res.json(sale);
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const data = createSaleSchema.parse(req.body);
    const sale = await saleService.create(req.tenantId!, req.user!.sub, data);
    await auditFromReq(req, {
      action: "CREATE",
      entityType: "Sale",
      entityId: sale.id,
      entityLabel: `Venda #${sale.saleNumber}`,
      message: `Venda #${sale.saleNumber} criada (total R$ ${Number(sale.total).toFixed(2)})`,
      after: sale,
    });
    return res.status(201).json(sale);
  }),

  cancel: asyncHandler(async (req: Request, res: Response) => {
    const { reason } = cancelSaleSchema.parse(req.body ?? {});
    const before = await saleService.getById(req.tenantId!, req.params.id);
    const sale = await saleService.cancel(req.tenantId!, req.params.id, reason);
    await auditFromReq(req, {
      action: "CANCEL",
      entityType: "Sale",
      entityId: sale.id,
      entityLabel: `Venda #${sale.saleNumber}`,
      message: reason
        ? `Venda #${sale.saleNumber} cancelada — motivo: ${reason}`
        : `Venda #${sale.saleNumber} cancelada`,
      before,
      after: sale,
    });
    return res.json(sale);
  }),

  summary: asyncHandler(async (req: Request, res: Response) => {
    const data = await saleService.summary(req.tenantId!, {
      from: req.query.from ? new Date(req.query.from as string) : undefined,
      to: req.query.to ? new Date(req.query.to as string) : undefined,
    });
    return res.json(data);
  }),
};
