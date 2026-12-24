CREATE TABLE IF NOT EXISTS epic_armies (
  id text NOT NULL,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL,
  revision bigint NOT NULL DEFAULT 0,
  schema_version integer NOT NULL DEFAULT 1,
  document jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

CREATE INDEX IF NOT EXISTS epic_armies_user_updated_idx ON epic_armies(user_id, updated_at DESC);
