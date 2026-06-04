import { Prisma } from "@prisma/client";
import { prisma } from "../../../config/prisma";
import {
  ConflictError,
  NotFoundError,
} from "../../../shared/errors/AppError";
import {
  CreateProductInput,
  UpdateProductInput,
} from "./product.schemas";

function calcProfit(costPrice: number, salePrice: number) {
  return salePrice - costPrice;
}

function calcMargin(costPrice: number, salePrice: number) {
  if (!salePrice) return 0;
  return ((salePrice - costPrice) / salePrice) * 100;
}

export const productService = {
  async list(
    tenantId: string,
    opts: {
      q?: string;
      categoryId?: string;
      brandId?: string;
      status?: "ACTIVE" | "INACTIVE";
      lowStockOnly?: boolean;
      page: number;
      take: number;
      skip: number;
    }
  ) {
    const where: Prisma.ProductWhereInput = {
      tenantId,
      ...(opts.q
        ? {
            OR: [
              { name: { contains: opts.q, mode: "insensitive" } },
              { sku: { contains: opts.q, mode: "insensitive" } },
              { barcode: { contains: opts.q, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(opts.categoryId ? { categoryId: opts.categoryId } : {}),
      ...(opts.brandId ? { brandId: opts.brandId } : {}),
      ...(opts.status ? { status: opts.status } : {}),
    };

    const [data, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          category: true,
          brand: true,
          images: { where: { isPrimary: true }, take: 1 },
        },
        orderBy: { name: "asc" },
        skip: opts.skip,
        take: opts.take,
      }),
      prisma.product.count({ where }),
    ]);

    const filtered = opts.lowStockOnly
      ? data.filter((p) => Number(p.stockQty) <= Number(p.minStock))
      : data;

    return { data: filtered, total };
  },

  async getById(tenantId: string, id: string) {
    const product = await prisma.product.findFirst({
      where: { id, tenantId },
      include: { category: true, brand: true, images: true },
    });
    if (!product) throw new NotFoundError("Produto");
    return product;
  },

  async create(tenantId: string, input: CreateProductInput) {
    const duplicate = await prisma.product.findFirst({
      where: { tenantId, sku: input.sku },
    });
    if (duplicate) throw new ConflictError("SKU já cadastrado");

    const profit = calcProfit(input.costPrice ?? 0, input.salePrice ?? 0);
    const margin =
      input.profitMargin && input.profitMargin > 0
        ? input.profitMargin
        : calcMargin(input.costPrice ?? 0, input.salePrice ?? 0);

    return prisma.product.create({
      data: {
        ...input,
        tenantId,
        profitMargin: margin,
        estimatedProfit: profit,
      },
      include: { category: true, brand: true, images: true },
    });
  },

  async update(tenantId: string, id: string, input: UpdateProductInput) {
    const exists = await prisma.product.findFirst({
      where: { id, tenantId },
    });
    if (!exists) throw new NotFoundError("Produto");

    if (input.sku && input.sku !== exists.sku) {
      const dup = await prisma.product.findFirst({
        where: { tenantId, sku: input.sku, NOT: { id } },
      });
      if (dup) throw new ConflictError("SKU já cadastrado");
    }

    const cost = input.costPrice ?? Number(exists.costPrice);
    const sale = input.salePrice ?? Number(exists.salePrice);
    const margin =
      input.profitMargin !== undefined
        ? input.profitMargin
        : calcMargin(cost, sale);
    const profit = calcProfit(cost, sale);

    return prisma.product.update({
      where: { id },
      data: {
        ...input,
        profitMargin: margin,
        estimatedProfit: profit,
      },
      include: { category: true, brand: true, images: true },
    });
  },

  async remove(tenantId: string, id: string) {
    const exists = await prisma.product.findFirst({
      where: { id, tenantId },
    });
    if (!exists) throw new NotFoundError("Produto");
    await prisma.product.delete({ where: { id } });
  },

  async addImages(
    tenantId: string,
    productId: string,
    files: { filename: string }[]
  ) {
    const product = await prisma.product.findFirst({
      where: { id: productId, tenantId },
      include: { images: true },
    });
    if (!product) throw new NotFoundError("Produto");

    const hasPrimary = product.images.some((i) => i.isPrimary);

    const created = await Promise.all(
      files.map((f, idx) =>
        prisma.productImage.create({
          data: {
            productId,
            url: `/uploads/${f.filename}`,
            isPrimary: !hasPrimary && idx === 0,
          },
        })
      )
    );
    return created;
  },

  async removeImage(tenantId: string, productId: string, imageId: string) {
    const product = await prisma.product.findFirst({
      where: { id: productId, tenantId },
    });
    if (!product) throw new NotFoundError("Produto");

    await prisma.productImage.delete({ where: { id: imageId } });
  },

  async lowStock(tenantId: string) {
    const products = await prisma.product.findMany({
      where: { tenantId, status: "ACTIVE" },
      include: { category: true, brand: true },
      orderBy: { name: "asc" },
    });
    return products.filter(
      (p) => Number(p.stockQty) <= Number(p.minStock)
    );
  },

  async summary(tenantId: string) {
    const [total, active, lowStockList, valueAgg] = await Promise.all([
      prisma.product.count({ where: { tenantId } }),
      prisma.product.count({
        where: { tenantId, status: "ACTIVE" },
      }),
      prisma.product.findMany({
        where: { tenantId, status: "ACTIVE" },
        select: { stockQty: true, minStock: true },
      }),
      prisma.product.aggregate({
        where: { tenantId, status: "ACTIVE" },
        _sum: { stockQty: true },
      }),
    ]);

    const lowStock = lowStockList.filter(
      (p) => Number(p.stockQty) <= Number(p.minStock)
    ).length;

    return {
      totalProducts: total,
      activeProducts: active,
      lowStockProducts: lowStock,
      totalStockUnits: Number(valueAgg._sum.stockQty ?? 0),
    };
  },
};
