import { Router } from "express";
import { asyncRoute } from "../async-route.js";
import { pool } from "../db.js";

export const acceptanceTestHooksRouter = Router();

acceptanceTestHooksRouter.use((_req, res, next) => {
  if (process.env.ACCEPTANCE_TEST_HOOKS !== "true") {
    return res.status(404).json({ error: "Not found." });
  }
  return next();
});

acceptanceTestHooksRouter.post(
  "/expire-newest-hold",
  asyncRoute(async (_req, res) => {
    const expiredAt = new Date(Date.now() - 60_000).toISOString();
    const result = await pool.query<{
      id: string;
      payload: Record<string, unknown>;
    }>(
      `SELECT id, payload FROM booking_holds
       WHERE payload->>'status' = 'active'
       ORDER BY (payload->>'createdAt') DESC NULLS LAST
       LIMIT 1`,
    );
    const row = result.rows[0];
    if (!row) {
      return res.status(404).json({ error: "No active hold found." });
    }
    const payload = {
      ...row.payload,
      expiresAt: expiredAt,
      status: "active",
    };
    await pool.query(
      `UPDATE booking_holds SET payload = $2::jsonb WHERE id = $1`,
      [row.id, JSON.stringify(payload)],
    );
    return res.json({ id: row.id, expiresAt: expiredAt });
  }),
);
