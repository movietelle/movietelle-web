import { Router } from "express";
import { asyncRoute } from "../async-route.js";
import { expireNewestPublicHoldForTests } from "../booking/checkout-service.js";

export const acceptanceTestRouter = Router();

acceptanceTestRouter.post(
  "/acceptance/expire-newest-hold",
  asyncRoute(async (_req, res) => {
    const result = await expireNewestPublicHoldForTests();
    if (!result.ok) {
      return res.status(404).json({ error: { message: result.message } });
    }
    return res.json({ hold: result.hold });
  }),
);
