import { Router } from "express";
import { pool } from "../db.js";
import {
  bookingError,
  bookingErrorMessages,
  isReservationExpired,
  normalizeToken,
} from "./booking-errors.js";

type ReservationRow = {
  reservation_id: string;
  reservation_payload: Record<string, unknown>;
  guest_payload: unknown;
  property_payload: unknown;
  room_payload: unknown;
  booking_status: string;
  operational_status: string;
  registration_payload: Record<string, unknown> | null;
};

async function loadCheckInRow(token: string): Promise<ReservationRow | null> {
  const result = await pool.query<ReservationRow>(
    `SELECT
       r.id AS reservation_id,
       r.payload AS reservation_payload,
       g.payload AS guest_payload,
       p.payload AS property_payload,
       rm.payload AS room_payload,
       r.booking_status,
       r.operational_status,
       reg.payload AS registration_payload
     FROM reservations r
     JOIN guests g ON g.id = r.guest_id
     JOIN properties p ON p.id = r.property_id
     JOIN rooms rm ON rm.id = r.room_id
     LEFT JOIN registrations reg ON reg.reservation_id = r.id
     WHERE r.token = $1`,
    [token],
  );
  return result.rows[0] ?? null;
}

export const guestCheckInRouter = Router();

guestCheckInRouter.get("/check-in/:token", async (req, res) => {
  const token = normalizeToken(String(req.params.token ?? ""));
  if (!token) {
    return res
      .status(400)
      .json(bookingError("invalid", bookingErrorMessages.invalid));
  }

  try {
    const row = await loadCheckInRow(token);
    if (!row) {
      return res
        .status(404)
        .json(bookingError("invalid", bookingErrorMessages.invalid));
    }

    if (isReservationExpired(row.booking_status, row.operational_status)) {
      return res
        .status(410)
        .json(bookingError("expired", bookingErrorMessages.expired));
    }

    return res.json({
      reservation: row.reservation_payload,
      guest: row.guest_payload,
      property: row.property_payload,
      room: row.room_payload,
      registration: row.registration_payload,
    });
  } catch (error) {
    console.error("check-in context failed", error);
    return res.status(500).json({
      error: { code: "invalid", message: "Unable to load this check-in link." },
    });
  }
});

guestCheckInRouter.post("/check-in/:token/registration", async (req, res) => {
  const token = normalizeToken(String(req.params.token ?? ""));
  if (!token) {
    return res
      .status(400)
      .json(bookingError("invalid", bookingErrorMessages.invalid));
  }

  const registration = req.body as Record<string, unknown>;
  const primaryGuest = registration.primaryGuest as
    | { fullName?: string; email?: string; phone?: string; address?: string; city?: string; country?: string }
    | undefined;

  if (!primaryGuest?.fullName || typeof registration.reservationId !== "string") {
    return res
      .status(400)
      .json(bookingError("invalid", bookingErrorMessages.invalid));
  }

  if (normalizeToken(String(registration.token ?? "")) !== token) {
    return res
      .status(400)
      .json(bookingError("invalid", bookingErrorMessages.invalid));
  }

  try {
    const row = await loadCheckInRow(token);
    if (!row) {
      return res
        .status(404)
        .json(bookingError("invalid", bookingErrorMessages.invalid));
    }

    if (isReservationExpired(row.booking_status, row.operational_status)) {
      return res
        .status(410)
        .json(bookingError("expired", bookingErrorMessages.expired));
    }

    if (registration.reservationId !== row.reservation_id) {
      return res
        .status(400)
        .json(bookingError("invalid", bookingErrorMessages.invalid));
    }

    const submittedAt = new Date().toISOString();
    const registrationId =
      typeof registration.id === "string"
        ? registration.id
        : `reg-${row.reservation_id}`;
    const confirmed: Record<string, unknown> = {
      ...registration,
      id: registrationId,
      token,
      status: "submitted",
      submittedAt,
      updatedAt: submittedAt,
      reviewNote:
        typeof registration.reviewNote === "string"
          ? registration.reviewNote
          : null,
    };

    const updatedReservation = {
      ...row.reservation_payload,
      registrationStatus: "submitted",
      operationalStatus: "submitted",
    };

    await pool.query("BEGIN");
    try {
      await pool.query(
        `INSERT INTO registrations (
           id, reservation_id, token, status, payload, submitted_at, updated_at
         ) VALUES ($1, $2, $3, $4, $5::jsonb, $6::timestamptz, $7::timestamptz)
         ON CONFLICT (reservation_id) DO UPDATE SET
           token = EXCLUDED.token,
           status = EXCLUDED.status,
           payload = EXCLUDED.payload,
           submitted_at = EXCLUDED.submitted_at,
           updated_at = EXCLUDED.updated_at`,
        [
          registrationId,
          row.reservation_id,
          token,
          "submitted",
          JSON.stringify(confirmed),
          submittedAt,
          submittedAt,
        ],
      );
      await pool.query(
        `UPDATE reservations
         SET operational_status = $1, payload = $2::jsonb
         WHERE id = $3`,
        ["submitted", JSON.stringify(updatedReservation), row.reservation_id],
      );
      await pool.query(
        `UPDATE guests
         SET payload = payload || $1::jsonb
         WHERE id = (SELECT guest_id FROM reservations WHERE id = $2)`,
        [
          JSON.stringify({
            fullName: primaryGuest?.fullName,
            email: primaryGuest?.email,
            phone: primaryGuest?.phone,
            address: primaryGuest?.address,
            city: primaryGuest?.city,
            country: primaryGuest?.country,
          }),
          row.reservation_id,
        ],
      );
      await pool.query("COMMIT");
    } catch (error) {
      await pool.query("ROLLBACK");
      throw error;
    }

    return res.status(201).json(confirmed);
  } catch (error) {
    console.error("registration submit failed", error);
    return res.status(500).json({
      error: {
        code: "invalid",
        message: "Unable to submit registration right now.",
      },
    });
  }
});