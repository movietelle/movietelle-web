import { pool } from "../db.js";
import {
  demoGuest,
  demoProperty,
  demoReservation,
  demoRoom,
} from "./check-in-demo.js";

export async function seedDemoCheckInIfEmpty(): Promise<void> {
  const existing = await pool.query<{ count: string }>(
    "SELECT count(*)::text AS count FROM reservations",
  );
  if (Number(existing.rows[0]?.count ?? 0) > 0) {
    return;
  }

  await pool.query("BEGIN");
  try {
    await pool.query(
      `INSERT INTO properties (id, payload) VALUES ($1, $2::jsonb)
       ON CONFLICT (id) DO NOTHING`,
      [demoProperty.id, JSON.stringify(demoProperty)],
    );
    await pool.query(
      `INSERT INTO guests (id, payload) VALUES ($1, $2::jsonb)
       ON CONFLICT (id) DO NOTHING`,
      [demoGuest.id, JSON.stringify(demoGuest)],
    );
    await pool.query(
      `INSERT INTO rooms (id, property_id, payload) VALUES ($1, $2, $3::jsonb)
       ON CONFLICT (id) DO NOTHING`,
      [demoRoom.id, demoRoom.propertyId, JSON.stringify(demoRoom)],
    );
    await pool.query(
      `INSERT INTO reservations (
         id, token, guest_id, property_id, room_id,
         check_in, check_out, booking_status, operational_status, payload
       ) VALUES ($1, $2, $3, $4, $5, $6::date, $7::date, $8, $9, $10::jsonb)
       ON CONFLICT (id) DO NOTHING`,
      [
        demoReservation.id,
        demoReservation.token,
        demoReservation.guestId,
        demoReservation.propertyId,
        demoReservation.roomId,
        demoReservation.checkIn,
        demoReservation.checkOut,
        demoReservation.bookingStatus,
        demoReservation.operationalStatus,
        JSON.stringify(demoReservation),
      ],
    );
    await pool.query("COMMIT");
  } catch (error) {
    await pool.query("ROLLBACK");
    throw error;
  }
}
