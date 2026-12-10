import { Router } from "express";
import { asyncRoute } from "../async-route.js";
import { pool } from "../db.js";
import { requireAdminAuth } from "../middleware/admin-auth.js";
import { applyStaffCheckout } from "../staff/apply-checkout.js";
import {
  loadStaffReservation,
  type StaffReservationRow,
} from "../staff/reservation-query.js";
import { createRegistrationDownloadUrl } from "../storage.js";
import { isReservationExpired } from "./booking-errors.js";

export const staffReservationsRouter = Router();

staffReservationsRouter.use(requireAdminAuth);

function staffError(message: string) {
  return { error: { message } };
}

function identificationPayload(
  row: StaffReservationRow,
): Record<string, unknown> | null {
  const payload = row.registration_payload;
  if (!payload || typeof payload !== "object") {
    return null;
  }
  const identification = payload.identification;
  return identification && typeof identification === "object"
    ? (identification as Record<string, unknown>)
    : null;
}

function registrationStatus(row: StaffReservationRow): string {
  const fromReservation = row.reservation_payload.registrationStatus;
  return typeof fromReservation === "string"
    ? fromReservation
    : (row.registration_status ?? "not_started");
}

async function saveReservationAndRegistration(input: {
  row: StaffReservationRow;
  reservation: Record<string, unknown>;
  operationalStatus: string;
  registration?: Record<string, unknown> | null;
  registrationStatus?: string;
}) {
  await pool.query("BEGIN");
  try {
    await pool.query(
      `UPDATE reservations
       SET operational_status = $1, payload = $2::jsonb
       WHERE id = $3`,
      [
        input.operationalStatus,
        JSON.stringify(input.reservation),
        input.row.reservation_id,
      ],
    );
    if (input.registration && input.row.registration_id) {
      await pool.query(
        `UPDATE registrations
         SET status = $1, payload = $2::jsonb, updated_at = now()
         WHERE id = $3`,
        [
          input.registrationStatus ?? "submitted",
          JSON.stringify(input.registration),
          input.row.registration_id,
        ],
      );
    }
    await pool.query("COMMIT");
  } catch (error) {
    await pool.query("ROLLBACK");
    throw error;
  }
}

staffReservationsRouter.post(
  "/reservations/:id/under-review",
  asyncRoute(async (req, res) => {
    const reservationId = String(req.params.id ?? "");
    try {
      const row = await loadStaffReservation(reservationId);
      if (!row) {
        return res.status(404).json(staffError("Reservation not found."));
      }
      if (isReservationExpired(row.booking_status, row.operational_status)) {
        return res
          .status(410)
          .json(staffError("This reservation has expired."));
      }
      if (registrationStatus(row) !== "submitted") {
        return res
          .status(409)
          .json(staffError("Only submitted registrations can enter review."));
      }

      const updatedAt = new Date().toISOString();
      const reservation = {
        ...row.reservation_payload,
        registrationStatus: "under_review",
        operationalStatus: "under_review",
      };
      const registration = row.registration_payload
        ? {
            ...row.registration_payload,
            status: "under_review",
            reviewNote: "Pending staff verification.",
            updatedAt,
          }
        : null;

      await saveReservationAndRegistration({
        row,
        reservation,
        operationalStatus: "under_review",
        registration,
        registrationStatus: "under_review",
      });

      return res.json({
        reservation,
        registration,
      });
    } catch (error) {
      console.error("staff under-review failed", error);
      return res
        .status(500)
        .json(staffError("Unable to update this reservation right now."));
    }
  }),
);

staffReservationsRouter.post(
  "/reservations/:id/approve",
  asyncRoute(async (req, res) => {
    const reservationId = String(req.params.id ?? "");
    try {
      const row = await loadStaffReservation(reservationId);
      if (!row) {
        return res.status(404).json(staffError("Reservation not found."));
      }
      if (isReservationExpired(row.booking_status, row.operational_status)) {
        return res
          .status(410)
          .json(staffError("This reservation has expired."));
      }
      if (registrationStatus(row) !== "under_review") {
        return res
          .status(409)
          .json(staffError("Only registrations under review can be approved."));
      }

      const releasedAt = new Date().toISOString();
      const reservation = {
        ...row.reservation_payload,
        registrationStatus: "approved",
        operationalStatus: "ready_for_arrival",
        accessReleasedAt: releasedAt,
      };
      const registration = row.registration_payload
        ? {
            ...row.registration_payload,
            status: "approved",
            reviewNote: null,
            updatedAt: releasedAt,
          }
        : null;

      await saveReservationAndRegistration({
        row,
        reservation,
        operationalStatus: "ready_for_arrival",
        registration,
        registrationStatus: "approved",
      });

      return res.json({
        reservation,
        registration,
      });
    } catch (error) {
      console.error("staff approve failed", error);
      return res
        .status(500)
        .json(staffError("Unable to approve this registration right now."));
    }
  }),
);

staffReservationsRouter.post(
  "/reservations/:id/confirm-arrival",
  asyncRoute(async (req, res) => {
    const reservationId = String(req.params.id ?? "");
    try {
      const row = await loadStaffReservation(reservationId);
      if (!row) {
        return res.status(404).json(staffError("Reservation not found."));
      }
      if (isReservationExpired(row.booking_status, row.operational_status)) {
        return res
          .status(410)
          .json(staffError("This reservation has expired."));
      }
      if (row.operational_status !== "ready_for_arrival") {
        return res
          .status(409)
          .json(
            staffError("Arrival can only be confirmed when access is ready."),
          );
      }

      const confirmedAt = new Date().toISOString();
      const reservation = {
        ...row.reservation_payload,
        operationalStatus: "checked_in",
        lifecycleStatus: "CHECKED_IN",
        arrivalConfirmedAt: confirmedAt,
        checkedInAt: confirmedAt,
      };
      const roomPayload = {
        ...row.room_payload,
        status: "occupied",
        readinessNote: "Guest in house",
      };
      const checkIn = {
        id: `cin-${row.reservation_id}-${Date.now()}`,
        reservationId: row.reservation_id,
        confirmedAt,
        confirmedBy: "Front desk · You",
        method: "Mobile link",
        accessReleased: true,
        notes: "Arrival confirmed from the operations queue.",
      };

      await pool.query("BEGIN");
      try {
        await pool.query(
          `UPDATE reservations
           SET operational_status = $1, payload = $2::jsonb
           WHERE id = $3`,
          ["checked_in", JSON.stringify(reservation), row.reservation_id],
        );
        await pool.query(`UPDATE rooms SET payload = $1::jsonb WHERE id = $2`, [
          JSON.stringify(roomPayload),
          row.room_id,
        ]);
        await pool.query("COMMIT");
      } catch (error) {
        await pool.query("ROLLBACK");
        throw error;
      }

      return res.json({ reservation, checkIn });
    } catch (error) {
      console.error("staff confirm-arrival failed", error);
      return res
        .status(500)
        .json(staffError("Unable to confirm arrival right now."));
    }
  }),
);

staffReservationsRouter.post(
  "/reservations/:id/checkout",
  asyncRoute(async (req, res) => {
    const reservationId = String(req.params.id ?? "");
    try {
      const row = await loadStaffReservation(reservationId);
      if (!row) {
        return res.status(404).json(staffError("Reservation not found."));
      }
      if (isReservationExpired(row.booking_status, row.operational_status)) {
        return res
          .status(410)
          .json(staffError("This reservation has expired."));
      }
      if (row.operational_status !== "checked_in") {
        return res
          .status(409)
          .json(
            staffError("Check-out is only available for checked-in guests."),
          );
      }

      const { reservation, checkOut } = await applyStaffCheckout(row);
      return res.json({ reservation, checkOut });
    } catch (error) {
      console.error("staff checkout failed", error);
      return res
        .status(500)
        .json(staffError("Unable to complete check-out right now."));
    }
  }),
);

staffReservationsRouter.get(
  "/reservations/:id/id-document",
  asyncRoute(async (req, res) => {
    const reservationId = String(req.params.id ?? "");
    try {
      const row = await loadStaffReservation(reservationId);
      if (!row?.registration_payload) {
        return res
          .status(404)
          .json(staffError("Registration not found for this reservation."));
      }
      const identification = identificationPayload(row);
      const documentKey = identification?.documentKey;
      if (typeof documentKey !== "string" || !documentKey) {
        return res
          .status(404)
          .json(staffError("No uploaded ID document for this registration."));
      }
      const documentName =
        typeof identification?.documentName === "string" &&
        identification.documentName.length > 0
          ? identification.documentName
          : "guest-id";
      const downloadUrl = await createRegistrationDownloadUrl(documentKey);
      return res.json({ downloadUrl, documentName });
    } catch (error) {
      console.error("staff id-document download failed", error);
      return res
        .status(500)
        .json(staffError("Unable to prepare ID document download."));
    }
  }),
);
