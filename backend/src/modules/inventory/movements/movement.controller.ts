import { Request, Response } from "express";
import { MovementType } from "@prisma/client";
import { asyncHandler } from "../../../shared/utils/asyncHandler";
import {
  buildPaginatedResponse,
  parsePagination,
} from "../../../shared/utils/pagination";
import { createMovementSchema } from "./movement.schemas";
import { movementService } from "./movement.service";

export const movementController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const { page, pageSize, skip, take } = parsePagination(req.query);
    const { data, total } = await movementService.list(req.tenantId!, {
      productId: (req.query.productId as string) || undefined,
      type: (req.query.type as MovementType) || undefined,
      from: req.query.from ? new Date(req.query.from as string) : undefined,
      to: req.query.to ? new Date(req.query.to as string) : undefined,
      skip,
      take,
    });
    return res.json(buildPaginatedResponse(data, total, page, pageSize));
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const data = createMovementSchema.parse(req.body);
    const mov = await movementService.create(
      req.tenantId!,
      req.user!.sub,
      data
    );
    return res.status(201).json(mov);
  }),
};
