import { z } from "zod";

export const ROLES = [
  "OWNER",
  "ADMIN",
  "MANAGER",
  "SELLER",
  "STOCK",
  "FINANCE",
  "VIEWER",
] as const;

export const createUserSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(ROLES).default("VIEWER"),
  active: z.boolean().optional(),
});

export const updateUserSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  role: z.enum(ROLES).optional(),
  active: z.boolean().optional(),
});

export const changePasswordSchema = z.object({
  password: z.string().min(6),
});
