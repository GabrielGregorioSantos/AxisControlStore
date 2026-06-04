import { z } from "zod";

export const createPayableSchema = z.object({
  supplierId: z.string().uuid().optional().nullable(),
  categoryId: z.string().uuid().optional().nullable(),
  description: z.string().min(1),
  amount: z.coerce.number().positive(),
  dueDate: z.coerce.date(),
  notes: z.string().optional().nullable(),
});

export const updatePayableSchema = createPayableSchema.partial().extend({
  status: z
    .enum(["PENDING", "PARTIAL", "PAID", "OVERDUE", "CANCELED"])
    .optional(),
  paidAt: z.coerce.date().optional().nullable(),
});

export const payPayableSchema = z.object({
  paidAt: z.coerce.date().optional(),
});

export type CreatePayableInput = z.infer<typeof createPayableSchema>;
