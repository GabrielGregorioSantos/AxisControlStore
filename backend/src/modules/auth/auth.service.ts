import bcrypt from "bcryptjs";
import { prisma } from "../../config/prisma";
import { signJwt } from "../../shared/utils/jwt";
import {
  ConflictError,
  UnauthorizedError,
} from "../../shared/errors/AppError";
import { LoginInput, RegisterInput } from "./auth.schemas";

export const authService = {
  async register(input: RegisterInput) {
    const existing = await prisma.user.findFirst({
      where: { email: input.user.email },
    });
    if (existing) throw new ConflictError("E-mail já cadastrado");

    if (input.company.cnpj) {
      const cnpjExists = await prisma.tenant.findUnique({
        where: { cnpj: input.company.cnpj },
      });
      if (cnpjExists) throw new ConflictError("CNPJ já cadastrado");
    }

    const hashed = await bcrypt.hash(input.user.password, 10);

    const tenant = await prisma.tenant.create({
      data: {
        name: input.company.name,
        legalName: input.company.legalName,
        cnpj: input.company.cnpj,
        email: input.company.email,
        phone: input.company.phone,
        users: {
          create: {
            name: input.user.name,
            email: input.user.email,
            password: hashed,
            role: "OWNER",
          },
        },
      },
      include: { users: true },
    });

    const user = tenant.users[0];
    const token = signJwt({
      sub: user.id,
      tenantId: tenant.id,
      role: user.role,
      email: user.email,
    });

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      tenant: {
        id: tenant.id,
        name: tenant.name,
      },
    };
  },

  async login(input: LoginInput) {
    const user = await prisma.user.findFirst({
      where: { email: input.email, active: true },
      include: { tenant: true },
    });
    if (!user) throw new UnauthorizedError("Credenciais inválidas");

    const ok = await bcrypt.compare(input.password, user.password);
    if (!ok) throw new UnauthorizedError("Credenciais inválidas");
    if (!user.tenant.active) throw new UnauthorizedError("Empresa inativa");

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });

    const token = signJwt({
      sub: user.id,
      tenantId: user.tenantId,
      role: user.role,
      email: user.email,
    });

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      tenant: {
        id: user.tenant.id,
        name: user.tenant.name,
      },
    };
  },

  async me(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { tenant: true },
    });
    if (!user) throw new UnauthorizedError();
    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      tenant: {
        id: user.tenant.id,
        name: user.tenant.name,
      },
    };
  },
};
