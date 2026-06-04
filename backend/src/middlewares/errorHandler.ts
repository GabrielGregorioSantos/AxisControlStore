import { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { AppError } from "../shared/errors/AppError";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  // Zod
  if (err instanceof ZodError) {
    return res.status(422).json({
      error: "VALIDATION_ERROR",
      message: "Dados inválidos",
      details: err.flatten(),
    });
  }

  // App custom
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.code ?? "APP_ERROR",
      message: err.message,
      details: err.details,
    });
  }

  // Prisma known
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return res.status(409).json({
        error: "CONFLICT",
        message: "Registro duplicado",
        details: err.meta,
      });
    }
    if (err.code === "P2025") {
      return res.status(404).json({
        error: "NOT_FOUND",
        message: "Registro não encontrado",
      });
    }
  }

  // eslint-disable-next-line no-console
  console.error("[error]", err);
  return res.status(500).json({
    error: "INTERNAL_ERROR",
    message: "Erro interno do servidor",
  });
};
