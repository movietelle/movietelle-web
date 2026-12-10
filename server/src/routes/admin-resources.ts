import { Router } from "express";
import { asyncRoute } from "../async-route.js";
import { pool } from "../db.js";
import { requireAdminAuth } from "../middleware/admin-auth.js";
import { buildAppSnapshot } from "../snapshot/build-app-snapshot.js";

export const adminResourcesRouter = Router();
adminResourcesRouter.use(requireAdminAuth);

function errorMessage(message: string) {
  return { error: { message } };
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function balanceForPayment(
  total: number,
  status: string,
  amount: number,
): number {
  if (status === "refunded") {
    return total;
  }
  if (status === "paid" || status === "partial") {
    return Math.max(0, total - amount);
  }
  return total;
}

adminResourcesRouter.put(
  "/guests/:id",
  asyncRoute(async (req, res) => {
    const id = String(req.params.id ?? "");
    const guest = asRecord(req.body);
    if (guest.id && guest.id !== id) {
      return res.status(400).json(errorMessage("Guest id mismatch."));
    }
    const payload = { ...guest, id };
    try {
      await pool.query(
        `INSERT INTO guests (id, payload) VALUES ($1, $2::jsonb)
       ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload`,
        [id, JSON.stringify(payload)],
      );
      return res.json({ guest: payload });
    } catch (err) {
      console.error("guest upsert failed", err);
      return res.status(500).json(errorMessage("Unable to save guest."));
    }
  }),
);

adminResourcesRouter.put(
  "/properties/:id",
  asyncRoute(async (req, res) => {
    const id = String(req.params.id ?? "");
    const property = asRecord(req.body);
    if (property.id && property.id !== id) {
      return res.status(400).json(errorMessage("Property id mismatch."));
    }
    const payload = { ...property, id };
    try {
      await pool.query(
        `INSERT INTO properties (id, payload) VALUES ($1, $2::jsonb)
       ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload`,
        [id, JSON.stringify(payload)],
      );
      return res.json({ property: payload });
    } catch (err) {
      console.error("property upsert failed", err);
      return res.status(500).json(errorMessage("Unable to save property."));
    }
  }),
);

adminResourcesRouter.put(
  "/rooms/:id",
  asyncRoute(async (req, res) => {
    const id = String(req.params.id ?? "");
    const room = asRecord(req.body);
    if (room.id && room.id !== id) {
      return res.status(400).json(errorMessage("Room id mismatch."));
    }
    const propertyId = room.propertyId;
    if (typeof propertyId !== "string" || !propertyId) {
      return res.status(400).json(errorMessage("Room requires propertyId."));
    }
    const payload = { ...room, id };
    try {
      await pool.query(
        `INSERT INTO rooms (id, property_id, payload) VALUES ($1, $2, $3::jsonb)
       ON CONFLICT (id) DO UPDATE SET
         property_id = EXCLUDED.property_id,
         payload = EXCLUDED.payload`,
        [id, propertyId, JSON.stringify(payload)],
      );
      return res.json({ room: payload });
    } catch (err) {
      console.error("room upsert failed", err);
      return res.status(500).json(errorMessage("Unable to save room."));
    }
  }),
);

adminResourcesRouter.patch(
  "/payments/:id",
  asyncRoute(async (req, res) => {
    const id = String(req.params.id ?? "");
    const patch = asRecord(req.body);
    try {
      const data = await buildAppSnapshot();
      const current = data.payments.find((item) => asRecord(item).id === id) as
        | Record<string, unknown>
        | undefined;
      if (!current) {
        return res.status(404).json(errorMessage("Payment not found."));
      }
      const payment: Record<string, unknown> = {
        ...asRecord(current),
        ...patch,
        id,
      };
      const reservationId = payment.reservationId;
      let reservation: Record<string, unknown> | null = null;
      if (typeof reservationId === "string") {
        const found = data.reservations.find(
          (item) => asRecord(item).id === reservationId,
        );
        if (found) {
          const total = Number(asRecord(found).totalAmount ?? 0);
          reservation = {
            ...asRecord(found),
            paymentStatus: payment.status,
            balance: balanceForPayment(
              total,
              String(payment.status ?? "pending"),
              Number(payment.amount ?? 0),
            ),
          };
        }
      }

      await pool.query("BEGIN");
      try {
        await pool.query(
          `INSERT INTO payments (id, reservation_id, payload) VALUES ($1, $2, $3::jsonb)
         ON CONFLICT (id) DO UPDATE SET
           reservation_id = EXCLUDED.reservation_id,
           payload = EXCLUDED.payload`,
          [
            id,
            typeof reservationId === "string" ? reservationId : null,
            JSON.stringify(payment),
          ],
        );
        if (reservation) {
          await pool.query(
            `UPDATE reservations SET payload = $1::jsonb WHERE id = $2`,
            [JSON.stringify(reservation), reservation.id],
          );
        }
        await pool.query("COMMIT");
      } catch (inner) {
        await pool.query("ROLLBACK");
        throw inner;
      }
      return res.json({ payment, reservation });
    } catch (err) {
      console.error("payment update failed", err);
      return res.status(500).json(errorMessage("Unable to update payment."));
    }
  }),
);

adminResourcesRouter.patch(
  "/tasks/:id",
  asyncRoute(async (req, res) => {
    const id = String(req.params.id ?? "");
    const patch = asRecord(req.body);
    try {
      const data = await buildAppSnapshot();
      const current = data.tasks.find((item) => asRecord(item).id === id);
      if (!current) {
        return res.status(404).json(errorMessage("Task not found."));
      }
      const task = { ...asRecord(current), ...patch, id };
      await pool.query(
        `INSERT INTO staff_tasks (id, payload) VALUES ($1, $2::jsonb)
       ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload`,
        [id, JSON.stringify(task)],
      );
      return res.json({ task });
    } catch (err) {
      console.error("task update failed", err);
      return res.status(500).json(errorMessage("Unable to update task."));
    }
  }),
);

adminResourcesRouter.patch(
  "/settings",
  asyncRoute(async (req, res) => {
    const patch = asRecord(req.body);
    try {
      const data = await buildAppSnapshot();
      const settings = { ...asRecord(data.settings), ...patch };
      await pool.query(
        `INSERT INTO app_settings (id, payload) VALUES ('workspace', $1::jsonb)
       ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload`,
        [JSON.stringify(settings)],
      );
      return res.json({ settings });
    } catch (err) {
      console.error("settings update failed", err);
      return res.status(500).json(errorMessage("Unable to save settings."));
    }
  }),
);

adminResourcesRouter.patch(
  "/reservations/:id",
  asyncRoute(async (req, res) => {
    const id = String(req.params.id ?? "");
    const patch = asRecord(req.body);
    try {
      const row = await pool.query<{
        payload: Record<string, unknown>;
        booking_status: string;
        operational_status: string;
      }>(
        `SELECT payload, booking_status, operational_status FROM reservations WHERE id = $1`,
        [id],
      );
      if (!row.rows[0]) {
        return res.status(404).json(errorMessage("Reservation not found."));
      }
      const current = {
        ...row.rows[0].payload,
        id,
        bookingStatus:
          row.rows[0].payload.bookingStatus ?? row.rows[0].booking_status,
        operationalStatus:
          row.rows[0].payload.operationalStatus ??
          row.rows[0].operational_status,
      };
      const reservation: Record<string, unknown> = {
        ...asRecord(current),
        ...patch,
        id,
      };
      const bookingStatus = String(
        reservation.bookingStatus ?? row.rows[0].booking_status,
      );
      const operationalStatus = String(
        reservation.operationalStatus ?? row.rows[0].operational_status,
      );
      await pool.query(
        `UPDATE reservations
       SET booking_status = $1, operational_status = $2, payload = $3::jsonb
       WHERE id = $4`,
        [bookingStatus, operationalStatus, JSON.stringify(reservation), id],
      );
      return res.json({ reservation });
    } catch (err) {
      console.error("reservation update failed", err);
      return res
        .status(500)
        .json(errorMessage("Unable to update reservation."));
    }
  }),
);
