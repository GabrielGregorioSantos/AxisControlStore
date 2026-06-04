import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "../../shared/errors/AppError";
import { CreateSaleInput } from "./sale.schemas";

async function nextSaleNumber(
  tx: Prisma.TransactionClient,
  tenantId: string
): Promise<number> {
  const last = await tx.sale.findFirst({
    where: { tenantId },
    orderBy: { saleNumber: "desc" },
    select: { saleNumber: true },
  });
  return (last?.saleNumber ?? 0) + 1;
}

export const saleService = {
  async list(
    tenantId: string,
    opts: {
      q?: string;
      customerId?: string;
      sellerId?: string;
      status?: string;
      paymentStatus?: string;
      from?: Date;
      to?: Date;
      skip: number;
      take: number;
    }
  ) {
    const where: Prisma.SaleWhereInput = {
      tenantId,
      ...(opts.customerId ? { customerId: opts.customerId } : {}),
      ...(opts.sellerId ? { sellerId: opts.sellerId } : {}),
      ...(opts.status ? { status: opts.status as Prisma.EnumSaleStatusFilter } : {}),
      ...(opts.paymentStatus
        ? { paymentStatus: opts.paymentStatus as Prisma.EnumPaymentStatusFilter }
        : {}),
      ...(opts.from || opts.to
        ? {
            saleDate: {
              ...(opts.from ? { gte: opts.from } : {}),
              ...(opts.to ? { lte: opts.to } : {}),
            },
          }
        : {}),
      ...(opts.q
        ? {
            OR: [
              { notes: { contains: opts.q, mode: "insensitive" } },
              { customer: { name: { contains: opts.q, mode: "insensitive" } } },
            ],
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      prisma.sale.findMany({
        where,
        include: {
          customer: { select: { id: true, name: true } },
          seller: { select: { id: true, name: true } },
          items: {
            include: {
              product: { select: { id: true, name: true, sku: true, unit: true } },
            },
          },
        },
        orderBy: { saleDate: "desc" },
        skip: opts.skip,
        take: opts.take,
      }),
      prisma.sale.count({ where }),
    ]);

    return { data, total };
  },

  async getById(tenantId: string, id: string) {
    const sale = await prisma.sale.findFirst({
      where: { id, tenantId },
      include: {
        customer: true,
        seller: { select: { id: true, name: true, email: true } },
        items: {
          include: {
            product: {
              select: { id: true, name: true, sku: true, unit: true },
            },
          },
        },
        receivables: true,
      },
    });
    if (!sale) throw new NotFoundError("Venda");
    return sale;
  },

  async create(tenantId: string, sellerId: string, input: CreateSaleInput) {
    if (!input.items.length) {
      throw new ValidationError("Adicione ao menos um item");
    }

    return prisma.$transaction(async (tx) => {
      // Carrega todos os produtos de uma vez e valida estoque
      const productIds = input.items.map((i) => i.productId);
      const products = await tx.product.findMany({
        where: { tenantId, id: { in: productIds } },
      });
      const productMap = new Map(products.map((p) => [p.id, p]));

      for (const item of input.items) {
        const p = productMap.get(item.productId);
        if (!p) throw new NotFoundError(`Produto ${item.productId}`);
        const currentStock = Number(p.stockQty);
        if (currentStock < item.quantity) {
          throw new ValidationError(
            `Estoque insuficiente para "${p.name}". Disponível: ${currentStock}, solicitado: ${item.quantity}`
          );
        }
      }

      // Calcula totais
      let subtotal = 0;
      let costTotal = 0;
      const computedItems = input.items.map((item) => {
        const p = productMap.get(item.productId)!;
        const lineGross = item.quantity * item.unitPrice;
        const lineNet = Math.max(0, lineGross - (item.discount || 0));
        const lineCost = Number(p.costPrice) * item.quantity;
        const lineProfit = lineNet - lineCost;
        subtotal += lineGross;
        costTotal += lineCost;
        return {
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          unitCost: Number(p.costPrice),
          discount: item.discount || 0,
          total: lineNet,
          profit: lineProfit,
        };
      });

      const total = Math.max(0, subtotal - (input.discount || 0));
      const profit = total - costTotal;

      const saleNumber = await nextSaleNumber(tx, tenantId);

      const sale = await tx.sale.create({
        data: {
          tenantId,
          saleNumber,
          customerId: input.customerId ?? null,
          sellerId: input.sellerId ?? sellerId,
          saleDate: input.saleDate ?? new Date(),
          status: "CONFIRMED",
          subtotal,
          discount: input.discount || 0,
          total,
          profit,
          paymentMethod: input.paymentMethod,
          paymentStatus: input.paymentStatus,
          installments: input.installments,
          notes: input.notes,
          items: { create: computedItems },
        },
        include: {
          items: true,
          customer: true,
          seller: { select: { id: true, name: true } },
        },
      });

      // Baixa estoque + cria movimentações OUT
      for (const item of input.items) {
        const p = productMap.get(item.productId)!;
        const newQty = Number(p.stockQty) - item.quantity;
        await tx.product.update({
          where: { id: item.productId },
          data: { stockQty: newQty },
        });
        await tx.stockMovement.create({
          data: {
            tenantId,
            productId: item.productId,
            userId: sellerId,
            saleId: sale.id,
            type: "OUT",
            quantity: -item.quantity,
            reason: `Venda #${saleNumber}`,
          },
        });
      }

      // Cria recebíveis (parcelamento)
      if (input.paymentStatus !== "PAID" && input.paymentStatus !== "CANCELED") {
        const installmentAmount = Number((total / input.installments).toFixed(2));
        const now = sale.saleDate;
        for (let i = 1; i <= input.installments; i++) {
          const due = new Date(now);
          due.setMonth(due.getMonth() + (i - 1));
          await tx.receivable.create({
            data: {
              tenantId,
              customerId: input.customerId ?? null,
              saleId: sale.id,
              description: `Venda #${saleNumber} — parcela ${i}/${input.installments}`,
              amount: installmentAmount,
              dueDate: due,
              status: "PENDING",
              installmentNumber: i,
            },
          });
        }
      }

      // Financial entry (entrada) se paga
      if (input.paymentStatus === "PAID") {
        await tx.financialEntry.create({
          data: {
            tenantId,
            direction: "IN",
            description: `Venda #${saleNumber}`,
            amount: total,
            date: sale.saleDate,
          },
        });
      }

      return sale;
    });
  },

  async cancel(tenantId: string, id: string, reason?: string) {
    const sale = await prisma.sale.findFirst({
      where: { id, tenantId },
      include: { items: true },
    });
    if (!sale) throw new NotFoundError("Venda");
    if (sale.status === "CANCELED") {
      throw new ConflictError("Venda já está cancelada");
    }

    return prisma.$transaction(async (tx) => {
      // Devolve estoque
      for (const item of sale.items) {
        const p = await tx.product.findUnique({ where: { id: item.productId } });
        if (!p) continue;
        await tx.product.update({
          where: { id: item.productId },
          data: { stockQty: Number(p.stockQty) + Number(item.quantity) },
        });
        await tx.stockMovement.create({
          data: {
            tenantId,
            productId: item.productId,
            saleId: sale.id,
            type: "RETURN_IN",
            quantity: Number(item.quantity),
            reason: `Cancelamento venda #${sale.saleNumber}${reason ? ` — ${reason}` : ""}`,
          },
        });
      }

      // Cancela recebíveis pendentes
      await tx.receivable.updateMany({
        where: { saleId: sale.id, status: "PENDING" },
        data: { status: "CANCELED" },
      });

      return tx.sale.update({
        where: { id },
        data: {
          status: "CANCELED",
          paymentStatus: "CANCELED",
          notes: reason
            ? `${sale.notes ?? ""}\n[CANCELADA] ${reason}`.trim()
            : sale.notes,
        },
      });
    });
  },

  async summary(tenantId: string, opts: { from?: Date; to?: Date }) {
    const where: Prisma.SaleWhereInput = {
      tenantId,
      status: { not: "CANCELED" },
      ...(opts.from || opts.to
        ? {
            saleDate: {
              ...(opts.from ? { gte: opts.from } : {}),
              ...(opts.to ? { lte: opts.to } : {}),
            },
          }
        : {}),
    };

    const [agg, count, topProducts] = await Promise.all([
      prisma.sale.aggregate({
        where,
        _sum: { total: true, profit: true, discount: true },
      }),
      prisma.sale.count({ where }),
      prisma.saleItem.groupBy({
        by: ["productId"],
        where: { sale: where },
        _sum: { quantity: true, total: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 5,
      }),
    ]);

    const productIds = topProducts.map((t) => t.productId);
    const productsMeta = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, sku: true },
    });
    const metaMap = new Map(productsMeta.map((p) => [p.id, p]));

    return {
      salesCount: count,
      revenue: Number(agg._sum.total ?? 0),
      profit: Number(agg._sum.profit ?? 0),
      discount: Number(agg._sum.discount ?? 0),
      topProducts: topProducts.map((t) => ({
        productId: t.productId,
        product: metaMap.get(t.productId),
        quantity: Number(t._sum.quantity ?? 0),
        total: Number(t._sum.total ?? 0),
      })),
    };
  },
};
