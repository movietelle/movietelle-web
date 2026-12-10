import { rawSql } from "@neon/realtime/server";
import { env } from "../env.js";
import { getRealtimeServer } from "./get-realtime.js";

export type AdminQueueLiveRow = {
  id: string;
  operational_status: string;
  booking_status: string;
  property_id: string;
  check_in: string;
  registration_status: string;
};

const ACTIVE_QUEUE_SQL = `SELECT r.id,
       r.operational_status,
       r.booking_status,
       r.property_id,
       r.check_in::text AS check_in,
       COALESCE(reg.status, 'not_started') AS registration_status
FROM reservations r
LEFT JOIN registrations reg ON reg.reservation_id = r.id
WHERE r.operational_status NOT IN ('cancelled', 'expired')`;

export function adminQueueLiveQuery(propertyId?: string) {
  if (propertyId) {
    return rawSql<AdminQueueLiveRow>(
      `${ACTIVE_QUEUE_SQL}
 AND r.property_id = $1
ORDER BY r.check_in ASC, r.id ASC`,
      [propertyId],
    );
  }
  return rawSql<AdminQueueLiveRow>(
    `${ACTIVE_QUEUE_SQL}
ORDER BY r.check_in ASC, r.id ASC`,
    [],
  );
}

export async function sealAdminQueueLiveQuery(propertyId?: string) {
  const realtime = getRealtimeServer();
  const query = adminQueueLiveQuery(propertyId);
  return realtime.seal({ query });
}

export function realtimeAdminEnabled(): boolean {
  try {
    return Boolean(env.realtime.url && env.realtime.secret);
  } catch {
    return false;
  }
}
