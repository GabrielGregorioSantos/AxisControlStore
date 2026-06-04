import "dotenv/config";

function required(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 3333),
  databaseUrl: required("DATABASE_URL"),
  jwt: {
    secret: required("JWT_SECRET", "dev-secret"),
    expiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
  },
  cors: {
    origin: process.env.CORS_ORIGIN ?? "*",
  },
  upload: {
    dir: process.env.UPLOAD_DIR ?? "uploads",
    maxSizeMb: Number(process.env.UPLOAD_MAX_SIZE_MB ?? 5),
  },
};
