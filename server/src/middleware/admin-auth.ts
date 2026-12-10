import type { NextFunction, Request, Response } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { isAdminAuthRequired } from "../admin-auth-config.js";
import { env } from "../env.js";

let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;

function getJwks() {
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(env.auth.jwksUrl));
  }
  return jwks;
}

export async function requireAdminAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (!isAdminAuthRequired()) {
    next();
    return;
  }

  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Admin authentication required." });
    return;
  }

  try {
    const authOrigin = new URL(env.auth.baseUrl).origin;
    await jwtVerify(header.slice("Bearer ".length), getJwks(), {
      issuer: authOrigin,
      audience: authOrigin,
    });
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired admin token." });
  }
}
