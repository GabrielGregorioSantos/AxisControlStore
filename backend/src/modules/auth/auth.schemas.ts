import { z } from "zod";

export const registerSchema = z.object({
  company: z.object({
    name: z.string().min(2, "Nome da empresa obrigatório"),
    legalName: z.string().optional(),
    cnpj: z.string().optional(),
    email: z.string().email(),
    phone: z.string().optional(),
  }),
  user: z.object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(6, "Senha mínima de 6 caracteres"),
  }),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
