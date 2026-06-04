import { z } from "zod";

export const createSupplierSchema = z.object({
  personType: z.enum(["PF", "PJ"]).default("PJ"),
  companyName: z.string().min(1),
  tradeName: z.string().optional().nullable(),
  responsibleName: z.string().optional().nullable(),
  document: z.string().optional().nullable(),
  stateRegistration: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal("")),
  phone: z.string().optional().nullable(),
  whatsapp: z.string().optional().nullable(),
  zipCode: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  number: z.string().optional().nullable(),
  complement: z.string().optional().nullable(),
  district: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  active: z.boolean().optional(),
});

export const updateSupplierSchema = createSupplierSchema.partial();

export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
export type UpdateSupplierInput = z.infer<typeof updateSupplierSchema>;
