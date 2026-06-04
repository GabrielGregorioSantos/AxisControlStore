import { z } from "zod";

export const EXPENSE_KINDS = [
  "FIXED",
  "VARIABLE",
  "OPERATIONAL",
  "SALARY",
  "TAX",
  "INVESTMENT",
  "REVENUE",
  "OTHER",
] as const;

export const createExpenseCategorySchema = z.object({
  name: z.string().min(1),
  kind: z.enum(EXPENSE_KINDS).default("VARIABLE"),
  active: z.boolean().optional(),
});

export const updateExpenseCategorySchema = createExpenseCategorySchema.partial();

export type CreateExpenseCategoryInput = z.infer<typeof createExpenseCategorySchema>;
