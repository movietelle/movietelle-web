import { pool } from "../db.js";
import type { StaffReservationRow } from "./reservation-query.js";

export async function applyStaffCheckout(row: StaffReservationRow): Promise<{
  reservation: Record<string, unknown>;
  checkOut: Record<string, unknown>;
}> {
  const completedAt = new Date().toISOString();
  const reservation = {
    ...row.reservation_payload,
    operationalStatus: "checked_out",
    lifecycleStatus: "CHECKED_OUT",
    checkedOutAt: completedAt,
  };
  const checkOut = {
    id: `cout-${row.reservation_id}-${Date.now()}`,
    reservationId: row.reservation_id,
    completedAt,
    completedBy: "Front desk · You",
    inventoryConfirmed: true,
    notes: "Departure confirmed from the operations queue.",
  };
  const roomPayload = {
    ...row.room_payload,
    status: "vacant",
    readinessNote: "Awaiting housekeeping after guest departure",
  };

  await pool.query("BEGIN");
  try {
    await pool.query(
      `UPDATE reservations
       SET operational_status = $1, payload = $2::jsonb
       WHERE id = $3`,
      ["checked_out", JSON.stringify(reservation), row.reservation_id],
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

  return { reservation, checkOut };
}
