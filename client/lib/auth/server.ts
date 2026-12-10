import { createNeonAuth } from "@neon/auth/next/server";
import { isNeonAuthConfigured } from "./config";

let authInstance: ReturnType<typeof createNeonAuth> | null = null;

export function getNeonAuth() {
  if (!isNeonAuthConfigured()) {
    return null;
  }
  if (!authInstance) {
    authInstance = createNeonAuth({
      baseUrl: process.env.NEON_AUTH_BASE_URL!,
      cookies: {
        secret: process.env.NEON_AUTH_COOKIE_SECRET!,
      },
    });
  }
  return authInstance;
}
