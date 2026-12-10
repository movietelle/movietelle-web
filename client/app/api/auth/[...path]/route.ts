import { getNeonAuth } from "@/lib/auth/server";

function notConfigured() {
  return Response.json(
    { error: "Neon Auth is not configured." },
    { status: 503 },
  );
}

const auth = getNeonAuth();
const handlers = auth?.handler();

export const GET = handlers?.GET ?? notConfigured;
export const POST = handlers?.POST ?? notConfigured;
export const PUT = handlers?.PUT ?? notConfigured;
export const DELETE = handlers?.DELETE ?? notConfigured;
export const PATCH = handlers?.PATCH ?? notConfigured;
