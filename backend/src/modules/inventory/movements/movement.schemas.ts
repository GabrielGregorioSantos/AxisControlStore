import { z } from "zod";

export const createMovementSchema = z.object({
  productId: z.string().uuid(),
  type: z.enum(["IN", "OUT", "ADJUSTMENT", "RETURN_IN", "RETURN_OUT", "TRANSFER"]),
  quantity: z.coerce.number(),
  unitCost: z.coerce.number().optional(),
  supplierId: z.string().uuid().optional().nullable(),
  reason: z.string().optional(),
  notes: z.string().optional(),
});

export type CreateMovementInput = z.infer<typeof createMovementSchema>;
