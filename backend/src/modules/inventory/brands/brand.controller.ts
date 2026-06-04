import { Request, Response } from "express";
import { prisma } from "../../../config/prisma";
import { asyncHandler } from "../../../shared/utils/asyncHandler";
import { NotFoundError } from "../../../shared/errors/AppError";
import { createBrandSchema, updateBrandSchema } from "./brand.schemas";

export const brandController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const q = (req.query.q as string | undefined)?.trim();
    const data = await prisma.brand.findMany({
      where: {
        tenantId: req.tenantId!,
        ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
      },
      orderBy: { name: "asc" },
    });
    return res.json({ data });
  }),
  get: asyncHandler(async (req: Request, res: Response) => {
    const item = await prisma.brand.findFirst({
      where: { id: req.params.id, tenantId: req.tenantId! },
    });
    if (!item) throw new NotFoundError("Marca");
    return res.json(item);
  }),
  create: asyncHandler(async (req: Request, res: Response) => {
    const data = createBrandSchema.parse(req.body);
    const item = await prisma.brand.create({
      data: { ...data, tenantId: req.tenantId! },
    });
    return res.status(201).json(item);
  }),
  update: asyncHandler(async (req: Request, res: Response) => {
    const data = updateBrandSchema.parse(req.body);
    const exists = await prisma.brand.findFirst({
      where: { id: req.params.id, tenantId: req.tenantId! },
    });
    if (!exists) throw new NotFoundError("Marca");
    const item = await prisma.brand.update({
      where: { id: req.params.id },
      data,
    });
    return res.json(item);
  }),
  remove: asyncHandler(async (req: Request, res: Response) => {
    const exists = await prisma.brand.findFirst({
      where: { id: req.params.id, tenantId: req.tenantId! },
    });
    if (!exists) throw new NotFoundError("Marca");
    await prisma.brand.delete({ where: { id: req.params.id } });
    return res.status(204).send();
  }),
};
