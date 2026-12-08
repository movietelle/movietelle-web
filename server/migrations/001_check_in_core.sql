CREATE TABLE IF NOT EXISTS guests (
  id text PRIMARY KEY,
  payload jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS properties (
  id text PRIMARY KEY,
  payload jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS rooms (
  id text PRIMARY KEY,
  property_id text NOT NULL REFERENCES properties (id),
  payload jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS reservations (
  id text PRIMARY KEY,
  token text NOT NULL UNIQUE,
  guest_id text NOT NULL REFERENCES guests (id),
  property_id text NOT NULL REFERENCES properties (id),
  room_id text NOT NULL REFERENCES rooms (id),
  check_in date NOT NULL,
  check_out date NOT NULL,
  booking_status text NOT NULL,
  operational_status text NOT NULL,
  payload jsonb NOT NULL
);

CREATE INDEX IF NOT EXISTS reservations_token_idx ON reservations (token);