import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../../config/env";

export type JwtPayload = {
  sub: string;       // user id
  tenantId: string;
  role: string;
  email: string;
};

export function signJwt(payload: JwtPayload): string {
  const opts: SignOptions = { expiresIn: env.jwt.expiresIn as SignOptions["expiresIn"] };
  return jwt.sign(payload, env.jwt.secret, opts);
}

export function verifyJwt(token: string): JwtPayload {
  return jwt.verify(token, env.jwt.secret) as JwtPayload;
}
