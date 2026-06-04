import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { prisma } from "../../../config/prisma";
import { asyncHandler } from "../../../shared/utils/asyncHandler";
import { NotFoundError } from "../../../shared/errors/AppError";
import {
  buildPaginatedResponse,
  parsePagination,
} from "../../../shared/utils/pagination";
import { createEntrySchema, updateEntrySchema } from "./entry.schemas";

export const entryController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const { page, pageSize, skip, take } = parsePagination(req.query);
    const where: Prisma.FinancialEntryWhereInput = {
      tenantId: req.tenantId!,
      ...(req.query.direction
        ? { direction: req.query.direction as "IN" | "OUT" }
        : {}),
      ...(req.query.categoryId
        ? { categoryId: req.query.categoryId as string }
        : {}),
      ...(req.query.from || req.query.to
        ? {
            date: {
              ...(req.query.from ? { gte: new Date(req.query.from as string) } : {}),
              ...(req.query.to ? { lte: new Date(req.query.to as string) } : {}),
            },
          }
        : {}),
      ...(req.query.q
        ? {
            description: { contains: req.query.q as string, mode: "insensitive" },
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      prisma.financialEntry.findMany({
        where,
        include: { category: true },
        orderBy: { date: "desc" },
        skip,
        take,
      }),
      prisma.financialEntry.count({ where }),
    ]);

    const totalsAgg = await prisma.financialEntry.groupBy({
      by: ["direction"],
      where,
      _sum: { amount: true },
    });
    const totals = {
      in: Number(totalsAgg.find((t) => t.direction === "IN")?._sum.amount ?? 0),
      out: Number(totalsAgg.find((t) => t.direction === "OUT")?._sum.amount ?? 0),
    };

    return res.json({
      ...buildPaginatedResponse(data, total, page, pageSize),
      totals: { ...totals, net: totals.in - totals.out },
    });
  }),

  get: asyncHandler(async (req: Request, res: Response) => {
    const entry = await prisma.financialEntry.findFirst({
      where: { id: req.params.id, tenantId: req.tenantId! },
      include: { category: true },
    });
    if (!entry) throw new NotFoundError("Lançamento");
    return res.json(entry);
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const data = createEntrySchema.parse(req.body);
    const entry = await prisma.financialEntry.create({
      data: { ...data, tenantId: req.tenantId! },
      include: { category: true },
    });
    return res.status(201).json(entry);
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const data = updateEntrySchema.parse(req.body);
    const exists = await prisma.financialEntry.findFirst({
      where: { id: req.params.id, tenantId: req.tenantId! },
    });
    if (!exists) throw new NotFoundError("Lançamento");
    const entry = await prisma.financialEntry.update({
      where: { id: req.params.id },
      data,
      include: { category: true },
    });
    return res.json(entry);
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    const exists = await prisma.financialEntry.findFirst({
      where: { id: req.params.id, tenantId: req.tenantId! },
    });
    if (!exists) throw new NotFoundError("Lançamento");
    await prisma.financialEntry.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  }),
};
