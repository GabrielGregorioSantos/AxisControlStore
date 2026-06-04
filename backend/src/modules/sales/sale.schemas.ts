import { z } from "zod";

export const saleItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.coerce.number().positive(),
  unitPrice: z.coerce.number().nonnegative(),
  discount: z.coerce.number().nonnegative().default(0),
});

export const createSaleSchema = z.object({
  customerId: z.string().uuid().optional().nullable(),
  sellerId: z.string().uuid().optional().nullable(),
  saleDate: z.coerce.date().optional(),
  items: z.array(saleItemSchema).min(1, "Adicione ao menos um item"),
  discount: z.coerce.number().nonnegative().default(0),
  paymentMethod: z
    .enum([
      "CASH",
      "PIX",
      "DEBIT_CARD",
      "CREDIT_CARD",
      "BANK_TRANSFER",
      "BANK_SLIP",
      "CHECK",
      "STORE_CREDIT",
      "OTHER",
    ])
    .default("CASH"),
  paymentStatus: z
    .enum(["PENDING", "PARTIAL", "PAID", "OVERDUE", "CANCELED"])
    .default("PAID"),
  installments: z.coerce.number().int().min(1).max(36).default(1),
  notes: z.string().optional().nullable(),
});

export const cancelSaleSchema = z.object({
  reason: z.string().optional(),
});

export type CreateSaleInput = z.infer<typeof createSaleSchema>;
