CREATE TABLE IF NOT EXISTS booking_holds (
  id text PRIMARY KEY,
  payload jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS booking_attempts (
  id text PRIMARY KEY,
  payload jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id text PRIMARY KEY,
  reservation_id text REFERENCES reservations (id) ON DELETE SET NULL,
  payload jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS payment_transactions (
  id text PRIMARY KEY,
  payload jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS staff_tasks (
  id text PRIMARY KEY,
  payload jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS activities (
  id text PRIMARY KEY,
  payload jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS app_settings (
  id text PRIMARY KEY,
  payload jsonb NOT NULL
);

CREATE INDEX IF NOT EXISTS payments_reservation_id_idx ON payments (reservation_id);