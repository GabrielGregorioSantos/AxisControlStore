import { Request, Response } from "express";
import { prisma } from "../../../config/prisma";
import { asyncHandler } from "../../../shared/utils/asyncHandler";
import { NotFoundError } from "../../../shared/errors/AppError";
import {
  createExpenseCategorySchema,
  updateExpenseCategorySchema,
} from "./expenseCategory.schemas";

export const expenseCategoryController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const kind = (req.query.kind as string) || undefined;
    const data = await prisma.expenseCategory.findMany({
      where: {
        tenantId: req.tenantId!,
        ...(kind ? { kind } : {}),
      },
      orderBy: [{ kind: "asc" }, { name: "asc" }],
    });
    return res.json({ data });
  }),

  get: asyncHandler(async (req: Request, res: Response) => {
    const item = await prisma.expenseCategory.findFirst({
      where: { id: req.params.id, tenantId: req.tenantId! },
    });
    if (!item) throw new NotFoundError("Categoria financeira");
    return res.json(item);
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const data = createExpenseCategorySchema.parse(req.body);
    const item = await prisma.expenseCategory.create({
      data: { ...data, tenantId: req.tenantId! },
    });
    return res.status(201).json(item);
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const data = updateExpenseCategorySchema.parse(req.body);
    const exists = await prisma.expenseCategory.findFirst({
      where: { id: req.params.id, tenantId: req.tenantId! },
    });
    if (!exists) throw new NotFoundError("Categoria financeira");
    const item = await prisma.expenseCategory.update({
      where: { id: req.params.id },
      data,
    });
    return res.json(item);
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    const exists = await prisma.expenseCategory.findFirst({
      where: { id: req.params.id, tenantId: req.tenantId! },
    });
    if (!exists) throw new NotFoundError("Categoria financeira");
    await prisma.expenseCategory.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  }),
};
