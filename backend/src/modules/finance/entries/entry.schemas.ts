import { z } from "zod";

export const createEntrySchema = z.object({
  direction: z.enum(["IN", "OUT"]),
  description: z.string().min(1),
  amount: z.coerce.number().positive(),
  date: z.coerce.date().optional(),
  categoryId: z.string().uuid().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const updateEntrySchema = createEntrySchema.partial();
export type CreateEntryInput = z.infer<typeof createEntrySchema>;
