import { z } from "zod";

const decimal = z.coerce.number().nonnegative();

export const createProductSchema = z.object({
  sku: z.string().min(1),
  barcode: z.string().optional().nullable(),
  name: z.string().min(1),
  description: z.string().optional().nullable(),
  categoryId: z.string().uuid().optional().nullable(),
  brandId: z.string().uuid().optional().nullable(),
  costPrice: decimal.default(0),
  salePrice: decimal.default(0),
  profitMargin: z.coerce.number().default(0),
  stockQty: decimal.default(0),
  minStock: decimal.default(0),
  unit: z
    .enum(["UN", "KG", "G", "L", "ML", "M", "CM", "M2", "CX", "PCT"])
    .default("UN"),
  color: z.string().optional().nullable(),
  size: z.string().optional().nullable(),
  variation: z.string().optional().nullable(),
  ncm: z.string().optional().nullable(),
  cfop: z.string().optional().nullable(),
  cest: z.string().optional().nullable(),
  status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
});

export const updateProductSchema = createProductSchema.partial();

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
