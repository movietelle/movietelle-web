CREATE TABLE IF NOT EXISTS registrations (
  id text PRIMARY KEY,
  reservation_id text NOT NULL UNIQUE REFERENCES reservations (id) ON DELETE CASCADE,
  token text NOT NULL,
  status text NOT NULL,
  payload jsonb NOT NULL,
  submitted_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS registrations_token_idx ON registrations (token);