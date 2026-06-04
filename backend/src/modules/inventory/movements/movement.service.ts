import { MovementType, Prisma } from "@prisma/client";
import { prisma } from "../../../config/prisma";
import { NotFoundError, ValidationError } from "../../../shared/errors/AppError";
import { CreateMovementInput } from "./movement.schemas";

function signedQty(type: MovementType, qty: number) {
  switch (type) {
    case "IN":
    case "RETURN_IN":
      return Math.abs(qty);
    case "OUT":
    case "RETURN_OUT":
      return -Math.abs(qty);
    case "ADJUSTMENT":
      return qty; // pode ser + ou -
    case "TRANSFER":
      return -Math.abs(qty);
    default:
      return qty;
  }
}

export const movementService = {
  async list(
    tenantId: string,
    opts: {
      productId?: string;
      type?: MovementType;
      from?: Date;
      to?: Date;
      skip: number;
      take: number;
    }
  ) {
    const where: Prisma.StockMovementWhereInput = {
      tenantId,
      ...(opts.productId ? { productId: opts.productId } : {}),
      ...(opts.type ? { type: opts.type } : {}),
      ...(opts.from || opts.to
        ? {
            createdAt: {
              ...(opts.from ? { gte: opts.from } : {}),
              ...(opts.to ? { lte: opts.to } : {}),
            },
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      prisma.stockMovement.findMany({
        where,
        include: {
          product: { select: { id: true, name: true, sku: true, unit: true } },
          user: { select: { id: true, name: true } },
          supplier: { select: { id: true, companyName: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: opts.skip,
        take: opts.take,
      }),
      prisma.stockMovement.count({ where }),
    ]);
    return { data, total };
  },

  async create(
    tenantId: string,
    userId: string,
    input: CreateMovementInput
  ) {
    const product = await prisma.product.findFirst({
      where: { id: input.productId, tenantId },
    });
    if (!product) throw new NotFoundError("Produto");

    const delta = signedQty(input.type, input.quantity);
    const newQty = Number(product.stockQty) + delta;
    if (newQty < 0) {
      throw new ValidationError(
        `Estoque insuficiente. Atual: ${product.stockQty}, solicitado: ${input.quantity}`
      );
    }

    return prisma.$transaction(async (tx) => {
      const mov = await tx.stockMovement.create({
        data: {
          tenantId,
          productId: input.productId,
          userId,
          supplierId: input.supplierId ?? null,
          type: input.type,
          quantity: delta,
          unitCost: input.unitCost,
          reason: input.reason,
          notes: input.notes,
        },
      });

      await tx.product.update({
        where: { id: input.productId },
        data: { stockQty: newQty },
      });

      // Se entrada com custo: opcionalmente atualiza custo do produto
      if (input.type === "IN" && input.unitCost && input.unitCost > 0) {
        await tx.product.update({
          where: { id: input.productId },
          data: { costPrice: input.unitCost },
        });
      }

      return mov;
    });
  },
};
