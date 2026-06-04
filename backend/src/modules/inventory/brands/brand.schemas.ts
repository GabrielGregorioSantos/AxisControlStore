import { z } from "zod";

export const createBrandSchema = z.object({
  name: z.string().min(1),
  active: z.boolean().optional(),
});

export const updateBrandSchema = createBrandSchema.partial();
