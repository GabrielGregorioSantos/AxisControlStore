import { z } from "zod";

export const createReceivableSchema = z.object({
  customerId: z.string().uuid().optional().nullable(),
  saleId: z.string().uuid().optional().nullable(),
  description: z.string().min(1),
  amount: z.coerce.number().positive(),
  dueDate: z.coerce.date(),
  installmentNumber: z.coerce.number().int().min(1).default(1),
  notes: z.string().optional().nullable(),
});

export const updateReceivableSchema = createReceivableSchema.partial().extend({
  status: z
    .enum(["PENDING", "PARTIAL", "PAID", "OVERDUE", "CANCELED"])
    .optional(),
  paidAt: z.coerce.date().optional().nullable(),
});

export const receiveSchema = z.object({
  paidAt: z.coerce.date().optional(),
});
