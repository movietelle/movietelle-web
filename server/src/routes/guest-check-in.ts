import { Router } from "express";
import { pool } from "../db.js";

export type BookingErrorCode = "not_found" | "expired" | "invalid";

function bookingError(code: BookingErrorCode, message: string) {
  return { error: { code, message } };
}

const messages: Record<BookingErrorCode, string> = {
  not_found:
    "We could not find a booking with those details. Check the reference and email, or contact the property.",
  expired:
    "This check-in link has expired. Ask the property to issue a fresh link.",
  invalid:
    "This link is not valid. Use the link in your booking confirmation email.",
};

export const guestCheckInRouter = Router();

guestCheckInRouter.get("/check-in/:token", async (req, res) => {
  const token = String(req.params.token ?? "")
    .trim()
    .toLowerCase();
  if (!token) {
    return res.status(400).json(bookingError("invalid", messages.invalid));
  }

  try {
    const result = await pool.query<{
      reservation_payload: unknown;
      guest_payload: unknown;
      property_payload: unknown;
      room_payload: unknown;
      booking_status: string;
      operational_status: string;
    }>(
      `SELECT
         r.payload AS reservation_payload,
         g.payload AS guest_payload,
         p.payload AS property_payload,
         rm.payload AS room_payload,
         r.booking_status,
         r.operational_status
       FROM reservations r
       JOIN guests g ON g.id = r.guest_id
       JOIN properties p ON p.id = r.property_id
       JOIN rooms rm ON rm.id = r.room_id
       WHERE r.token = $1`,
      [token],
    );

    const row = result.rows[0];
    if (!row) {
      return res
        .status(404)
        .json(bookingError("invalid", messages.invalid));
    }

    if (
      row.booking_status === "cancelled" ||
      row.operational_status === "expired" ||
      row.operational_status === "cancelled"
    ) {
      return res.status(410).json(bookingError("expired", messages.expired));
    }

    return res.json({
      reservation: row.reservation_payload,
      guest: row.guest_payload,
      property: row.property_payload,
      room: row.room_payload,
    });
  } catch (error) {
    console.error("check-in context failed", error);
    return res.status(500).json({
      error: { code: "invalid", message: "Unable to load this check-in link." },
    });
  }
});