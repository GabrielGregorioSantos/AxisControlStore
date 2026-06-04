import { Request, Response } from "express";
import { asyncHandler } from "../../../shared/utils/asyncHandler";
import {
  buildPaginatedResponse,
  parsePagination,
} from "../../../shared/utils/pagination";
import { productService } from "./product.service";
import {
  createProductSchema,
  updateProductSchema,
} from "./product.schemas";

export const productController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const { page, pageSize, skip, take } = parsePagination(req.query);
    const { data, total } = await productService.list(req.tenantId!, {
      q: (req.query.q as string) || undefined,
      categoryId: (req.query.categoryId as string) || undefined,
      brandId: (req.query.brandId as string) || undefined,
      status: (req.query.status as "ACTIVE" | "INACTIVE") || undefined,
      lowStockOnly: req.query.lowStock === "true",
      page,
      take,
      skip,
    });
    return res.json(buildPaginatedResponse(data, total, page, pageSize));
  }),

  get: asyncHandler(async (req: Request, res: Response) => {
    const product = await productService.getById(req.tenantId!, req.params.id);
    return res.json(product);
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const data = createProductSchema.parse(req.body);
    const product = await productService.create(req.tenantId!, data);
    return res.status(201).json(product);
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const data = updateProductSchema.parse(req.body);
    const product = await productService.update(
      req.tenantId!,
      req.params.id,
      data
    );
    return res.json(product);
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await productService.remove(req.tenantId!, req.params.id);
    return res.status(204).send();
  }),

  uploadImages: asyncHandler(async (req: Request, res: Response) => {
    const files = (req.files as Express.Multer.File[]) ?? [];
    if (files.length === 0) return res.status(400).json({ message: "Nenhum arquivo" });
    const images = await productService.addImages(
      req.tenantId!,
      req.params.id,
      files
    );
    return res.status(201).json(images);
  }),

  removeImage: asyncHandler(async (req: Request, res: Response) => {
    await productService.removeImage(
      req.tenantId!,
      req.params.id,
      req.params.imageId
    );
    return res.status(204).send();
  }),

  lowStock: asyncHandler(async (req: Request, res: Response) => {
    const products = await productService.lowStock(req.tenantId!);
    return res.json({ data: products });
  }),

  summary: asyncHandler(async (req: Request, res: Response) => {
    const data = await productService.summary(req.tenantId!);
    return res.json(data);
  }),
};
