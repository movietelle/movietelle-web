import { pool } from "../db.js";
import { demoGuest, demoProperty, demoRoom } from "./check-in-demo.js";
import { demoCheckoutReservation } from "./demo-checkout.js";

export async function ensureCheckoutDemoReservation(): Promise<void> {
  const existing = await pool.query<{ id: string }>(
    "SELECT id FROM reservations WHERE id = $1",
    [demoCheckoutReservation.id],
  );
  if (existing.rowCount && existing.rowCount > 0) {
    return;
  }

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
      demoCheckoutReservation.id,
      demoCheckoutReservation.token,
      demoCheckoutReservation.guestId,
      demoCheckoutReservation.propertyId,
      demoCheckoutReservation.roomId,
      demoCheckoutReservation.checkIn,
      demoCheckoutReservation.checkOut,
      demoCheckoutReservation.bookingStatus,
      demoCheckoutReservation.operationalStatus,
      JSON.stringify(demoCheckoutReservation),
    ],
  );
}
