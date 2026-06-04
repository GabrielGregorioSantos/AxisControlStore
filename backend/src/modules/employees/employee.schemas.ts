import { z } from "zod";

export const createEmployeeSchema = z.object({
  name: z.string().min(1),
  document: z.string().optional().nullable(),
  position: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal("")),
  salary: z.coerce.number().nonnegative().optional().nullable(),
  commission: z.coerce.number().min(0).max(100).optional().nullable(),
  hiredAt: z.coerce.date().optional().nullable(),
  active: z.boolean().optional(),
  notes: z.string().optional().nullable(),
  userId: z.string().uuid().optional().nullable(),
});

export const updateEmployeeSchema = createEmployeeSchema.partial();

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
