import { Router } from "express";
import { asyncRoute } from "../async-route.js";
import { requireAdminAuth } from "../middleware/admin-auth.js";
import {
  realtimeAdminEnabled,
  sealAdminQueueLiveQuery,
} from "../realtime/admin-queues.js";

export const adminRealtimeRouter = Router();
adminRealtimeRouter.use(requireAdminAuth);

function errorMessage(message: string) {
  return { error: { message } };
}

adminRealtimeRouter.post(
  "/admin-queues/seal",
  asyncRoute(async (req, res) => {
    if (!realtimeAdminEnabled()) {
      return res
        .status(503)
        .json(errorMessage("Neon Realtime is not configured on this API."));
    }

    const body =
      req.body && typeof req.body === "object" && !Array.isArray(req.body)
        ? (req.body as { propertyId?: unknown })
        : {};
    const rawPropertyId = body.propertyId;
    const propertyId =
      typeof rawPropertyId === "string" &&
      rawPropertyId.length > 0 &&
      rawPropertyId !== "all"
        ? rawPropertyId
        : undefined;

    const sealed = await sealAdminQueueLiveQuery(propertyId);
    res.json(sealed);
  }),
);
