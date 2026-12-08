import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pool } from "../db.js";
import {
  type AppData,
  type Identified,
  upsertById,
} from "./app-data.js";

function loadBaseSnapshot(): AppData {
  const path = join(process.cwd(), "seed/data/app-snapshot.json");
  const raw = readFileSync(path, "utf8");
  return JSON.parse(raw) as AppData;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export async function buildAppSnapshot(): Promise<AppData> {
  const snapshot = loadBaseSnapshot();

  const [properties, rooms, guests, reservations, registrations] =
    await Promise.all([
      pool.query<{ id: string; payload: Record<string, unknown> }>(
        "SELECT id, payload FROM properties",
      ),
      pool.query<{ id: string; payload: Record<string, unknown> }>(
        "SELECT id, payload FROM rooms",
      ),
      pool.query<{ id: string; payload: Record<string, unknown> }>(
        "SELECT id, payload FROM guests",
      ),
      pool.query<{
        id: string;
        payload: Record<string, unknown>;
        booking_status: string;
        operational_status: string;
      }>(
        `SELECT id, payload, booking_status, operational_status FROM reservations`,
      ),
      pool.query<{ payload: Record<string, unknown> }>(
        "SELECT payload FROM registrations",
      ),
    ]);

  let next: AppData = { ...snapshot };

  for (const row of properties.rows) {
    next.properties = upsertById(
      next.properties as Identified[],
      { id: row.id, ...row.payload },
    );
  }

  for (const row of rooms.rows) {
    next.rooms = upsertById(next.rooms as Identified[], {
      id: row.id,
      ...row.payload,
    });
  }

  for (const row of guests.rows) {
    next.guests = upsertById(next.guests as Identified[], {
      id: row.id,
      ...row.payload,
    });
  }

  for (const row of reservations.rows) {
    const payload = asRecord(row.payload);
    const merged = {
      ...payload,
      id: row.id,
      bookingStatus: payload.bookingStatus ?? row.booking_status,
      operationalStatus: payload.operationalStatus ?? row.operational_status,
    };
    next.reservations = upsertById(
      next.reservations as Identified[],
      merged as Identified,
    );
  }

  for (const row of registrations.rows) {
    const payload = asRecord(row.payload);
    const id = typeof payload.id === "string" ? payload.id : null;
    if (!id) {
      continue;
    }
    next.registrations = upsertById(next.registrations as Identified[], {
      id,
      ...payload,
    } as Identified);
  }

  return next;
}